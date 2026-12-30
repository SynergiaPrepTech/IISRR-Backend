import { Router } from "express";
import { storageConfig } from "../../../config/storage.config.js";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { PHOTO_FILE_TYPES } from "../../../constants/supportedFiles.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { uploadFile } from "../../../middlewares/upload.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import * as controller from "./gallery.controller.js";
import {
  addPhotoSchema,
  photoFileSchema,
  photoIdSchema,
  updatePhotoSchema,
} from "./gallery.validation.js";

export const galleryRoutes = Router();

// Public
galleryRoutes.get("/", controller.list);
galleryRoutes.get("/photos/:file", validate(photoFileSchema), controller.file);

// Admin
galleryRoutes.use(authenticate, authorize(PERMISSIONS.GALLERY_MANAGE));
galleryRoutes.post(
  "/",
  uploadFile({
    field: "photo",
    maxBytes: storageConfig.galleryPhotos.maxBytes,
    types: PHOTO_FILE_TYPES,
  }),
  validate(addPhotoSchema),
  controller.create,
);
galleryRoutes.patch("/:photoId", validate(updatePhotoSchema), controller.update);
galleryRoutes.delete("/:photoId", validate(photoIdSchema), controller.remove);
