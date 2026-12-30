import { Router } from "express";
import { storageConfig } from "../../../config/storage.config.js";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { PHOTO_FILE_TYPES } from "../../../constants/supportedFiles.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { uploadFile } from "../../../middlewares/upload.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import * as controller from "./banner.controller.js";
import {
  createSlideSchema,
  orderSchema,
  photoFileSchema,
  slideIdSchema,
  updateSlideSchema,
} from "./banner.validation.js";

export const bannerRoutes = Router();

const upload = uploadFile({
  field: "photo",
  maxBytes: storageConfig.heroPhotos.maxBytes,
  types: PHOTO_FILE_TYPES,
});

// Public
bannerRoutes.get("/", controller.list);
bannerRoutes.get("/photos/:file", validate(photoFileSchema), controller.photo);

// Admin
bannerRoutes.use(authenticate, authorize(PERMISSIONS.HERO_MANAGE));
bannerRoutes.post("/", upload, validate(createSlideSchema), controller.create);
bannerRoutes.put("/order", validate(orderSchema), controller.reorder);
bannerRoutes.patch("/:slideId", validate(updateSlideSchema), controller.update);
bannerRoutes.put("/:slideId/photo", validate(slideIdSchema), upload, controller.setPhoto);
bannerRoutes.delete("/:slideId", validate(slideIdSchema), controller.remove);
