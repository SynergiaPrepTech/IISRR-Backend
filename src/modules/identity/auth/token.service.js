import jwt from "jsonwebtoken";
import { jwtConfig } from "../../../config/jwt.config.js";
import { ERROR_CODES } from "../../../constants/errorCodes.constants.js";
import { UnauthorizedError } from "../../../core/errors/UnauthorizedError.js";

const { algorithm, issuer, audience, access, refresh } = jwtConfig;

const sign = (claims, { secret, ttl }) =>
  jwt.sign(claims, secret, { algorithm, issuer, audience, expiresIn: ttl });

const verify = (token, { secret }, code) => {
  try {
    return jwt.verify(token, secret, { algorithms: [algorithm], issuer, audience });
  } catch {
    throw new UnauthorizedError("Please sign in again", code);
  }
};

export const issueTokens = ({ userId, sessionId, refreshId }) => ({
  accessToken: sign({ sub: userId, sid: sessionId }, access),
  refreshToken: sign({ sub: userId, sid: sessionId, jti: refreshId }, refresh),
  expiresIn: access.ttl,
});

export const verifyAccessToken = (token) => verify(token, access, ERROR_CODES.UNAUTHENTICATED);

export const verifyRefreshToken = (token) =>
  verify(token, refresh, ERROR_CODES.INVALID_REFRESH_TOKEN);
