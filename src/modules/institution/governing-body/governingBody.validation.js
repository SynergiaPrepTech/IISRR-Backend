import { z } from "zod";
import { GOVERNING_BODY_LIMITS } from "./governingBody.constants.js";

const text = (max) => z.string().trim().min(1).max(max);
// null and empty both clear the value. Left out, an update keeps it.
const clearableText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => value || null);

const details = z.object({
  name: text(150),
  group: text(100),
  role: clearableText(150),
  positions: z.array(text(300)).max(GOVERNING_BODY_LIMITS.positions),
  biography: clearableText(5000),
  links: z
    .array(
      z.object({
        label: text(100),
        url: z.url({ protocol: /^https?$/ }).max(500),
      }),
    )
    .max(GOVERNING_BODY_LIMITS.links),
});

const params = z.object({ memberId: z.uuid() });

export const memberIdSchema = { params };

export const createMemberSchema = {
  body: details.partial({ role: true, positions: true, biography: true, links: true }),
};

export const updateMemberSchema = {
  params,
  body: details
    .partial()
    .refine((changes) => Object.keys(changes).length > 0, "Nothing to change"),
};

export const orderSchema = {
  body: z.object({
    ids: z
      .array(z.uuid())
      .refine((ids) => new Set(ids).size === ids.length, "Must not repeat a member"),
  }),
};

export const photoFileSchema = {
  params: z.object({ file: z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/) }),
};
