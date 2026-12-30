import { z } from "zod";
import {
  COURSE_LEVELS,
  COURSE_LIMITS,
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

const text = (max) => z.string().trim().min(1).max(max);

const params = z.object({ courseId: z.uuid() });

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
    instituteId: z.uuid().nullish().default(null),
    // In the order they are shown.
    instructorIds: z
      .array(z.uuid())
      .max(COURSE_LIMITS.instructors)
      .refine((ids) => new Set(ids).size === ids.length, "Must not repeat an instructor")
      .default([]),
    keyKnowledge: z.array(text(300)).max(COURSE_LIMITS.keyKnowledge).default([]),
    importantNotes: z.array(text(500)).max(COURSE_LIMITS.importantNotes).default([]),
    additionalDetails: z
      .array(z.object({ label: text(100), value: text(500) }))
      .max(COURSE_LIMITS.additionalDetails)
      .default([]),
    status: status.default(COURSE_STATUS.DRAFT),
  }),
};

export const courseIdSchema = { params };

// Every detail is replaced, so one that is left out is cleared.
export const updateCourseSchema = {
  params,
  body: createCourseSchema.body.omit({ status: true }),
};

export const courseStatusSchema = {
  params,
  body: z.object({ status }),
};
