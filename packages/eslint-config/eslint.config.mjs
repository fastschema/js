// import { tanstackConfig } from "@tanstack/eslint-config";
import js from "@eslint/js";
import eslintCommentsPlugin from "@eslint-community/eslint-plugin-eslint-comments/configs";
import vitestPlugin from "@vitest/eslint-plugin";
import importPlugin from "eslint-plugin-import";
import jsxA11yPlugin from "eslint-plugin-jsx-a11y";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";
import testingLibraryPlugin from "eslint-plugin-testing-library";
import turbo from "eslint-plugin-turbo";
import unicornPlugin from "eslint-plugin-unicorn";
import globals from "globals";
import ts from "typescript-eslint";

/** @type {import('eslint').Linter.Config} */
const config = [
  // ...tanstackConfig,
  {
    ignores: [
      "node_modules",
      "local-packages",
      "coverage",
      "dist",
      "build",
      // Ignore shadcn UI components (vendor code copied from registry)
      "src/components/ui/**",
      "src/registry/fsui/fseditor/minimal-tiptap/**",
    ],
  },
  {
    plugins: {
      turbo,
    },
    rules: {
      "turbo/no-undeclared-env-vars": "error",
    },
  },
  js.configs.recommended,
  ...ts.configs.strict,
  ...ts.configs.stylistic,
  eslintCommentsPlugin.recommended,
  {
    plugins: {
      import: importPlugin,
      unicorn: unicornPlugin,
    },
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
        warnOnUnsupportedTypeScriptVersion: true,
        projectService: {
          allowDefaultProject: ["*.config.mjs", "*.config.js"],
        },
      },
      globals: {
        ...globals.es2024,
        ...globals.browser,
        ...globals.node,
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: "error",
    },
    settings: {
      "import/parsers": {
        "@typescript-eslint/parser": [".ts", ".tsx"],
      },
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
          project: [
            "./tsconfig.json",
            "./apps/*/tsconfig.json",
            "./packages/*/tsconfig.json",
          ],
        },
      },
      "import/extensions": [".ts", ".tsx", ".mts", ".js", ".mjs"],
      "import/external-module-folders": ["node_modules", "node_modules/@types"],
    },
    rules: {
      // Require or disallow method and property shorthand syntax for object literals
      // https://eslint.org/docs/latest/rules/object-shorthand
      "object-shorthand": [
        "error",
        "always",
        {
          ignoreConstructors: false,
          avoidQuotes: true,
        },
      ],

      // Enforce a maximum number of lines per file
      // https://eslint.org/docs/latest/rules/max-lines
      "max-lines": [
        "error",
        {
          max: 500,
          skipComments: true,
          skipBlankLines: true,
        },
      ],

      // Disallow specified modules when loaded by import
      // https://eslint.org/docs/latest/rules/no-restricted-imports
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["node_modules"],
              message:
                "Please import directly from the package public API instead of using a 'node_modules' path",
            },
            {
              group: ["@fluentui/react-icons"],
              message:
                "Please use our wrapped Fluent UI icons from '@/components/icons' instead",
            },
            {
              group: ["../../../../**"],
              message: "Please use relative imports instead",
            },
          ],
        },
      ],

      // Disallow the use of console
      // https://eslint.org/docs/latest/rules/no-console
      "no-console": "error",

      // Enforce return statements in callbacks of array's methods
      // https://eslint.org/docs/rules/array-callback-return
      "array-callback-return": ["error", { allowImplicit: true }],

      // Require the use of === and !==
      // https://eslint.org/docs/rules/eqeqeq
      eqeqeq: "error",

      // Make sure for-in loops have an if statement
      // https://eslint.org/docs/rules/guard-for-in
      "guard-for-in": "error",

      // Specify curly brace conventions for all control statements
      // https://eslint.org/docs/rules/curly
      curly: ["error", "multi-line"], // multiline

      // Disallow lexical declarations in case/default clauses
      // https://eslint.org/docs/rules/no-case-declarations
      "no-case-declarations": "error",

      // Disallow returning value in constructor
      // https://eslint.org/docs/rules/no-constructor-return
      "no-constructor-return": "error",

      // Disallow use of assignment in return statement
      // https://eslint.org/docs/rules/no-return-assign
      "no-return-assign": ["error", "always"],

      // Disallow redundant `return await`
      // https://eslint.org/docs/rules/no-return-await
      "no-return-await": "error",

      // Disallow comparisons where both sides are exactly the same
      // https://eslint.org/docs/rules/no-self-compare
      "no-self-compare": "error",

      // Disallow use of comma operator
      // https://eslint.org/docs/rules/no-sequences
      "no-sequences": "error",

      // Restrict what can be thrown as an exception
      // https://eslint.org/docs/rules/no-throw-literal
      "no-throw-literal": "error",

      // Disallow unmodified conditions of loops
      // https://eslint.org/docs/rules/no-unmodified-loop-condition
      "no-unmodified-loop-condition": "off",

      // Disallow redundant return; keywords
      // https://eslint.org/docs/rules/no-useless-return
      "no-useless-return": "error",

      // Disallow unnecessary catch clauses
      // https://eslint.org/docs/rules/no-useless-catch
      "no-useless-catch": "error",

      // Disallow useless string concatenation
      // https://eslint.org/docs/rules/no-useless-concat
      "no-useless-concat": "error",

      // Disallow creation of functions within loops
      // https://eslint.org/docs/rules/no-loop-func
      "no-loop-func": "error",

      // Disallow else after a return in an if
      // https://eslint.org/docs/rules/no-else-return
      "no-else-return": ["error", { allowElseIf: false }],

      // Disallow irregular whitespace
      // https://eslint.org/docs/latest/rules/no-irregular-whitespace
      "no-irregular-whitespace": ["error", { skipTemplates: true }],

      // Require or disallow Yoda conditions
      // https://eslint.org/docs/rules/yoda
      yoda: "error",

      // Disallow use of the `RegExp` constructor in favor of regular expression literals
      // https://eslint.org/docs/latest/rules/prefer-regex-literals
      "prefer-regex-literals": [
        "error",
        {
          disallowRedundantWrapping: true,
        },
      ],

      // Enforce a maximum number of classes per file
      // https://eslint.org/docs/latest/rules/max-classes-per-file
      "max-classes-per-file": ["error", 1],

      // Disallow the use of `alert`, `confirm`, and `prompt`
      // https://eslint.org/docs/latest/rules/no-alert
      "no-alert": "error",

      // Disallow the use of eval()
      // https://eslint.org/docs/latest/rules/no-eval
      "no-eval": "error",

      // Disallow shorthand type conversions
      // https://eslint.org/docs/latest/rules/no-implicit-coercion
      "no-implicit-coercion": [
        "off",
        {
          boolean: false,
          number: true,
          string: true,
          allow: [],
        },
      ],

      // Disallow renaming import, export, and destructured assignments to the same name
      // https://eslint.org/docs/latest/rules/no-useless-rename
      "no-useless-rename": [
        "error",
        {
          ignoreDestructuring: false,
          ignoreImport: false,
          ignoreExport: false,
        },
      ],

      // Disallow the use of variables before they are defined
      // https://eslint.org/docs/latest/rules/no-use-before-define
      "no-use-before-define": "off",
      // https://typescript-eslint.io/rules/no-use-before-define
      "@typescript-eslint/no-use-before-define": "error",

      // Enforce consistent usage of type exports
      // https://typescript-eslint.io/rules/consistent-type-exports
      "@typescript-eslint/consistent-type-exports": [
        "error",
        {
          fixMixedExportsWithInlineTypeSpecifier: false,
        },
      ],

      // Enforce consistent usage of type imports
      // https://typescript-eslint.io/rules/consistent-type-imports
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "separate-type-imports",
          disallowTypeAnnotations: true,
        },
      ],

      // Require a consistent member declaration order
      // https://typescript-eslint.io/rules/member-ordering
      "@typescript-eslint/member-ordering": [
        "error",
        {
          classes: ["readonly-field", "field", "constructor", "method"],
          classExpressions: "never",
          interfaces: ["signature", "readonly-field", "field", "method"],
          typeLiterals: ["signature", "readonly-field", "field", "method"],
        },
      ],

      // Enforce using a particular method signature syntax
      // https://typescript-eslint.io/rules/method-signature-style
      "@typescript-eslint/method-signature-style": "error",

      // Enforce the use of top-level import type qualifier when an import only has specifiers with inline type qualifiers
      // https://typescript-eslint.io/rules/no-import-type-side-effects
      "@typescript-eslint/no-import-type-side-effects": "error",

      // Disallow empty exports that don't change anything in a module file
      // https://typescript-eslint.io/rules/no-useless-empty-export
      "@typescript-eslint/no-useless-empty-export": "error",

      // Enforce `RegExp#exec` over `String#match` if no global flag is provided
      // https://typescript-eslint.io/rules/prefer-regexp-exec
      "@typescript-eslint/prefer-regexp-exec": "error",

      // Require `Array#sort` calls to always provide a `compareFunction`
      // https://typescript-eslint.io/rules/require-array-sort-compare
      "@typescript-eslint/require-array-sort-compare": "error",

      // Require expressions of type void to appear in statement position
      // https://typescript-eslint.io/rules/no-confusing-void-expression
      "@typescript-eslint/no-confusing-void-expression": [
        "error",
        {
          ignoreArrowShorthand: true,
        },
      ],

      // Disallow duplicate constituents of union or intersection types
      // https://typescript-eslint.io/rules/no-duplicate-type-constituents
      "@typescript-eslint/no-duplicate-type-constituents": "error",

      // Disallow members of unions and intersections that do nothing or override type information
      // https://typescript-eslint.io/rules/no-redundant-type-constituents
      "@typescript-eslint/no-redundant-type-constituents": "error",

      // Disallow iterating over an array with a for-in loop
      // https://typescript-eslint.io/rules/no-for-in-array
      "@typescript-eslint/no-for-in-array": "error",

      // Enforce type definitions to consistently use either `interface` or `type`
      // https://typescript-eslint.io/rules/consistent-type-definitions/
      "@typescript-eslint/consistent-type-definitions": "off",

      // Disallow unused variables
      // @typescript-eslint/no-unused-vars
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          varsIgnorePattern: "^_",
          argsIgnorePattern: "^_",
        },
      ],

      // Disallow variable declarations from shadowing variables declared in the outer scope
      // https://typescript-eslint.io/rules/no-shadow/
      "no-shadow": "off",
      "@typescript-eslint/no-shadow": "error",

      // Enforce a convention in the order of `require()` / `import` statements.
      // https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/order.md
      "import/order": [
        "error",
        {
          groups: [
            "builtin",
            "external",
            "internal",
            "parent",
            "sibling",
            "index",
            "object",
            "type",
          ],
          "newlines-between": "always",
          alphabetize: {
            order: "asc",
            caseInsensitive: true,
          },
        },
      ],

      // In order to provide a consistent use of file extensions across your code base, this rule can enforce or disallow the use of certain file extensions
      // https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/extensions.md
      "import/extensions": [
        "error",
        "always",
        {
          ignorePackages: true,
          pattern: {
            ts: "never",
            tsx: "never",
          },
        },
      ],

      // Ensuring that default exports are named
      // https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/no-anonymous-default-export.md
      "import/no-anonymous-default-export": "error",

      // Reports if a resolved path is imported more than once
      // https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/no-duplicates.md
      "import/no-duplicates": "error",

      // Enforce having one or more empty lines after the last top-level import statement or require call
      // https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/newline-after-import.md
      "import/newline-after-import": ["error", { count: 1 }],

      // Enforce that all exports are declared at the bottom of the file
      // https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/exports-last.md
      "import/exports-last": "off",

      // Enforce that all imports are declared at the top of the file
      // https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/first.md
      "import/first": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/catch-error-name.md
      "unicorn/catch-error-name": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-empty-array-spread.md
      "unicorn/consistent-empty-array-spread": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-existence-index-check.md
      "unicorn/consistent-existence-index-check": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/escape-case.md
      "unicorn/escape-case": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/explicit-length-check.md
      "unicorn/explicit-length-check": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/filename-case.md
      "unicorn/filename-case": [
        "error",
        {
          case: "kebabCase",
          ignore: ["UUID"],
        },
      ],

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/new-for-builtins.md
      "unicorn/new-for-builtins": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-abusive-eslint-disable.md
      // duplicate with @eslint-community/eslint-comments/no-unlimited-disable
      // "unicorn/no-abusive-eslint-disable": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-for-each.md
      "unicorn/no-array-for-each": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-push-push.md
      "unicorn/no-array-push-push": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-await-expression-member.md
      "unicorn/no-await-expression-member": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-await-in-promise-methods.md
      "unicorn/no-await-in-promise-methods": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-for-loop.md
      // duplicate with https://typescript-eslint.io/rules/prefer-for-of
      // "unicorn/no-for-loop": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-instanceof-array.md
      "unicorn/no-instanceof-array": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-remove-event-listener.md
      "unicorn/no-invalid-remove-event-listener": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-length-as-slice-end.md
      "unicorn/no-length-as-slice-end": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-lonely-if.md
      "unicorn/no-lonely-if": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-magic-array-flat-depth.md
      "unicorn/no-magic-array-flat-depth": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-negated-condition.md
      "unicorn/no-negated-condition": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-negation-in-equality-check.md
      "unicorn/no-negation-in-equality-check": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-single-promise-in-promise-methods.md
      "unicorn/no-single-promise-in-promise-methods": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-thenable.md
      "unicorn/no-thenable": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-typeof-undefined.md
      "unicorn/no-typeof-undefined": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-await.md
      "unicorn/no-unnecessary-await": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unreadable-array-destructuring.md
      "unicorn/no-unreadable-array-destructuring": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-fallback-in-spread.md
      "unicorn/no-useless-fallback-in-spread": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-length-check.md
      "unicorn/no-useless-length-check": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-spread.md
      "unicorn/no-useless-spread": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-switch-case.md
      "unicorn/no-useless-switch-case": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-zero-fractions.md
      "unicorn/no-zero-fractions": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/numeric-separators-style.md
      "unicorn/numeric-separators-style": [
        "error",
        {
          onlyIfContainsSeparator: true,
          number: {
            minimumDigits: 5,
            groupLength: 3,
          },
        },
      ],

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-find.md
      "unicorn/prefer-array-find": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-flat.md
      "unicorn/prefer-array-flat": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-flat-map.md
      "unicorn/prefer-array-flat-map": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-index-of.md
      "unicorn/prefer-array-index-of": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-some.md
      "unicorn/prefer-array-some": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-at.md
      "unicorn/prefer-at": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-code-point.md
      "unicorn/prefer-code-point": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-date-now.md
      "unicorn/prefer-date-now": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-default-parameters.md
      "unicorn/prefer-default-parameters": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-export-from.md
      "unicorn/prefer-export-from": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-includes.md
      "unicorn/prefer-includes": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-logical-operator-over-ternary.md
      "unicorn/prefer-logical-operator-over-ternary": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-math-min-max.md
      "unicorn/prefer-math-min-max": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-native-coercion-functions.md
      "unicorn/prefer-native-coercion-functions": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-node-protocol.md
      "unicorn/prefer-node-protocol": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-number-properties.md
      "unicorn/prefer-number-properties": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-optional-catch-binding.md
      "unicorn/prefer-optional-catch-binding": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-regexp-test.md
      "unicorn/prefer-regexp-test": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-set-size.md
      "unicorn/prefer-set-size": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-string-starts-ends-with.md
      "unicorn/prefer-string-starts-ends-with": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-structured-clone.md
      "unicorn/prefer-structured-clone": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-switch.md
      "unicorn/prefer-switch": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/relative-url-style.md
      "unicorn/relative-url-style": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-array-join-separator.md
      "unicorn/require-array-join-separator": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-number-to-fixed-digits-argument.md
      "unicorn/require-number-to-fixed-digits-argument": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/switch-case-braces.md
      "unicorn/switch-case-braces": "error",

      // https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/throw-new-error.md
      "unicorn/throw-new-error": "error",
    },
  },
  {
    files: ["*.config.{ts,mts,js,mjs}"],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // Disallow `require` statements except in import statements.
      // https://typescript-eslint.io/rules/no-var-requires
      "@typescript-eslint/no-var-requires": "off",

      // Disallow non-null assertions using the ! postfix operator.
      // https://typescript-eslint.io/rules/no-non-null-assertion
      "@typescript-eslint/no-non-null-assertion": "off",

      // Enforce a maximum number of lines per file
      // https://eslint.org/docs/latest/rules/max-lines
      "max-lines": "off",
    },
  },
  {
    files: ["src/**/*.tsx"],
    ...reactPlugin.configs.flat.recommended,
    settings: {
      react: {
        version: "detect",
      },
    },
    rules: {
      ...reactPlugin.configs.flat.recommended.rules,
      "react/no-children-prop": "off",
      // Disallow extra closing tags for components without children
      // https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/self-closing-comp.md
      "react/self-closing-comp": "error",

      // https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/prop-types.md
      "react/prop-types": "off",

      // https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/no-unknown-property.md
      "react/no-unknown-property": [
        "error",
        {
          ignore: ["jsx", "global"],
        },
      ],

      // https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/jsx-fragments.md
      "react/jsx-fragments": ["error", "element"],

      // https://github.com/jsx-eslint/eslint-plugin-react/blob/master/docs/rules/no-array-index-key.md
      "react/no-array-index-key": "error",
    },
  },
  {
    files: ["src/**/*.tsx"],
    ...reactPlugin.configs.flat["jsx-runtime"],
  },
  {
    files: [
      "src/**/components/**/*.tsx",
      "src/**/_components/**/*.tsx",
      "src/**/page.tsx",
    ],
    ignores: [
      "src/**/components/**/*.stories.tsx",
      "src/**/_components/**/*.stories.tsx",
    ],
    ...jsxA11yPlugin.flatConfigs.recommended,
    rules: {
      ...jsxA11yPlugin.flatConfigs.recommended.rules,
      // Enforce that all elements that require alternative text have meaningful information to relay back to the end user
      // https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/blob/main/docs/rules/alt-text.md
      "jsx-a11y/alt-text": [
        "error",
        {
          elements: ["img"],
          img: ["Image"],
        },
      ],
    },
  },
  {
    files: [
      "src/**/*.{ts,tsx}",
      // "src/**/components/**/*.{ts,tsx}",
      // "src/**/_components/**/*.{ts,tsx}",
      // "src/**/hooks/**/*.{ts,tsx}",
      // "src/**/_hooks/**/*.{ts,tsx}",
      // "src/**/page.tsx",
    ],
    ignores: [
      "src/**/components/**/*.stories.tsx",
      "src/**/_components/**/*.stories.tsx",
    ],
    plugins: {
      "react-hooks": reactHooksPlugin,
    },
    rules: reactHooksPlugin.configs.recommended.rules,
  },
  {
    files: [
      "src/**/components/**/*.stories.{ts,tsx}",
      "src/**/_components/**/*.stories.{ts,tsx}",
      "src/**/components/experiment/**/*.{ts,tsx}",
    ],
    rules: {
      // Disallow the use of console
      // https://eslint.org/docs/latest/rules/no-console
      "no-console": "off",

      // Enforce that all exports are declared at the bottom of the file
      // https://github.com/import-js/eslint-plugin-import/blob/main/docs/rules/exports-last.md
      "import/exports-last": "off",

      // Disallow the use of `alert`, `confirm`, and `prompt`
      // https://eslint.org/docs/latest/rules/no-alert
      "no-alert": "off",

      // Enforce a maximum number of lines per file
      // https://eslint.org/docs/latest/rules/max-lines
      "max-lines": "off",

      // Disallow specified modules when loaded by import
      // https://eslint.org/docs/latest/rules/no-restricted-imports
      "no-restricted-imports": "off",
    },
  },
  {
    files: ["src/**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unused-expressions": "off",
    },
  },
  {
    files: ["src/**/*.test.{ts,tsx}"],
    plugins: {
      vitest: vitestPlugin,
    },
    languageOptions: {
      globals: {
        ...vitestPlugin.environments.env.globals,
      },
    },
    rules: {
      ...vitestPlugin.configs.recommended.rules,
      // Enforce using test or it but not both
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/consistent-test-it.md
      "vitest/consistent-test-it": [
        "error",
        {
          fn: "test",
          withinDescribe: "test",
        },
      ],

      // Disallow alias methods
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/no-alias-methods.md
      "vitest/no-alias-methods": "error",

      // Disallow duplicate hooks and teardown hooks
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/no-duplicate-hooks.md
      "vitest/no-duplicate-hooks": "error",

      // Enforce using `toBeCalledWith()` or `toHaveBeenCalledWith()`
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/prefer-called-with.md
      "vitest/prefer-called-with": "error",

      // Enforce using the built-in comparison matchers
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/prefer-comparison-matcher.md
      "vitest/prefer-comparison-matcher": "error",

      // Enforce using expect assertions instead of callbacks
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/prefer-expect-assertions.md
      "vitest/prefer-expect-assertions": [
        "error",
        {
          onlyFunctionsWithAsyncKeyword: true,
          onlyFunctionsWithExpectInCallback: true,
        },
      ],

      // Enforce having hooks in consistent order
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/prefer-hooks-in-order.md
      "vitest/prefer-hooks-in-order": "error",

      // Enforce having hooks before any test cases
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/prefer-hooks-on-top.md
      "vitest/prefer-hooks-on-top": "error",

      // Enforce mock resolved/rejected shorthands for promises
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/prefer-mock-promise-shorthand.md
      "vitest/prefer-mock-promise-shorthand": "error",

      // Enforce using `toBeObject()`
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/prefer-to-be-object.md
      "vitest/prefer-to-be-object": "error",

      // Enforce using `toHaveLength()`
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/prefer-to-have-length.md
      "vitest/prefer-to-have-length": "error",

      // Require `toThrow()` to be called with an error message
      // https://github.com/veritem/eslint-plugin-vitest/blob/HEAD/docs/rules/require-to-throw-message.md
      "vitest/require-to-throw-message": "error",
    },
  },
  {
    files: [
      "src/**/hooks/**/use-*.test.{ts,tsx}",
      "src/**/_hooks/**/use-*.test.{ts,tsx}",
    ],
    ...testingLibraryPlugin.configs["flat/react"],
    rules: {
      ...testingLibraryPlugin.configs["flat/react"].rules,
      // Disallow the use of `cleanup`
      // We need to turn off the rule for vitest
      // https://github.com/testing-library/eslint-plugin-testing-library/blob/HEAD/docs/rules/no-manual-cleanup.md
      "testing-library/no-manual-cleanup": "off",

      // Enforce promises from async utils to be awaited properly
      // https://github.com/testing-library/eslint-plugin-testing-library/blob/main/docs/rules/await-async-utils.md
      "testing-library/await-async-utils": "error",

      // Disallow wrapping Testing Library utils or empty callbacks in `act`
      // https://github.com/testing-library/eslint-plugin-testing-library/blob/main/docs/rules/no-unnecessary-act.md
      "testing-library/no-unnecessary-act": "error",

      // Disallow the use of multiple `expect` calls inside `waitFor`
      // https://github.com/testing-library/eslint-plugin-testing-library/blob/main/docs/rules/no-wait-for-multiple-assertions.md
      "testing-library/no-wait-for-multiple-assertions": "error",
    },
  },
  {
    files: [
      "src/**/actions.ts",
      "src/**/_actions/**/*.action.ts",
      "src/**/_actions/*.action.ts",
      "src/**/data.ts",
    ],
    rules: {
      // Enforce a maximum number of lines per file
      // https://eslint.org/docs/latest/rules/max-lines
      "max-lines": "off",
    },
  },
  {
    files: ["src/components/fsui/**/*.{ts,tsx}"],
    rules: {
      // Disable alphabetization for fastschema components (copied from registry)
      // Registry uses @/registry/**, but copied components use @/components/**
      "import/order": [
        "error",
        {
          groups: [
            "builtin",
            "external",
            "internal",
            "parent",
            "sibling",
            "index",
            "object",
            "type",
          ],
          "newlines-between": "always",
        },
      ],
    },
  },
];

export default config;
