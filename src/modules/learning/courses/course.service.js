import { storageConfig } from "../../../config/storage.config.js";
import { withTransaction } from "../../../core/database/transaction.js";
import { ConflictError } from "../../../core/errors/ConflictError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { ValidationError } from "../../../core/errors/ValidationError.js";
import { removePhotos, storePhoto } from "../../../utils/photoFiles.js";
import { COURSE_STATUS } from "./course.constants.js";
import { resourceRepository } from "../resources/resource.repository.js";
import { courseRepository } from "./course.repository.js";

const { directory } = storageConfig.coursePhotos;

export const listPublishedCourses = () => courseRepository.findPublished();

export const listAllCourses = () => courseRepository.findAll();

// Runs `write` and connects the instructors, both or neither.
const save = async (details, write) => {
  try {
    return await withTransaction(async (connection) => {
      const id = await write(connection);
      await courseRepository.setInstructors(id, details.instructorIds, connection);
      return id;
    });
  } catch (error) {
    if (error.code !== "ER_NO_REFERENCED_ROW_2") throw error;
    // Somebody deleted it while the form was open.
    const institute = error.message.includes("fk_courses_institute");
    throw new ValidationError("Invalid input", [
      institute
        ? { field: "instituteId", message: "This institute no longer exists" }
        : { field: "instructorIds", message: "One of these instructors no longer exists" },
    ]);
  }
};

export const createCourse = async (details) =>
  courseRepository.findById(
    await save(details, (connection) => courseRepository.create(details, connection)),
  );

const getCourse = async (id) => {
  const course = await courseRepository.findById(id);
  if (!course) throw new NotFoundError("Course not found");
  return course;
};

// Drafts are hidden from visitors, as if they did not exist.
export const getPublishedCourse = async (id) => {
  const course = await getCourse(id);
  if (course.status !== COURSE_STATUS.PUBLISHED) throw new NotFoundError("Course not found");
  return course;
};

export const updateCourse = async (id, details) => {
  await getCourse(id);
  await save(details, async (connection) => {
    await courseRepository.update(id, details, connection);
    return id;
  });
  return getCourse(id);
};

export const removeCourse = async (id) => {
  const course = await getCourse(id);
  // Read first: the database deletes them together with the course.
  const notes = await resourceRepository.findByCourse(id);
  try {
    await courseRepository.remove(id);
  } catch (error) {
    // Applications hold payment records, so the database keeps their course.
    if (error.code !== "ER_ROW_IS_REFERENCED_2") throw error;
    throw new ConflictError(
      "This course has applications, so it cannot be deleted. Hide it instead.",
    );
  }
  await removePhotos(directory, course.banner, course.thumbnail);
  await removePhotos(storageConfig.courseNotes.directory, ...notes.map(({ file }) => file));
  return course;
};

export const setCourseImage = async (id, image, file) => {
  const { [image]: previous } = await getCourse(id);
  await storePhoto(directory, file, (name) => courseRepository.setImage(id, image, name));
  await removePhotos(directory, previous);
  return getCourse(id);
};

export const removeCourseImage = async (id, image) => {
  const { [image]: previous } = await getCourse(id);
  await courseRepository.setImage(id, image, null);
  await removePhotos(directory, previous);
  return getCourse(id);
};

export const setCourseStatus = async (id, status) => {
  await getCourse(id);
  await courseRepository.setStatus(id, status);
  return getCourse(id);
};
