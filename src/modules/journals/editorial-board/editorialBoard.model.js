// The table is defined in src/database/migrations/004_members.sql.
export const toEditorialBoardMember = (row) =>
  row && {
    id: row.id,
    name: row.name,
    group: row.group_name,
    role: row.role,
    positions: row.positions,
    biography: row.biography,
    photo: row.photo,
    links: row.links,
  };
