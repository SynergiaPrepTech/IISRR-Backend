// The table is defined in src/database/migrations/001_identity.sql.
export const toRoleAssignment = (row) => ({
  user: { id: row.id, fullName: row.full_name, email: row.email },
  role: row.role,
  assignedAt: row.created_at,
});
