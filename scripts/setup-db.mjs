import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const connectionString =
  process.env.DATABASE_URL ?? "postgresql://postgres@localhost:5432/edlegna";
const client = new pg.Client({ connectionString });

try {
  await client.connect();
  const usersTable = await client.query("SELECT to_regclass('public.users') AS name");
  if (!usersTable.rows[0]?.name) {
    const schema = await readFile(resolve(root, "db/schema.sql"), "utf8");
    await client.query(schema);
  }

  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version text PRIMARY KEY,
    name text NOT NULL,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);

  const migrationsDir = resolve(root, "db", "migrations");
  const { readdir } = await import("node:fs/promises");
  const files = (await readdir(migrationsDir)).filter((file) => file.endsWith(".up.sql")).sort();
  const applied = new Set(
    (await client.query("SELECT version FROM schema_migrations")).rows.map((row) => String(row.version)),
  );
  for (const file of files) {
    const version = file.match(/^(\d+)_/)?.[1] ?? file;
    if (applied.has(version)) continue;
    const sql = await readFile(resolve(migrationsDir, file), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(
        "INSERT INTO schema_migrations (version, name) VALUES ($1, $2)",
        [version, file.replace(/^\d+_/, "").replace(".up.sql", "")],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
  console.log("Database schema created successfully.");
} catch (error) {
  console.error("Database setup failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
