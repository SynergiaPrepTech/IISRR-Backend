import { Router } from "express";
import { contactRoutes } from "./contact/contact.routes.js";

export const supportModule = Router();

supportModule.use("/contact", contactRoutes);
