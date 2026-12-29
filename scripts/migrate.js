import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { databaseConfig } from "../src/config/database.config.js";

const directory = new URL("../src/database/migrations/", import.meta.url);

export const migrate = async () => {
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
  const applied = await migrate();
  console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Nothing to migrate");
}
