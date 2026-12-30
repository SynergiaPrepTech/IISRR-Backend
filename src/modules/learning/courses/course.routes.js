import { Router } from "express";
import { storageConfig } from "../../../config/storage.config.js";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { PHOTO_FILE_TYPES } from "../../../constants/supportedFiles.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { uploadFile } from "../../../middlewares/upload.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import { photoFileSchema, sendPhoto } from "../../../utils/photoFiles.js";
import { COURSE_IMAGES, COURSE_STATUS } from "./course.constants.js";
import {
  create,
  get,
  list,
  listForAdmin,
  remove,
  removeImage,
  setImage,
  setStatus,
  update,
} from "./course.controller.js";
import {
  courseIdSchema,
  courseStatusSchema,
  createCourseSchema,
  updateCourseSchema,
} from "./course.validation.js";

const { directory, maxBytes } = storageConfig.coursePhotos;
const mayPublish = authorize(PERMISSIONS.COURSE_PUBLISH);

export const courseRoutes = Router();

// Public: visitors choose a course before they sign in.
courseRoutes
  .get("/", list)
  .get("/photos/:file", validate(photoFileSchema), sendPhoto(directory))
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
  )

  // After "/manage", which is not the id of a course.
  .get("/:courseId", validate(courseIdSchema), get);

for (const image of COURSE_IMAGES) {
  courseRoutes
    .put(
      `/:courseId/${image}`,
      authenticate,
      authorize(PERMISSIONS.COURSE_CREATE),
      validate(courseIdSchema),
      uploadFile({ field: image, maxBytes, types: PHOTO_FILE_TYPES }),
      setImage(image),
    )
    .delete(
      `/:courseId/${image}`,
      authenticate,
      authorize(PERMISSIONS.COURSE_CREATE),
      validate(courseIdSchema),
      removeImage(image),
    );
}
