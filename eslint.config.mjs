import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      ".next/**",
      ".next-check/**",
      ".verify-tmp/**",
      "node_modules/**",
      "out/**",
      "next-env.d.ts",
    ],
  },
  {
    rules: {
      // Conventions are documented in docs/conventions.md; the stricter rules
      // below are the ones we want enforced mechanically from day one.
      "no-console": ["error", { allow: ["warn", "error"] }],
      "prefer-const": "error",
      eqeqeq: ["error", "always", { null: "ignore" }],
    },
  },
];

export default eslintConfig;
