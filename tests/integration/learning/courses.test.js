import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, expect, test } from "vitest";
import { ROLES } from "../../../src/constants/roles.constants.js";
import { query } from "../../../src/core/database/connection.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import { api, createUser, signIn } from "../../setup/testServer.js";

beforeEach(async () => {
  await resetDatabases();
  await query("DELETE FROM courses");
});
afterAll(async () => {
  await query("DELETE FROM courses");
  await closeDatabases();
});

const add = async (title, fee, status) => {
  const id = randomUUID();
  await query("INSERT INTO courses (id, title, fee, status) VALUES (?, ?, ?, ?)", [
    id,
    title,
    fee,
    status,
  ]);
  return id;
};

test("anyone can list published courses, by title, without drafts", async () => {
  const second = await add("Statistics", 999.5, "published");
  const first = await add("Research Methods", 1500, "published");
  await add("Unfinished", 100, "draft");

  const response = await api().get("/api/v1/courses");
  expect(response.status).toBe(200);
  expect(response.body.data).toEqual([
    { id: first, title: "Research Methods", fee: 1500 },
    { id: second, title: "Statistics", fee: 999.5 },
  ]);
});

const as = (req, { token }) => req.set("Authorization", `Bearer ${token}`);
const URL = "/api/v1/courses";
const details = {
  title: "Data Analysis",
  fee: "2499.50",
  summary: "Statistics for social research.",
  description: "Week 1: sampling.\nWeek 2: testing.",
  instructor: "Dr Test",
  level: "beginner",
  mode: "online",
  duration: "8 weeks",
  startDate: "2027-02-01",
  eligibility: "Any graduate",
};

test("a course admin adds a draft with every detail, then publishes and hides it", async () => {
  const admin = await signIn(await createUser(ROLES.COURSE_ADMIN));
  const added = await as(api().post(URL), admin).send(details);
  expect(added.status).toBe(201);
  const { id } = added.body.data;
  expect(added.body.data).toMatchObject({ ...details, fee: 2499.5, status: "draft" });

  const publicList = async () => (await api().get(URL)).body.data;
  const setStatus = (status) => as(api().patch(`${URL}/${id}/status`), admin).send({ status });
  expect(await publicList()).toEqual([]);
  expect((await as(api().get(`${URL}/manage`), admin)).body.data).toEqual([added.body.data]);

  expect((await setStatus("published")).body.data.status).toBe("published");
  expect(await publicList()).toEqual([{ id, title: "Data Analysis", fee: 2499.5 }]);
  expect((await setStatus("draft")).status).toBe(200);
  expect(await publicList()).toEqual([]);
});

test("a course can be published at once, with only a title and a fee", async () => {
  const admin = await signIn(await createUser(ROLES.COURSE_ADMIN));
  const body = { title: "Ethics", fee: "500", summary: "", status: "published" };
  const added = await as(api().post(URL), admin).send(body);
  expect(added.body.data).toMatchObject({ summary: null, level: null, startDate: null });
  expect((await api().get(URL)).body.data).toHaveLength(1);
});

test("other accounts cannot manage courses, and bad details are refused", async () => {
  const user = await signIn(await createUser());
  const id = await add("Research Methods", 1500, "draft");
  const status = `${URL}/${id}/status`;
  expect((await api().post(URL).send(details)).status).toBe(401);
  expect((await api().get(`${URL}/manage`)).status).toBe(401);
  expect((await as(api().post(URL), user).send(details)).status).toBe(403);
  expect((await as(api().get(`${URL}/manage`), user)).status).toBe(403);
  expect((await as(api().patch(status), user).send({ status: "published" })).status).toBe(403);

  const admin = await signIn(await createUser(ROLES.COURSE_ADMIN));
  const changes = [
    { title: " " },
    { fee: "0" },
    { fee: "1,500" },
    { fee: "1.999" },
    { level: "expert" },
    { startDate: "2027-02-30" },
    { summary: "x".repeat(301) },
  ];
  for (const change of changes) {
    const response = await as(api().post(URL), admin).send({ ...details, ...change });
    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe(Object.keys(change)[0]);
  }
  expect((await as(api().patch(status), admin).send({ status: "gone" })).status).toBe(400);
  const missing = `${URL}/${randomUUID()}/status`;
  expect((await as(api().patch(missing), admin).send({ status: "draft" })).status).toBe(404);
  expect(await query("SELECT id FROM courses")).toHaveLength(1);
});
