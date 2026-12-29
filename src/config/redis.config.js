import { Redis } from "ioredis";
import { env } from "./env.config.js";
import { logger } from "../utils/logger.js";

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  // While Redis is down, fail at once. Queued commands would keep users waiting
  // and could still run after the request had already been answered.
  enableOfflineQueue: false,
  autoResendUnfulfilledCommands: false,
  maxRetriesPerRequest: 0,
  commandTimeout: 2000,
});

redis.on("error", (error) =>
  logger.error("Redis error", { error: error.message }),
);

const UNAVAILABLE_MESSAGES = [
  "Stream isn't writeable and enableOfflineQueue options is false",
  "Connection is closed.",
  "Command timed out",
];

// Connection problems only: an error reply from a working Redis is a bug.
export const isRedisUnavailable = (error) =>
  error?.name === "MaxRetriesPerRequestError" ||
  UNAVAILABLE_MESSAGES.includes(error?.message);
