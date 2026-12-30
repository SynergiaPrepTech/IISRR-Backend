import { env } from "../../config/env.config.js";
import { pool } from "./connection.js";

// Null when `npm run migrate` has never marked this database.
export const readDatabaseEnvironment = async (connection = pool) => {
  const [tables] = await connection.query("SHOW TABLES LIKE 'database_environment'");
  if (!tables.length) return null;
  const [rows] = await connection.query("SELECT name FROM database_environment");
  return rows[0]?.name ?? null;
};

// Test data can then never be shown in production, nor production data changed
// from a developer's machine, because of a wrong value in .env.
export const checkDatabaseEnvironment = (marked, current = env.NODE_ENV) => {
  if (marked && marked !== current) {
    throw new Error(
      `NODE_ENV is "${current}", but the database "${env.MYSQL_DATABASE}" belongs to "${marked}". Check NODE_ENV and MYSQL_DATABASE.`,
    );
  }
  if (!marked && current === "production") {
    throw new Error(
      `The database "${env.MYSQL_DATABASE}" is not marked as a production database. Run "npm run migrate" first; see docs/deployment.md.`,
    );
  }
};

export const assertDatabaseEnvironment = async () =>
  checkDatabaseEnvironment(await readDatabaseEnvironment());
