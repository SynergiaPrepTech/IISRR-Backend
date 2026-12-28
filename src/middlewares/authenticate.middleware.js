import { UnauthorizedError } from "../core/errors/UnauthorizedError.js";
import { verifyAccessToken } from "../modules/identity/auth/token.service.js";
import { isSessionActive } from "../modules/identity/sessions/session.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// The signature proves who the token was issued to; the Redis lookup proves the
// session has not been ended since, so sign-out and suspension work at once.
export const authenticate = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.get("authorization") ?? "").split(" ");
  if (scheme.toLowerCase() !== "bearer" || !token)
    throw new UnauthorizedError();

  const { sub: userId, sid: sessionId } = verifyAccessToken(token);
  if (!(await isSessionActive(sessionId, userId))) {
    throw new UnauthorizedError("Your session has ended, please sign in again");
  }

  req.auth = { userId, sessionId };
  next();
});
