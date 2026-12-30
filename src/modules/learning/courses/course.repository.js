import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { COURSE_STATUS } from "./course.constants.js";
import { toCourse } from "./course.model.js";

export const courseRepository = {
  findById: async (id) =>
    toCourse((await query("SELECT * FROM courses WHERE id = ?", [id]))[0]),

  findPublished: async () => {
    const rows = await query("SELECT * FROM courses WHERE status = ? ORDER BY title, id", [
      COURSE_STATUS.PUBLISHED,
    ]);
    return rows.map(toCourse);
  },

  // Newest first, drafts included.
  findAll: async () =>
    (await query("SELECT * FROM courses ORDER BY created_at DESC, id")).map(toCourse),

  create: async (course) => {
    const id = randomUUID();
    await query(
      `INSERT INTO courses (id, title, summary, description, instructor, level, mode,
         duration, start_date, eligibility, fee, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        course.title,
        course.summary,
        course.description,
        course.instructor,
        course.level,
        course.mode,
        course.duration,
        course.startDate,
        course.eligibility,
        course.fee,
        course.status,
      ],
    );
    return id;
  },

  // The status is changed separately, by people who may publish.
  update: (id, course) =>
    query(
      `UPDATE courses
       SET title = ?, summary = ?, description = ?, instructor = ?, level = ?, mode = ?,
         duration = ?, start_date = ?, eligibility = ?, fee = ?
       WHERE id = ?`,
      [
        course.title,
        course.summary,
        course.description,
        course.instructor,
        course.level,
        course.mode,
        course.duration,
        course.startDate,
        course.eligibility,
        course.fee,
        id,
      ],
    ),

  remove: (id) => query("DELETE FROM courses WHERE id = ?", [id]),

  setStatus: (id, status) =>
    query("UPDATE courses SET status = ? WHERE id = ?", [status, id]),
};
