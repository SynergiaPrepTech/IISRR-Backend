const toDate = (seconds) => new Date(Number(seconds) * 1000).toISOString();

export const serializeSession = (session, currentSessionId) => ({
  id: session.id,
  ip: session.ip,
  userAgent: session.userAgent,
  createdAt: toDate(session.createdAt),
  lastUsedAt: toDate(session.lastUsedAt),
  current: session.id === currentSessionId,
});
