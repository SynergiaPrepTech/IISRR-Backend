import { randomUUID } from "node:crypto";
import { readdir, rm } from "node:fs/promises";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { storageConfig } from "../../../src/config/storage.config.js";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

const URL_PATH = "/api/v1/instructors";
const { directory } = storageConfig.instructorPhotos;
// Files the developer uploaded must survive the tests.
vi.mock("../../../src/config/storage.config.js", async (load) => {
  const { storageConfig } = await load();
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = join(tmpdir(), `iisrr-test-${process.pid}-instructors`);
  return {
    storageConfig: { ...storageConfig, instructorPhotos: { directory, maxBytes: 1024 } },
  };
});

const clear = async () => {
  await query("DELETE FROM courses");
  await query("DELETE FROM instructors");
  await query("DELETE FROM institutes");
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

const as = (req, { token }) => req.set("Authorization", `Bearer ${token}`);
const admin = async (role = ROLES.COURSE_ADMIN) => signIn(await createUser(role));
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const files = () => readdir(directory).catch(() => []);
const details = {
  name: "Dr. Test Person",
  designation: "Professor",
  expertise: ["Statistics", "Survey design"],
  biography: "Teaches methods.",
  links: [{ label: "Website", url: "https://person.example" }],
};
const add = async (actor, change) =>
  (await as(api().post(URL_PATH), actor).send({ ...details, ...change })).body.data;
const addInstitute = async (name) => {
  const id = randomUUID();
  await query("INSERT INTO institutes (id, name) VALUES (?, ?)", [id, name]);
  return id;
};

test("a course admin adds, edits and deletes an instructor", async () => {
  const actor = await admin();
  const instituteId = await addInstitute("Test Institute");
  const added = await as(api().post(URL_PATH), actor).send({ ...details, instituteId });
  expect(added.status).toBe(201);
  const { id } = added.body.data;
  expect(added.body.data).toEqual({ id, ...details, institute: { id: instituteId, name: "Test Institute" }, photo: null });
  expect((await api().get(URL_PATH)).body.data).toEqual([added.body.data]);
  expect((await api().get(`${URL_PATH}/${id}`)).body.data).toEqual(added.body.data);

  // What is left out is cleared.
  const edited = await as(api().put(`${URL_PATH}/${id}`), actor).send({ name: "Renamed" });
  expect(edited.body.data).toEqual({ id, name: "Renamed", designation: null, institute: null, expertise: [], biography: null, links: [], photo: null });
  expect((await as(api().delete(`${URL_PATH}/${id}`), actor)).status).toBe(200);
  expect((await api().get(`${URL_PATH}/${id}`)).status).toBe(404);
});

test("an instructor who teaches a course cannot be deleted", async () => {
  const actor = await admin();
  const { id } = await add(actor);
  const course = (await as(api().post("/api/v1/courses"), actor).send({ title: "Ethics", fee: "1", instructorIds: [id] })).body.data;
  const refused = await as(api().delete(`${URL_PATH}/${id}`), actor);
  expect(refused.status).toBe(409);
  expect(refused.body.message).toContain("teaches a course");
  expect((await as(api().delete(`/api/v1/courses/${course.id}`), actor)).status).toBe(200);
  expect((await as(api().delete(`${URL_PATH}/${id}`), actor)).status).toBe(200);
});

test("a photo is uploaded, replaced and removed with its file", async () => {
  const actor = await admin();
  const { id } = await add(actor);
  const upload = () => as(api().put(`${URL_PATH}/${id}/photo`), actor).attach("photo", png, "any.txt");
  const { photo } = (await upload()).body.data;
  expect(photo.alt).toBe(details.name);
  expect((await api().get(new URL(photo.src).pathname)).status).toBe(200);
  await upload();
  expect(await files()).toHaveLength(1);
  expect((await as(api().delete(`${URL_PATH}/${id}/photo`), actor)).body.data.photo).toBeNull();
  await upload();
  await as(api().delete(`${URL_PATH}/${id}`), actor);
  expect(await files()).toEqual([]);
});

test("other accounts are refused, and so are bad details", async () => {
  expect((await api().post(URL_PATH).send(details)).status).toBe(401);
  // The instructor role is an account that teaches; it does not edit the profiles.
  const teacher = await admin(ROLES.INSTRUCTOR);
  expect((await as(api().post(URL_PATH), teacher).send(details)).status).toBe(403);
  const actor = await admin();
  for (const change of [
    { name: "" },
    { instituteId: randomUUID() },
    { instituteId: "x" },
    { expertise: Array(21).fill("x") },
  ]) {
    const response = await as(api().post(URL_PATH), actor).send({ ...details, ...change });
    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe(Object.keys(change)[0]);
  }
  const unsafe = { ...details, links: [{ label: "x", url: "javascript:alert(1)" }] };
  expect((await as(api().post(URL_PATH), actor).send(unsafe)).status).toBe(400);
  expect((await api().get(URL_PATH)).body.data).toEqual([]);
});
