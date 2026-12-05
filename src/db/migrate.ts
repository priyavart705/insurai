import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 5_000 });
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // Serialize migration runners in this database; release automatically on commit/rollback.
      await client.query("SELECT pg_advisory_xact_lock(184730529)");
      await client.query("CREATE SCHEMA IF NOT EXISTS insurai_demo");
      await client.query(`CREATE TABLE IF NOT EXISTS insurai_demo.schema_migrations (
        name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
      const directory = path.join(process.cwd(), "src/db/migrations");
      const files = (await readdir(directory)).filter((name) => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort();
      for (const name of files) {
        const sql = await readFile(path.join(directory, name), "utf8");
        const checksum = createHash("sha256").update(sql).digest("hex");
        const previous = await client.query<{ checksum: string }>("SELECT checksum FROM insurai_demo.schema_migrations WHERE name = $1", [name]);
        if (previous.rowCount) {
          if (previous.rows[0].checksum !== checksum) throw new Error(`Applied migration changed: ${name}`);
          continue;
        }
        await client.query(sql);
        await client.query("INSERT INTO insurai_demo.schema_migrations (name, checksum) VALUES ($1, $2)", [name, checksum]);
        console.log(`Applied ${name}`);
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error("Migration failed. Check database access and migration state; no connection details are logged.");
  process.exitCode = 1;
});
