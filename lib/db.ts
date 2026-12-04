import { Pool, type QueryResultRow } from "pg";

const globalForPg = globalThis as unknown as { edlegnaPool?: Pool };

export const pool =
  globalForPg.edlegnaPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL ?? "postgresql://postgres@localhost:5432/edlegna",
    max: 10,
    idleTimeoutMillis: 30_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.edlegnaPool = pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
) {
  return pool.query<T>(text, params);
}
