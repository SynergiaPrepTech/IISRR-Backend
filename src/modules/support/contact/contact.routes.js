import { createHash } from "node:crypto";
import { Router } from "express";
import { PERMISSIONS } from "../../../constants/permissions.constants.js";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { authorize } from "../../../middlewares/authorize.middleware.js";
import { rateLimit } from "../../../middlewares/rateLimit.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import * as controller from "./contact.controller.js";
import { messageIdSchema, statusSchema } from "./contact.validation.js";

const HOUR = 60 * 60;
// The website's server sends the form, so all its visitors share one IP address.
// This only stops a flood.
const floodLimit = rateLimit({ name: "contact", max: 100, window: HOUR });
const senderLimit = rateLimit({
  name: "contact-sender",
  max: 5,
  window: HOUR,
  keyOf: (req) => createHash("sha256").update(req.body.email.toLowerCase()).digest("hex"),
});

export const contactRoutes = Router();

// Public
contactRoutes.post("/", controller.checkMessage, senderLimit, floodLimit, controller.submit);

// Admin
contactRoutes.use(authenticate, authorize(PERMISSIONS.CONTACT_MANAGE));
contactRoutes.get("/", controller.list);
contactRoutes.patch("/:messageId", validate(statusSchema), controller.setStatus);
contactRoutes.delete("/:messageId", validate(messageIdSchema), controller.remove);
