import { storageConfig } from "../../../config/storage.config.js";
import { ConflictError } from "../../../core/errors/ConflictError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import { localStorage } from "../../../integrations/storage/local.provider.js";
import { courseRepository } from "../courses/course.repository.js";
import { MAX_COURSE_NOTES } from "./resource.constants.js";
import { resourceRepository } from "./resource.repository.js";

const { directory } = storageConfig.courseNotes;

const requireCourse = async (id) => {
  if (!(await courseRepository.findById(id))) throw new NotFoundError("Course not found");
};

export const listNotes = async (courseId) => {
  await requireCourse(courseId);
  return resourceRepository.findByCourse(courseId);
};

export const getNote = async (courseId, id) => {
  const note = await resourceRepository.findOne(courseId, id);
  if (!note) throw new NotFoundError("Note not found");
  return note;
};

export const addNote = async (courseId, { title }, upload) => {
  if ((await listNotes(courseId)).length >= MAX_COURSE_NOTES) {
    throw new ConflictError(`A course can have at most ${MAX_COURSE_NOTES} notes`);
  }
  const file = await localStorage.save(directory, upload);
  try {
    const id = await resourceRepository.create({
      courseId,
      title,
      file,
      size: upload.buffer.length,
    });
    return await getNote(courseId, id);
  } catch (error) {
    await localStorage.remove(directory, file);
    // Somebody deleted the course during the upload.
    if (error.code === "ER_NO_REFERENCED_ROW_2") throw new NotFoundError("Course not found");
    throw error;
  }
};

export const removeNote = async (courseId, id) => {
  const note = await getNote(courseId, id);
  await resourceRepository.remove(id);
  await localStorage.remove(directory, note.file);
  return note;
};
