import { storageConfig } from "../../../config/storage.config.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { localStorage } from "../../../integrations/storage/local.provider.js";
import { galleryRepository } from "./gallery.repository.js";

const { directory } = storageConfig.galleryPhotos;

const getPhoto = async (id) => {
  const photo = await galleryRepository.findById(id);
  if (!photo) throw new NotFoundError("Photograph not found");
  return photo;
};

export const listPhotos = (limit) => galleryRepository.findAll(limit);

export const addPhoto = async (details, file) => {
  const photo = await localStorage.save(directory, file);
  let id;
  try {
    id = await galleryRepository.create({ ...details, photo });
  } catch (error) {
    await localStorage.remove(directory, photo);
    throw error;
  }
  return getPhoto(id);
};

export const updatePhoto = async (id, changes) => {
  await galleryRepository.update(id, { ...(await getPhoto(id)), ...changes });
  return getPhoto(id);
};

export const removePhoto = async (id) => {
  const removed = await getPhoto(id);
  await galleryRepository.remove(id);
  // A path starting with "/" is a photograph of the website, not an upload.
  if (!removed.photo.startsWith("/")) await localStorage.remove(directory, removed.photo);
  return removed;
};
