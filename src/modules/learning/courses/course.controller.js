import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import {
  serializeCourseForAdmin,
  serializeCourseForList,
  serializeCourseForVisitor,
} from "./course.serializer.js";
import {
  createCourse,
  getPublishedCourse,
  listAllCourses,
  listPublishedCourses,
  removeCourse,
  removeCourseImage,
  setCourseImage,
  setCourseStatus,
  updateCourse,
} from "./course.service.js";

export const list = asyncHandler(async (req, res) => {
  const courses = await listPublishedCourses();
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    courses.map(serializeCourseForList),
  );
});

export const get = asyncHandler(async (req, res) => {
  const course = await getPublishedCourse(req.params.courseId);
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    serializeCourseForVisitor(course),
  );
});

export const listForAdmin = asyncHandler(async (req, res) => {
  const courses = await listAllCourses();
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    courses.map(serializeCourseForAdmin),
  );
});

export const create = asyncHandler(async (req, res) => {
  const course = await createCourse(req.body);
  res.locals.audit = {
    targetId: course.id,
    details: { title: course.title, fee: course.fee, status: course.status },
  };
  return APIRES(
    res,
    HTTP_STATUS_CODE.CREATED,
    serializeCourseForAdmin(course),
    "Course added",
  );
});

export const update = asyncHandler(async (req, res) => {
  const course = await updateCourse(req.params.courseId, req.body);
  res.locals.audit = {
    targetId: course.id,
    details: { title: course.title, fee: course.fee, change: "updated" },
  };
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    serializeCourseForAdmin(course),
    "Course updated",
  );
});

export const remove = asyncHandler(async (req, res) => {
  const course = await removeCourse(req.params.courseId);
  res.locals.audit = {
    targetId: course.id,
    details: { title: course.title, change: "deleted" },
  };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Course deleted");
});

export const setStatus = asyncHandler(async (req, res) => {
  const course = await setCourseStatus(req.params.courseId, req.body.status);
  res.locals.audit = {
    targetId: course.id,
    details: { status: course.status },
  };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeCourseForAdmin(course));
});

// `image` is one of COURSE_IMAGES.
export const setImage = (image) =>
  asyncHandler(async (req, res) => {
    const course = await setCourseImage(req.params.courseId, image, req.file);
    res.locals.audit = {
      targetId: course.id,
      details: { title: course.title, change: `${image} updated` },
    };
    return APIRES(
      res,
      HTTP_STATUS_CODE.SUCCESS,
      serializeCourseForAdmin(course),
      "Image updated",
    );
  });

export const removeImage = (image) =>
  asyncHandler(async (req, res) => {
    const course = await removeCourseImage(req.params.courseId, image);
    res.locals.audit = {
      targetId: course.id,
      details: { title: course.title, change: `${image} removed` },
    };
    return APIRES(
      res,
      HTTP_STATUS_CODE.SUCCESS,
      serializeCourseForAdmin(course),
      "Image removed",
    );
  });
