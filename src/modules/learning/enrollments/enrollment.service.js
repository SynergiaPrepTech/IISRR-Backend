import { storageConfig } from "../../../config/storage.config.js";
import { ROLES } from "../../../constants/roles.constants.js";
import { withTransaction } from "../../../core/database/transaction.js";
import { ConflictError } from "../../../core/errors/ConflictError.js";
import { ForbiddenError } from "../../../core/errors/ForbiddenError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { localStorage } from "../../../integrations/storage/local.provider.js";
import { clearRoleCache } from "../../identity/permissions/permission.resolver.js";
import { roleAssignmentRepository } from "../../identity/role-assignments/roleAssignment.repository.js";
import { COURSE_STATUS } from "../courses/course.constants.js";
import { courseRepository } from "../courses/course.repository.js";
import { ENROLLMENT_STATUS } from "./enrollment.constants.js";
import { enrollmentRepository } from "./enrollment.repository.js";

const { directory } = storageConfig.receipts;

export const getEnrollment = async (id) => {
  const enrollment = await enrollmentRepository.findById(id);
  if (!enrollment) throw new NotFoundError("Application not found");
  return enrollment;
};

export const applyForCourse = async (userId, details, receipt) => {
  const course = await courseRepository.findById(details.courseId);
  if (course?.status !== COURSE_STATUS.PUBLISHED) throw new NotFoundError("Course not found");
  if (await enrollmentRepository.hasOpen(userId, course.id)) {
    throw new ConflictError("You have already applied for this course");
  }

  const receiptFile = await localStorage.save(directory, receipt);
  let id;
  try {
    id = await enrollmentRepository.create({
      ...details,
      userId,
      courseFee: course.fee,
      receiptFile,
    });
  } catch (error) {
    await localStorage.remove(directory, receiptFile);
    throw error;
  }
  return getEnrollment(id);
};

export const listOwnEnrollments = (userId) => enrollmentRepository.findByUser(userId);

export const listEnrollments = (filter) => enrollmentRepository.findPage(filter);

export const isApplicant = async (userId, id) =>
  (await enrollmentRepository.findById(id))?.user.id === userId;

export const decideEnrollment = async (actor, id, { status, reason = null }) => {
  const enrollment = await getEnrollment(id);
  if (enrollment.user.id === actor.userId) {
    throw new ForbiddenError("You cannot decide your own application");
  }

  // The decision and the access it gives are saved together or not at all.
  await withTransaction(async (connection) => {
    const decision = { status, reason, decidedBy: actor.userId };
    if (!(await enrollmentRepository.decide(id, decision, connection))) {
      throw new ConflictError("This application has already been decided");
    }
    if (status === ENROLLMENT_STATUS.APPROVED) {
      await roleAssignmentRepository.add(
        enrollment.user.id,
        ROLES.STUDENT,
        actor.userId,
        connection,
      );
    }
  });

  if (status === ENROLLMENT_STATUS.APPROVED) await clearRoleCache(enrollment.user.id);
  return getEnrollment(id);
};
