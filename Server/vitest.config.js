import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    // Tests must never read the developer's real .env / DATABASE_URL.
    env: { NODE_ENV: "test" },
  },
});
