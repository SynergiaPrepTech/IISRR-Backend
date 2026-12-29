export const CACHE_KEYS = {
  session: (sessionId) => `session:${sessionId}`,
  userSessions: (userId) => `user-sessions:${userId}`,
  userRoles: (userId) => `user-roles:${userId}`,
  otp: (challengeId) => `otp:${challengeId}`,
  otpCooldown: (purpose, emailHash) => `otp-cooldown:${purpose}:${emailHash}`,
  otpHourly: (purpose, emailHash) => `otp-hourly:${purpose}:${emailHash}`,
  rateLimit: (name, id) => `rate-limit:${name}:${id}`,
};
