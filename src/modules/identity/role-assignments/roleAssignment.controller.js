import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { ValidationError } from "../../../core/errors/ValidationError.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { assignRole, listRoleAssignments, removeRole } from "./roleAssignment.service.js";
import { listQuerySchema } from "./roleAssignment.validation.js";

export const list = asyncHandler(async (req, res) => {
  // Express 5 makes req.query read-only, so validate() cannot replace it.
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    throw new ValidationError(
      "Invalid input",
      query.error.issues.map(({ path, message }) => ({ field: path.join("."), message })),
    );
  }
  const { page, limit } = query.data;
  const result = await listRoleAssignments(req.auth, query.data);
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, { ...result, page, limit });
});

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
