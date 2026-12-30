// The table is defined in src/database/migrations/011_institutes.sql.
export const toInstitute = (row) =>
  row && {
    id: row.id,
    name: row.name,
    location: row.location,
    website: row.website,
    description: row.description,
    logo: row.logo,
  };
