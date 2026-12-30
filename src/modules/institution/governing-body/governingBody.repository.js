import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { toGoverningBodyMember } from "./governingBody.model.js";

export const governingBodyRepository = {
  findById: async (id) =>
    toGoverningBodyMember(
      (await query("SELECT * FROM governing_body_members WHERE id = ?", [id]))[0],
    ),

  findAll: async () =>
    (await query("SELECT * FROM governing_body_members ORDER BY sort_order, id")).map(
      toGoverningBodyMember,
    ),

  // Locks the rows, so that two admins cannot reorder at the same time.
  findIdsForUpdate: async (connection) =>
    (await query("SELECT id FROM governing_body_members FOR UPDATE", [], connection)).map(
      ({ id }) => id,
    ),

  // A new member goes last.
  create: async ({ name, group, role, positions, biography, links }) => {
    const id = randomUUID();
    await query(
      `INSERT INTO governing_body_members
         (id, name, group_name, role, positions, biography, links, sort_order)
       SELECT ?, ?, ?, ?, ?, ?, ?, COALESCE(MAX(sort_order), 0) + 1
       FROM governing_body_members`,
      [
        id,
        name,
        group,
        role ?? null,
        JSON.stringify(positions ?? []),
        biography ?? null,
        JSON.stringify(links ?? []),
      ],
    );
    return id;
  },

  update: (id, { name, group, role, positions, biography, links }) =>
    query(
      `UPDATE governing_body_members
       SET name = ?, group_name = ?, role = ?, positions = ?, biography = ?, links = ?
       WHERE id = ?`,
      [name, group, role, JSON.stringify(positions), biography, JSON.stringify(links), id],
    ),

  // False when the member no longer exists.
  setPhoto: async (id, photo) =>
    (await query("UPDATE governing_body_members SET photo = ? WHERE id = ?", [photo, id]))
      .affectedRows > 0,

  setOrder: (id, order, connection) =>
    query(
      "UPDATE governing_body_members SET sort_order = ? WHERE id = ?",
      [order, id],
      connection,
    ),

  remove: (id) => query("DELETE FROM governing_body_members WHERE id = ?", [id]),
};
