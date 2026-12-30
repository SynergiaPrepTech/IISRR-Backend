import { z } from "zod";
import { CONTACT_LIMITS as LIMITS, CONTACT_STATUS } from "./contact.constants.js";

const line = (max, missing) =>
  z.string(missing).trim().max(max, `Use ${max} characters or fewer.`);

// The website shows these messages to the visitor, beside the field.
export const messageSchema = z.object({
  name: line(LIMITS.name, "Enter your name.").min(1, "Enter your name."),
  email: line(LIMITS.email, "Enter your email address.").pipe(
    z.email("Enter an email address, such as name@example.com."),
  ),
  subject: line(LIMITS.subject, "Enter the subject as text.").default(""),
  message: z
    .string("Enter your message.")
    .transform((value) => value.replaceAll("\r\n", "\n"))
    .pipe(line(LIMITS.message, "Enter your message.").min(1, "Enter your message.")),
});

const params = z.object({ messageId: z.uuid() });

export const messageIdSchema = { params };

export const statusSchema = {
  params,
  body: z.object({ status: z.enum(Object.values(CONTACT_STATUS)) }),
};

export const listQuerySchema = z.object({
  status: z.enum(Object.values(CONTACT_STATUS)).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
