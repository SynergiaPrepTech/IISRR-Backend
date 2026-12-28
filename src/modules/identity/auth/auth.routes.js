import { Router } from "express";
import { authenticate } from "../../../middlewares/authenticate.middleware.js";
import { checkOrigin } from "../../../middlewares/csrf.middleware.js";
import { rateLimit } from "../../../middlewares/rateLimit.middleware.js";
import { validate } from "../../../middlewares/validate.middleware.js";
import * as controller from "./auth.controller.js";
import {
  loginSchema,
  registerSchema,
  requestOtpSchema,
  verifyOtpSchema,
} from "./auth.validation.js";

const QUARTER_HOUR = 15 * 60;

const signInLimit = rateLimit({
  name: "sign-in",
  max: 50,
  window: QUARTER_HOUR,
});
const passwordLimit = rateLimit({
  name: "password",
  max: 10,
  window: QUARTER_HOUR,
  keyOf: (req) => `${req.ip}:${req.body.email}`,
});
const refreshLimit = rateLimit({
  name: "refresh",
  max: 300,
  window: QUARTER_HOUR,
});

export const authRoutes = Router();

authRoutes
  .use(checkOrigin)
  .post(
    "/register",
    signInLimit,
    validate(registerSchema),
    controller.registeruser,
  )
  .post(
    "/register/verify",
    signInLimit,
    validate(verifyOtpSchema),
    controller.verifyRegistration,
  )
  .post(
    "/login",
    signInLimit,
    validate(loginSchema),
    passwordLimit,
    controller.login,
  )
  .post(
    "/login/otp",
    signInLimit,
    validate(requestOtpSchema),
    controller.requestLoginOtp,
  )
  .post(
    "/login/otp/verify",
    signInLimit,
    validate(verifyOtpSchema),
    controller.verifyLoginOtp,
  )
  .post("/refresh", refreshLimit, controller.refresh)
  .post("/logout", controller.logout)
  .get("/me", authenticate, controller.me);
