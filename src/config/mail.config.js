import { env } from "./env.config.js";

export const mailConfig = {
  from: env.MAIL_FROM,
  // Null when SMTP is not configured (only allowed outside production).
  transport: env.SMTP_HOST
    ? {
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: env.SMTP_USER
          ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
          : undefined,
      }
    : null,
};
