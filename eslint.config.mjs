import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

/**
 * Native flat config.
 *
 * eslint-config-next 16 exports flat-config arrays directly, so the
 * @eslint/eslintrc FlatCompat shim is not needed — and under ESLint 10 it
 * actively breaks, throwing "Converting circular structure to JSON" while
 * trying to serialise the react plugin for a legacy schema check.
 */
const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypeScript,
  {
    rules: {
      // 06_DEVELOPMENT_RULE: "No any type. Always strict typing."
      "@typescript-eslint/no-explicit-any": "error",
      // Unused values are almost always a leftover; `_`-prefixed args are
      // the documented escape hatch for signatures we do not control.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Document/ holds specs and the Figma reference export. It is read as
    // source material, never built or shipped, so it is neither linted nor
    // typechecked (see tsconfig "exclude").
    ignores: [".next/**", "node_modules/**", "next-env.d.ts", "Document/**"],
  },
];

export default eslintConfig;
