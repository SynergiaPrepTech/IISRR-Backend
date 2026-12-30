export const serializeCourse = ({ id, title, fee }) => ({ id, title, fee });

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
  createdAt: course.createdAt,
});
