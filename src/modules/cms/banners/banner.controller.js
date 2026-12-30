import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { storageConfig } from "../../../config/storage.config.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeSlide } from "./banner.serializer.js";
import {
  createSlide,
  listSlides,
  removeSlide,
  reorderSlides,
  setSlidePhoto,
  updateSlide,
} from "./banner.service.js";

const audit = (res, slide, change) => {
  res.locals.audit = { targetId: slide.id, details: { title: slide.title, change } };
};

export const list = asyncHandler(async (req, res) => {
  const slides = await listSlides();
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, slides.map(serializeSlide));
});

export const photo = asyncHandler(async (req, res, next) => {
  // Lets the admin panel show the photograph from another address.
  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  // Every upload gets a new name, so a file never changes.
  const options = {
    root: storageConfig.heroPhotos.directory,
    maxAge: "1y",
    immutable: true,
  };
  res.sendFile(req.params.file, options, (error) => {
    if (!error || res.headersSent) return;
    next(error.code === "ENOENT" ? new NotFoundError("Photograph not found") : error);
  });
});

export const create = asyncHandler(async (req, res) => {
  const slide = await createSlide(req.body, req.file);
  audit(res, slide, "added");
  return APIRES(res, HTTP_STATUS_CODE.CREATED, serializeSlide(slide), "Slide added");
});

export const update = asyncHandler(async (req, res) => {
  const slide = await updateSlide(req.params.slideId, req.body);
  audit(res, slide, "updated");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeSlide(slide), "Slide updated");
});

export const setPhoto = asyncHandler(async (req, res) => {
  const slide = await setSlidePhoto(req.params.slideId, req.file);
  audit(res, slide, "photo updated");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeSlide(slide), "Photo updated");
});

export const reorder = asyncHandler(async (req, res) => {
  const slides = await reorderSlides(req.body.ids);
  res.locals.audit = { details: { change: "reordered" } };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, slides.map(serializeSlide), "Order updated");
});

export const remove = asyncHandler(async (req, res) => {
  const slide = await removeSlide(req.params.slideId);
  audit(res, slide, "deleted");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Slide deleted");
});
