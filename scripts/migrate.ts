
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "../src/config/db.js";

const DIR = path.resolve("migrations");

async function migrate() {
  const command = process.argv[2];
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        executed_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    if (command === "up") {
      const files = (await readdir(DIR))
        .filter((file) => file.endsWith(".up.sql"))
        .sort();

      for (const file of files) {
        const name = file.replace(".up.sql", "");

        const exists = await client.query(
          "SELECT 1 FROM schema_migrations WHERE name = $1",
          [name]
        );

        if (exists.rowCount) continue;

        const sql = await readFile(path.join(DIR, file), "utf8");

        await client.query("BEGIN");
        try {
          await client.query(sql);
          await client.query(
            "INSERT INTO schema_migrations (name) VALUES ($1)",
            [name]
          );
          await client.query("COMMIT");
          console.log(`Migrated: ${name}`);
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        }
      }
    } else if (command === "down") {
      const result = await client.query(
        "SELECT name FROM schema_migrations ORDER BY name DESC LIMIT 1"
      );

      if (!result.rowCount) {
        console.log("No migration to rollback.");
        return;
      }

      const name: string = result.rows[0].name;
      const file = `${name}.down.sql`;
      const sql = await readFile(path.join(DIR, file), "utf8");

      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query(
          "DELETE FROM schema_migrations WHERE name = $1",
          [name]
        );
        await client.query("COMMIT");
        console.log(`Rolled back: ${name}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    } else {
      throw new Error("Gunakan perintah: up atau down");
    }
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error("Migration error:", error);
  process.exitCode = 1;
});
