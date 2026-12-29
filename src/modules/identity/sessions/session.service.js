import { randomUUID } from "node:crypto";
import { jwtConfig } from "../../../config/jwt.config.js";
import { securityConfig } from "../../../config/security.config.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { sessionRepository } from "./session.repository.js";

const nowInSeconds = () => Math.floor(Date.now() / 1000);

export const createSession = async (userId, { ip, userAgent }) => {
  const sessionId = randomUUID();
  const refreshId = randomUUID();
  const now = nowInSeconds();

  await sessionRepository.create(
    sessionId,
    {
      userId,
      refreshId,
      createdAt: now,
      lastUsedAt: now,
      ip: ip ?? "",
      userAgent: (userAgent ?? "").slice(0, 300),
    },
    { ttl: jwtConfig.refresh.ttl, maxAge: securityConfig.session.maxAge },
  );
  return { sessionId, refreshId };
};

export const rotateSession = async (sessionId, presentedId) => {
  const nextId = randomUUID();
  const result = await sessionRepository.rotate(sessionId, {
    presentedId,
    nextId,
    now: nowInSeconds(),
    ttl: jwtConfig.refresh.ttl,
    maxAge: securityConfig.session.maxAge,
    grace: securityConfig.session.reuseGrace,
  });
  return { result, refreshId: nextId };
};

export const isSessionActive = async (sessionId, userId) =>
  (await sessionRepository.findOwner(sessionId)) === userId;

export const listSessions = async (userId) => {
  const ids = await sessionRepository.findIdsByUser(userId);
  const sessions = await Promise.all(ids.map((id) => sessionRepository.find(id)));

  // Redis expires sessions by itself; drop their ids from the user's list too.
  const expired = ids.filter((_, index) => !sessions[index]);
  await Promise.all(expired.map((id) => sessionRepository.remove(userId, id)));

  return sessions.filter(Boolean).sort((a, b) => b.lastUsedAt - a.lastUsedAt);
};

export const revokeSession = async (userId, sessionId) => {
  if (!(await isSessionActive(sessionId, userId))) throw new NotFoundError("Session not found");
  await sessionRepository.remove(userId, sessionId);
};

export const revokeAllSessions = async (userId) => {
  const ids = await sessionRepository.findIdsByUser(userId);
  await Promise.all(ids.map((id) => sessionRepository.remove(userId, id)));
};
