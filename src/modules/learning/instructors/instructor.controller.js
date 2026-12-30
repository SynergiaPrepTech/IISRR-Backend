import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeInstructor } from "./instructor.serializer.js";
import {
  createInstructor,
  getInstructor,
  listInstructors,
  removeInstructor,
  removeInstructorPhoto,
  setInstructorPhoto,
  updateInstructor,
} from "./instructor.service.js";

const audit = (res, instructor, change) => {
  res.locals.audit = { targetId: instructor.id, details: { name: instructor.name, change } };
};

export const list = asyncHandler(async (req, res) => {
  const instructors = await listInstructors();
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, instructors.map(serializeInstructor));
});

export const get = asyncHandler(async (req, res) => {
  const instructor = await getInstructor(req.params.instructorId);
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeInstructor(instructor));
});

export const create = asyncHandler(async (req, res) => {
  const instructor = await createInstructor(req.body);
  audit(res, instructor, "added");
  return APIRES(res, HTTP_STATUS_CODE.CREATED, serializeInstructor(instructor), "Instructor added");
});

export const update = asyncHandler(async (req, res) => {
  const instructor = await updateInstructor(req.params.instructorId, req.body);
  audit(res, instructor, "updated");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeInstructor(instructor), "Instructor updated");
});

export const setPhoto = asyncHandler(async (req, res) => {
  const instructor = await setInstructorPhoto(req.params.instructorId, req.file);
  audit(res, instructor, "photo updated");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeInstructor(instructor), "Photo updated");
});

export const removePhoto = asyncHandler(async (req, res) => {
  const instructor = await removeInstructorPhoto(req.params.instructorId);
  audit(res, instructor, "photo removed");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeInstructor(instructor), "Photo removed");
});

export const remove = asyncHandler(async (req, res) => {
  const instructor = await removeInstructor(req.params.instructorId);
  audit(res, instructor, "deleted");
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Instructor deleted");
});
