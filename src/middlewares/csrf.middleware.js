import { env } from "../config/env.config.js";
import { ForbiddenError } from "../core/errors/ForbiddenError.js";

// For routes that rely on the refresh cookie. Browsers always send Origin on
// cross-site POST requests; clients without one carry no ambient cookies.
export const checkOrigin = (req, res, next) => {
  const origin = req.get("origin");
  if (origin && !env.CLIENT_ORIGINS.includes(origin)) {
    throw new ForbiddenError("Origin is not allowed");
  }
  next();
};
