import { randomUUID } from "node:crypto";
import { readdir, rm } from "node:fs/promises";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { storageConfig } from "../../../src/config/storage.config.js";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

const URL_PATH = "/api/v1/courses";
const { directory } = storageConfig.coursePhotos;
// Files the developer uploaded must survive the tests.
vi.mock("../../../src/config/storage.config.js", async (load) => {
  const { storageConfig } = await load();
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = join(tmpdir(), `iisrr-test-${process.pid}-courses`);
  return {
    storageConfig: { ...storageConfig, coursePhotos: { directory, maxBytes: 1024 } },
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
const content = {
  keyKnowledge: ["Design a survey", "Test a hypothesis"],
  importantNotes: ["Bring a laptop"],
  additionalDetails: [{ label: "Language", value: "English" }],
};
const addPeople = async () => {
  const [institute, first, second] = [randomUUID(), randomUUID(), randomUUID()];
  await query("INSERT INTO institutes (id, name) VALUES (?, 'Test Institute')", [institute]);
  for (const [id, name] of [[first, "Zoya"], [second, "Asha"]])
    await query("INSERT INTO instructors (id, name, expertise, links) VALUES (?, ?, '[]', '[]')", [id, name]);
  return { institute, first, second };
};

test("a course keeps its institute, its instructors in order, and its content", async () => {
  const actor = await admin();
  const { institute, first, second } = await addPeople();
  const body = { title: "Research", fee: "1500", ...content, instituteId: institute, instructorIds: [first, second] };
  const added = await as(api().post(URL_PATH), actor).send(body);
  expect(added.status).toBe(201);
  const course = added.body.data;
  expect(course).toMatchObject({ ...content, institute: { id: institute, name: "Test Institute", logo: null }, banner: null, thumbnail: null });
  expect(course.instructors).toEqual([
    { id: first, name: "Zoya", designation: null, photo: null },
    { id: second, name: "Asha", designation: null, photo: null },
  ]);
  const plain = (await as(api().post(URL_PATH), actor).send({ title: "Plain", fee: "1" })).body.data;
  expect(plain).toMatchObject({ institute: null, instructors: [], keyKnowledge: [], importantNotes: [], additionalDetails: [] });

  const edit = (change) => as(api().put(`${URL_PATH}/${course.id}`), actor).send({ ...body, ...change });
  expect((await edit({ instructorIds: [second, first] })).body.data.instructors.map(({ name }) => name)).toEqual(["Asha", "Zoya"]);
  // Left out is cleared.
  expect((await as(api().put(`${URL_PATH}/${course.id}`), actor).send({ title: "Research", fee: "1500" })).body.data).toMatchObject({ institute: null, instructors: [], keyKnowledge: [] });
});

test("a course that names somebody who is gone is not saved at all", async () => {
  const actor = await admin();
  const { first } = await addPeople();
  const body = { title: "Research", fee: "1500", instructorIds: [first] };
  const { id } = (await as(api().post(URL_PATH), actor).send(body)).body.data;
  const save = (change) => as(api().put(`${URL_PATH}/${id}`), actor).send({ ...body, title: "Changed", ...change });
  for (const change of [
    { instructorIds: [first, randomUUID()] },
    { instituteId: randomUUID() },
    { instructorIds: [first, first] },
    { keyKnowledge: [" "] },
    { importantNotes: Array(21).fill("x") },
  ]) {
    const response = await save(change);
    expect(response.status).toBe(400);
    expect(response.body.errors[0].field.split(".")[0]).toBe(Object.keys(change)[0]);
  }
  const [saved] = (await as(api().get(`${URL_PATH}/manage`), actor)).body.data;
  expect(saved).toMatchObject({ title: "Research", instructors: [{ id: first }] });
});

test("visitors open a published course, but not a draft", async () => {
  const actor = await admin();
  const { id } = (await as(api().post(URL_PATH), actor).send({ title: "Research", fee: "1500", ...content })).body.data;
  expect((await api().get(`${URL_PATH}/${id}`)).status).toBe(404);
  await as(api().patch(`${URL_PATH}/${id}/status`), actor).send({ status: "published" });
  const { data } = (await api().get(`${URL_PATH}/${id}`)).body;
  expect(data).toMatchObject({ id, title: "Research", fee: 1500, ...content });
  expect(data).not.toHaveProperty("status");
  expect((await api().get(`${URL_PATH}/nothing`)).status).toBe(400);
});

test("the banner and the thumbnail are separate files, deleted with the course", async () => {
  const actor = await admin();
  const { id } = (await as(api().post(URL_PATH), actor).send({ title: "Research", fee: "1500" })).body.data;
  const upload = (image, body = png) => as(api().put(`${URL_PATH}/${id}/${image}`), actor).attach(image, body, "any.txt");
  const { banner } = (await upload("banner")).body.data;
  const both = (await upload("thumbnail")).body.data;
  expect(both.banner).toBe(banner);
  expect(both.thumbnail).not.toBe(banner);
  expect((await api().get(new URL(banner).pathname)).status).toBe(200);
  await upload("banner");
  expect((await api().get(new URL(banner).pathname)).status).toBe(404);
  expect(await files()).toHaveLength(2);
  // Saving the details leaves the images.
  expect((await as(api().put(`${URL_PATH}/${id}`), actor).send({ title: "R", fee: "1" })).body.data.thumbnail).toBe(both.thumbnail);
  expect((await as(api().delete(`${URL_PATH}/${id}/thumbnail`), actor)).body.data.thumbnail).toBeNull();
  expect((await upload("banner", Buffer.from("%PDF-1.7"))).status).toBe(400);
  const user = await signIn(await createUser());
  expect((await as(api().put(`${URL_PATH}/${id}/banner`), user).attach("banner", png, "a.png")).status).toBe(403);
  expect((await as(api().delete(`${URL_PATH}/${id}/banner`), user)).status).toBe(403);
  await as(api().delete(`${URL_PATH}/${id}`), actor);
  expect(await files()).toEqual([]);
});
