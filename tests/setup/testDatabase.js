import { redis } from "../../src/config/redis.config.js";
import { pool } from "../../src/core/database/connection.js";

// Uses only the dedicated test databases set in vitest.config.js.
export const resetDatabases = async () => {
  if (redis.status === "wait") await redis.connect();
  await pool.query("DELETE FROM audit_logs");
  await pool.query("DELETE FROM users");
  await redis.flushdb();
};

export const closeDatabases = () => Promise.all([pool.end(), redis.quit()]);
