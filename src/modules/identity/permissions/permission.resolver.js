import { redis } from "../../../config/redis.config.js";
import { securityConfig } from "../../../config/security.config.js";
import { CACHE_KEYS } from "../../../constants/cacheKeys.constants.js";
import { ASSIGNABLE_ROLES, ROLES } from "../../../constants/roles.constants.js";
import { roleAssignmentRepository } from "../role-assignments/roleAssignment.repository.js";
import { ROLE_PERMISSIONS } from "./permission.registry.js";

export const loadRoles = async (userId) => {
  const key = CACHE_KEYS.userRoles(userId);
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const roles = [
    ROLES.USER,
    ...(await roleAssignmentRepository.findRoles(userId)),
  ];
  await redis.set(
    key,
    JSON.stringify(roles),
    "EX",
    securityConfig.roleCacheTtl,
  );
  return roles;
};

export const clearRoleCache = (userId) =>
  redis.del(CACHE_KEYS.userRoles(userId));

export const permissionsFor = (roles) => [
  ...new Set(roles.flatMap((role) => ROLE_PERMISSIONS[role] ?? [])),
];

export const assignableRoles = (roles) => [
  ...new Set(roles.flatMap((role) => ASSIGNABLE_ROLES[role] ?? [])),
];

export const canAssignRole = (roles, target) =>
  roles.some((role) => ASSIGNABLE_ROLES[role]?.includes(target));
