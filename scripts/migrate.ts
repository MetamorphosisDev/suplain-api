
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { PoolClient } from "pg";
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
    .sort((a, b) => {
      const versionA = Number(a.match(/^\d+/)?.[0] ?? 0);
      const versionB = Number(b.match(/^\d+/)?.[0] ?? 0);

      return versionA - versionB || a.localeCompare(b);
    })
    .map((file) => ({
      name: file.replace(/\.up\.sql$/, ""),
      file,
    }));
}


async function ensureMigrationTable(
  client: PoolClient
): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.schema_migrations(
  name TEXT PRIMARY KEY,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)
  `);
}

async function migrateUp(client: PoolClient): Promise<void> {
  const migrations = await getMigrationFiles();

  for (const migration of migrations) {
    const exists = await client.query(
      `
        SELECT 1
        FROM public.schema_migrations
        WHERE name = $1
  `,
      [migration.name]
    );

    if (exists.rowCount) {
      console.log(`[SKIPPED] ${migration.name} `);
      continue;
    }

    const filePath = path.join(
      MIGRATIONS_DIR,
      migration.file
    );

    const sql = await readFile(filePath, "utf8");

    console.log(`[MIGRATION] Executing: ${migration.name} `);

    await client.query("BEGIN");

    try {
      await client.query(sql);

      await client.query(
        `
          INSERT INTO public.schema_migrations(name)
VALUES($1)
  `,
        [migration.name]
      );

      await client.query("COMMIT");

      console.log(`[SUCCESS] Migrated: ${migration.name} `);
    } catch (error) {
      await client.query("ROLLBACK");

      console.error(`[FAILED] Migration: ${migration.name} `);

      throw error;
    }
  }

  console.log("[SUCCESS] All migrations completed.");
}

async function migrateDown(client: PoolClient): Promise<void> {
  const result = await client.query<{ name: string }>(
    `
      SELECT name
      FROM public.schema_migrations
      ORDER BY executed_at DESC, name DESC
      LIMIT 1
    `
  );

  const migration = result.rows[0];

  if (!migration) {
    console.log("[INFO] No migration to rollback.");
    return;
  }

  const file = `${migration.name}.down.sql`;
  const filePath = path.join(MIGRATIONS_DIR, file);

  let sql: string;

  try {
    sql = await readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error(`Rollback file not found: ${file} `);
    }

    throw error;
  }

  console.log(`[ROLLBACK] Executing: ${migration.name} `);

  await client.query("BEGIN");

  try {
    await client.query(sql);

    await client.query(
      `
        DELETE FROM public.schema_migrations
        WHERE name = $1
  `,
      [migration.name]
    );

    await client.query("COMMIT");

    console.log(`[SUCCESS] Rolled back: ${migration.name} `);
  } catch (error) {
    await client.query("ROLLBACK");

    console.error(`[FAILED] Rollback: ${migration.name} `);

    throw error;
  }
}

async function migrate(): Promise<void> {
  const command = process.argv[2] as MigrationCommand;

  if (command !== "up" && command !== "down") {
    throw new Error("Gunakan perintah: up atau down");
  }

  const client = await pool.connect();

  let lockAcquired = false;

  try {
    console.log("[INFO] Acquiring migration lock...");

    await client.query(
      "SELECT pg_advisory_lock($1)",
      [LOCK_ID]
    );

    lockAcquired = true;

    console.log("[INFO] Migration lock acquired.");

    await ensureMigrationTable(client);

    if (command === "up") {
      await migrateUp(client);
    } else {
      await migrateDown(client);
    }
  } finally {
    try {
      if (lockAcquired) {
        await client.query(
          "SELECT pg_advisory_unlock($1)",
          [LOCK_ID]
        );

        console.log("[INFO] Migration lock released.");
      }
    } finally {
      client.release();
      await pool.end();
    }
  }
}

migrate().catch((error: unknown) => {
  console.error("[MIGRATION ERROR]", error);
  process.exitCode = 1;
});
