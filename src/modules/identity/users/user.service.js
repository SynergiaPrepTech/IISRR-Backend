import { ForbiddenError } from "../../../core/errors/ForbiddenError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { revokeAllSessions } from "../sessions/session.service.js";
import { USER_STATUS } from "./user.constants.js";
import { userRepository } from "./user.repository.js";

export const setUserStatus = async (actor, userId, status) => {
  if (actor.userId === userId) throw new ForbiddenError("You cannot change your own status");

  const user = await userRepository.findById(userId);
  if (!user) throw new NotFoundError("User not found");

  await userRepository.setStatus(userId, status);
  if (status === USER_STATUS.SUSPENDED) await revokeAllSessions(userId);
  return { ...user, status };
};
