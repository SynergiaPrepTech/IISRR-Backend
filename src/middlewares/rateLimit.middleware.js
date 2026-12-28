import { HTTP_STATUS_CODE } from "../config/http.config.js";
import { redis } from "../config/redis.config.js";
import { CACHE_KEYS } from "../constants/cacheKeys.constants.js";
import { ERROR_CODES } from "../constants/errorCodes.constants.js";
import { APIERR } from "../core/errors/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const HIT = `
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return { hits, redis.call('TTL', KEYS[1]) }
`;

export const rateLimit = ({ name, max, window, keyOf = (req) => req.ip }) =>
  asyncHandler(async (req, res, next) => {
    const key = CACHE_KEYS.rateLimit(name, keyOf(req));
    const [hits, retryAfter] = await redis.eval(HIT, 1, key, window);
    if (hits > max) {
      res.set("Retry-After", String(retryAfter));
      const error = new APIERR(
        HTTP_STATUS_CODE["TOO MANY REQUEST"],
        "Too many attempts, please try again later",
        { retryAfter },
      );
      error.code = ERROR_CODES.RATE_LIMITED;
      throw error;
    }
    next();
  });
