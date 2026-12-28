import { Router } from "express";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import { list, revoke, revokeAll } from "./session.controller.js";
import { sessionIdSchema } from "./session.validation.js";

export const sessionRoutes = Router();

sessionRoutes.use(authenticate);
sessionRoutes.get("/", list);
sessionRoutes.delete("/", revokeAll);
sessionRoutes.delete("/:sessionId", validate(sessionIdSchema), revoke);
