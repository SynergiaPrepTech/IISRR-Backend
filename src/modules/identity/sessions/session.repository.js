import { redis } from "../../../config/redis.config.js";
import { CACHE_KEYS } from "../../../constants/cacheKeys.constants.js";

// Runs atomically in Redis, so a refresh token can only ever be spent once.
const ROTATE = `
local s = redis.call('HMGET', KEYS[1], 'refreshId', 'previousId', 'rotatedAt', 'createdAt')
if not s[1] then return 'missing' end
local now = tonumber(ARGV[3])
if s[1] == ARGV[1] then
  local left = tonumber(s[4]) + tonumber(ARGV[5]) - now
  if left <= 0 then
    redis.call('DEL', KEYS[1])
    return 'missing'
  end
  redis.call('HSET', KEYS[1], 'refreshId', ARGV[2], 'previousId', ARGV[1],
    'rotatedAt', now, 'lastUsedAt', now)
  redis.call('EXPIRE', KEYS[1], math.min(left, tonumber(ARGV[4])))
  return 'rotated'
end
if s[2] == ARGV[1] and now - tonumber(s[3]) <= tonumber(ARGV[6]) then
  return 'already_rotated'
end
redis.call('DEL', KEYS[1])
return 'reused'
`;

export const sessionRepository = {
  create: async (id, session, { ttl, maxAge }) => {
    const key = CACHE_KEYS.session(id);
    const userKey = CACHE_KEYS.userSessions(session.userId);
    const results = await redis
      .multi()
      .hset(key, session)
      .expire(key, Math.min(ttl, maxAge))
      .sadd(userKey, id)
      .expire(userKey, maxAge)
      .exec();
    const failed = results.find(([error]) => error);
    if (failed) throw failed[0];
  },

  find: async (id) => {
    const session = await redis.hgetall(CACHE_KEYS.session(id));
    return session.userId ? { id, ...session } : null;
  },

  findOwner: (id) => redis.hget(CACHE_KEYS.session(id), "userId"),

  rotate: (id, { presentedId, nextId, now, ttl, maxAge, grace }) =>
    redis.eval(ROTATE, 1, CACHE_KEYS.session(id), presentedId, nextId, now, ttl, maxAge, grace),

  remove: (userId, id) =>
    redis.multi().del(CACHE_KEYS.session(id)).srem(CACHE_KEYS.userSessions(userId), id).exec(),

  findIdsByUser: (userId) => redis.smembers(CACHE_KEYS.userSessions(userId)),
};
