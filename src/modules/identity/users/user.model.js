// Users live in MySQL. The table is defined in
// src/database/migrations/001_identity.sql.
export const toUser = (row) =>
  row && {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    passwordHash: row.password_hash,
    status: row.status,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
  };
