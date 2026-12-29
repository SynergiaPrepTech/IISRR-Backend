import { Router } from "express";
import { identityRoutes } from "./identity.routes.js";
import { learningRoutes } from "./learning.routes.js";

export const v1Routes = Router();

v1Routes.use(identityRoutes);
v1Routes.use(learningRoutes);
