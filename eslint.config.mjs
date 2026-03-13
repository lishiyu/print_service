import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: ["dist/**", "coverage/**", "*.d.ts"]
  },
  {
    files: ["**/*.mjs", "**/*.cjs", "*.ts"],
    languageOptions: {
      globals: {
        console: "readonly",
        module: "readonly"
      }
    }
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,mts}"],
    languageOptions: {
      parserOptions: {
        project: false
      }
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "no-console": "off"
    }
  }
);
