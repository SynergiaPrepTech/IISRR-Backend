import { env } from "./env.config.js";

const isLocal = ["127.0.0.1", "localhost", "::1"].includes(env.MYSQL_HOST);

export const databaseConfig = {
  host: env.MYSQL_HOST,
  port: env.MYSQL_PORT,
  user: env.MYSQL_USER,
  password: env.MYSQL_PASSWORD,
  database: env.MYSQL_DATABASE,
  timezone: "Z",
  ...(env.MYSQL_SSL && { ssl: { rejectUnauthorized: true } }),
  // MySQL 8 needs this to sign in without TLS. Safe on this machine only;
  // use MYSQL_SSL=true for a remote server.
  allowPublicKeyRetrieval: isLocal,
  connectionLimit: 10,
};
