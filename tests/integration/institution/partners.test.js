import { randomUUID } from "node:crypto";
import { readdir, rm } from "node:fs/promises";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { storageConfig } from "../../../src/config/storage.config.js";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

const URL_PATH = "/api/v1/institutes";
const { directory } = storageConfig.instituteLogos;
// Files the developer uploaded must survive the tests.
vi.mock("../../../src/config/storage.config.js", async (load) => {
  const { storageConfig } = await load();
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = join(tmpdir(), `iisrr-test-${process.pid}-institutes`);
  return {
    storageConfig: { ...storageConfig, instituteLogos: { directory, maxBytes: 1024 } },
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
  name: "Test Institute",
  location: "Kolkata",
  website: "https://institute.example",
  description: "Teaches research.",
};
const add = async (actor, change) =>
  (await as(api().post(URL_PATH), actor).send({ ...details, ...change })).body.data;

test.each([ROLES.COURSE_ADMIN, ROLES.SUPER_ADMIN])("%s adds, edits and deletes an institute", async (role) => {
  const actor = await admin(role);
  const added = await as(api().post(URL_PATH), actor).send(details);
  expect(added.status).toBe(201);
  const { id } = added.body.data;
  expect(added.body.data).toEqual({ id, ...details, logo: null });
  await add(actor, { name: "Another" });
  // Public, by name.
  expect((await api().get(URL_PATH)).body.data.map(({ name }) => name)).toEqual(["Another", details.name]);
  expect((await api().get(`${URL_PATH}/${id}`)).body.data).toEqual(added.body.data);

  // What is left out is cleared.
  const edited = await as(api().put(`${URL_PATH}/${id}`), actor).send({ name: "Renamed", website: "" });
  expect(edited.body.data).toEqual({ id, name: "Renamed", location: null, website: null, description: null, logo: null });

  expect((await as(api().delete(`${URL_PATH}/${id}`), actor)).status).toBe(200);
  expect((await api().get(`${URL_PATH}/${id}`)).status).toBe(404);
  expect((await as(api().put(`${URL_PATH}/${id}`), actor).send(details)).status).toBe(404);
});

test("two institutes cannot have the same name", async () => {
  const actor = await admin();
  await add(actor);
  const other = await add(actor, { name: "Other" });
  expect((await as(api().post(URL_PATH), actor).send({ name: "test institute" })).status).toBe(409);
  expect((await as(api().put(`${URL_PATH}/${other.id}`), actor).send(details)).status).toBe(409);
});

test("an institute with a course cannot be deleted", async () => {
  const actor = await admin();
  const { id } = await add(actor);
  await query("INSERT INTO courses (id, title, fee, institute_id) VALUES (?, 'Ethics', 1, ?)", [randomUUID(), id]);
  const refused = await as(api().delete(`${URL_PATH}/${id}`), actor);
  expect(refused.status).toBe(409);
  expect(refused.body.message).toContain("has courses");
});

test("a logo is uploaded, replaced and removed with its file", async () => {
  const actor = await admin();
  const { id } = await add(actor);
  const upload = (body, to = id) => as(api().put(`${URL_PATH}/${to}/logo`), actor).attach("logo", body, "any.txt");
  const { logo } = (await upload(png)).body.data;
  expect(logo.alt).toBe(details.name);
  const shown = await api().get(new URL(logo.src).pathname);
  expect(shown.headers["content-type"]).toBe("image/png");
  expect(shown.headers["cross-origin-resource-policy"]).toBe("cross-origin");
  await upload(png);
  expect(await files()).toHaveLength(1);
  expect((await upload(Buffer.from("%PDF-1.7"))).status).toBe(400);
  expect((await upload(Buffer.concat([png, Buffer.alloc(2000)]))).status).toBe(400);
  expect((await upload(png, randomUUID())).status).toBe(404);
  expect((await as(api().delete(`${URL_PATH}/${id}/logo`), actor)).body.data.logo).toBeNull();
  await upload(png);
  await as(api().delete(`${URL_PATH}/${id}`), actor);
  expect(await files()).toEqual([]);
  expect((await api().get(`${URL_PATH}/photos/..%2f..%2f.env`)).status).toBe(400);
});

test("other accounts are refused, and so are bad details", async () => {
  expect((await api().post(URL_PATH).send(details)).status).toBe(401);
  const user = await signIn(await createUser());
  const { id } = await add(await admin());
  expect((await as(api().post(URL_PATH), user).send(details)).status).toBe(403);
  expect((await as(api().put(`${URL_PATH}/${id}/logo`), user).attach("logo", png, "a.png")).status).toBe(403);
  expect((await as(api().delete(`${URL_PATH}/${id}`), user)).status).toBe(403);
  const actor = await admin();
  for (const change of [{ name: " " }, { website: "javascript:alert(1)" }, { location: "x".repeat(151) }]) {
    const response = await as(api().post(URL_PATH), actor).send({ ...details, ...change });
    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe(Object.keys(change)[0]);
  }
});
