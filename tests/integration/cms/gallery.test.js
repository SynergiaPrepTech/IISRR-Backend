import { randomUUID } from "node:crypto";
import { readdir, readFile, rm } from "node:fs/promises";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { storageConfig } from "../../../src/config/storage.config.js";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

const URL_PATH = "/api/v1/gallery";
const { directory } = storageConfig.galleryPhotos;
// Files the developer uploaded must survive the tests.
vi.mock("../../../src/config/storage.config.js", async (load) => {
  const { storageConfig } = await load();
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = join(tmpdir(), `iisrr-test-${process.pid}-gallery`);
  return {
    storageConfig: { ...storageConfig, galleryPhotos: { directory, maxBytes: 1024 * 1024 } },
  };
});

const clear = async () => {
  await query("DELETE FROM gallery_photos");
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
const admin = async () => signIn(await createUser(ROLES.SUPER_ADMIN));
const list = async (search = "") => (await api().get(`${URL_PATH}${search}`)).body.data;
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const details = { caption: "Museum visit", alt: "Students at a display", category: "Workshops" };
const upload = (actor, fields = details, file = png) => {
  const request = as(api().post(URL_PATH), actor);
  for (const [name, value] of Object.entries(fields)) request.field(name, value);
  return file ? request.attach("photo", file, "photo.png") : request;
};

test("an admin uploads, edits and deletes a photograph", async () => {
  const actor = await admin();
  const added = await upload(actor);
  expect(added.status).toBe(201);
  const photo = added.body.data;
  expect(photo).toMatchObject(details);
  expect(photo.src).toMatch(
    /^http:\/\/localhost:5000\/api\/v1\/gallery\/photos\/[\w-]+\.png$/,
  );
  expect(await list()).toEqual([photo]);
  const shown = await api().get(new URL(photo.src).pathname);
  expect(shown.status).toBe(200);
  expect(shown.headers["content-type"]).toBe("image/png");
  expect(shown.headers["cross-origin-resource-policy"]).toBe("cross-origin");

  const edit = (body) => as(api().patch(`${URL_PATH}/${photo.id}`), actor).send(body);
  expect((await edit({ caption: "New" })).body.data).toEqual({ ...photo, caption: "New" });
  // The website refuses null, so an empty category is left out.
  expect((await edit({ category: "" })).body.data).not.toHaveProperty("category");
  expect((await edit({})).status).toBe(400);

  const remove = () => as(api().delete(`${URL_PATH}/${photo.id}`), actor);
  expect((await remove()).status).toBe(200);
  expect(await list()).toEqual([]);
  expect(await readdir(directory)).toEqual([]);
  expect((await remove()).status).toBe(404);
  expect((await edit({ caption: "New" })).status).toBe(404);
});

test("photographs are listed newest first, up to a limit", async () => {
  const actor = await admin();
  for (const caption of ["A", "B", "C"]) await upload(actor, { caption, alt: "Alt" });
  const captions = async (search) => (await list(search)).map(({ caption }) => caption);
  expect(await captions()).toEqual(["C", "B", "A"]);
  expect(await captions("?limit=2")).toEqual(["C", "B"]);
  for (const limit of ["0", "-1", "x"]) {
    expect((await api().get(`${URL_PATH}?limit=${limit}`)).status).toBe(400);
  }
});

test("bad uploads and other accounts are refused, and leave no file", async () => {
  const actor = await admin();
  expect((await api().post(URL_PATH).field("caption", "A")).status).toBe(401);
  for (const role of [ROLES.EDITOR_IN_CHIEF, ROLES.COURSE_ADMIN]) {
    expect((await upload(await signIn(await createUser(role)))).status).toBe(403);
  }
  const missing = `${URL_PATH}/${randomUUID()}`;
  expect((await api().delete(missing)).status).toBe(401);

  expect((await upload(actor, details, null)).status).toBe(400);
  expect((await upload(actor, details, Buffer.from("%PDF-1.7"))).status).toBe(400);
  const large = Buffer.concat([png, Buffer.alloc(1024 * 1024)]);
  expect((await upload(actor, details, large)).body.errors[0].field).toBe("photo");
  expect((await upload(actor, { ...details, caption: " " })).body.errors[0].field).toBe("caption");
  expect((await upload(actor, { caption: "A" })).body.errors[0].field).toBe("alt");
  expect(await list()).toEqual([]);
  await expect(readdir(directory)).rejects.toThrow("ENOENT");
  expect((await api().get(`${URL_PATH}/photos/..%2f..%2f.env`)).status).toBe(400);
});

test("the data migration adds the published photographs in their order", async () => {
  const file = "../../../src/database/migrations/007_gallery_data.sql";
  await query(await readFile(new URL(file, import.meta.url), "utf8"));
  const photos = await list();
  expect(photos).toHaveLength(11);
  expect(photos[0].src).toBe("/images/activities/1.webp");
  expect(photos.at(-1).src).toBe("/images/activities/4.webp");
  expect(photos[1].caption).toBe("Students’ Incubation Workshop, Kolkata");
  // Deleting a photograph that is part of the website only removes it from the list.
  const path = `${URL_PATH}/${photos[0].id}`;
  expect((await as(api().delete(path), await admin())).status).toBe(200);
  expect(await list()).toHaveLength(10);
});
