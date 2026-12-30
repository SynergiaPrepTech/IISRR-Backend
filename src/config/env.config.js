import "dotenv/config";
import { z } from "zod";

const bool = z.enum(["true", "false"]).transform((value) => value === "true");
const seconds = z.coerce.number().int().positive();

const schema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().default(5000),
    // The address visitors use for this API, used in links to photographs.
    PUBLIC_URL: z
      .url({ protocol: /^https?$/ })
      .transform((value) => new URL(value).origin)
      .optional(),
    CLIENT_ORIGINS: z
      .string()
      .default("http://localhost:3000")
      .transform((value) =>
        value
          .split(",")
          .map((origin) => origin.trim())
          .filter(Boolean),
      ),
    // Number of reverse proxies in front of the API (1 when only Nginx is used).
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),

    MYSQL_HOST: z.string().default("127.0.0.1"),
    MYSQL_PORT: z.coerce.number().int().default(3306),
    MYSQL_USER: z.string().min(1),
    MYSQL_PASSWORD: z.string(),
    MYSQL_DATABASE: z.string().min(1),
    MYSQL_SSL: bool.default(false),

    REDIS_URL: z.string().default("redis://127.0.0.1:6379"),

    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    ACCESS_TOKEN_TTL: seconds.default(15 * 60),
    REFRESH_TOKEN_TTL: seconds.default(7 * 24 * 60 * 60),
    SESSION_MAX_AGE: seconds.default(30 * 24 * 60 * 60),

    OTP_SECRET: z.string().min(32),
    OTP_TTL: seconds.default(5 * 60),

    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().default(587),
    SMTP_SECURE: bool.default(false),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    MAIL_FROM: z.string().default("IISRR <no-reply@localhost>"),
  })
  .refine((value) => value.JWT_ACCESS_SECRET !== value.JWT_REFRESH_SECRET, {
    path: ["JWT_REFRESH_SECRET"],
    message: "Must be different from JWT_ACCESS_SECRET",
  })
  .refine((value) => value.NODE_ENV !== "production" || value.SMTP_HOST, {
    path: ["SMTP_HOST"],
    message: "Required in production",
  })
  .refine((value) => value.NODE_ENV !== "production" || value.PUBLIC_URL, {
    path: ["PUBLIC_URL"],
    message: "Required in production",
  })
  .transform((value) => ({
    ...value,
    PUBLIC_URL: value.PUBLIC_URL ?? `http://localhost:${value.PORT}`,
  }));

// An empty value in .env means "not set".
const source = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value !== ""),
);
const result = schema.safeParse(source);

if (!result.success) {
  const details = result.error.issues
    .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment variables:\n${details}`);
}

export const env = result.data;
