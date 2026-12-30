import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "tests/integration/identity/*.test.js",
      "tests/integration/learning/*.test.js",
      "tests/integration/institution/*.test.js",
      "tests/integration/cms/*.test.js",
      "tests/integration/journals/*.test.js",
      "tests/integration/support/*.test.js",
      "tests/integration/system/*.test.js",
      "tests/authorization/identity/rbac.test.js",
    ],
    globalSetup: "./tests/setup/globalSetup.js",
    // Test files share one MySQL and one Redis database.
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      CLIENT_ORIGINS: "http://localhost:3000",
      TRUST_PROXY: "1",
      PUBLIC_URL: "http://localhost:5000",
      MYSQL_HOST: process.env.TEST_MYSQL_HOST ?? "127.0.0.1",
      MYSQL_PORT: process.env.TEST_MYSQL_PORT ?? "33306",
      MYSQL_USER: process.env.TEST_MYSQL_USER ?? "root",
      MYSQL_PASSWORD: process.env.TEST_MYSQL_PASSWORD ?? "test",
      MYSQL_DATABASE: "iisrr_test",
      REDIS_URL: process.env.TEST_REDIS_URL ?? "redis://127.0.0.1:36379",
      JWT_ACCESS_SECRET: "test-access-secret-test-access-secret",
      JWT_REFRESH_SECRET: "test-refresh-secret-test-refresh-secret",
      OTP_SECRET: "test-otp-secret-test-otp-secret-test",
      SMTP_HOST: "",
    },
  },
});
