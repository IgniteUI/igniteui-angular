---
name: igniteui-angular-linting
description: "Quick-reference for linting the core Ignite UI for Angular library. Covers the combined lint command (`lint:lib`), ESLint for TypeScript and templates, and Stylelint for Sass/SCSS styles. Use when an agent needs to run the main linters, fix lint errors, or understand the primary lint configuration. Do NOT use for building — use igniteui-angular-build instead. Do NOT use for running tests — use igniteui-angular-testing instead."
user-invocable: true
---

# Ignite UI for Angular — Linting

Quick-reference card for the core lint commands for the main library in this repository.

## Prerequisites

- Run `npm install` at the repo root.

## Commands

| Command | What it runs |
|---|---|
| `npm run lint:lib` | ESLint **+** Stylelint (both — use this as the default) |
| `npm run lint:styles` | Stylelint only (Sass/SCSS files) |
| `npm run lint` | `ng lint` — ESLint only (TypeScript + templates) |
| `ng lint --fix` | Quick fix for tool identifiable fixes |
| `npm run lint:manifests` | Checks that the published `package.json` ranges match the root `package.json` |

Both linters cache their results in `node_modules/.cache/` by file content, so a second run checks only the files that changed: about 5 seconds instead of about 35 for `lint:lib`. A change to a lint config invalidates the cache. To force a full run, delete `node_modules/.cache/eslint` and `node_modules/.cache/stylelint`.

### `lint:lib` (recommended)

```bash
npm run lint:lib
```

This is the combined command and the one agents should run before considering work complete. It executes:

1. `ng lint` — ESLint on TypeScript source and Angular templates of the demo app, the library and extras. The library and extras use the config at `projects/igniteui-angular/eslint.config.mjs`.
2. `npm run lint:styles` — Stylelint on the shared styles in `projects/igniteui-angular/core/src/core/styles`, every `themes` folder and every `*.component.scss` in the library.

### Lint Styles Only

```bash
npm run lint:styles
```

Runs Stylelint on the same Sass files as step 2 above. Use when you only changed SCSS/Sass and want a faster check.

## Configuration Files

| File | Purpose |
|---|---|
| `eslint.config.mjs` (repo root) | Root ESLint config |
| `projects/igniteui-angular/eslint.config.mjs` | Library-specific ESLint config (referenced in `angular.json`) |
| `.stylelintrc.json` (repo root) | Root Stylelint config used by `npm run lint:styles` |

## Agent Rules

- **Always run `npm run lint:lib` before marking work complete** — this is a requirement from [AGENTS.md](../../../AGENTS.md).
- Fix all lint errors before committing. Do not disable rules without justification.
- If a lint rule conflicts with the intended change, investigate whether the rule is correct before suppressing it.
- `.stylelintrc.json` turns off four rules that misread Sass: `nesting-selector-no-missing-scoping-root` and `no-invalid-position-declaration` (they do not see the selector an `@include` content block gets), `layer-name-pattern` (interpolated and dotted layer names) and `block-no-redundant-nested-style-rules` (the `& { … }` wrapper that keeps declarations ahead of nested rules). TODO: after each Stylelint or `stylelint-scss` upgrade, turn each rule back on and keep it on if it no longer misreports. The config is JSON, which has no comments, so this note stands in for one.
- To suppress a Stylelint finding on one line, put `// stylelint-disable-next-line <rule>` above it, with a `// TODO:` line that says what to fix. Use `//` comments: Sass drops them, so the CSS output does not change.

## Related Skills

- [`igniteui-angular-build`](../igniteui-angular-build/SKILL.md) — Building the library
- [`igniteui-angular-testing`](../igniteui-angular-testing/SKILL.md) — Running tests
