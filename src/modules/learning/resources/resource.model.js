export const toNote = (row) =>
  row && {
    id: row.id,
    courseId: row.course_id,
    title: row.title,
    file: row.file,
    size: row.size,
    createdAt: row.created_at,
  };
