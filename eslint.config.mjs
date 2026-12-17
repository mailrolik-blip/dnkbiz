import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Local Codex build snapshots are generated artifacts, not source files.
    ".codex-build-check/**",
    "ai/agent/visual_composer/dist/**",
    "ai/agent/visual_composer/.cache/**",
  ]),
]);

export default eslintConfig;
