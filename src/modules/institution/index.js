import { Router } from "express";
import { governingBodyRoutes } from "./governing-body/governingBody.routes.js";
import { partnerRoutes } from "./partners/partner.routes.js";

export const institutionModule = Router();

institutionModule.use("/governing-body", governingBodyRoutes);
institutionModule.use("/institutes", partnerRoutes);
