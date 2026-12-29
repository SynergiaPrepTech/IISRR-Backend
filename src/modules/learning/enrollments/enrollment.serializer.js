// What the applicant sees about their own application.
export const serializeEnrollment = (enrollment) => ({
  id: enrollment.id,
  status: enrollment.status,
  course: enrollment.course,
  payment: {
    courseFee: enrollment.courseFee,
    amountPaid: enrollment.amountPaid,
    method: enrollment.paymentMethod,
    transactionReference: enrollment.transactionReference,
    paidOn: enrollment.paidOn,
    receiptUrl: `/api/v1/enrollments/${enrollment.id}/receipt`,
  },
  rejectionReason: enrollment.rejectionReason,
  decidedAt: enrollment.decidedAt,
  createdAt: enrollment.createdAt,
});

export const serializeEnrollmentForAdmin = (enrollment) => ({
  ...serializeEnrollment(enrollment),
  user: enrollment.user,
  decidedBy: enrollment.decidedBy,
});
