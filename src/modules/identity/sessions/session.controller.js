import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeSession } from "./session.serializer.js";
import { listSessions, revokeAllSessions, revokeSession } from "./session.service.js";

export const list = asyncHandler(async (req, res) => {
  const sessions = await listSessions(req.auth.userId);
  const data = sessions.map((session) => serializeSession(session, req.auth.sessionId));
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, data);
});

export const revoke = asyncHandler(async (req, res) => {
  await revokeSession(req.auth.userId, req.params.sessionId);
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Session ended");
});

export const revokeAll = asyncHandler(async (req, res) => {
  await revokeAllSessions(req.auth.userId);
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Signed out on all devices");
});
