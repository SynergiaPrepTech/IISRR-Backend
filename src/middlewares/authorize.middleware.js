import { ForbiddenError } from "../core/errors/ForbiddenError.js";
import {
  loadRoles,
  permissionsFor,
} from "../modules/identity/permissions/permission.resolver.js";
import { auditLogRepository } from "../modules/system/audit-logs/auditLog.repository.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { logger } from "../utils/logger.js";

const auditOnSuccess = (req, res, permission) => {
  const url = req.originalUrl.split("?")[0];
  res.on("finish", () => {
    if (res.statusCode >= 400) return;
    auditLogRepository
      .create({
        actorId: req.auth.userId,
        action: permission,
        targetId: res.locals.audit?.targetId,
        details: { method: req.method, url, ...res.locals.audit?.details },
        ip: req.ip,
      })
      .catch((error) =>
        logger.error("Audit log failed", { permission, error: error.message }),
      );
  });
};

/**
 * Use after `authenticate`. Checks the permission, then the record when
 * `isOwner` is given, and records allowed actions in the audit log.
 *
 * authorize(PERMISSIONS.MANUSCRIPT_REVIEW, {
 *   isOwner: (req) => isAssignedReviewer(req.auth.userId, req.params.id),
 *   managers: [ROLES.EDITOR_IN_CHIEF],
 * })
 *
 * `managers` lists the roles that may act on any record. They still need the
 * permission itself.
 */
export const authorize = (permission, { isOwner, managers = [] } = {}) => {
  // Catches a misspelled PERMISSIONS key at startup instead of on a request.
  if (!permission) throw new Error("authorize() needs a permission");

  return asyncHandler(async (req, res, next) => {
    const roles = await loadRoles(req.auth.userId);
    if (!permissionsFor(roles).includes(permission)) throw new ForbiddenError();

    if (isOwner) {
      const isManager = roles.some((role) => managers.includes(role));
      if (!isManager && !(await isOwner(req))) throw new ForbiddenError();
    }

    req.auth.roles = roles;
    auditOnSuccess(req, res, permission);
    next();
  });
};
