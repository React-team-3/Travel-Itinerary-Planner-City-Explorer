import { createApp } from "../src/app.js";
import { loadEnv } from "../src/config/env.js";

export const quietLogger = { log() {}, info() {}, warn() {}, error() {} };

/** Env for tests: never reads the developer's real process.env values. */
export function testEnv(overrides = {}) {
  return loadEnv(
    {
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/test",
      ...overrides,
    },
    { requireDatabase: true }
  );
}

export function makeApp({ prisma, env = testEnv(), ...rest } = {}) {
  const stubPrisma = prisma ?? { $queryRaw: async () => [{ "?column?": 1 }] };
  return createApp({ env, prisma: stubPrisma, logger: quietLogger, rateLimit: false, ...rest });
}
