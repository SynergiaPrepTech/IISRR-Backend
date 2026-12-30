import { randomUUID } from "node:crypto";
import { readdir, readFile, rm } from "node:fs/promises";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { storageConfig } from "../../../src/config/storage.config.js";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

const URL_PATH = "/api/v1/hero-slides";
const { directory } = storageConfig.heroPhotos;
// Files the developer uploaded must survive the tests.
vi.mock("../../../src/config/storage.config.js", async (load) => {
  const { storageConfig } = await load();
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = join(tmpdir(), `iisrr-test-${process.pid}-hero`);
  return {
    storageConfig: { ...storageConfig, heroPhotos: { directory, maxBytes: 1024 * 1024 } },
  };
});

const clear = async () => {
  await query("DELETE FROM hero_slides");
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
const list = async () => (await api().get(URL_PATH)).body.data;
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const details = {
  title: "A title",
  description: "A description",
  alt: "People in a hall",
  buttonLabel: "Explore",
  buttonLink: "#research",
};
const add = (actor, changes, file = png) => {
  const request = as(api().post(URL_PATH), actor);
  for (const [name, value] of Object.entries({ ...details, ...changes })) request.field(name, value);
  return file ? request.attach("photo", file, "photo.png") : request;
};

test("an admin adds, edits and deletes slides", async () => {
  const actor = await admin();
  const added = await add(actor);
  expect(added.status).toBe(201);
  const slide = added.body.data;
  expect(slide).toEqual({
    id: expect.any(String),
    src: expect.stringMatching(
      /^http:\/\/localhost:5000\/api\/v1\/hero-slides\/photos\/[\w-]+\.png$/,
    ),
    alt: "People in a hall",
    caption: "A title",
    objectPosition: "50% 40%",
    mobileObjectPosition: "50% 40%",
    mobileWide: false,
    story: {
      title: "A title",
      description: "A description",
      cta: { label: "Explore", href: "#research" },
    },
  });
  const shown = await api().get(new URL(slide.src).pathname);
  expect(shown.status).toBe(200);
  expect(shown.headers["cross-origin-resource-policy"]).toBe("cross-origin");

  const edit = (body) => as(api().patch(`${URL_PATH}/${slide.id}`), actor).send(body);
  const edited = await edit({ title: "New", focus: "0% 100%", mobileWide: true });
  expect(edited.body.data).toEqual({
    ...slide,
    caption: "New",
    objectPosition: "0% 100%",
    mobileWide: true,
    story: { ...slide.story, title: "New" },
  });
  expect((await edit({})).status).toBe(400);

  // The homepage must keep one slide.
  const remove = (id) => as(api().delete(`${URL_PATH}/${id}`), actor);
  expect((await remove(slide.id)).status).toBe(409);
  const second = (await add(actor, { mobileWide: "true" })).body.data;
  expect(second.mobileWide).toBe(true);
  expect((await remove(slide.id)).status).toBe(200);
  expect((await list()).map(({ id }) => id)).toEqual([second.id]);
  expect(await readdir(directory)).toEqual([second.src.split("/").at(-1)]);
  expect((await remove(slide.id)).status).toBe(404);
  expect((await edit({ title: "New" })).status).toBe(404);
});

test("the photo is replaced and the old file goes", async () => {
  const actor = await admin();
  const { id, src } = (await add(actor)).body.data;
  const replace = (slideId, file) =>
    as(api().put(`${URL_PATH}/${slideId}/photo`), actor).attach("photo", file, "a.png");
  const replaced = await replace(id, png);
  expect(replaced.status).toBe(200);
  expect(replaced.body.data.src).not.toBe(src);
  expect(await readdir(directory)).toEqual([replaced.body.data.src.split("/").at(-1)]);
  expect((await replace(id, Buffer.from("%PDF-1.7"))).status).toBe(400);
  expect((await replace(randomUUID(), png)).status).toBe(404);
  expect(await readdir(directory)).toHaveLength(1);
});

test("slides are put in order", async () => {
  const actor = await admin();
  const ids = [];
  for (const title of ["A", "B", "C"]) ids.push((await add(actor, { title })).body.data.id);
  expect((await list()).map(({ id }) => id)).toEqual(ids);
  const order = (body) => as(api().put(`${URL_PATH}/order`), actor).send({ ids: body });
  const reversed = [...ids].reverse();
  expect((await order(reversed)).status).toBe(200);
  expect((await list()).map(({ id }) => id)).toEqual(reversed);
  expect((await order(ids.slice(1))).status).toBe(409);
  expect((await order([ids[0], ids[0], ids[1]])).status).toBe(400);
});

test("bad input and other accounts are refused, and leave no file", async () => {
  const actor = await admin();
  expect((await api().post(URL_PATH).field("title", "A")).status).toBe(401);
  expect((await add(await signIn(await createUser(ROLES.EDITOR_IN_CHIEF)))).status).toBe(403);
  expect((await add(actor, {}, null)).body.errors[0].field).toBe("photo");
  for (const [field, value] of [
    ["title", " "],
    ["description", "x".repeat(251)],
    ["alt", ""],
    ["buttonLink", "javascript:alert(1)"],
    ["buttonLink", "http://example.org"],
    ["buttonLink", "/about"],
    ["focus", "101% 0%"],
    ["mobileFocus", "left top"],
    ["mobileWide", "maybe"],
  ]) {
    const { status, body } = await add(actor, { [field]: value });
    expect([status, body.errors?.[0].field]).toEqual([400, field]);
  }
  expect((await add(actor, { buttonLink: "https://example.org/a" })).status).toBe(201);
  expect(await readdir(directory)).toHaveLength(1);
});

test("the data migration adds the published slides in their order", async () => {
  const file = "../../../src/database/migrations/009_hero_slide_data.sql";
  await query(await readFile(new URL(file, import.meta.url), "utf8"));
  const slides = await list();
  expect(slides).toHaveLength(6);
  expect(slides[0]).toMatchObject({
    src: "/images/activities/1.webp",
    objectPosition: "50% 30%",
    mobileObjectPosition: "66% 30%",
    mobileWide: true,
    story: {
      title: "Nobel laureate Dr. Robin Warren",
      cta: { label: "Explore Research", href: "#research" },
    },
  });
  expect(slides[5].story.title).toBe("Building International Research Connections");
});
