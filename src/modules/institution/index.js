import { Router } from "express";
import { governingBodyRoutes } from "./governing-body/governingBody.routes.js";

export const institutionModule = Router();

institutionModule.use("/governing-body", governingBodyRoutes);
