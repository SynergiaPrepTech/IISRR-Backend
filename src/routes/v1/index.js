import { Router } from "express";
import { identityRoutes } from "./identity.routes.js";

export const v1Routes = Router();

v1Routes.use(identityRoutes);
