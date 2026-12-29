// The table is defined in src/database/migrations/002_enrollments.sql.
export const toCourse = (row) =>
  row && {
    id: row.id,
    title: row.title,
    fee: Number(row.fee),
    status: row.status,
  };
