import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { ConflictError } from "../../../core/errors/ConflictError.js";
import { toUser } from "./user.model.js";

export const userRepository = {
  findById: async (id) =>
    toUser((await query("SELECT * FROM users WHERE id = ?", [id]))[0]),

  findByEmail: async (email) =>
    toUser((await query("SELECT * FROM users WHERE email = ?", [email]))[0]),

  create: async ({ fullName, email, passwordHash }) => {
    const id = randomUUID();
    try {
      await query(
        "INSERT INTO users (id, full_name, email, password_hash) VALUES (?, ?, ?, ?)",
        [id, fullName, email, passwordHash],
      );
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY")
        throw new ConflictError("Email is already registered");
      throw error;
    }
    return userRepository.findById(id);
  },

  setStatus: (id, status) =>
    query("UPDATE users SET status = ? WHERE id = ?", [status, id]),

  touchLogin: (id) =>
    query("UPDATE users SET last_login_at = NOW(3) WHERE id = ?", [id]),
};
