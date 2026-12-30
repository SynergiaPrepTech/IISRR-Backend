import { env } from "../../../config/env.config.js";
import { instituteLogo } from "../../institution/partners/partner.serializer.js";
import { instructorPhoto } from "../instructors/instructor.serializer.js";
import { COURSES_PATH } from "./course.constants.js";

const imageUrl = (name) => name && `${env.PUBLIC_URL}${COURSES_PATH}/photos/${name}`;

const serializeContent = (course) => ({
  institute: course.institute && { ...course.institute, logo: instituteLogo(course.institute) },
  instructors: course.instructors.map((instructor) => ({
    ...instructor,
    photo: instructorPhoto(instructor),
  })),
  keyKnowledge: course.keyKnowledge,
  importantNotes: course.importantNotes,
  additionalDetails: course.additionalDetails,
  banner: imageUrl(course.banner),
  thumbnail: imageUrl(course.thumbnail),
});

export const serializeCourse = ({ id, title, fee }) => ({ id, title, fee });

// One line of the public list. The page of a course has the rest.
export const serializeCourseForList = (course) => ({
  ...serializeCourse(course),
  summary: course.summary,
  level: course.level,
  mode: course.mode,
  duration: course.duration,
  startDate: course.startDate,
  institute: course.institute && { id: course.institute.id, name: course.institute.name },
  thumbnail: imageUrl(course.thumbnail),
});

export const serializeCourseForAdmin = (course) => ({
  ...serializeCourse(course),
  status: course.status,
  summary: course.summary,
  description: course.description,
  instructor: course.instructor,
  level: course.level,
  mode: course.mode,
  duration: course.duration,
  startDate: course.startDate,
  eligibility: course.eligibility,
  ...serializeContent(course),
  createdAt: course.createdAt,
});

// The page of one course on the website: everything except how it is managed.
export const serializeCourseForVisitor = (course) => {
  const { status, createdAt, ...details } = serializeCourseForAdmin(course);
  return details;
};
