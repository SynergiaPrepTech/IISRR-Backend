import { Router } from "express";
import { courseRoutes } from "./courses/course.routes.js";
import { enrollmentRoutes } from "./enrollments/enrollment.routes.js";

export const learningModule = Router();

learningModule.use("/courses", courseRoutes);
learningModule.use("/enrollments", enrollmentRoutes);
