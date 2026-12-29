import { Router } from "express";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import { updateStatus } from "./user.controller.js";
import { setStatusSchema } from "./user.validation.js";

export const userRoutes = Router();

userRoutes.patch(
  "/:userId/status",
  authenticate,
  authorize(PERMISSIONS.ACCOUNT_SUSPEND),
  validate(setStatusSchema),
  updateStatus,
);
