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
  const schema = await readFile(resolve(root, "db/schema.sql"), "utf8");
  await client.query(schema);
  console.log("Database schema created successfully.");
} catch (error) {
  console.error("Database setup failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
