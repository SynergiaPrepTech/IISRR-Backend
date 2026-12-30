import { storageConfig } from "../../../config/storage.config.js";
import { withTransaction } from "../../../core/database/transaction.js";
import { ConflictError } from "../../../core/errors/ConflictError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { localStorage } from "../../../integrations/storage/local.provider.js";
import { bannerRepository } from "./banner.repository.js";

const { directory } = storageConfig.heroPhotos;

const getSlide = async (id) => {
  const slide = await bannerRepository.findById(id);
  if (!slide) throw new NotFoundError("Slide not found");
  return slide;
};

// A path starting with "/" is a photograph of the website, not an upload.
const removeFile = async (photo) => {
  if (!photo.startsWith("/")) await localStorage.remove(directory, photo);
};

// Saves the file and hands its name to `store`. The file goes again if that fails.
const withFile = async (file, store) => {
  const photo = await localStorage.save(directory, file);
  try {
    return await store(photo);
  } catch (error) {
    await localStorage.remove(directory, photo);
    throw error;
  }
};

export const listSlides = () => bannerRepository.findAll();

export const createSlide = async (details, file) =>
  getSlide(await withFile(file, (photo) => bannerRepository.create({ ...details, photo })));

export const updateSlide = async (id, changes) => {
  await bannerRepository.update(id, { ...(await getSlide(id)), ...changes });
  return getSlide(id);
};

export const setSlidePhoto = async (id, file) => {
  const { photo: previous } = await getSlide(id);
  await withFile(file, async (photo) => {
    if (!(await bannerRepository.setPhoto(id, photo))) {
      throw new NotFoundError("Slide not found");
    }
  });
  await removeFile(previous);
  return getSlide(id);
};

export const reorderSlides = async (ids) => {
  await withTransaction(async (connection) => {
    const current = await bannerRepository.findIdsForUpdate(connection);
    if (current.length !== ids.length || !current.every((id) => ids.includes(id))) {
      throw new ConflictError("The list of slides has changed, please reload it");
    }
    for (const [index, id] of ids.entries()) {
      await bannerRepository.setOrder(id, index + 1, connection);
    }
  });
  return listSlides();
};

export const removeSlide = async (id) => {
  const slide = await getSlide(id);
  await withTransaction(async (connection) => {
    const current = await bannerRepository.findIdsForUpdate(connection);
    // The homepage cannot be shown without a slide.
    if (current.length === 1 && current[0] === id) {
      throw new ConflictError("The homepage needs at least one slide");
    }
    await bannerRepository.remove(id, connection);
  });
  await removeFile(slide.photo);
  return slide;
};
