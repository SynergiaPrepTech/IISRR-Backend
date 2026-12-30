import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { storageConfig } from "../../../config/storage.config.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { ValidationError } from "../../../core/errors/ValidationError.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializePhoto } from "./gallery.serializer.js";
import { addPhoto, listPhotos, removePhoto, updatePhoto } from "./gallery.service.js";
import { listQuerySchema } from "./gallery.validation.js";

const audit = (res, photo, change) => {
  res.locals.audit = { targetId: photo.id, details: { caption: photo.caption, change } };
};

export const list = asyncHandler(async (req, res) => {
  // Express 5 makes req.query read-only, so validate() cannot replace it.
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    throw new ValidationError(
      "Invalid input",
      query.error.issues.map(({ path, message }) => ({ field: path.join("."), message })),
    );
  }
  const photos = await listPhotos(query.data.limit);
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, photos.map(serializePhoto));
});

export const file = asyncHandler(async (req, res, next) => {
  // Lets the admin panel show the photograph from another address.
  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  // Every upload gets a new name, so a file never changes.
  const options = {
    root: storageConfig.galleryPhotos.directory,
    maxAge: "1y",
    immutable: true,
  };
  res.sendFile(req.params.file, options, (error) => {
    if (!error || res.headersSent) return;
    next(error.code === "ENOENT" ? new NotFoundError("Photograph not found") : error);
  });
});

export const create = asyncHandler(async (req, res) => {
  const photo = await addPhoto(req.body, req.file);
  audit(res, photo, "added");
  return APIRES(res, HTTP_STATUS_CODE.CREATED, serializePhoto(photo), "Photograph added");
});

export const update = asyncHandler(async (req, res) => {
  const photo = await updatePhoto(req.params.photoId, req.body);
  audit(res, photo, "updated");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializePhoto(photo), "Photograph updated");
});

export const remove = asyncHandler(async (req, res) => {
  const photo = await removePhoto(req.params.photoId);
  audit(res, photo, "deleted");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Photograph deleted");
});
