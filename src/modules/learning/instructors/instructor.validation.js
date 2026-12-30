import { z } from "zod";
import { INSTRUCTOR_LIMITS } from "./instructor.constants.js";

const text = (max) => z.string().trim().min(1).max(max);
// Left out, null and empty all mean "not given".
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);

const body = z.object({
  name: text(150),
  designation: optionalText(150),
  instituteId: z.uuid().nullish().default(null),
  expertise: z.array(text(100)).max(INSTRUCTOR_LIMITS.expertise).default([]),
  biography: optionalText(5000),
  links: z
    .array(
      z.object({
        label: text(100),
        url: z.url({ protocol: /^https?$/ }).max(500),
      }),
    )
    .max(INSTRUCTOR_LIMITS.links)
    .default([]),
});

const params = z.object({ instructorId: z.uuid() });

export const instructorIdSchema = { params };

export const createInstructorSchema = { body };

// Every detail is replaced, so one that is left out is cleared.
export const updateInstructorSchema = { params, body };
