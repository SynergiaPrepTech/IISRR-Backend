import { storageConfig } from "../../../config/storage.config.js";
import { ConflictError } from "../../../core/errors/ConflictError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { removePhotos, storePhoto } from "../../../utils/photoFiles.js";
import { partnerRepository } from "./partner.repository.js";

const { directory } = storageConfig.instituteLogos;

export const listInstitutes = () => partnerRepository.findAll();

export const getInstitute = async (id) => {
  const institute = await partnerRepository.findById(id);
  if (!institute) throw new NotFoundError("Institute not found");
  return institute;
};

const checkName = (error) => {
  if (error.code !== "ER_DUP_ENTRY") throw error;
  throw new ConflictError("An institute with this name already exists");
};

export const createInstitute = async (details) =>
  getInstitute(await partnerRepository.create(details).catch(checkName));

export const updateInstitute = async (id, details) => {
  await getInstitute(id);
  await partnerRepository.update(id, details).catch(checkName);
  return getInstitute(id);
};

export const setInstituteLogo = async (id, file) => {
  const { logo: previous } = await getInstitute(id);
  await storePhoto(directory, file, (name) =>
    partnerRepository.setLogo(id, name),
  );
  await removePhotos(directory, previous);
  return getInstitute(id);
};

export const removeInstituteLogo = async (id) => {
  const { logo } = await getInstitute(id);
  await partnerRepository.setLogo(id, null);
  await removePhotos(directory, logo);
  return getInstitute(id);
};

export const removeInstitute = async (id) => {
  const institute = await getInstitute(id);
  try {
    await partnerRepository.remove(id);
  } catch (error) {
    if (error.code !== "ER_ROW_IS_REFERENCED_2") throw error;
    throw new ConflictError(
      "This institute has courses or instructors. Choose another institute for them first.",
    );
  }
  await removePhotos(directory, institute.logo);
  return institute;
};
