import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      exclude: ["build/", "node_modules/", "vitest.config.ts"],
    },
  },
});
