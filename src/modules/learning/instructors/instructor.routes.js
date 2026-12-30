import { Router } from "express";
import { storageConfig } from "../../../config/storage.config.js";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { PHOTO_FILE_TYPES } from "../../../constants/supportedFiles.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { uploadFile } from "../../../middlewares/upload.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import { photoFileSchema, sendPhoto } from "../../../utils/photoFiles.js";
import * as controller from "./instructor.controller.js";
import {
  createInstructorSchema,
  instructorIdSchema,
  updateInstructorSchema,
} from "./instructor.validation.js";

const { directory, maxBytes } = storageConfig.instructorPhotos;

export const instructorRoutes = Router();

// Public
instructorRoutes
  .get("/", controller.list)
  .get("/photos/:file", validate(photoFileSchema), sendPhoto(directory))
  .get("/:instructorId", validate(instructorIdSchema), controller.get)

  // Admin
  .use(authenticate, authorize(PERMISSIONS.INSTRUCTOR_MANAGE))
  .post("/", validate(createInstructorSchema), controller.create)
  .put("/:instructorId", validate(updateInstructorSchema), controller.update)
  .delete("/:instructorId", validate(instructorIdSchema), controller.remove)
  .put(
    "/:instructorId/photo",
    validate(instructorIdSchema),
    uploadFile({ field: "photo", maxBytes, types: PHOTO_FILE_TYPES }),
    controller.setPhoto,
  )
  .delete(
    "/:instructorId/photo",
    validate(instructorIdSchema),
    controller.removePhoto,
  );
