import { readFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = join(root, "db", "migrations");
const direction = (process.argv[2] ?? "up").toLowerCase();
if (!["up", "down"].includes(direction)) throw new Error("Usage: node scripts/migrate.mjs [up|down]");

const connectionString = process.env.DATABASE_URL ?? "postgresql://postgres@localhost:5432/edlegna";
const client = new pg.Client({ connectionString });

function versionFromFile(file) {
  return file.match(/^(\d+)_/)?.[1] ?? file;
}

try {
  await client.connect();
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version text PRIMARY KEY,
    name text NOT NULL,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);

  const files = (await readdir(migrationsDir)).filter((file) => file.endsWith(`.${direction}.sql`)).sort();
  if (direction === "up") {
    const applied = new Set(
      (await client.query("SELECT version FROM schema_migrations")).rows.map((row) => String(row.version)),
    );
    for (const file of files) {
      const version = versionFromFile(file);
      const name = file.replace(/^\d+_/, "").replace(`.${direction}.sql`, "");
      if (applied.has(version)) continue;
      const sql = await readFile(join(migrationsDir, file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (version, name) VALUES ($1, $2)", [version, name]);
        await client.query("COMMIT");
        console.log(`Applied migration ${version} ${name}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } else {
    const applied = (await client.query("SELECT version, name FROM schema_migrations ORDER BY version DESC")).rows;
    for (const row of applied) {
      const matching = files.filter((file) => versionFromFile(file) === String(row.version));
      const file = matching.find((item) => item.endsWith(".down.sql"));
      if (!file) continue;
      const sql = await readFile(join(migrationsDir, file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("COMMIT");
        console.log(`Reversed migration ${row.version} ${row.name}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  }
} finally {
  await client.end();
}
