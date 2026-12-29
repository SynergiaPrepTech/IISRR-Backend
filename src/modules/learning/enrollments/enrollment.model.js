// The table is defined in src/database/migrations/002_enrollments.sql.
export const toEnrollment = (row) =>
  row && {
    id: row.id,
    status: row.status,
    user: { id: row.user_id, fullName: row.full_name, email: row.email },
    course: { id: row.course_id, title: row.course_title },
    courseFee: Number(row.course_fee),
    amountPaid: Number(row.amount_paid),
    paymentMethod: row.payment_method,
    transactionReference: row.transaction_reference,
    paidOn: row.paid_on_text,
    receiptFile: row.receipt_file,
    rejectionReason: row.rejection_reason,
    decidedBy: row.decided_by,
    decidedAt: row.decided_at,
    createdAt: row.created_at,
  };
