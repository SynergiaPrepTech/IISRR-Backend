// The table is defined in src/database/migrations/002_enrollments.sql,
// 003_course_details.sql and 013_course_content.sql.
export const toCourse = (row) =>
  row && {
    id: row.id,
    title: row.title,
    fee: Number(row.fee),
    status: row.status,
    summary: row.summary,
    description: row.description,
    instructor: row.instructor,
    level: row.level,
    mode: row.mode,
    duration: row.duration,
    // The driver reads a DATE as midnight UTC.
    startDate: row.start_date?.toISOString().slice(0, 10) ?? null,
    eligibility: row.eligibility,
    institute: row.institute_id && {
      id: row.institute_id,
      name: row.institute_name,
      logo: row.institute_logo,
    },
    keyKnowledge: row.key_knowledge ?? [],
    importantNotes: row.important_notes ?? [],
    additionalDetails: row.additional_details ?? [],
    banner: row.banner,
    thumbnail: row.thumbnail,
    createdAt: row.created_at,
  };
