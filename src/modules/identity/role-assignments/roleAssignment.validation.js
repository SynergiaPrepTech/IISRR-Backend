import { z } from "zod";
import { ROLES } from "../../../constants/roles.constants.js";
import { emailField } from "../auth/auth.validation.js";

const role = z.enum(Object.values(ROLES));

export const assignRoleSchema = { body: z.object({ email: emailField, role }) };
export const listQuerySchema = z.object({
  role: role.optional(),
  search: z.string().trim().max(100).default(""),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export const removeRoleSchema = { params: z.object({ userId: z.uuid(), role }) };
