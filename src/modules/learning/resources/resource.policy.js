import { enrollmentRepository } from "../enrollments/enrollment.repository.js";

// The student role is not tied to a course, so the approved application is.
export const takesCourse = (userId, courseId) =>
  enrollmentRepository.hasApproved(userId, courseId);
