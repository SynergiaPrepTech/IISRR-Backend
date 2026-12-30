// The table is defined in src/database/migrations/012_instructors.sql.
export const toInstructor = (row) =>
  row && {
    id: row.id,
    name: row.name,
    designation: row.designation,
    institute: row.institute_id && { id: row.institute_id, name: row.institute_name },
    expertise: row.expertise,
    biography: row.biography,
    photo: row.photo,
    links: row.links,
  };
