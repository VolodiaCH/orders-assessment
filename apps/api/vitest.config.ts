import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./src/test-support/vitest-setup-env.ts"],
    globalSetup: ["./src/test-support/vitest-global-setup.ts"],
    // Integration tests share one Postgres database and reset it between
    // tests; running test files in parallel would race those resets.
    fileParallelism: false,
  },
});
