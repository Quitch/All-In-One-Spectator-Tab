import js from "@eslint/js";
import esX from "eslint-plugin-es-x";
import prettier from "eslint-config-prettier/flat";
import globals from "globals";
import { defineConfig } from "eslint/config";

export default defineConfig([
  {
    files: ["**/*.js"],
    languageOptions: {
      // ES2026 is the newest edition PA's CEF (Chromium 150) runs in full, so later
      // syntax fails to parse even where es-x has no rule for it.
      ecmaVersion: 2026,
      parserOptions: {
        ecmaFeatures: {
          impliedStrict: true,
        },
      },
      globals: {
        ...globals.browser,
        ...globals.jquery,
        ...globals.amd,
        model: "readonly",
        ko: "readonly",
        loadHtml: "readonly",
      },
      sourceType: "script",
    },
    plugins: { js },
    extends: ["js/recommended"],
    rules: {
      curly: ["error", "all"],
      "no-unused-vars": [
        "error",
        {
          caughtErrors: "none",
        },
      ],
    },
  },
  {
    // Shipped game code runs in PA's CEF (Chromium 150), which has all of ES2026.
    // es-x has no restrict-to-es2026. restrict-to-es2025 gains each edition es-x
    // adds after it, and esnext holds the rest, so ES2026 is switched back on.
    files: ["ui/**/*.js"],
    plugins: { "es-x": esX },
    rules: {
      ...esX.configs["flat/restrict-to-es2025"].rules,
      ...esX.configs["flat/restrict-to-es2025-intl-api"].rules,
      ...esX.configs["flat/no-new-in-esnext"].rules,
      ...esX.configs["flat/no-new-in-esnext-intl-api"].rules,
      ...Object.fromEntries(
        Object.keys({
          ...esX.configs["flat/no-new-in-es2026"].rules,
          ...esX.configs["flat/no-new-in-es2026-intl-api"].rules,
        }).map((rule) => [rule, "off"])
      ),
      // es-x 10.0.x has no esnext rule for Iterator.prototype.chunks, includes,
      // join and windows, which Chromium 150 lacks. This one reports them.
      "es-x/no-nonstandard-iterator-prototype-properties": "error",
      // Scene scripts run in sloppy mode, where a function declared in a block
      // also replaces the enclosing function's variable of that name. ESLint
      // parses them as strict, so it cannot see that.
      "es-x/no-block-scoped-functions": "error",
    },
  },
  {
    // Scene scripts share one global scope. A top-level let, const or class
    // that another script also declares is a SyntaxError, and that script never runs.
    files: ["ui/**/*.js"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program > VariableDeclaration[kind!='var']",
          message:
            "Scene scripts share one global scope: use var, or declare it inside a function.",
        },
        {
          selector: "Program > ClassDeclaration",
          message:
            "Scene scripts share one global scope: declare the class inside a function.",
        },
      ],
    },
  },
  // Prettier config last to disable conflicting rules
  prettier,
]);
