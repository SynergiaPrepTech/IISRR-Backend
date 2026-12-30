import { ForbiddenError } from "../../../core/errors/ForbiddenError.js";
import { NotFoundError } from "../../../core/errors/NotFoundError.js";
import {
  assignableRoles,
  canAssignRole,
  clearRoleCache,
} from "../permissions/permission.resolver.js";
import { userRepository } from "../users/user.repository.js";
import { roleAssignmentRepository } from "./roleAssignment.repository.js";

const assertCanAssign = (actor, role) => {
  if (!canAssignRole(actor.roles, role)) {
    throw new ForbiddenError(`You cannot manage the role "${role}"`);
  }
};

// Managers see only the roles they can hand out.
export const listRoleAssignments = async (actor, { role, ...filter }) => {
  if (role) assertCanAssign(actor, role);
  const assignable = assignableRoles(actor.roles);
  const page = await roleAssignmentRepository.findPage({
    ...filter,
    roles: role ? [role] : assignable,
  });
  return { ...page, assignableRoles: assignable };
};

export const assignRole = async (actor, { email, role }) => {
  assertCanAssign(actor, role);
  const user = await userRepository.findByEmail(email);
  if (!user) throw new NotFoundError("User not found");

  await roleAssignmentRepository.add(user.id, role, actor.userId);
  await clearRoleCache(user.id);
  return { userId: user.id, role };
};

export const removeRole = async (actor, { userId, role }) => {
  assertCanAssign(actor, role);
  if (!(await roleAssignmentRepository.remove(userId, role))) {
    throw new NotFoundError("Role assignment not found");
  }
  await clearRoleCache(userId);
};
