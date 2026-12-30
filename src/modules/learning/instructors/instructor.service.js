import { storageConfig } from "../../../config/storage.config.js";
import { ConflictError } from "../../../core/errors/ConflictError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { ValidationError } from "../../../core/errors/ValidationError.js";
import { removePhotos, storePhoto } from "../../../utils/photoFiles.js";
import { instructorRepository } from "./instructor.repository.js";

const { directory } = storageConfig.instructorPhotos;

export const listInstructors = () => instructorRepository.findAll();

export const getInstructor = async (id) => {
  const instructor = await instructorRepository.findById(id);
  if (!instructor) throw new NotFoundError("Instructor not found");
  return instructor;
};

const checkInstitute = (error) => {
  if (error.code !== "ER_NO_REFERENCED_ROW_2") throw error;
  throw new ValidationError("Invalid input", [
    { field: "instituteId", message: "This institute no longer exists" },
  ]);
};

export const createInstructor = async (details) =>
  getInstructor(await instructorRepository.create(details).catch(checkInstitute));

export const updateInstructor = async (id, details) => {
  await getInstructor(id);
  await instructorRepository.update(id, details).catch(checkInstitute);
  return getInstructor(id);
};

export const setInstructorPhoto = async (id, file) => {
  const { photo: previous } = await getInstructor(id);
  await storePhoto(directory, file, (name) => instructorRepository.setPhoto(id, name));
  await removePhotos(directory, previous);
  return getInstructor(id);
};

export const removeInstructorPhoto = async (id) => {
  const { photo } = await getInstructor(id);
  await instructorRepository.setPhoto(id, null);
  await removePhotos(directory, photo);
  return getInstructor(id);
};

export const removeInstructor = async (id) => {
  const instructor = await getInstructor(id);
  try {
    await instructorRepository.remove(id);
  } catch (error) {
    if (error.code !== "ER_ROW_IS_REFERENCED_2") throw error;
    throw new ConflictError(
      "This instructor teaches a course. Take them off the course first.",
    );
  }
  await removePhotos(directory, instructor.photo);
  return instructor;
};
