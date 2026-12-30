import { ConflictError } from "../../../core/errors/ConflictError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { courseRepository } from "./course.repository.js";

export const listPublishedCourses = () => courseRepository.findPublished();

export const listAllCourses = () => courseRepository.findAll();

export const createCourse = async (details) =>
  courseRepository.findById(await courseRepository.create(details));

const getCourse = async (id) => {
  const course = await courseRepository.findById(id);
  if (!course) throw new NotFoundError("Course not found");
  return course;
};

export const updateCourse = async (id, details) => {
  await getCourse(id);
  await courseRepository.update(id, details);
  return getCourse(id);
};

export const removeCourse = async (id) => {
  const course = await getCourse(id);
  try {
    await courseRepository.remove(id);
  } catch (error) {
    // Applications hold payment records, so the database keeps their course.
    if (error.code !== "ER_ROW_IS_REFERENCED_2") throw error;
    throw new ConflictError(
      "This course has applications, so it cannot be deleted. Hide it instead.",
    );
  }
  return course;
};

export const setCourseStatus = async (id, status) => {
  await getCourse(id);
  await courseRepository.setStatus(id, status);
  return getCourse(id);
};
