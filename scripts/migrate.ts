
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../src/config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIGRATIONS_DIR = path.resolve(__dirname, "../migrations");
const LOCK_ID = 1001001;

type MigrationCommand = "up" | "down";

interface Migration {
  name: string;
  file: string;
}

async function getMigrationFiles(): Promise<Migration[]> {
  const files = await readdir(MIGRATIONS_DIR);

  return files
    .filter((file) => file.endsWith(".up.sql"))
    .sort()
    .map((file) => ({
      name: file.replace(/\.up\.sql$/, ""),
      file,
    }));
}

async function ensureMigrationTable(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function migrateUp(): Promise<void> {
  const client = await pool.connect();

  try {
    const migrations = await getMigrationFiles();

    for (const migration of migrations) {
      const exists = await client.query(
        `SELECT 1
         FROM schema_migrations
         WHERE name = $1`,
        [migration.name]
      );

      if (exists.rowCount) {
        console.log(`Skipped: ${migration.name}`);
        continue;
      }

      const filePath = path.join(
        MIGRATIONS_DIR,
        migration.file
      );

      const sql = await readFile(filePath, "utf8");

      await client.query("BEGIN");

      try {
        await client.query(sql);

        await client.query(
          `INSERT INTO schema_migrations (name)
           VALUES ($1)`,
          [migration.name]
        );

        await client.query("COMMIT");

        console.log(`Migrated: ${migration.name}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    console.log("Migration up completed.");
  } finally {
    client.release();
  }
}

async function migrateDown(): Promise<void> {
  const client = await pool.connect();

  try {
    const result = await client.query<{ name: string }>(
      `SELECT name
       FROM schema_migrations
       ORDER BY executed_at DESC, name DESC
       LIMIT 1`
    );

    if (!result.rowCount) {
      console.log("No migration to rollback.");
      return;
    }

    const migration = result.rows[0];
    if (!migration) {
      console.log("No migration to rollback.");
      return;
    }
    const name = migration.name;
    const file = `${name}.down.sql`;
    const filePath = path.join(MIGRATIONS_DIR, file);

    let sql: string;

    try {
      sql = await readFile(filePath, "utf8");
    } catch (error) {
      if (
        (error as NodeJS.ErrnoException).code === "ENOENT"
      ) {
        throw new Error(
          `File rollback tidak ditemukan: ${file}`
        );
      }

      throw error;
    }

    await client.query("BEGIN");

    try {
      await client.query(sql);

      await client.query(
        `DELETE FROM schema_migrations
         WHERE name = $1`,
        [name]
      );

      await client.query("COMMIT");

      console.log(`Rolled back: ${name}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }

    console.log("Migration down completed.");
  } finally {
    client.release();
  }
}

async function migrate(): Promise<void> {
  const command = process.argv[2] as MigrationCommand;

  if (command !== "up" && command !== "down") {
    throw new Error("Gunakan perintah: up atau down");
  }

  let lockAcquired = false;

  try {
    const client = await pool.connect();

    try {
      await client.query(
        "SELECT pg_advisory_lock($1)",
        [LOCK_ID]
      );

      lockAcquired = true;

      await ensureMigrationTable();

      if (command === "up") {
        await migrateUp();
      } else {
        await migrateDown();
      }
    } finally {
      if (lockAcquired) {
        await client.query(
          "SELECT pg_advisory_unlock($1)",
          [LOCK_ID]
        );
      }

      client.release();
    }
  } finally {
    await pool.end();
  }
}

migrate().catch((error: unknown) => {
  console.error("Migration error:", error);
  process.exitCode = 1;
});
