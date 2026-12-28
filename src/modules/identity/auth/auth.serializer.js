import { serializeUser } from "../users/user.serializer.js";

// The refresh token is left out: it only travels in the httpOnly cookie.
export const serializeTokens = ({ accessToken, expiresIn }) => ({ accessToken, expiresIn });

export const serializeLogin = ({ user, tokens }) => ({
  user: serializeUser(user),
  ...serializeTokens(tokens),
});
