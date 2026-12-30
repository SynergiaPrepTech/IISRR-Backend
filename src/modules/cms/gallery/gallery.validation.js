import { z } from "zod";

const text = (max) => z.string().trim().min(1).max(max);

const details = z.object({
  caption: text(500),
  alt: text(300),
  // null and empty both mean "no category". Left out, an update keeps it.
  category: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .transform((value) => value || null),
});

const params = z.object({ photoId: z.uuid() });

export const photoIdSchema = { params };

export const addPhotoSchema = { body: details.partial({ category: true }) };

export const updatePhotoSchema = {
  params,
  body: details
    .partial()
    .refine((changes) => Object.keys(changes).length > 0, "Nothing to change"),
};

export const photoFileSchema = {
  params: z.object({ file: z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/) }),
};

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(1000).optional(),
});
