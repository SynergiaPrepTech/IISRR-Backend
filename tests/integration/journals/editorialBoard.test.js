import { rm } from "node:fs/promises";
import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { storageConfig } from "../../../src/config/storage.config.js";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

const URL_PATH = "/api/v1/editorial-board";
// Files the developer uploaded must survive the tests.
vi.mock("../../../src/config/storage.config.js", async (load) => {
  const { storageConfig } = await load();
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const directory = join(tmpdir(), `iisrr-test-${process.pid}-editorial`);
  return {
    storageConfig: {
      ...storageConfig,
      editorialBoardPhotos: { ...storageConfig.editorialBoardPhotos, directory },
    },
  };
});

beforeEach(async () => {
  await resetDatabases();
  await query("DELETE FROM editorial_board_members");
});
afterAll(async () => {
  await query("DELETE FROM editorial_board_members");
  await rm(storageConfig.editorialBoardPhotos.directory, { recursive: true, force: true });
  await closeDatabases();
});

const as = (req, { token }) => req.set("Authorization", `Bearer ${token}`);

test.each([ROLES.SUPER_ADMIN, ROLES.EDITOR_IN_CHIEF])(
  "%s manages the editorial board",
  async (role) => {
    const actor = await signIn(await createUser(role));
    const add = async (name) =>
      (await as(api().post(URL_PATH), actor).send({ name, group: "Editors" })).body.data;
    const a = await add("A");
    const b = await add("B");

    const member = `${URL_PATH}/${a.id}`;
    const edited = await as(api().patch(member), actor).send({ role: "Editor" });
    expect(edited.body.data).toMatchObject({ name: "A", role: "Editor" });

    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const upload = await as(api().put(`${member}/photo`), actor).attach("photo", jpg, "a.jpg");
    const { src } = upload.body.data.photo;
    expect(src).toContain("/api/v1/editorial-board/photos/");
    expect((await api().get(new URL(src).pathname)).status).toBe(200);

    const order = await as(api().put(`${URL_PATH}/order`), actor).send({ ids: [b.id, a.id] });
    expect(order.body.data.map(({ name }) => name)).toEqual(["B", "A"]);
    expect((await as(api().delete(member), actor)).status).toBe(200);
    expect((await api().get(URL_PATH)).body.data.map(({ name }) => name)).toEqual(["B"]);
  },
);

test("other accounts cannot change the editorial board", async () => {
  const body = { name: "A", group: "Editors" };
  expect((await api().post(URL_PATH).send(body)).status).toBe(401);
  const other = await signIn(await createUser(ROLES.CO_EDITOR));
  expect((await as(api().post(URL_PATH), other).send(body)).status).toBe(403);
});
