import { Router } from "express";
import { cmsRoutes } from "./cms.routes.js";
import { identityRoutes } from "./identity.routes.js";
import { institutionRoutes } from "./institution.routes.js";
import { journalsRoutes } from "./journals.routes.js";
import { learningRoutes } from "./learning.routes.js";
import { supportRoutes } from "./support.routes.js";

export const v1Routes = Router();

v1Routes.use(cmsRoutes);
v1Routes.use(identityRoutes);
v1Routes.use(institutionRoutes);
v1Routes.use(journalsRoutes);
v1Routes.use(learningRoutes);
v1Routes.use(supportRoutes);
