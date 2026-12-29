import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeUser } from "./user.serializer.js";
import { setUserStatus } from "./user.service.js";

export const updateStatus = asyncHandler(async (req, res) => {
  const user = await setUserStatus(req.auth, req.params.userId, req.body.status);
  res.locals.audit = { targetId: user.id, details: { status: user.status } };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeUser(user), "Status updated");
});
