import { z } from "zod";

const text = (max) => z.string().trim().min(1).max(max);
const focus = z
  .string()
  .regex(/^(\d{1,2}|100)% (\d{1,2}|100)%$/, 'Must be two percentages, such as "50% 30%"');

const details = z.object({
  title: text(120),
  description: text(250),
  alt: text(300),
  buttonLabel: text(40),
  // A section of the homepage, or a full address.
  buttonLink: z.union(
    [z.string().regex(/^#[\w-]{1,100}$/), z.url({ protocol: /^https$/ }).max(500)],
    'Must start with "https://", or be a section such as "#research"',
  ),
  focus,
  mobileFocus: focus,
  // A form sends text.
  mobileWide: z.union([z.boolean(), z.stringbool()]),
});

const params = z.object({ slideId: z.uuid() });

export const slideIdSchema = { params };

export const createSlideSchema = {
  body: details.partial({ focus: true, mobileFocus: true, mobileWide: true }),
};

export const updateSlideSchema = {
  params,
  body: details
    .partial()
    .refine((changes) => Object.keys(changes).length > 0, "Nothing to change"),
};

export const orderSchema = {
  body: z.object({
    ids: z
      .array(z.uuid())
      .refine((ids) => new Set(ids).size === ids.length, "Must not repeat a slide"),
  }),
};

export const photoFileSchema = {
  params: z.object({ file: z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/) }),
};
