import { env } from "./env.config.js";

export const securityConfig = {
  bcryptRounds: 12,
  otp: {
    secret: env.OTP_SECRET,
    ttl: env.OTP_TTL,
    maxAttempts: 5,
    resendCooldown: 60,
    maxPerHour: 5,
  },
  session: {
    maxAge: env.SESSION_MAX_AGE,
    // Two tabs may refresh with the same token at the same moment. Within this
    // window the late one is refused, but is not treated as token theft.
    reuseGrace: 10,
  },
  roleCacheTtl: 60,
};
