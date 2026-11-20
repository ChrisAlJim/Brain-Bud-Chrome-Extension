import pg from "pg";
import { config } from "../config/env.js";

// A single shared pool for the whole app. Import { pool } anywhere you need it.
// If a connection string is configured we use it; otherwise the Pool reads the
// standard PG* environment variables (PGHOST, PGPORT, PGUSER, PGPASSWORD,
// PGDATABASE) automatically.
export const pool = new pg.Pool(
  config.databaseUrl ? { connectionString: config.databaseUrl } : {}
);

pool.on("error", (err) => {
  console.error("Unexpected idle Postgres client error:", err);
});

// Helper for running a function inside a transaction. Gives you a client,
// commits on success, rolls back on any thrown error, and always releases.
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
