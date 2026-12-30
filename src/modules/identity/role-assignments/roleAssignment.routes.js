import { Router } from "express";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import { assign, list, remove } from "./roleAssignment.controller.js";
import { assignRoleSchema, removeRoleSchema } from "./roleAssignment.validation.js";

export const roleAssignmentRoutes = Router();

roleAssignmentRoutes.use(authenticate, authorize(PERMISSIONS.ROLE_ASSIGN));
roleAssignmentRoutes.get("/", list);
roleAssignmentRoutes.post("/", validate(assignRoleSchema), assign);
roleAssignmentRoutes.delete("/:userId/:role", validate(removeRoleSchema), remove);
