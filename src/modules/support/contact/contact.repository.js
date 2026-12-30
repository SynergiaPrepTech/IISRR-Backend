import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { toContactMessage } from "./contact.model.js";

export const contactRepository = {
  findById: async (id) =>
    toContactMessage((await query("SELECT * FROM contact_messages WHERE id = ?", [id]))[0]),

  // Newest first.
  findPage: async ({ status, page, limit }) => {
    const where = status ? "WHERE status = ?" : "";
    const params = status ? [status] : [];
    const rows = await query(
      `SELECT * FROM contact_messages ${where} ORDER BY created_at DESC, id LIMIT ? OFFSET ?`,
      // MySQL 8 refuses JavaScript numbers for a prepared LIMIT.
      [...params, String(limit), String((page - 1) * limit)],
    );
    const [{ total }] = await query(
      `SELECT COUNT(*) AS total FROM contact_messages ${where}`,
      params,
    );
    return { items: rows.map(toContactMessage), total };
  },

  create: async ({ name, email, subject, message }) => {
    const id = randomUUID();
    await query(
      "INSERT INTO contact_messages (id, name, email, subject, message) VALUES (?, ?, ?, ?, ?)",
      [id, name, email, subject, message],
    );
    return id;
  },

  setStatus: (id, status) =>
    query("UPDATE contact_messages SET status = ? WHERE id = ?", [status, id]),

  remove: (id) => query("DELETE FROM contact_messages WHERE id = ?", [id]),
};
