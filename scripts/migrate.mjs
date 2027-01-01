import { readdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required.");
}

const here = dirname(fileURLToPath(import.meta.url));
const pool = new Pool({ connectionString, ssl: { rejectUnauthorized: true } });
const client = await pool.connect();

try {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  const directory = resolve(here, "../db/migrations");
  const migrations = (await readdir(directory)).filter((name) => name.endsWith(".sql")).sort();

  for (const migration of migrations) {
    const existing = await client.query("SELECT 1 FROM schema_migrations WHERE name = $1", [migration]);
    if (existing.rowCount !== 0) continue;

    const sql = await readFile(resolve(directory, migration), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [migration]);
      await client.query("COMMIT");
      console.log(`Applied ${migration}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
  console.log("Database schema is up to date.");
} finally {
  client.release();
  await pool.end();
}
