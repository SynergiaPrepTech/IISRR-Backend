import { query } from "../../../core/database/connection.js";
import { toRoleAssignment } from "./roleAssignment.model.js";

export const roleAssignmentRepository = {
  findRoles: async (userId) => {
    const rows = await query("SELECT role FROM role_assignments WHERE user_id = ? ORDER BY role", [
      userId,
    ]);
    return rows.map((row) => row.role);
  },

  // Assigning a role the user already has is a no-op.
  add: (userId, role, assignedBy, connection) =>
    query(
      `INSERT INTO role_assignments (user_id, role, assigned_by) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE role = role`,
      [userId, role, assignedBy],
      connection,
    ),

  remove: async (userId, role) => {
    const result = await query("DELETE FROM role_assignments WHERE user_id = ? AND role = ?", [
      userId,
      role,
    ]);
    return result.affectedRows > 0;
  },

  // Who holds any of `roles`, by name.
  findPage: async ({ roles, search, page, limit }) => {
    const text = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
    const from = `
      FROM role_assignments r
      JOIN users u ON u.id = r.user_id
      WHERE r.role IN (${roles.map(() => "?").join(", ")})
        AND (u.full_name LIKE ? OR u.email LIKE ?)`;
    const params = [...roles, text, text];
    const rows = await query(
      `SELECT r.role, r.created_at, u.id, u.full_name, u.email ${from}
       ORDER BY u.full_name, u.email, r.role LIMIT ? OFFSET ?`,
      // MySQL 8 refuses JavaScript numbers for a prepared LIMIT.
      [...params, String(limit), String((page - 1) * limit)],
    );
    const [{ total }] = await query(`SELECT COUNT(*) AS total ${from}`, params);
    return { items: rows.map(toRoleAssignment), total };
  },
};
