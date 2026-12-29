import { afterAll, beforeEach, expect, test, vi } from "vitest";
import { redis } from "../../../src/config/redis.config.js";
import { CACHE_KEYS } from "../../../src/constants/cacheKeys.constants.js";
import { userRepository } from "../../../src/modules/identity/users/user.repository.js";
import { lastEmailTo } from "../../mocks/email.mock.js";
import { closeDatabases, resetDatabases } from "../../setup/testDatabase.js";
import {
  PASSWORD,
  api,
  cookieOf,
  createUser,
  post,
  signIn,
} from "../../setup/testServer.js";

vi.mock(
  "../../../src/integrations/email/nodemailer.provider.js",
  () => import("../../mocks/email.mock.js"),
);

beforeEach(resetDatabases);
afterAll(closeDatabases);

const me = (token) =>
  api().get("/api/v1/auth/me").set("Authorization", `Bearer ${token}`);
const refresh = (cookie) => post("/auth/refresh").set("Cookie", cookie);
const sessionIdOf = (token) => JSON.parse(atob(token.split(".")[1])).sid;
const wrong = (code) => (code === "000000" ? "111111" : "000000");

test("registration creates the account only after the emailed code", async () => {
  const email = "new@example.com";
  const started = await post("/auth/register", {
    fullName: "New Person",
    email: " New@Example.com ",
    password: PASSWORD,
  });
  expect(started.status).toBe(200);
  expect(await userRepository.findByEmail(email)).toBeUndefined();

  const { code } = lastEmailTo(email).data;
  const body = { challengeId: started.body.data.challengeId, code };
  const done = await post("/auth/register/verify", body);
  expect(done.status).toBe(201);
  expect(done.body.data.user.email).toBe(email);
  expect(JSON.stringify(done.body)).not.toMatch(/password|refresh/i);
  expect((await me(done.body.data.accessToken)).body.data.roles).toEqual([
    "user",
  ]);
  expect((await post("/auth/register/verify", body)).status).toBe(401);
});

test("registering a taken email looks the same and sends no code", async () => {
  const user = await createUser();
  const response = await post("/auth/register", {
    fullName: "Someone",
    email: user.email,
    password: PASSWORD,
  });
  expect(response.status).toBe(200);
  expect(response.body.data.challengeId).toBeTruthy();
  expect(lastEmailTo(user.email).data.code).toBeUndefined();
});

test("password login sets an httpOnly cookie and stores the session in Redis", async () => {
  const user = await createUser();
  const response = await post("/auth/login", {
    email: user.email,
    password: PASSWORD,
  }).set("User-Agent", "test-browser");
  expect(response.headers["set-cookie"][0]).toMatch(
    /HttpOnly; SameSite=Strict/,
  );

  const { accessToken } = response.body.data;
  const key = CACHE_KEYS.session(sessionIdOf(accessToken));
  expect(await redis.hgetall(key)).toMatchObject({
    userId: user.id,
    userAgent: "test-browser",
  });
  expect(await redis.ttl(key)).toBeGreaterThan(0);
  expect((await me(accessToken)).status).toBe(200);
});

test("wrong password and unknown email get the same answer", async () => {
  const user = await createUser();
  const a = await post("/auth/login", { email: user.email, password: "nope" });
  const b = await post("/auth/login", {
    email: "nobody@example.com",
    password: "nope",
  });
  expect(a.status).toBe(401);
  expect(a.body).toEqual(b.body);
});

test("password guessing is limited", async () => {
  const user = await createUser();
  const attempt = () =>
    post("/auth/login", { email: user.email, password: "nope" });
  for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401);
  expect((await attempt()).status).toBe(429);
});

test("email OTP login works once", async () => {
  const user = await createUser();
  const { challengeId } = (await post("/auth/login/otp", { email: user.email }))
    .body.data;
  const { code } = lastEmailTo(user.email).data;

  expect(
    JSON.stringify(await redis.hgetall(CACHE_KEYS.otp(challengeId))),
  ).not.toContain(code);
  // A login code must not be accepted by the registration endpoint.
  expect(
    (await post("/auth/register/verify", { challengeId, code })).status,
  ).toBe(401);

  const login = await post("/auth/login/otp/verify", { challengeId, code });
  expect(login.status).toBe(200);
  expect((await me(login.body.data.accessToken)).status).toBe(200);
  expect(
    (await post("/auth/login/otp/verify", { challengeId, code })).status,
  ).toBe(401);
});

test("an OTP is destroyed after five wrong codes, even in parallel", async () => {
  const user = await createUser();
  const { challengeId } = (await post("/auth/login/otp", { email: user.email }))
    .body.data;
  const { code } = lastEmailTo(user.email).data;
  await Promise.all(
    Array.from({ length: 5 }, () =>
      post("/auth/login/otp/verify", { challengeId, code: wrong(code) }),
    ),
  );
  expect(
    (await post("/auth/login/otp/verify", { challengeId, code })).status,
  ).toBe(401);
});

test("OTP requests are throttled and do not reveal unknown emails", async () => {
  const email = "ghost@example.com";
  const first = await post("/auth/login/otp", { email });
  expect(first.status).toBe(200);
  expect(first.body.data.challengeId).toBeTruthy();
  expect(lastEmailTo(email)).toBeUndefined();
  expect((await post("/auth/login/otp", { email })).status).toBe(429);
});

test("refresh rotates the token", async () => {
  const { cookie } = await signIn(await createUser());
  const next = await refresh(cookie);
  expect(next.status).toBe(200);
  expect(cookieOf(next)).not.toBe(cookie);
  expect((await me(next.body.data.accessToken)).status).toBe(200);
  expect((await refresh(cookieOf(next))).status).toBe(200);
});

test("of two simultaneous refreshes one wins and the session survives", async () => {
  const { cookie, token } = await signIn(await createUser());
  const results = await Promise.all([refresh(cookie), refresh(cookie)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
  expect(results.find((r) => r.status === 401).body.code).toBe(
    "TOKEN_ALREADY_ROTATED",
  );
  expect((await me(token)).status).toBe(200);
});

test("replaying an old refresh token ends the session", async () => {
  const { cookie } = await signIn(await createUser());
  const second = await refresh(cookie);
  const third = await refresh(cookieOf(second));

  const replay = await refresh(cookie);
  expect(replay.body.code).toBe("TOKEN_REUSED");
  expect((await me(third.body.data.accessToken)).status).toBe(401);
  expect((await refresh(cookieOf(third))).status).toBe(401);
});

test("a session cannot outlive its maximum age", async () => {
  const { cookie, token } = await signIn(await createUser());
  await redis.hset(CACHE_KEYS.session(sessionIdOf(token)), "createdAt", 1);
  expect((await refresh(cookie)).status).toBe(401);
  expect((await me(token)).status).toBe(401);
});

test("logout ends the session at once", async () => {
  const { cookie, token } = await signIn(await createUser());
  expect((await post("/auth/logout").set("Cookie", cookie)).status).toBe(200);
  expect((await me(token)).status).toBe(401);
  expect((await refresh(cookie)).status).toBe(401);
});

test("sessions can be listed and ended, but only by their owner", async () => {
  const user = await createUser();
  const phone = await signIn(user);
  const laptop = await signIn(user);
  const stranger = await signIn(await createUser());
  const call = (method, path, token) =>
    api()
      [method](`/api/v1/sessions${path}`)
      .set("Authorization", `Bearer ${token}`);

  const { data } = (await call("get", "", laptop.token)).body;
  expect(data).toHaveLength(2);
  expect(data.filter((session) => session.current)).toHaveLength(1);

  const phoneId = sessionIdOf(phone.token);
  expect((await call("delete", `/${phoneId}`, stranger.token)).status).toBe(
    404,
  );
  expect((await call("delete", `/${phoneId}`, laptop.token)).status).toBe(200);
  expect((await me(phone.token)).status).toBe(401);
  expect((await me(laptop.token)).status).toBe(200);

  expect((await call("delete", "", laptop.token)).status).toBe(200);
  expect((await me(laptop.token)).status).toBe(401);
});

test("rejects bad tokens, foreign origins and malformed input", async () => {
  const { cookie, token } = await signIn(await createUser());
  expect((await me(`${token}x`)).status).toBe(401);
  expect((await me(cookie.split("=")[1])).status).toBe(401); // refresh token as access token
  expect((await api().get("/api/v1/auth/me")).status).toBe(401);
  expect(
    (await refresh(cookie).set("Origin", "https://evil.example")).status,
  ).toBe(403);
  expect((await post("/auth/login", { email: "x" })).status).toBe(400);
  const broken = await api()
    .post("/api/v1/auth/login")
    .set("Content-Type", "application/json")
    .send("{");
  expect(broken.status).toBe(400);
  expect((await api().get("/api/v1/nothing")).status).toBe(404);
});

test("answers 503 while Redis is down and recovers without a new login", async () => {
  const user = await createUser();
  const { cookie, token } = await signIn(user);

  redis.disconnect();
  const down = await Promise.all([
    me(token),
    refresh(cookie),
    post("/auth/login", { email: user.email, password: PASSWORD }),
    post("/auth/login/otp", { email: user.email }),
  ]);
  await redis.connect();

  for (const response of down) {
    expect(response.status).toBe(503);
    expect(response.body.code).toBe("SERVICE_UNAVAILABLE");
    expect(response.headers["retry-after"]).toBe("5");
  }
  expect((await me(token)).status).toBe(200);
  expect((await refresh(cookie)).status).toBe(200);
});
