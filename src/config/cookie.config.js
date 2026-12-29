import { env } from "./env.config.js";

export const REFRESH_COOKIE = "iisrr_refresh";

export const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/v1/auth",
};
