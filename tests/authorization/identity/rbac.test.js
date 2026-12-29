import express from "express";
import request from "supertest";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { PERMISSIONS } from "../../../src/constants/permissions.constants.js";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { authenticate } from "../../../src/middlewares/authenticate.middleware.js";
import { authorize } from "../../../src/middlewares/authorize.middleware.js";
import { errorHandler } from "../../../src/middlewares/errorHandler.middleware.js";
import { ROLE_PERMISSIONS } from "../../../src/modules/identity/permissions/permission.registry.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, post, signIn } from "../../setup/testServer.js";

beforeEach(resetDatabases);
afterAll(closeDatabases);

const as = (req, { token }) => req.set("Authorization", `Bearer ${token}`);
const assign = (actor, user, role) =>
  as(post("/role-assignments", { email: user.email, role }), actor);
const me = (actor) => as(api().get("/api/v1/auth/me"), actor);

test("every permission is known and granted to some role", () => {
  const granted = Object.values(ROLE_PERMISSIONS).flat();
  expect(granted).not.toContain(undefined);
  expect(new Set(granted)).toEqual(new Set(Object.values(PERMISSIONS)));
});

test.each([
  [ROLES.SUPER_ADMIN, ROLES.FINANCE_MANAGER, 201],
  [ROLES.SUPER_ADMIN, ROLES.SUPER_ADMIN, 403],
  [ROLES.SUPER_ADMIN, ROLES.REVIEWER, 403],
  [ROLES.MEMBERSHIP_MANAGER, ROLES.MEMBER, 201],
  [ROLES.EDITOR_IN_CHIEF, ROLES.REVIEWER, 201],
  [ROLES.EDITOR_IN_CHIEF, ROLES.ACCOUNTANT, 403],
  [ROLES.FINANCE_MANAGER, ROLES.ACCOUNTANT, 201],
  [ROLES.COURSE_ADMIN, ROLES.INSTRUCTOR, 201],
  [ROLES.MEMBER, ROLES.MEMBER, 403],
])("%s assigning %s gives %i", async (actorRole, role, status) => {
  const actor = await signIn(await createUser(actorRole));
  expect((await assign(actor, await createUser(), role)).status).toBe(status);
});

test("role changes apply to signed-in users at once and are audited", async () => {
  const adminUser = await createUser(ROLES.MEMBERSHIP_MANAGER);
  const admin = await signIn(adminUser);
  const user = await createUser();
  const session = await signIn(user);
  expect((await me(session)).body.data.roles).toEqual(["user"]);

  await assign(admin, user, ROLES.MEMBER);
  const { roles, permissions } = (await me(session)).body.data;
  expect(roles).toEqual(["user", "member"]);
  expect(permissions).toContain(PERMISSIONS.MEMBERSHIP_RENEW);

  const path = `/api/v1/role-assignments/${user.id}/member`;
  expect((await as(api().delete(path), admin)).status).toBe(200);
  expect((await me(session)).body.data.roles).toEqual(["user"]);

  await vi.waitFor(async () => {
    const rows = await query("SELECT * FROM audit_logs ORDER BY id");
    expect(rows.map((row) => row.details.change)).toEqual(["assigned", "removed"]);
    expect(rows[0]).toMatchObject({ actor_id: adminUser.id, target_id: user.id });
  });
});

test("suspending an account signs it out and blocks new logins", async () => {
  const adminUser = await createUser(ROLES.SUPER_ADMIN);
  const admin = await signIn(adminUser);
  const user = await createUser();
  const session = await signIn(user);
  const setStatus = (actor, id, status) =>
    as(api().patch(`/api/v1/users/${id}/status`).send({ status }), actor);

  expect((await setStatus(session, adminUser.id, "suspended")).status).toBe(403);
  expect((await setStatus(admin, adminUser.id, "suspended")).status).toBe(403);
  expect((await setStatus(admin, user.id, "suspended")).status).toBe(200);

  expect((await me(session)).status).toBe(401);
  expect((await post("/auth/refresh").set("Cookie", session.cookie)).status).toBe(403);
  await expect(signIn(user)).rejects.toThrow();

  await setStatus(admin, user.id, "active");
  expect((await signIn(user)).token).toBeTruthy();
});

test("record check: owners and listed managers pass, others do not", async () => {
  const owner = await createUser(ROLES.CO_EDITOR);
  const app = express();
  app.get(
    "/",
    authenticate,
    authorize(PERMISSIONS.REVIEWER_ASSIGN, {
      isOwner: (req) => req.auth.userId === owner.id,
      managers: [ROLES.EDITOR_IN_CHIEF],
    }),
    (req, res) => res.json({}),
  );
  app.use(errorHandler);
  const visit = async (user) => (await as(request(app).get("/"), await signIn(user))).status;

  expect(await visit(owner)).toBe(200);
  expect(await visit(await createUser(ROLES.CO_EDITOR))).toBe(403);
  expect(await visit(await createUser(ROLES.CO_EDITOR, ROLES.EDITOR_IN_CHIEF))).toBe(200);
  // A manager without the permission itself is still refused.
  expect(await visit(await createUser(ROLES.EDITOR_IN_CHIEF))).toBe(403);
});
