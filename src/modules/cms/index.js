import { Router } from "express";
import { galleryRoutes } from "./gallery/gallery.routes.js";

export const cmsModule = Router();

cmsModule.use("/gallery", galleryRoutes);
