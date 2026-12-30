import { Router } from "express";
import { bannerRoutes } from "./banners/banner.routes.js";
import { galleryRoutes } from "./gallery/gallery.routes.js";

export const cmsModule = Router();

cmsModule.use("/gallery", galleryRoutes);
cmsModule.use("/hero-slides", bannerRoutes);
