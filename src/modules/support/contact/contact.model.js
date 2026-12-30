// The table is defined in src/database/migrations/010_contact_messages.sql.
export const toContactMessage = (row) =>
  row && {
    id: row.id,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
  };
