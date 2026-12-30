import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { toNote } from "./resource.model.js";

export const resourceRepository = {
  // In the order they were added.
  findByCourse: async (courseId) => {
    const rows = await query(
      "SELECT * FROM course_notes WHERE course_id = ? ORDER BY created_at, id",
      [courseId],
    );
    return rows.map(toNote);
  },

  // The course is part of the question, so a note is never read through another course.
  findOne: async (courseId, id) =>
    toNote(
      (await query("SELECT * FROM course_notes WHERE id = ? AND course_id = ?", [id, courseId]))[0],
    ),

  create: async ({ courseId, title, file, size }) => {
    const id = randomUUID();
    await query(
      "INSERT INTO course_notes (id, course_id, title, file, size) VALUES (?, ?, ?, ?, ?)",
      [id, courseId, title, file, size],
    );
    return id;
  },

  remove: (id) => query("DELETE FROM course_notes WHERE id = ?", [id]),
};
