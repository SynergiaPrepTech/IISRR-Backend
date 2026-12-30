import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { toInstructor } from "./instructor.model.js";

const SELECT = `SELECT instructors.*, institutes.name AS institute_name
  FROM instructors LEFT JOIN institutes ON institutes.id = instructors.institute_id`;

const valuesOf = ({ name, designation, instituteId, expertise, biography, links }) => [
  name,
  designation,
  instituteId,
  JSON.stringify(expertise),
  biography,
  JSON.stringify(links),
];

export const instructorRepository = {
  findById: async (id) =>
    toInstructor((await query(`${SELECT} WHERE instructors.id = ?`, [id]))[0]),

  findAll: async () =>
    (await query(`${SELECT} ORDER BY instructors.name, instructors.id`)).map(toInstructor),

  create: async (instructor) => {
    const id = randomUUID();
    await query(
      `INSERT INTO instructors
         (id, name, designation, institute_id, expertise, biography, links)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, ...valuesOf(instructor)],
    );
    return id;
  },

  update: (id, instructor) =>
    query(
      `UPDATE instructors
       SET name = ?, designation = ?, institute_id = ?, expertise = ?, biography = ?, links = ?
       WHERE id = ?`,
      [...valuesOf(instructor), id],
    ),

  // False when the instructor no longer exists.
  setPhoto: async (id, photo) =>
    (await query("UPDATE instructors SET photo = ? WHERE id = ?", [photo, id]))
      .affectedRows > 0,

  remove: (id) => query("DELETE FROM instructors WHERE id = ?", [id]),
};
