import {
  REFRESH_COOKIE,
  refreshCookieOptions,
} from "../../../config/cookie.config.js";
import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { jwtConfig } from "../../../config/jwt.config.js";
import { ERROR_CODES } from "../../../constants/errorCodes.constants.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { UnauthorizedError } from "../../../core/errors/UnauthorizedError.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeUser } from "../users/user.serializer.js";
import { serializeLogin, serializeTokens } from "./auth.serializer.js";
import * as authService from "./auth.service.js";

const CODE_SENT = "If the email can be used, a code is on its way";

const clientOf = (req) => ({ ip: req.ip, userAgent: req.get("user-agent") });

const setRefreshCookie = (res, { refreshToken }) =>
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...refreshCookieOptions,
    maxAge: jwtConfig.refresh.ttl * 1000,
  });

const sendLogin = (res, statusCode, login, message) => {
  setRefreshCookie(res, login.tokens);
  return APIRES(res, statusCode, serializeLogin(login), message);
};

export const registeruser = asyncHandler(async (req, res) =>
  APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    await authService.register(req.body),
    CODE_SENT,
  ),
);

export const verifyRegistration = asyncHandler(async (req, res) => {
  const login = await authService.verifyRegistration(req.body, clientOf(req));
  return sendLogin(res, HTTP_STATUS_CODE.CREATED, login, "Account created");
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginWithPassword(req.body, clientOf(req));
  return sendLogin(res, HTTP_STATUS_CODE.SUCCESS, result, "Signed in");
});

export const requestLoginOtp = asyncHandler(async (req, res) =>
  APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    await authService.requestLoginOtp(req.body),
    CODE_SENT,
  ),
);

export const verifyLoginOtp = asyncHandler(async (req, res) => {
  const result = await authService.verifyLoginOtp(req.body, clientOf(req));
  return sendLogin(res, HTTP_STATUS_CODE.SUCCESS, result, "Signed in");
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE];
  if (!token)
    throw new UnauthorizedError(
      "Please sign in",
      ERROR_CODES.INVALID_REFRESH_TOKEN,
    );

  const tokens = await authService.refreshTokens(token);
  setRefreshCookie(res, tokens);
  return APIRES(
    res,
    HTTP_STATUS_CODE.SUCCESS,
    serializeTokens(tokens),
    "Token refreshed",
  );
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE];
  if (token) await authService.logout(token);
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Signed out");
});

export const me = asyncHandler(async (req, res) => {
  const { user, roles, permissions } = await authService.getCurrentUser(
    req.auth.userId,
  );
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, {
    ...serializeUser(user),
    roles,
    permissions,
  });
});
