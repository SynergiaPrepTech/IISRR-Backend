// SUPER_ADMIN_EMAIL=... SUPER_ADMIN_NAME=... SUPER_ADMIN_PASSWORD=... npm run create:super-admin
// If the email is already registered, only the role is added.
import { pool } from "../src/core/database/connection.js";
import { assertDatabaseEnvironment } from "../src/core/database/environment.js";
import { redis } from "../src/config/redis.config.js";
import { ROLES } from "../src/constants/roles.constants.js";
import {
  registerSchema,
  requestOtpSchema,
} from "../src/modules/identity/auth/auth.validation.js";
import { hashPassword } from "../src/modules/identity/auth/password.service.js";
import { clearRoleCache } from "../src/modules/identity/permissions/permission.resolver.js";
import { roleAssignmentRepository } from "../src/modules/identity/role-assignments/roleAssignment.repository.js";
import { userRepository } from "../src/modules/identity/users/user.repository.js";

const { SUPER_ADMIN_EMAIL, SUPER_ADMIN_NAME, SUPER_ADMIN_PASSWORD } =
  process.env;

try {
  await assertDatabaseEnvironment();
  await redis.connect();
  const { email } = requestOtpSchema.body.parse({ email: SUPER_ADMIN_EMAIL });
  let user = await userRepository.findByEmail(email);
  if (!user) {
    const { fullName, password } = registerSchema.body.parse({
      email,
      fullName: SUPER_ADMIN_NAME,
      password: SUPER_ADMIN_PASSWORD,
    });
    user = await userRepository.create({
      fullName,
      email,
      passwordHash: await hashPassword(password),
    });
  }
  await roleAssignmentRepository.add(user.id, ROLES.SUPER_ADMIN, null);
  await clearRoleCache(user.id);
  console.log(`${email} is a Super Admin`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await Promise.allSettled([pool.end(), redis.quit()]);
}
