import { randomUUID } from "node:crypto";
import { readdir, rm } from "node:fs/promises";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { storageConfig } from "../../../src/config/storage.config.js";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

const { directory } = storageConfig.courseNotes;
// Files the developer uploaded must survive the tests.
vi.mock("../../../src/config/storage.config.js", async (load) => {
  const { storageConfig } = await load();
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = join(tmpdir(), `iisrr-test-${process.pid}-notes`);
  return { storageConfig: { ...storageConfig, courseNotes: { directory, maxBytes: 1024 } } };
});

const clear = async () => {
  await query("DELETE FROM enrollments");
  await query("DELETE FROM courses");
  await rm(directory, { recursive: true, force: true });
};
beforeEach(async () => {
  await resetDatabases();
  await clear();
});
afterAll(async () => {
  await clear();
  await closeDatabases();
});

const PDF = Buffer.from("%PDF-1.4 week one");
const as = (req, { token }) => req.set("Authorization", `Bearer ${token}`);
const files = () => readdir(directory).catch(() => []);
const addCourse = async () => {
  const id = randomUUID();
  await query("INSERT INTO courses (id, title, fee, status) VALUES (?, 'Research', 1500, 'published')", [id]);
  return id;
};
const pathOf = (courseId) => `/api/v1/courses/${courseId}/notes`;
const add = (actor, courseId, title = "Week 1", file = PDF) =>
  as(api().post(pathOf(courseId)), actor).field("title", title).attach("file", file, "any.txt");
const enrol = (user, courseId, status) =>
  query(
    `INSERT INTO enrollments (id, user_id, course_id, status, course_fee, amount_paid, payment_method,
       transaction_reference, paid_on, receipt_file)
     VALUES (?, ?, ?, ?, 1500, 1500, 'upi', 'x', '2026-01-01', 'x.pdf')`,
    [randomUUID(), user.id, courseId, status],
  );

test("notes are added, listed, downloaded and deleted", async () => {
  const actor = await signIn(await createUser(ROLES.COURSE_ADMIN));
  const course = await addCourse();
  const added = await add(actor, course, "Week 1: sampling");
  expect(added.status).toBe(201);
  expect(added.body.data).toEqual({ id: expect.any(String), title: "Week 1: sampling", size: PDF.length, createdAt: expect.any(String) });
  await add(actor, course, "Week 2");
  const { data } = (await as(api().get(pathOf(course)), actor)).body;
  expect(data.map(({ title }) => title)).toEqual(["Week 1: sampling", "Week 2"]);

  const one = `${pathOf(course)}/${data[0].id}`;
  const file = await as(api().get(`${one}/file`), actor);
  expect(file.headers["content-type"]).toBe("application/pdf");
  expect(file.headers["cache-control"]).toBe("private, no-store");
  expect(file.headers["content-disposition"]).toContain("attachment");
  expect(file.body).toEqual(PDF);
  // Another course does not lead to it.
  expect((await as(api().get(`${pathOf(await addCourse())}/${data[0].id}/file`), actor)).status).toBe(404);

  expect((await as(api().delete(one), actor)).status).toBe(200);
  expect(await files()).toHaveLength(1);
  await as(api().delete(`/api/v1/courses/${course}`), actor);
  expect(await files()).toEqual([]);
});

test("only people with an approved application for the course read its notes", async () => {
  const admin = await signIn(await createUser(ROLES.COURSE_ADMIN));
  const [course, other] = [await addCourse(), await addCourse()];
  const { id } = (await add(admin, course)).body.data;
  const person = async (courseId, status, ...roles) => {
    const user = await createUser(...roles);
    if (status) await enrol(user, courseId, status);
    return signIn(user);
  };
  const statuses = async (actor) => [
    (await as(api().get(pathOf(course)), actor)).status,
    (await as(api().get(`${pathOf(course)}/${id}/file`), actor)).status,
  ];
  const student = await person(course, "approved", ROLES.STUDENT);
  expect(await statuses(student)).toEqual([200, 200]);
  for (const actor of [
    await person(other, "approved", ROLES.STUDENT),
    await person(course, "pending", ROLES.STUDENT),
    await person(course, "rejected", ROLES.STUDENT),
    await person(),
    await person(null, null, ROLES.SUPER_ADMIN),
  ])
    expect(await statuses(actor)).toEqual([403, 403]);
  expect((await api().get(pathOf(course))).status).toBe(401);
  expect((await add(student, course)).status).toBe(403);
  expect((await as(api().delete(`${pathOf(course)}/${id}`), student)).status).toBe(403);
});

test("the public course and list do not mention the notes", async () => {
  const actor = await signIn(await createUser(ROLES.COURSE_ADMIN));
  const course = await addCourse();
  await add(actor, course, "Secret title");
  for (const path of ["", `/${course}`]) {
    const { status, text } = await api().get(`/api/v1/courses${path}`);
    expect(status).toBe(200);
    expect(text).not.toContain("Secret title");
    expect(text).not.toContain("course-notes");
  }
});

test("a note that is not a small enough PDF with a title is refused", async () => {
  const actor = await signIn(await createUser(ROLES.COURSE_ADMIN));
  const course = await addCourse();
  for (const [title, file, field] of [
    [" ", PDF, "title"],
    ["x".repeat(151), PDF, "title"],
    ["Week 1", Buffer.from("<html>"), "file"],
    ["Week 1", Buffer.concat([PDF, Buffer.alloc(1024)]), "file"],
  ]) {
    const response = await add(actor, course, title, file);
    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe(field);
  }
  expect((await add(actor, randomUUID())).status).toBe(404);
  expect(await files()).toEqual([]);
});
