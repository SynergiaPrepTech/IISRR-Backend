import { Router } from "express";
import { storageConfig } from "../../../config/storage.config.js";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { PHOTO_FILE_TYPES } from "../../../constants/supportedFiles.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { uploadFile } from "../../../middlewares/upload.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import * as controller from "./editorialBoard.controller.js";
import {
  createMemberSchema,
  memberIdSchema,
  orderSchema,
  photoFileSchema,
  updateMemberSchema,
} from "./editorialBoard.validation.js";

export const editorialBoardRoutes = Router();

// Public
editorialBoardRoutes.get("/", controller.list);
editorialBoardRoutes.get("/photos/:file", validate(photoFileSchema), controller.photo);

// Admin
editorialBoardRoutes.use(authenticate, authorize(PERMISSIONS.EDITORIAL_BOARD_MANAGE));
editorialBoardRoutes.post("/", validate(createMemberSchema), controller.create);
editorialBoardRoutes.put("/order", validate(orderSchema), controller.reorder);
editorialBoardRoutes.patch("/:memberId", validate(updateMemberSchema), controller.update);
editorialBoardRoutes.delete("/:memberId", validate(memberIdSchema), controller.remove);
editorialBoardRoutes.put(
  "/:memberId/photo",
  validate(memberIdSchema),
  uploadFile({
    field: "photo",
    maxBytes: storageConfig.editorialBoardPhotos.maxBytes,
    types: PHOTO_FILE_TYPES,
  }),
  controller.setPhoto,
);
editorialBoardRoutes.delete(
  "/:memberId/photo",
  validate(memberIdSchema),
  controller.removePhoto,
);
