import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    fileParallelism: false, // tests share one Postgres database
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
