import { Router } from "express";
import { courseRoutes } from "./courses/course.routes.js";
import { enrollmentRoutes } from "./enrollments/enrollment.routes.js";
import { instructorRoutes } from "./instructors/instructor.routes.js";
import { resourceRoutes } from "./resources/resource.routes.js";

export const learningModule = Router();

learningModule.use("/courses/:courseId/notes", resourceRoutes);
learningModule.use("/courses", courseRoutes);
learningModule.use("/enrollments", enrollmentRoutes);
learningModule.use("/instructors", instructorRoutes);
