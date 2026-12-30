// The table is defined in src/database/migrations/006_gallery.sql.
export const toGalleryPhoto = (row) =>
  row && {
    id: row.id,
    photo: row.photo,
    alt: row.alt,
    caption: row.caption,
    category: row.category,
    createdAt: row.created_at,
  };
