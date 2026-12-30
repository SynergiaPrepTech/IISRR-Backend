import { Router } from "express";
import { storageConfig } from "../../../config/storage.config.js";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { PHOTO_FILE_TYPES } from "../../../constants/supportedFiles.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { uploadFile } from "../../../middlewares/upload.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import * as controller from "./governingBody.controller.js";
import {
  createMemberSchema,
  memberIdSchema,
  orderSchema,
  photoFileSchema,
  updateMemberSchema,
} from "./governingBody.validation.js";

export const governingBodyRoutes = Router();

// Public
governingBodyRoutes.get("/", controller.list);
governingBodyRoutes.get("/photos/:file", validate(photoFileSchema), controller.photo);

// Admin
governingBodyRoutes.use(authenticate, authorize(PERMISSIONS.GOVERNING_BODY_MANAGE));
governingBodyRoutes.post("/", validate(createMemberSchema), controller.create);
governingBodyRoutes.put("/order", validate(orderSchema), controller.reorder);
governingBodyRoutes.patch("/:memberId", validate(updateMemberSchema), controller.update);
governingBodyRoutes.delete("/:memberId", validate(memberIdSchema), controller.remove);
governingBodyRoutes.put(
  "/:memberId/photo",
  validate(memberIdSchema),
  uploadFile({
    field: "photo",
    maxBytes: storageConfig.governingBodyPhotos.maxBytes,
    types: PHOTO_FILE_TYPES,
  }),
  controller.setPhoto,
);
governingBodyRoutes.delete(
  "/:memberId/photo",
  validate(memberIdSchema),
  controller.removePhoto,
);
