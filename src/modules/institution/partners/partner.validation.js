import { z } from "zod";

// Left out, null and empty all mean "not given".
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);

const body = z.object({
  name: z.string().trim().min(1).max(200),
  location: optionalText(150),
  website: z
    .union(
      [z.literal(""), z.url({ protocol: /^https?$/ }).max(500)],
      "Must be a web address",
    )
    .nullish()
    .transform((value) => value || null),
  description: optionalText(5000),
});

const params = z.object({ instituteId: z.uuid() });

export const instituteIdSchema = { params };

export const createInstituteSchema = { body };

// Every detail is replaced, so one that is left out is cleared.
export const updateInstituteSchema = { params, body };
