import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { assignRole, removeRole } from "./roleAssignment.service.js";

export const assign = asyncHandler(async (req, res) => {
  const assignment = await assignRole(req.auth, req.body);
  res.locals.audit = {
    targetId: assignment.userId,
    details: { change: "assigned", role: assignment.role },
  };
  return APIRES(res, HTTP_STATUS_CODE.CREATED, assignment, "Role assigned");
});

export const remove = asyncHandler(async (req, res) => {
  await removeRole(req.auth, req.params);
  res.locals.audit = {
    targetId: req.params.userId,
    details: { change: "removed", role: req.params.role },
  };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Role removed");
});
