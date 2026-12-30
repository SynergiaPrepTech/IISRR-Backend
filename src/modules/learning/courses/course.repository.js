import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { COURSE_STATUS } from "./course.constants.js";
import { toCourse } from "./course.model.js";

const SELECT = `SELECT courses.*, institutes.name AS institute_name, institutes.logo AS institute_logo
  FROM courses LEFT JOIN institutes ON institutes.id = courses.institute_id`;

const contentOf = ({
  instituteId,
  keyKnowledge,
  importantNotes,
  additionalDetails,
}) => [
  instituteId,
  JSON.stringify(keyKnowledge),
  JSON.stringify(importantNotes),
  JSON.stringify(additionalDetails),
];

// Adds the instructors to each course, in the order chosen for it.
const withInstructors = async (courses) => {
  if (courses.length === 0) return courses;
  const rows = await query(
    `SELECT course_instructors.course_id, instructors.id, instructors.name,
       instructors.designation, instructors.photo
     FROM course_instructors
     JOIN instructors ON instructors.id = course_instructors.instructor_id
     WHERE course_instructors.course_id IN (${courses.map(() => "?").join(", ")})
     ORDER BY course_instructors.sort_order`,
    courses.map(({ id }) => id),
  );
  const byCourse = Map.groupBy(rows, (row) => row.course_id);
  return courses.map((course) => ({
    ...course,
    instructors: (byCourse.get(course.id) ?? []).map(
      ({ id, name, designation, photo }) => ({
        id,
        name,
        designation,
        photo,
      }),
    ),
  }));
};

export const courseRepository = {
  findById: async (id) =>
    (
      await withInstructors(
        (await query(`${SELECT} WHERE courses.id = ?`, [id])).map(toCourse),
      )
    )[0],

  findPublished: async () => {
    const rows = await query(
      `${SELECT} WHERE courses.status = ? ORDER BY courses.title, courses.id`,
      [COURSE_STATUS.PUBLISHED],
    );
    return rows.map(toCourse);
  },

  // Newest first, drafts included.
  findAll: async () =>
    withInstructors(
      (
        await query(`${SELECT} ORDER BY courses.created_at DESC, courses.id`)
      ).map(toCourse),
    ),

  create: async (course, connection) => {
    const id = randomUUID();
    await query(
      `INSERT INTO courses (id, title, summary, description, instructor, level, mode,
         duration, start_date, eligibility, fee, status, institute_id, key_knowledge,
         important_notes, additional_details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        ...contentOf(course),
      ],
      connection,
    );
    return id;
  },

  // The status is changed separately, by people who may publish.
  update: (id, course, connection) =>
    query(
      `UPDATE courses
       SET title = ?, summary = ?, description = ?, instructor = ?, level = ?, mode = ?,
         duration = ?, start_date = ?, eligibility = ?, fee = ?, institute_id = ?,
         key_knowledge = ?, important_notes = ?, additional_details = ?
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
        ...contentOf(course),
        id,
      ],
      connection,
    ),

  setInstructors: async (id, instructorIds, connection) => {
    await query(
      "DELETE FROM course_instructors WHERE course_id = ?",
      [id],
      connection,
    );
    for (const [index, instructorId] of instructorIds.entries()) {
      await query(
        "INSERT INTO course_instructors (course_id, instructor_id, sort_order) VALUES (?, ?, ?)",
        [id, instructorId, index + 1],
        connection,
      );
    }
  },

  // `image` is one of COURSE_IMAGES. False when the course no longer exists.
  setImage: async (id, image, name) =>
    (await query(`UPDATE courses SET ${image} = ? WHERE id = ?`, [name, id]))
      .affectedRows > 0,

  remove: (id) => query("DELETE FROM courses WHERE id = ?", [id]),

  setStatus: (id, status) =>
    query("UPDATE courses SET status = ? WHERE id = ?", [status, id]),
};
