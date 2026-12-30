import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterAll, afterEach, expect, test } from "vitest";
import { pool } from "../../../src/core/database/connection.js";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const DATABASE = "iisrr_test_environment";
const run = async (NODE_ENV, script, ...args) => {
  const env = {
    ...process.env,
    NODE_ENV,
    MYSQL_DATABASE: DATABASE,
    SMTP_HOST: "smtp.example.org",
    PUBLIC_URL: "https://api.example.org",
    PORT: "0",
  };
  try {
    const { stdout } = await promisify(execFile)("node", [script, ...args], {
      cwd: root,
      env,
      timeout: 20_000,
    });
    return stdout;
  } catch (error) {
    return `failed: ${error.stderr}`;
  }
};
const migrate = (NODE_ENV, ...args) => run(NODE_ENV, "scripts/migrate.js", ...args);
const fresh = () =>
  pool.query(`DROP DATABASE IF EXISTS ${DATABASE}`).then(() =>
    pool.query(`CREATE DATABASE ${DATABASE}`),
  );

afterEach(() => pool.query(`DROP DATABASE IF EXISTS ${DATABASE}`));
afterAll(() => pool.end());

test("production gets the published members only, and keeps later edits", async () => {
  await fresh();
  expect(await migrate("production")).toContain("005_member_data.sql");
  const count = async (table) =>
    (await pool.query(`SELECT COUNT(*) AS n FROM ${DATABASE}.${table}`))[0][0].n;
  expect(await count("governing_body_members")).toBe(7);
  expect(await count("editorial_board_members")).toBe(24);
  for (const table of ["users", "courses", "enrollments"]) expect(await count(table)).toBe(0);

  await pool.query(`DELETE FROM ${DATABASE}.governing_body_members LIMIT 1`);
  expect(await migrate("production")).toContain("Nothing to migrate");
  expect(await count("governing_body_members")).toBe(6);
}, 60_000);

test("a database is never used by another environment", async () => {
  await fresh();
  await migrate("development");
  expect(await migrate("production")).toContain('belongs to "development"');
  expect(await run("production", "src/server.js")).toContain('belongs to "development"');
}, 60_000);

test("production refuses an unmarked database that is in use, unless adopted", async () => {
  await fresh();
  await migrate("development");
  await pool.query(`DROP TABLE ${DATABASE}.database_environment`);
  expect(await run("production", "src/server.js")).toContain("not marked as a production");
  expect(await migrate("production")).toContain("already has tables");
  expect(await migrate("production", "--adopt")).toContain("Nothing to migrate");
  expect(await migrate("development")).toContain('belongs to "production"');
}, 60_000);
