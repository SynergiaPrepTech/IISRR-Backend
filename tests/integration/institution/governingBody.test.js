import { randomUUID } from "node:crypto";
import { readdir, readFile, rm } from "node:fs/promises";
import mysql from "mysql2/promise";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { databaseConfig } from "../../../src/config/database.config.js";
import { storageConfig } from "../../../src/config/storage.config.js";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

const URL_PATH = "/api/v1/governing-body";
const files = storageConfig.governingBodyPhotos;
// Files the developer uploaded must survive the tests.
vi.mock("../../../src/config/storage.config.js", async (load) => {
  const { storageConfig } = await load();
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = join(tmpdir(), `iisrr-test-${process.pid}-governing`);
  return {
    storageConfig: {
      ...storageConfig,
      governingBodyPhotos: { ...storageConfig.governingBodyPhotos, directory },
    },
  };
});

const clear = () =>
  Promise.all([
    query("DELETE FROM governing_body_members"),
    query("DELETE FROM editorial_board_members"),
  ]);
beforeEach(async () => {
  await resetDatabases();
  await clear();
});
afterAll(async () => {
  await clear();
  await rm(files.directory, { recursive: true, force: true });
  await closeDatabases();
});

const as = (req, { token }) => req.set("Authorization", `Bearer ${token}`);
const admin = async () => signIn(await createUser(ROLES.SUPER_ADMIN));
const list = async () => (await api().get(URL_PATH)).body.data;
const details = {
  name: "Dr. A. Person",
  group: "Leadership",
  role: "Treasurer",
  positions: ["Professor", "Former Dean"],
  biography: "One.\nTwo.",
  links: [{ label: "Website", url: "https://example.org/" }],
};
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const webp = Buffer.from("RIFF\0\0\0\0WEBPVP8 ");
const add = async (actor, changes) =>
  (await as(api().post(URL_PATH), actor).send({ ...details, ...changes })).body.data;

test("an admin adds, edits and removes a member, and the public list follows", async () => {
  const actor = await admin();
  const added = await as(api().post(URL_PATH), actor).send(details);
  expect(added.status).toBe(201);
  const { id } = added.body.data;
  expect(added.body.data).toEqual({ id, ...details, photo: null });
  expect(await list()).toEqual([added.body.data]);

  // Only what is sent changes, and empty clears.
  const edit = (body) => as(api().patch(`${URL_PATH}/${id}`), actor).send(body);
  expect((await edit({ role: "President" })).body.data).toEqual({
    ...added.body.data,
    role: "President",
  });
  expect((await edit({ biography: "", links: [] })).body.data).toMatchObject({
    role: "President",
    positions: details.positions,
    biography: null,
    links: [],
  });

  expect((await as(api().delete(`${URL_PATH}/${id}`), actor)).status).toBe(200);
  expect(await list()).toEqual([]);
  expect((await edit({ role: "President" })).status).toBe(404);
});

test("a member needs only a name and a group", async () => {
  const response = await as(api().post(URL_PATH), await admin()).send({
    name: "A",
    group: "Members",
  });
  expect(response.body.data).toMatchObject({
    role: null,
    positions: [],
    biography: null,
    photo: null,
    links: [],
  });
});

test("photographs can be uploaded, replaced, viewed by anyone and removed", async () => {
  const actor = await admin();
  const { id } = await add(actor);
  const upload = (body) =>
    as(api().put(`${URL_PATH}/${id}/photo`), actor).attach("photo", body, "any.txt");
  const view = (photo) => api().get(new URL(photo.src).pathname);

  const first = (await upload(png)).body.data.photo;
  expect(first.src).toMatch(
    /^http:\/\/localhost:5000\/api\/v1\/governing-body\/photos\/[\w-]+\.png$/,
  );
  expect(first.alt).toBe(details.name);
  const shown = await view(first);
  expect(shown.status).toBe(200);
  expect(shown.headers["content-type"]).toBe("image/png");
  expect(shown.headers["cross-origin-resource-policy"]).toBe("cross-origin");

  const second = (await upload(webp)).body.data.photo;
  expect(second.src).toMatch(/\.webp$/);
  expect((await view(first)).status).toBe(404);
  expect(await readdir(files.directory)).toHaveLength(1);

  for (const bad of [Buffer.from("%PDF-1.7"), Buffer.from("RIFF\0\0\0\0WAVEfmt ")]) {
    expect((await upload(bad)).status).toBe(400);
  }
  expect((await list())[0].photo).toEqual(second);

  const removed = await as(api().delete(`${URL_PATH}/${id}/photo`), actor);
  expect(removed.body.data.photo).toBeNull();
  expect(await readdir(files.directory)).toEqual([]);

  await upload(png);
  await as(api().delete(`${URL_PATH}/${id}`), actor);
  expect(await readdir(files.directory)).toEqual([]);
  expect((await api().get(`${URL_PATH}/photos/..%2f..%2f.env`)).status).toBe(400);
});

test("members are reordered together, or not at all", async () => {
  const actor = await admin();
  const a = await add(actor, { name: "A" });
  const b = await add(actor, { name: "B" });
  const c = await add(actor, { name: "C" });
  const names = async () => (await list()).map(({ name }) => name).join("");
  const order = (...ids) => as(api().put(`${URL_PATH}/order`), actor).send({ ids });
  expect(await names()).toBe("ABC");
  expect((await order(c.id, a.id, b.id)).status).toBe(200);
  expect(await names()).toBe("CAB");
  expect((await order(a.id, b.id)).status).toBe(409);
  expect((await order(a.id, b.id, randomUUID())).status).toBe(409);
  expect((await order(a.id, a.id, b.id)).status).toBe(400);
  expect(await names()).toBe("CAB");
});

test("only the super admin may make changes, and bad details are refused", async () => {
  const actor = await admin();
  const { id } = await add(actor);
  const others = [ROLES.EDITOR_IN_CHIEF, ROLES.COURSE_ADMIN];
  for (const role of others) {
    const other = await signIn(await createUser(role));
    expect((await as(api().post(URL_PATH), other).send(details)).status).toBe(403);
    expect((await as(api().delete(`${URL_PATH}/${id}`), other)).status).toBe(403);
  }
  expect((await api().post(URL_PATH).send(details)).status).toBe(401);
  expect((await api().put(`${URL_PATH}/${id}/photo`).attach("photo", png, "a.png")).status).toBe(401);

  const link = (url) => ({ links: [{ label: "Bad", url }] });
  for (const change of [
    { name: " " },
    { group: null },
    { positions: [""] },
    link("javascript:alert(1)"),
    link("example.org"),
  ]) {
    const response = await as(api().post(URL_PATH), actor).send({ ...details, ...change });
    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toContain(Object.keys(change)[0]);
  }
  expect((await as(api().patch(`${URL_PATH}/${id}`), actor).send({})).status).toBe(400);
  expect(await list()).toHaveLength(1);
});

test("the data migration fills both lists with the published people, in order", async () => {
  const file = new URL(
    "../../../src/database/migrations/005_member_data.sql",
    import.meta.url,
  );
  const connection = await mysql.createConnection({
    ...databaseConfig,
    connectionLimit: undefined,
    multipleStatements: true,
  });
  try {
    await connection.query(await readFile(file, "utf8"));
  } finally {
    await connection.end();
  }

  const governing = await list();
  expect(governing).toHaveLength(7);
  expect(governing[0]).toMatchObject({
    name: "Prof. (Dr.) Asit Kumar Das",
    group: "Leadership",
    role: "President-cum-Director",
    photo: { src: "/images/members/asit-kumar-das.webp" },
    links: [{ label: "Personal website", url: "https://drasitkumardas.wordpress.com/" }],
  });
  const board = (await api().get("/api/v1/editorial-board")).body.data;
  expect(board).toHaveLength(24);
  expect([...new Set(board.map(({ group }) => group))]).toEqual([
    "Editor-in-Chief",
    "Advisory board",
    "Editors",
  ]);
  expect(board.at(-1).name).toBe("Dr. Anira Phiphon Lepcha");
  // The apostrophe shows that the text is stored as UTF-8.
  expect(board.some(({ positions }) => positions[0].includes("VPM’s"))).toBe(true);

  // Removing a photograph that is part of the website only clears the link to it.
  const path = `${URL_PATH}/${governing[0].id}/photo`;
  expect((await as(api().delete(path), await admin())).body.data.photo).toBeNull();
});
