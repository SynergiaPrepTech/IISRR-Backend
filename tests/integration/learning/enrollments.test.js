import { randomUUID } from "node:crypto";
import { readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

// Keeps test receipts out of the real storage folder.
vi.mock("../../../src/config/storage.config.js", async (load) => {
  const os = await import("node:os");
  const path = await import("node:path");
  return {
    storageConfig: {
      ...(await load()).storageConfig,
      receipts: {
        directory: path.join(os.tmpdir(), `iisrr-test-receipts-${process.pid}`),
        maxBytes: 1024 * 1024,
      },
    },
  };
});

const directory = join(tmpdir(), `iisrr-test-receipts-${process.pid}`);
const URL = "/api/v1/enrollments";
const PDF = Buffer.from("%PDF-1.4 test receipt");
const storedFiles = () => readdir(directory).catch(() => []);

let courseId;
beforeEach(async () => {
  await resetDatabases();
  await query("DELETE FROM courses");
  await rm(directory, { recursive: true, force: true });
  courseId = await createCourse();
});
afterAll(async () => {
  await query("DELETE FROM enrollments");
  await query("DELETE FROM courses");
  await rm(directory, { recursive: true, force: true });
  await closeDatabases();
});

const createCourse = async (status = "published") => {
  const id = randomUUID();
  await query("INSERT INTO courses (id, title, fee, status) VALUES (?, ?, ?, ?)", [
    id,
    "Research Methods",
    1500,
    status,
  ]);
  return id;
};

const as = (req, { token }) => req.set("Authorization", `Bearer ${token}`);
const get = (actor, path = "") => as(api().get(URL + path), actor);
const decide = (actor, id, body) => as(api().patch(`${URL}/${id}/decision`), actor).send(body);
const apply = (actor, fields = {}, file = PDF) => {
  const req = as(api().post(URL), actor).field({
    courseId,
    amountPaid: "1500.50",
    paymentMethod: "upi",
    transactionReference: "UTR123",
    paidOn: "2026-01-15",
    ...fields,
  });
  return file ? req.attach("receipt", file, "receipt.pdf") : req;
};
const member = async (...roles) => {
  const user = await createUser(...roles);
  return { ...(await signIn(user)), user };
};
const rolesOf = async (actor) =>
  (await as(api().get("/api/v1/auth/me"), actor)).body.data.roles;

test("admin sees the receipt and details, and approval gives access", async () => {
  const user = await member();
  const admin = await member(ROLES.COURSE_ADMIN);

  const applied = await apply(user);
  expect(applied.status).toBe(201);
  expect(applied.body.data.status).toBe("pending");
  const { id } = applied.body.data;
  expect(await rolesOf(user)).toEqual(["user"]);

  const pending = await get(admin, "?status=pending");
  expect(pending.body.data).toMatchObject({ total: 1, page: 1, items: [{ id }] });
  expect((await get(admin, "?status=approved")).body.data.total).toBe(0);

  expect((await get(admin, `/${id}`)).body.data).toMatchObject({
    user: { id: user.user.id, email: user.user.email },
    course: { id: courseId, title: "Research Methods" },
    payment: {
      courseFee: 1500,
      amountPaid: 1500.5,
      method: "upi",
      transactionReference: "UTR123",
      paidOn: "2026-01-15",
    },
  });
  const receipt = await get(admin, `/${id}/receipt`);
  expect(receipt.status).toBe(200);
  expect(receipt.headers["content-type"]).toBe("application/pdf");
  expect(Buffer.from(receipt.body)).toEqual(PDF);

  const approved = await decide(admin, id, { status: "approved" });
  expect(approved.status).toBe(200);
  expect(approved.body.data).toMatchObject({ status: "approved", decidedBy: admin.user.id });
  expect(await rolesOf(user)).toEqual(["user", "student"]);
  expect((await get(user, "/me")).body.data).toMatchObject([{ id, status: "approved" }]);

  expect((await decide(admin, id, { status: "rejected", reason: "Late" })).status).toBe(409);
  expect((await apply(user)).status).toBe(409);
});

test("rejection needs a reason, gives no access and allows a new application", async () => {
  const user = await member();
  const admin = await member(ROLES.COURSE_ADMIN);
  const { id } = (await apply(user)).body.data;

  expect((await decide(admin, id, { status: "rejected" })).status).toBe(400);
  expect((await decide(admin, id, { status: "rejected", reason: "Unreadable" })).status).toBe(200);
  expect(await rolesOf(user)).toEqual(["user"]);
  expect((await get(user, "/me")).body.data).toMatchObject([
    { status: "rejected", rejectionReason: "Unreadable" },
  ]);
  expect((await apply(user)).status).toBe(201);
});

test("applicants cannot use admin routes or see each other's receipts", async () => {
  const user = await member();
  const other = await member();
  const { id } = (await apply(user)).body.data;

  expect((await get(user, `/${id}/receipt`)).status).toBe(200);
  expect((await get(other, `/${id}/receipt`)).status).toBe(403);
  expect((await get(other, "/me")).body.data).toEqual([]);
  expect((await get(user)).status).toBe(403);
  expect((await get(user, `/${id}`)).status).toBe(403);
  expect((await decide(user, id, { status: "approved" })).status).toBe(403);
  expect((await api().get(URL)).status).toBe(401);
});

test("an admin cannot decide their own application", async () => {
  const admin = await member(ROLES.COURSE_ADMIN);
  const { id } = (await apply(admin)).body.data;
  expect((await decide(admin, id, { status: "approved" })).status).toBe(403);
});

test("bad applications are refused and leave no file behind", async () => {
  const user = await member();
  const refused = [
    [{}, null, 400],
    [{}, Buffer.from("<script>alert(1)</script>"), 400],
    [{}, Buffer.concat([PDF, Buffer.alloc(1024 * 1024)]), 400],
    [{ amountPaid: "0" }, PDF, 400],
    [{ paidOn: "2999-01-01" }, PDF, 400],
    [{ courseId: randomUUID() }, PDF, 404],
    [{ courseId: await createCourse("draft") }, PDF, 404],
  ];
  for (const [fields, file, status] of refused) {
    expect((await apply(user, fields, file)).status).toBe(status);
  }
  expect(await storedFiles()).toEqual([]);
});

test("simultaneous requests create one application and one decision", async () => {
  const user = await member();
  const admin = await member(ROLES.COURSE_ADMIN);
  const applied = await Promise.all([apply(user), apply(user), apply(user)]);
  expect(applied.map(({ status }) => status).sort()).toEqual([201, 409, 409]);
  expect(await storedFiles()).toHaveLength(1);

  const { id } = applied.find(({ status }) => status === 201).body.data;
  const decided = await Promise.all([
    decide(admin, id, { status: "approved" }),
    decide(admin, id, { status: "rejected", reason: "No" }),
  ]);
  expect(decided.map(({ status }) => status).sort()).toEqual([200, 409]);
});

test("invalid list filters are refused", async () => {
  const admin = await member(ROLES.COURSE_ADMIN);
  expect((await get(admin, "?status=unknown")).status).toBe(400);
  expect((await get(admin, "?limit=1000")).status).toBe(400);
});
