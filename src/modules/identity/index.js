import { Router } from "express";
import { authRoutes } from "./auth/auth.routes.js";
import { roleAssignmentRoutes } from "./role-assignments/roleAssignment.routes.js";
import { sessionRoutes } from "./sessions/session.routes.js";
import { userRoutes } from "./users/user.routes.js";

export const identityModule = Router();

identityModule.use("/auth", authRoutes);
identityModule.use("/sessions", sessionRoutes);
identityModule.use("/users", userRoutes);
identityModule.use("/role-assignments", roleAssignmentRoutes);
