import { Router } from "express";
import { enrollmentRoutes } from "./enrollments/enrollment.routes.js";

export const learningModule = Router();

learningModule.use("/enrollments", enrollmentRoutes);
