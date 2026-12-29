import { z } from "zod";
import { USER_STATUS } from "./user.constants.js";

export const setStatusSchema = {
  params: z.object({ userId: z.uuid() }),
  body: z.object({ status: z.enum(Object.values(USER_STATUS)) }),
};
