import { createHmac, randomUUID } from "node:crypto";
import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { redis } from "../../../config/redis.config.js";
import { securityConfig } from "../../../config/security.config.js";
import { CACHE_KEYS } from "../../../constants/cacheKeys.constants.js";
import { ERROR_CODES } from "../../../constants/errorCodes.constants.js";
import { APIERR } from "../../../core/errors/AppError.js";
import { UnauthorizedError } from "../../../core/errors/UnauthorizedError.js";
import { generateOTP } from "../../../utils/generateOTP.js";

const { secret, ttl, maxAttempts, resendCooldown, maxPerHour } = securityConfig.otp;

// Atomic: a correct code works once, and parallel guesses cannot pass the limit.
const CONSUME = `
local s = redis.call('HMGET', KEYS[1], 'hash', 'purpose', 'payload')
if not s[1] or s[2] ~= ARGV[2] then return false end
if s[1] == ARGV[1] then
  redis.call('DEL', KEYS[1])
  return s[3]
end
if redis.call('HINCRBY', KEYS[1], 'attempts', 1) >= tonumber(ARGV[3]) then
  redis.call('DEL', KEYS[1])
end
return false
`;

const LIMIT_SENDS = `
if redis.call('EXISTS', KEYS[1]) == 1 then return redis.call('TTL', KEYS[1]) end
if tonumber(redis.call('GET', KEYS[2]) or '0') >= tonumber(ARGV[2]) then
  return redis.call('TTL', KEYS[2])
end
redis.call('SET', KEYS[1], 1, 'EX', ARGV[1])
if redis.call('INCR', KEYS[2]) == 1 then redis.call('EXPIRE', KEYS[2], 3600) end
return 0
`;

const hmac = (value) => createHmac("sha256", secret).update(value).digest("hex");

// Applied to every email, registered or not, so the limit reveals nothing.
export const limitOtpSends = async (purpose, email) => {
  const id = hmac(email);
  const retryAfter = await redis.eval(
    LIMIT_SENDS,
    2,
    CACHE_KEYS.otpCooldown(purpose, id),
    CACHE_KEYS.otpHourly(purpose, id),
    resendCooldown,
    maxPerHour,
  );
  if (retryAfter > 0) {
    const error = new APIERR(
      HTTP_STATUS_CODE["TOO MANY REQUEST"],
      `Please wait ${retryAfter} seconds before asking for another code`,
      { retryAfter },
    );
    error.code = ERROR_CODES.RATE_LIMITED;
    throw error;
  }
};

export const createOtp = async (purpose, payload) => {
  const challengeId = randomUUID();
  const code = generateOTP();
  const key = CACHE_KEYS.otp(challengeId);

  const results = await redis
    .multi()
    .hset(key, {
      purpose,
      hash: hmac(`${challengeId}:${code}`),
      payload: JSON.stringify(payload),
      attempts: 0,
    })
    .expire(key, ttl)
    .exec();
  const failed = results.find(([error]) => error);
  if (failed) throw failed[0];
  return { challengeId, code };
};

export const consumeOtp = async (purpose, challengeId, code) => {
  const payload = await redis.eval(
    CONSUME,
    1,
    CACHE_KEYS.otp(challengeId),
    hmac(`${challengeId}:${code}`),
    purpose,
    maxAttempts,
  );
  if (!payload) {
    throw new UnauthorizedError("The code is wrong or has expired", ERROR_CODES.INVALID_OTP);
  }
  return JSON.parse(payload);
};
