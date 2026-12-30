import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { databaseConfig } from "../src/config/database.config.js";
import { env } from "../src/config/env.config.js";
import { pool } from "../src/core/database/connection.js";
import {
  checkDatabaseEnvironment,
  readDatabaseEnvironment,
} from "../src/core/database/environment.js";

const directory = new URL("../src/database/migrations/", import.meta.url);

// Marks the database with NODE_ENV the first time, and refuses to run when it
// belongs to another environment.
const markEnvironment = async (connection, hasMigrations, adopt) => {
  const marked = await readDatabaseEnvironment(connection);
  if (marked) return checkDatabaseEnvironment(marked);
  // Unmarked but in use: this may be a development database with test data.
  if (hasMigrations && env.NODE_ENV === "production" && !adopt) {
    throw new Error(
      `The database "${env.MYSQL_DATABASE}" already has tables but is not marked as production. ` +
        "Use a new, empty database. If this really is the live database, run: npm run migrate -- --adopt",
    );
  }
  await connection.query(
    `CREATE TABLE IF NOT EXISTS database_environment (
      id TINYINT NOT NULL PRIMARY KEY DEFAULT 1,
      name VARCHAR(20) NOT NULL
    )`,
  );
  await connection.query("INSERT INTO database_environment (name) VALUES (?)", [
    env.NODE_ENV,
  ]);
};

export const migrate = async ({ adopt = false } = {}) => {
  const connection = await mysql.createConnection({
    ...databaseConfig,
    connectionLimit: undefined,
    multipleStatements: true,
  });
  try {
    await connection.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        name VARCHAR(190) NOT NULL PRIMARY KEY,
        applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      )`,
    );
    const [rows] = await connection.query("SELECT name FROM schema_migrations");
    await markEnvironment(connection, rows.length > 0, adopt);
    const applied = new Set(rows.map((row) => row.name));
    const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).sort();
    const pending = files.filter((file) => !applied.has(file));

    for (const file of pending) {
      await connection.query(await readFile(new URL(file, directory), "utf8"));
      await connection.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
    }
    return pending;
  } finally {
    await connection.end();
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const applied = await migrate({ adopt: process.argv.includes("--adopt") });
    console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Nothing to migrate");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
