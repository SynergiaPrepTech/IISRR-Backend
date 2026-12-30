import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { toHeroSlide } from "./banner.model.js";

const FIELDS = {
  alt: "alt",
  title: "title",
  description: "description",
  buttonLabel: "button_label",
  buttonLink: "button_link",
  focus: "focus",
  mobileFocus: "mobile_focus",
  mobileWide: "mobile_wide",
};

export const bannerRepository = {
  findById: async (id) =>
    toHeroSlide((await query("SELECT * FROM hero_slides WHERE id = ?", [id]))[0]),

  findAll: async () =>
    (await query("SELECT * FROM hero_slides ORDER BY sort_order, id")).map(toHeroSlide),

  // Locks the rows, so that two admins cannot reorder or delete at the same time.
  findIdsForUpdate: async (connection) =>
    (await query("SELECT id FROM hero_slides FOR UPDATE", [], connection)).map(({ id }) => id),

  // A new slide goes last. Fields left out get the default of the table.
  create: async ({ photo, ...details }) => {
    const id = randomUUID();
    const names = Object.keys(FIELDS).filter((name) => details[name] !== undefined);
    const columns = names.map((name) => FIELDS[name]);
    await query(
      `INSERT INTO hero_slides (id, photo, ${columns.join(", ")}, sort_order)
       SELECT ?, ?, ${columns.map(() => "?").join(", ")}, COALESCE(MAX(sort_order), 0) + 1
       FROM hero_slides`,
      [id, photo, ...names.map((name) => details[name])],
    );
    return id;
  },

  update: (id, slide) =>
    query(
      `UPDATE hero_slides
       SET ${Object.values(FIELDS).map((column) => `${column} = ?`).join(", ")}
       WHERE id = ?`,
      [...Object.keys(FIELDS).map((name) => slide[name]), id],
    ),

  // False when the slide no longer exists.
  setPhoto: async (id, photo) =>
    (await query("UPDATE hero_slides SET photo = ? WHERE id = ?", [photo, id])).affectedRows > 0,

  setOrder: (id, order, connection) =>
    query("UPDATE hero_slides SET sort_order = ? WHERE id = ?", [order, id], connection),

  remove: (id, connection) => query("DELETE FROM hero_slides WHERE id = ?", [id], connection),
};
