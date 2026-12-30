import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, expect, test } from "vitest";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

const URL_PATH = "/api/v1/contact";
const clear = () => query("DELETE FROM contact_messages");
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
const values = {
  name: "A Reader",
  email: "reader@example.org",
  subject: "",
  message: "Hello\nIISRR",
};
const send = (changes) => api().post(URL_PATH).send({ ...values, ...changes });

test("a visitor's message is stored, and an admin reads, handles and deletes it", async () => {
  const sent = await send({ name: " A Reader ", message: "নমস্কার 👋\r\nIISRR" });
  expect(sent.status).toBe(201);
  const { id } = sent.body.data;
  expect(id).toEqual(expect.any(String));

  const actor = await admin();
  const list = async (search = "") => (await as(api().get(URL_PATH + search), actor)).body.data;
  const stored = {
    ...values,
    id,
    message: "নমস্কার 👋\nIISRR",
    status: "new",
    createdAt: expect.any(String),
  };
  expect(await list()).toEqual({ items: [stored], page: 1, limit: 20, total: 1 });

  const mark = (messageId, status) =>
    as(api().patch(`${URL_PATH}/${messageId}`), actor).send({ status });
  expect((await mark(id, "handled")).body.data).toEqual({ ...stored, status: "handled" });
  expect((await list("?status=new")).total).toBe(0);
  expect((await list("?status=handled")).total).toBe(1);
  expect((await mark(id, "gone")).status).toBe(400);
  expect((await mark(randomUUID(), "new")).status).toBe(404);

  const remove = () => as(api().delete(`${URL_PATH}/${id}`), actor);
  expect((await remove()).status).toBe(200);
  expect((await list()).total).toBe(0);
  expect((await remove()).status).toBe(404);

  // Who wrote and what they said stays out of the audit log.
  const logs = JSON.stringify(await query("SELECT * FROM audit_logs"));
  expect(logs).toContain(id);
  expect(logs).not.toContain("reader@example.org");
});

test("messages are listed newest first, in pages", async () => {
  for (const [i, name] of ["A", "B", "C"].entries()) {
    const { id } = (await send({ name })).body.data;
    await query("UPDATE contact_messages SET created_at = ? WHERE id = ?", [
      `2026-01-0${i + 1} 00:00:00`,
      id,
    ]);
  }
  const actor = await admin();
  const names = async (page) => {
    const { body } = await as(api().get(`${URL_PATH}?limit=2&page=${page}`), actor);
    expect(body.data.total).toBe(3);
    return body.data.items.map(({ name }) => name);
  };
  expect(await names(1)).toEqual(["C", "B"]);
  expect(await names(2)).toEqual(["A"]);
  expect((await as(api().get(`${URL_PATH}?page=0`), actor)).status).toBe(400);
});

test("refused fields come back in the format of the website's form", async () => {
  const refused = await send({ name: " ", email: "nope", message: "x".repeat(2001) });
  expect(refused.status).toBe(422);
  expect(refused.body.error).toEqual({
    message: "Invalid input",
    fields: {
      name: "Enter your name.",
      email: "Enter an email address, such as name@example.com.",
      message: "Use 2000 characters or fewer.",
    },
  });
  const empty = await api().post(URL_PATH);
  expect(empty.status).toBe(422);
  expect(Object.keys(empty.body.error.fields)).toEqual(["name", "email", "message"]);
  // Line breaks count once, as in the browser.
  expect((await send({ message: "\r\n".repeat(999) + "xx" })).status).toBe(201);
  expect(await query("SELECT id FROM contact_messages")).toHaveLength(1);
});

test("one address cannot send without end, and others still can", async () => {
  for (let i = 0; i < 5; i++) expect((await send()).status).toBe(201);
  expect((await send({ email: "Reader@Example.org" })).status).toBe(429);
  expect((await send({ email: "other@example.org" })).status).toBe(201);
});

test("only a Super Admin reads messages", async () => {
  const { id } = (await send()).body.data;
  expect((await api().get(URL_PATH)).status).toBe(401);
  const other = await signIn(await createUser(ROLES.EDITOR_IN_CHIEF));
  expect((await as(api().get(URL_PATH), other)).status).toBe(403);
  expect((await as(api().delete(`${URL_PATH}/${id}`), other)).status).toBe(403);
});
