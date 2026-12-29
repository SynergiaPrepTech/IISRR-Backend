import { Router } from "express";
import { storageConfig } from "../../../config/storage.config.js";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { ROLES } from "../../../constants/roles.constants.js";
import { RECEIPT_FILE_TYPES } from "../../../constants/supportedFiles.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { rateLimit } from "../../../middlewares/rateLimit.middleware.js";
import { uploadFile } from "../../../middlewares/upload.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import * as controller from "./enrollment.controller.js";
import { isApplicant } from "./enrollment.service.js";
import { applySchema, decideSchema, enrollmentIdSchema } from "./enrollment.validation.js";

const applyLimit = rateLimit({
  name: "enrollment-apply",
  max: 20,
  window: 60 * 60,
  keyOf: (req) => req.auth.userId,
});

export const enrollmentRoutes = Router();

enrollmentRoutes.use(authenticate);

// Applicant
enrollmentRoutes.post(
  "/",
  authorize(PERMISSIONS.APPLICATION_SUBMIT),
  applyLimit,
  uploadFile({
    field: "receipt",
    maxBytes: storageConfig.receipts.maxBytes,
    types: RECEIPT_FILE_TYPES,
  }),
  validate(applySchema),
  controller.apply,
);
enrollmentRoutes.get("/me", controller.listOwn);

// Applicant (own receipt) and course admin (any receipt)
enrollmentRoutes.get(
  "/:enrollmentId/receipt",
  validate(enrollmentIdSchema),
  authorize(PERMISSIONS.RECEIPT_DOWNLOAD, {
    isOwner: (req) => isApplicant(req.auth.userId, req.params.enrollmentId),
    managers: [ROLES.COURSE_ADMIN],
  }),
  controller.receipt,
);

// Course admin
enrollmentRoutes.get("/", authorize(PERMISSIONS.ENROLLMENT_DECIDE), controller.list);
enrollmentRoutes.get(
  "/:enrollmentId",
  authorize(PERMISSIONS.ENROLLMENT_DECIDE),
  validate(enrollmentIdSchema),
  controller.show,
);
enrollmentRoutes.patch(
  "/:enrollmentId/decision",
  authorize(PERMISSIONS.ENROLLMENT_DECIDE),
  validate(decideSchema),
  controller.decide,
);
