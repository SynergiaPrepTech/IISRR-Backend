import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { courseRepository } from "./course.repository.js";

export const listPublishedCourses = () => courseRepository.findPublished();

export const listAllCourses = () => courseRepository.findAll();

export const createCourse = async (details) =>
  courseRepository.findById(await courseRepository.create(details));

export const setCourseStatus = async (id, status) => {
  if (!(await courseRepository.findById(id)))
    throw new NotFoundError("Course not found");
  await courseRepository.setStatus(id, status);
  return courseRepository.findById(id);
};
