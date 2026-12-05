import { readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = join(root, "db", "migrations");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgresql://postgres@localhost:5432/edlegna" });

try {
  await client.connect();
  const table = await client.query("SELECT to_regclass('public.schema_migrations') AS name");
  const applied = table.rows[0]?.name
    ? (await client.query("SELECT version, name, applied_at FROM schema_migrations ORDER BY version")).rows
    : [];
  const appliedVersions = new Set(applied.map((row) => String(row.version)));
  const pending = (await readdir(migrationsDir))
    .filter((file) => file.endsWith(".up.sql"))
    .map((file) => file.match(/^(\d+)_/)?.[1] ?? file)
    .filter((version) => !appliedVersions.has(version))
    .sort();
  console.log(JSON.stringify({ applied, pending }, null, 2));
} finally {
  await client.end();
}
