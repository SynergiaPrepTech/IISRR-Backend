import { query } from "../../../core/database/connection.js";
import { toCourse } from "./course.model.js";

export const courseRepository = {
  findById: async (id) =>
    toCourse((await query("SELECT * FROM courses WHERE id = ?", [id]))[0]),
};
