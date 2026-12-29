import { z } from "zod";
import { normalizeEmail } from "../../../utils/normalizeEmail.js";

export const emailField = z
  .string()
  .transform(normalizeEmail)
  .pipe(z.email("Enter a valid email").max(254));

const newPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  // bcrypt ignores everything after 72 bytes.
  .refine((value) => Buffer.byteLength(value) <= 72, "Password is too long");

const otpBody = z.object({
  challengeId: z.uuid(),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export const registerSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(50),
    email: emailField,
    password: newPassword,
  }),
};
export const loginSchema = {
  body: z.object({ email: emailField, password: z.string().min(1).max(200) }),
};
export const requestOtpSchema = { body: z.object({ email: emailField }) };
export const verifyOtpSchema = { body: otpBody };
