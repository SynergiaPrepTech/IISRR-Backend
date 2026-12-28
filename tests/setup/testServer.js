import { randomUUID } from "node:crypto";
import request from "supertest";
import { app } from "../../src/app.js";
import { hashPassword } from "../../src/modules/identity/auth/password.service.js";
import { roleAssignmentRepository } from "../../src/modules/identity/role-assignments/roleAssignment.repository.js";
import { userRepository } from "../../src/modules/identity/users/user.repository.js";

export const PASSWORD = "correct horse";
const passwordHash = hashPassword(PASSWORD);

export const api = () => request(app);
export const post = (path, body) => api().post(`/api/v1${path}`).send(body);
export const cookieOf = (response) =>
  response.headers["set-cookie"]?.[0].split(";")[0];

export const createUser = async (...roles) => {
  const user = await userRepository.create({
    fullName: "Test User",
    email: `${randomUUID()}@example.com`,
    passwordHash: await passwordHash,
  });
  for (const role of roles)
    await roleAssignmentRepository.add(user.id, role, null);
  return user;
};

export const signIn = async (user) => {
  const response = await post("/auth/login", {
    email: user.email,
    password: PASSWORD,
  });
  return { token: response.body.data.accessToken, cookie: cookieOf(response) };
};
