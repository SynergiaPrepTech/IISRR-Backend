import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { storageConfig } from "../../../config/storage.config.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { ValidationError } from "../../../core/errors/ValidationError.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeEnrollment, serializeEnrollmentForAdmin } from "./enrollment.serializer.js";
import {
  applyForCourse,
  decideEnrollment,
  getEnrollment,
  listEnrollments,
  listOwnEnrollments,
} from "./enrollment.service.js";
import { listQuerySchema } from "./enrollment.validation.js";

export const apply = asyncHandler(async (req, res) => {
  const enrollment = await applyForCourse(req.auth.userId, req.body, req.file);
  res.locals.audit = {
    targetId: enrollment.id,
    details: { courseId: enrollment.course.id },
  };
  return APIRES(
    res,
    HTTP_STATUS_CODE.CREATED,
    serializeEnrollment(enrollment),
    "Application submitted",
  );
});

export const listOwn = asyncHandler(async (req, res) => {
  const enrollments = await listOwnEnrollments(req.auth.userId);
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, enrollments.map(serializeEnrollment));
});

export const list = asyncHandler(async (req, res) => {
  // Express 5 makes req.query read-only, so validate() cannot replace it.
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    throw new ValidationError(
      "Invalid input",
      query.error.issues.map(({ path, message }) => ({ field: path.join("."), message })),
    );
  }

  const { items, total } = await listEnrollments(query.data);
  const { page, limit } = query.data;
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, {
    items: items.map(serializeEnrollmentForAdmin),
    page,
    limit,
    total,
  });
});

export const show = asyncHandler(async (req, res) => {
  const enrollment = await getEnrollment(req.params.enrollmentId);
  res.locals.audit = { targetId: enrollment.id };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeEnrollmentForAdmin(enrollment));
});

export const receipt = asyncHandler(async (req, res, next) => {
  const { id, receiptFile } = await getEnrollment(req.params.enrollmentId);
  res.locals.audit = { targetId: id };
  res.set("Cache-Control", "private, no-store");
  res.sendFile(receiptFile, { root: storageConfig.receipts.directory }, (error) => {
    if (!error || res.headersSent) return;
    next(error.code === "ENOENT" ? new NotFoundError("Receipt file not found") : error);
  });
});

export const decide = asyncHandler(async (req, res) => {
  const enrollment = await decideEnrollment(req.auth, req.params.enrollmentId, req.body);
  res.locals.audit = {
    targetId: enrollment.id,
    details: { status: enrollment.status, userId: enrollment.user.id },
  };
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    serializeEnrollmentForAdmin(enrollment),
    `Application ${enrollment.status}`,
  );
});
