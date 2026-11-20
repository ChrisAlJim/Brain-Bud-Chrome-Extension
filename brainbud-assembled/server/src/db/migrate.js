import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { pool } from "./pool.js";

// Dead-simple migration runner: executes every .sql file in /migrations in
// filename order. The SQL is written to be idempotent (IF NOT EXISTS), so
// re-running is safe. Good enough for a solo project; swap for a real
// migration tool (node-pg-migrate, etc.) if this grows.
const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(__dirname, "..", "..", "migrations");

const files = ["001_init.sql", "002_share_token.sql", "003_google_refresh_token.sql"]; // add new migration filenames here, in order

try {
  for (const file of files) {
    const sql = readFileSync(join(migrationsDir, file), "utf8");
    console.log(`Running migration: ${file}`);
    await pool.query(sql);
  }
  console.log("Migrations complete.");
} catch (err) {
  console.error("Migration failed:", err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
