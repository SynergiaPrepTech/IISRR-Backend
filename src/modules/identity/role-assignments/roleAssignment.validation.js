import { z } from "zod";
import { ROLES } from "../../../constants/roles.constants.js";
import { emailField } from "../auth/auth.validation.js";

const role = z.enum(Object.values(ROLES));

export const assignRoleSchema = { body: z.object({ email: emailField, role }) };
export const removeRoleSchema = { params: z.object({ userId: z.uuid(), role }) };
