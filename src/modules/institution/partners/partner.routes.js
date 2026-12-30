import { Router } from "express";
import { storageConfig } from "../../../config/storage.config.js";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { PHOTO_FILE_TYPES } from "../../../constants/supportedFiles.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { uploadFile } from "../../../middlewares/upload.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import { photoFileSchema, sendPhoto } from "../../../utils/photoFiles.js";
import * as controller from "./partner.controller.js";
import {
  createInstituteSchema,
  instituteIdSchema,
  updateInstituteSchema,
} from "./partner.validation.js";

const { directory, maxBytes } = storageConfig.instituteLogos;

export const partnerRoutes = Router();

// Public
partnerRoutes
  .get("/", controller.list)
  .get("/photos/:file", validate(photoFileSchema), sendPhoto(directory))
  .get("/:instituteId", validate(instituteIdSchema), controller.get)

  // Admin
  .use(authenticate, authorize(PERMISSIONS.INSTITUTE_MANAGE))
  .post("/", validate(createInstituteSchema), controller.create)
  .put("/:instituteId", validate(updateInstituteSchema), controller.update)
  .delete("/:instituteId", validate(instituteIdSchema), controller.remove)
  .put(
    "/:instituteId/logo",
    validate(instituteIdSchema),
    uploadFile({ field: "logo", maxBytes, types: PHOTO_FILE_TYPES }),
    controller.setLogo,
  )
  .delete(
    "/:instituteId/logo",
    validate(instituteIdSchema),
    controller.removeLogo,
  );
