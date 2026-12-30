import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { toInstitute } from "./partner.model.js";

export const partnerRepository = {
  findById: async (id) =>
    toInstitute((await query("SELECT * FROM institutes WHERE id = ?", [id]))[0]),

  findAll: async () =>
    (await query("SELECT * FROM institutes ORDER BY name, id")).map(toInstitute),

  create: async ({ name, location, website, description }) => {
    const id = randomUUID();
    await query(
      `INSERT INTO institutes (id, name, location, website, description)
       VALUES (?, ?, ?, ?, ?)`,
      [id, name, location, website, description],
    );
    return id;
  },

  update: (id, { name, location, website, description }) =>
    query(
      `UPDATE institutes SET name = ?, location = ?, website = ?, description = ?
       WHERE id = ?`,
      [name, location, website, description, id],
    ),

  // False when the institute no longer exists.
  setLogo: async (id, logo) =>
    (await query("UPDATE institutes SET logo = ? WHERE id = ?", [logo, id])).affectedRows > 0,

  remove: (id) => query("DELETE FROM institutes WHERE id = ?", [id]),
};
