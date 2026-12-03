import { defineConfig } from "vitest/config";
import { WxtVitest } from "wxt/testing/vitest-plugin";

export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    mockReset: true,
    projects: [
      {
        extends: true,
        test: {
          environment: "jsdom",
          exclude: ["tests/scripts/**"],
          include: ["tests/**/*.test.{ts,tsx}"],
          name: "extension",
          setupFiles: ["./vitest.setup.ts"],
        },
      },
      {
        extends: true,
        test: {
          environment: "node",
          include: ["tests/scripts/**/*.test.ts"],
          name: "scripts",
        },
      },
    ],
    restoreMocks: true,
    testTimeout: 15_000,
    unstubGlobals: true,
  },
});
