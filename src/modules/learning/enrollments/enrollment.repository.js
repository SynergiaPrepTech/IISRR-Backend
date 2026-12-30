import { randomUUID } from "node:crypto";
import { query } from "../../../core/database/connection.js";
import { ConflictError } from "../../../core/errors/ConflictError.js";
import { ENROLLMENT_STATUS } from "./enrollment.constants.js";
import { toEnrollment } from "./enrollment.model.js";

const SELECT = `
  SELECT e.*, DATE_FORMAT(e.paid_on, '%Y-%m-%d') AS paid_on_text,
         u.full_name, u.email, c.title AS course_title
  FROM enrollments e
  JOIN users u ON u.id = e.user_id
  JOIN courses c ON c.id = e.course_id`;

export const enrollmentRepository = {
  findById: async (id) => toEnrollment((await query(`${SELECT} WHERE e.id = ?`, [id]))[0]),

  findByUser: async (userId) => {
    const rows = await query(`${SELECT} WHERE e.user_id = ? ORDER BY e.created_at DESC, e.id`, [
      userId,
    ]);
    return rows.map(toEnrollment);
  },

  // Oldest first, so the longest-waiting applications are handled first.
  findPage: async ({ status, page, limit }) => {
    const where = status ? "WHERE e.status = ?" : "";
    const params = status ? [status] : [];
    const rows = await query(
      `${SELECT} ${where} ORDER BY e.created_at, e.id LIMIT ? OFFSET ?`,
      // MySQL 8 refuses JavaScript numbers for a prepared LIMIT.
      [...params, String(limit), String((page - 1) * limit)],
    );
    const [{ total }] = await query(
      `SELECT COUNT(*) AS total FROM enrollments e ${where}`,
      params,
    );
    return { items: rows.map(toEnrollment), total };
  },

  hasOpen: async (userId, courseId) => {
    const rows = await query(
      "SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ? AND is_open = 1",
      [userId, courseId],
    );
    return rows.length > 0;
  },

  hasApproved: async (userId, courseId) => {
    const rows = await query(
      "SELECT 1 FROM enrollments WHERE user_id = ? AND course_id = ? AND status = ?",
      [userId, courseId, ENROLLMENT_STATUS.APPROVED],
    );
    return rows.length > 0;
  },

  create: async (enrollment) => {
    const id = randomUUID();
    try {
      await query(
        `INSERT INTO enrollments (id, user_id, course_id, course_fee, amount_paid,
           payment_method, transaction_reference, paid_on, receipt_file)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          enrollment.userId,
          enrollment.courseId,
          enrollment.courseFee,
          enrollment.amountPaid,
          enrollment.paymentMethod,
          enrollment.transactionReference,
          enrollment.paidOn,
          enrollment.receiptFile,
        ],
      );
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY")
        throw new ConflictError("You have already applied for this course");
      throw error;
    }
    return id;
  },

  // Returns false when the application was already decided.
  decide: async (id, { status, reason, decidedBy }, connection) => {
    const result = await query(
      `UPDATE enrollments
       SET status = ?, rejection_reason = ?, decided_by = ?, decided_at = NOW(3)
       WHERE id = ? AND status = ?`,
      [status, reason, decidedBy, id, ENROLLMENT_STATUS.PENDING],
      connection,
    );
    return result.affectedRows > 0;
  },
};
