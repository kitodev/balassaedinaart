import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": root,
      // The "server-only" package forbids browser-side imports; it is harmless in the (Node) tests.
      "server-only": `${root}tests/support/server-only-stub.ts`,
    },
  },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
