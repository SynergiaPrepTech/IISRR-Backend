import { Router } from "express";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import { COURSE_STATUS } from "./course.constants.js";
import {
  create,
  list,
  listForAdmin,
  remove,
  setStatus,
  update,
} from "./course.controller.js";
import {
  courseIdSchema,
  courseStatusSchema,
  createCourseSchema,
  updateCourseSchema,
} from "./course.validation.js";

const mayPublish = authorize(PERMISSIONS.COURSE_PUBLISH);

export const courseRoutes = Router();

// Public: visitors choose a course before they sign in.
courseRoutes
  .get("/", list)
  // Course admin
  .get(
    "/manage",
    authenticate,
    authorize(PERMISSIONS.COURSE_CREATE),
    listForAdmin,
  )
  .post(
    "/",
    authenticate,
    authorize(PERMISSIONS.COURSE_CREATE),
    validate(createCourseSchema),
    // Adding a course that is public at once also needs the right to publish.
    (req, res, next) =>
      req.body.status === COURSE_STATUS.PUBLISHED
        ? mayPublish(req, res, next)
        : next(),
    create,
  )
  .put(
    "/:courseId",
    authenticate,
    authorize(PERMISSIONS.COURSE_CREATE),
    validate(updateCourseSchema),
    update,
  )
  .delete(
    "/:courseId",
    authenticate,
    authorize(PERMISSIONS.COURSE_CREATE),
    validate(courseIdSchema),
    remove,
  )
  .patch(
    "/:courseId/status",
    authenticate,
    mayPublish,
    validate(courseStatusSchema),
    setStatus,
  );
