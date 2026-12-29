import { z } from "zod";

export const sessionIdSchema = { params: z.object({ sessionId: z.uuid() }) };
