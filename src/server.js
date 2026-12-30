import { app } from "./app.js";
import { env } from "./config/env.config.js";
import { redis } from "./config/redis.config.js";
import { pool } from "./core/database/connection.js";
import { assertDatabaseEnvironment } from "./core/database/environment.js";
import { logger } from "./utils/logger.js";

await redis.connect();
await assertDatabaseEnvironment();

const server = app.listen(env.PORT, (error) => {
  if (error) throw error;
  logger.info("Server started", { port: env.PORT });
});

const shutdown = () => {
  server.close(async () => {
    await Promise.allSettled([pool.end(), redis.quit()]);
    process.exit(0);
  });
};
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
