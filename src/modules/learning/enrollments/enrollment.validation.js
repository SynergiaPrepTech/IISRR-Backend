import { z } from "zod";
import { ENROLLMENT_STATUS, PAYMENT_METHODS } from "./enrollment.constants.js";

const params = z.object({ enrollmentId: z.uuid() });
const DAY = 24 * 60 * 60 * 1000;

// Form fields always arrive as text.
export const applySchema = {
  body: z.object({
    courseId: z.uuid(),
    amountPaid: z
      .string()
      .regex(/^\d{1,8}(\.\d{1,2})?$/, "Must be an amount such as 1500 or 1500.50")
      .refine((value) => Number(value) > 0, "Must be more than 0"),
    paymentMethod: z.enum(PAYMENT_METHODS),
    transactionReference: z.string().trim().min(1).max(100),
    // One day of slack: "today" may already have started east of UTC.
    paidOn: z.iso
      .date()
      .refine((value) => Date.parse(value) <= Date.now() + DAY, "Must not be in the future"),
  }),
};

export const enrollmentIdSchema = { params };

export const decideSchema = {
  params,
  body: z.discriminatedUnion("status", [
    z.object({ status: z.literal(ENROLLMENT_STATUS.APPROVED) }),
    z.object({
      status: z.literal(ENROLLMENT_STATUS.REJECTED),
      reason: z.string().trim().min(1).max(500),
    }),
  ]),
};

export const listQuerySchema = z.object({
  status: z.enum(Object.values(ENROLLMENT_STATUS)).optional(),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
