import { env } from "./env.config.js";

export const jwtConfig = {
  algorithm: "HS256",
  issuer: "iisrr-api",
  audience: "iisrr-web",
  access: { secret: env.JWT_ACCESS_SECRET, ttl: env.ACCESS_TOKEN_TTL },
  refresh: { secret: env.JWT_REFRESH_SECRET, ttl: env.REFRESH_TOKEN_TTL },
};
