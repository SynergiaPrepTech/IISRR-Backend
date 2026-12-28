import { query } from "../../../core/database/connection.js";

export const auditLogRepository = {
  create: ({ actorId, action, targetId = null, details = null, ip = null }) =>
    query(
      "INSERT INTO audit_logs (actor_id, action, target_id, details, ip) VALUES (?, ?, ?, ?, ?)",
      [actorId, action, targetId, details && JSON.stringify(details), ip],
    ),
};
