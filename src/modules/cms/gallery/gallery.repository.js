import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { toGalleryPhoto } from "./gallery.model.js";

export const galleryRepository = {
  findById: async (id) =>
    toGalleryPhoto((await query("SELECT * FROM gallery_photos WHERE id = ?", [id]))[0]),

  // Newest first. Without a limit, all of them.
  findAll: async (limit) => {
    const sql = "SELECT * FROM gallery_photos ORDER BY position DESC";
    // MySQL 8 refuses JavaScript numbers for a prepared LIMIT.
    const rows = limit ? await query(`${sql} LIMIT ?`, [String(limit)]) : await query(sql);
    return rows.map(toGalleryPhoto);
  },

  create: async ({ photo, alt, caption, category }) => {
    const id = randomUUID();
    await query(
      "INSERT INTO gallery_photos (id, photo, alt, caption, category) VALUES (?, ?, ?, ?, ?)",
      [id, photo, alt, caption, category ?? null],
    );
    return id;
  },

  update: (id, { alt, caption, category }) =>
    query("UPDATE gallery_photos SET alt = ?, caption = ?, category = ? WHERE id = ?", [
      alt,
      caption,
      category,
      id,
    ]),

  remove: (id) => query("DELETE FROM gallery_photos WHERE id = ?", [id]),
};
