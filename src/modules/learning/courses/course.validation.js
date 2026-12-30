import { z } from "zod";
import {
  COURSE_LEVELS,
  COURSE_MODES,
  COURSE_STATUS,
} from "./course.constants.js";

const status = z.enum(Object.values(COURSE_STATUS));
// Left out, null and empty all mean "not given".
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);

export const createCourseSchema = {
  body: z.object({
    title: z.string().trim().min(1).max(200),
    // Text, like amountPaid on an application, so that paise stay exact.
    fee: z
      .string()
      .regex(
        /^\d{1,8}(\.\d{1,2})?$/,
        "Must be an amount such as 1500 or 1500.50",
      )
      .refine((value) => Number(value) > 0, "Must be more than 0"),
    summary: optionalText(300),
    description: optionalText(5000),
    instructor: optionalText(100),
    level: z.enum(COURSE_LEVELS).nullish().default(null),
    mode: z.enum(COURSE_MODES).nullish().default(null),
    duration: optionalText(100),
    startDate: z.iso.date().nullish().default(null),
    eligibility: optionalText(1000),
    status: status.default(COURSE_STATUS.DRAFT),
  }),
};

export const courseStatusSchema = {
  params: z.object({ courseId: z.uuid() }),
  body: z.object({ status }),
};
