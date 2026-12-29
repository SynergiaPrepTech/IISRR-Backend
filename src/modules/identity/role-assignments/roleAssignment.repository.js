import { query } from "../../../core/database/connection.js";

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
};
