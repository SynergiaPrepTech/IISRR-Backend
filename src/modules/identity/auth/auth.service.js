import { randomUUID } from "node:crypto";
import { securityConfig } from "../../../config/security.config.js";
import { ERROR_CODES } from "../../../constants/errorCodes.constants.js";
import { ForbiddenError } from "../../../core/errors/ForbiddenError.js";
import { UnauthorizedError } from "../../../core/errors/UnauthorizedError.js";
import { sendEmail } from "../../../integrations/email/nodemailer.provider.js";
import { logger } from "../../../utils/logger.js";
import {
  loadRoles,
  permissionsFor,
} from "../permissions/permission.resolver.js";
import { ROTATION } from "../sessions/session.constants.js";
import { sessionRepository } from "../sessions/session.repository.js";
import { createSession, rotateSession } from "../sessions/session.service.js";
import { USER_STATUS } from "../users/user.constants.js";
import { userRepository } from "../users/user.repository.js";
import { OTP_PURPOSE } from "./auth.constants.js";
import { consumeOtp, createOtp, limitOtpSends } from "./otp.service.js";
import { hashPassword, verifyPassword } from "./password.service.js";
import { issueTokens, verifyRefreshToken } from "./token.service.js";

// Not awaited: waiting for SMTP would make requests for registered emails
// measurably slower than for unknown ones.
const sendAuthEmail = (to, subject, data) => {
  sendEmail({
    to,
    subject,
    template: "auth/verifyEmail",
    data: {
      heading: subject,
      minutes: Math.ceil(securityConfig.otp.ttl / 60),
      ...data,
    },
  }).catch((error) =>
    logger.error("Auth email failed", { subject, error: error.message }),
  );
};

const assertActive = (user) => {
  if (user.status !== USER_STATUS.ACTIVE) {
    throw new ForbiddenError(
      "This account is suspended",
      ERROR_CODES.ACCOUNT_SUSPENDED,
    );
  }
};

const startSession = async (user, client) => {
  assertActive(user);
  const session = await createSession(user.id, client);
  await userRepository.touchLogin(user.id);
  return { user, tokens: issueTokens({ userId: user.id, ...session }) };
};

// The account is only created once the code is confirmed, so nobody can
// reserve someone else's email with a password of their own.
export const register = async ({ fullName, email, password }) => {
  await limitOtpSends(OTP_PURPOSE.REGISTER, email);
  const passwordHash = await hashPassword(password);

  if (await userRepository.findByEmail(email)) {
    sendAuthEmail(email, "You already have an IISRR account", {
      message:
        "Someone tried to register with this email. You can sign in instead.",
    });
    return { challengeId: randomUUID() };
  }

  const { challengeId, code } = await createOtp(OTP_PURPOSE.REGISTER, {
    fullName,
    email,
    passwordHash,
  });
  sendAuthEmail(email, "Verify your email", {
    message: "Use this code to finish creating your IISRR account.",
    code,
  });
  return { challengeId };
};

export const verifyRegistration = async ({ challengeId, code }, client) => {
  const details = await consumeOtp(OTP_PURPOSE.REGISTER, challengeId, code);
  return startSession(await userRepository.create(details), client);
};

export const loginWithPassword = async ({ email, password }, client) => {
  const user = await userRepository.findByEmail(email);
  if (!(await verifyPassword(password, user?.passwordHash))) {
    throw new UnauthorizedError(
      "Wrong email or password",
      ERROR_CODES.INVALID_CREDENTIALS,
    );
  }
  return startSession(user, client);
};

// Answers the same way for unknown emails: a challenge that can never succeed.
export const requestLoginOtp = async ({ email }) => {
  await limitOtpSends(OTP_PURPOSE.LOGIN, email);
  const user = await userRepository.findByEmail(email);
  if (!user) return { challengeId: randomUUID() };

  const { challengeId, code } = await createOtp(OTP_PURPOSE.LOGIN, {
    userId: user.id,
  });
  sendAuthEmail(email, "Your sign-in code", {
    message: "Use this code to sign in to IISRR.",
    code,
  });
  return { challengeId };
};

export const verifyLoginOtp = async ({ challengeId, code }, client) => {
  const { userId } = await consumeOtp(OTP_PURPOSE.LOGIN, challengeId, code);
  const user = await userRepository.findById(userId);
  if (!user) throw new UnauthorizedError();
  return startSession(user, client);
};

export const refreshTokens = async (refreshToken) => {
  const { sub: userId, sid: sessionId, jti } = verifyRefreshToken(refreshToken);

  const user = await userRepository.findById(userId);
  if (!user)
    throw new UnauthorizedError(
      "Please sign in again",
      ERROR_CODES.INVALID_REFRESH_TOKEN,
    );
  assertActive(user);

  const { result, refreshId } = await rotateSession(sessionId, jti);
  if (result === ROTATION.ROTATED)
    return issueTokens({ userId, sessionId, refreshId });

  if (result === ROTATION.ALREADY_ROTATED) {
    throw new UnauthorizedError(
      "Token was just refreshed",
      ERROR_CODES.TOKEN_ALREADY_ROTATED,
    );
  }
  if (result === ROTATION.REUSED) {
    logger.warn("Refresh token reused, session ended", { userId, sessionId });
    throw new UnauthorizedError(
      "Please sign in again",
      ERROR_CODES.TOKEN_REUSED,
    );
  }
  throw new UnauthorizedError(
    "Please sign in again",
    ERROR_CODES.INVALID_REFRESH_TOKEN,
  );
};

export const logout = async (refreshToken) => {
  let claims;
  try {
    claims = verifyRefreshToken(refreshToken);
  } catch {
    return; // Already invalid, nothing to end.
  }
  await sessionRepository.remove(claims.sub, claims.sid);
};

export const getCurrentUser = async (userId) => {
  const user = await userRepository.findById(userId);
  if (!user) throw new UnauthorizedError();
  const roles = await loadRoles(userId);
  return { user, roles, permissions: permissionsFor(roles) };
};
