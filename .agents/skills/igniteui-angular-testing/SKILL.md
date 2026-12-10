---
name: igniteui-angular-testing
description: "Quick-reference for running Ignite UI for Angular test suites. Covers the full library run (`test:lib`) on Vitest browser mode through the Angular unit-test builder, running a subset with `--include`/`--filter`, watch mode, extras/elements suites, and auxiliary suites (schematics, styles, i18n). WHEN TO USE: running, selecting, or understanding the test infrastructure. WHEN NOT TO USE: building (use igniteui-angular-build) or linting (use igniteui-angular-linting)."
license: MIT
user-invocable: true
---

# Ignite UI for Angular — Testing

Quick-reference card for the core test commands for the main igniteui-angular library plus extras, elements, schematics, styles, and i18n suites.

## Prerequisites

- Run `npm install` at the repo root.
- Install the Playwright browser once: `npx playwright install chromium` (CI installs only the headless shell, `npx playwright install --only-shell chromium`, which headless runs use). Vitest launches Playwright's own Chromium, so no system Chrome is needed. Leave `CHROME_BIN` unset (a Karma-era leftover): the unit-test builder passes it to Playwright as the Chromium executable when present.
- Headless vs. headed: `test:lib` passes `--browsers=chromiumHeadless`; a plain `ng test` uses the `chromium` default from `angular.json` (headed locally, headless when `CI` is set). Add `--browsers=chromiumHeadless` on machines without a display.
- The `test:lib*`, `test:extras*`, and `test:elements*` scripts run `npm run build:styles:components` first. When you call `ng test` directly, run that script once beforehand (and again after component SCSS changes). It compiles only the component styles whose Sass files changed since its last run, so a run with no changes takes well under a second; `node scripts/build-component-styles.mjs --force` compiles them all.
- The `*:watch` scripts also run the style watcher, so a component SCSS change rebuilds its CSS and re-runs the affected specs.
- The library and extras test page uses the committed fonts in `projects/igniteui-angular/test-assets/fonts` (Material Icons, Titillium Web) and loads nothing from the network. Specs that measure text or icons can rely on those fonts; the setup fails the run if one does not load.
- `npm run test:schematics` compiles the schematics and migrations itself, but the `ng-add` specs read the built library manifest (`dist/igniteui-angular/package.json`), so run `npm run build:lib` once beforehand in a fresh clone. Run `npm run build:schematics` and `npm run build:migrations` only when you want to validate the compiled schematics or migrations output.

## Test Runner

Every test suite runs on **Vitest**: browser mode for component tests, Node for schematics/migrations and Sass style tests.

- **Browser tests:** every Angular project (`igniteui-angular`, `igniteui-angular-extras`, `igniteui-angular-elements`, `igniteui-dev-demos`, `bundle-test`, `igniteui-angular-performance`) runs on **Vitest in browser mode** (Playwright Chromium) through the `@angular/build:unit-test` builder in `angular.json`.
- The main library runner config is `projects/igniteui-angular/vitest.config.ts`; it injects the compiled theme CSS, aliases `fflate`, and sets `restoreMocks` and the viewport. Extras reuses it.
- Specs import `describe`, `it`, `expect`, `vi`, etc. explicitly from `'vitest'`.
- Tests must not depend on zone.js: no `fakeAsync`, `tick`, or `waitForAsync`. Use `async`/`await` with `fixture.whenStable()`, the `wait()` helper, or `vi.useFakeTimers()`.
- Specs for handlers that inspect the event target must cover the shadow DOM case; follow the recipe in [DOM Events](../../../AGENTS.md#dom-events).
- **Node tests:** schematics/migrations specs (`projects/igniteui-angular/{migrations,schematics}/**/*.spec.ts`) and the sass-true style tests (`projects/igniteui-angular/core/src/core/styles/spec/`) also run on Vitest, in Node instead of a browser.
- Coverage reports are written to `coverage/`.

## Choosing the Right Command

| Scenario | Command |
|---|---|
| **All library tests** (slow — runs everything) | `npm run test:lib` |
| **One component or area** | `ng test igniteui-angular --no-watch --include '<glob>'` |
| **Tests matching a name** | `ng test igniteui-angular --no-watch --filter '<regex>'` |
| **Watch mode** (re-runs on file changes, for dev loop) | `npm run test:lib:watch -- --include '<glob>'` |
| **Library coverage run** | `npm run test:coverage` |
| **Extras package** | `npm run test:extras` |
| **Elements package** | `npm run test:elements` |
| **Schematics + migrations** | `npm run test:schematics` |
| **Sass/style logic** | `npm run test:styles` |
| **i18n resource validation** | `npm run test:i18n` |

### Running a Subset

`--include` takes a glob (repeatable) and replaces the old per-suite scripts:

| Area | `--include` glob |
|---|---|
| Flat grid | `'projects/igniteui-angular/grids/grid/**/*.spec.ts'` |
| Tree grid | `'projects/igniteui-angular/grids/tree-grid/**/*.spec.ts'` |
| Hierarchical grid | `'projects/igniteui-angular/grids/hierarchical-grid/**/*.spec.ts'` |
| Pivot grid | `'projects/igniteui-angular/grids/pivot-grid/**/*.spec.ts'` |
| A single component | `'projects/igniteui-angular/<component>/**/*.spec.ts'` |
| A single spec file | `'projects/igniteui-angular/slider/src/slider/slider.component.spec.ts'` |

Example:

```bash
npm run build:styles:components
ng test igniteui-angular --no-watch --include 'projects/igniteui-angular/grids/grid/**/*.spec.ts'
```

CI splits the library suite into parallel shards with the `IGX_SHARD=<index>/<count>` environment variable, which `vitest.config.ts` passes to Vitest (the unit-test builder has no `--shard` option). To reproduce a CI shard locally, run `IGX_SHARD=2/4 npm run test:lib`. The shards are balanced by the run times recorded in `projects/igniteui-angular/test-utils/spec-durations.json`; refresh that file after big changes to the specs (run `npm run test:coverage -- --reporters=json --output-file=<report>`, then `node scripts/balance-shards.mjs <report>`). Record the times with coverage, as CI runs: coverage slows some specs much more than others, so times without it split the shards unevenly. The files of a shard share browser pages, so a spec that passes alone but fails in its shard usually depends on state another spec file left behind.

Combine `--include` with `--filter '<regex>'` to narrow further by suite or test name, e.g. the grid performance specs: `--include 'projects/igniteui-angular/grids/grid/**/*.spec.ts' --filter '#perf'`.

### Decision Guide

1. **Working on a grid component?** → Use `--include` with the matching grid glob.
2. **Working on a non-grid component or directive?** → Use `--include` with that component's or directive's folder.
3. **Iterating quickly during development?** → Use `npm run test:lib:watch -- --include '<glob>'`. Every `ng test` start compiles the code the included specs reach, about 13 seconds even for one small component; watch mode pays that once and then rebuilds in 1 to 2 seconds per change. A plain `ng test --include` is the better choice only for a one-off run.
4. **Edited a migration or schematic?** → Use `test:schematics` (in a fresh clone, run `npm run build:lib` once first; see Prerequisites).
5. **Changed Sass theme logic?** → Use `test:styles`.
6. **Changed i18n resource strings?** → Use `test:i18n`.
7. **Changed `igniteui-angular-extras` or `igniteui-angular-elements`?** → Use `test:extras` or `test:elements`.
8. **Final verification before marking work complete?** → Use `test:lib` (full suite).

## Key Paths

| Path | Purpose |
|---|---|
| `angular.json` (`test` targets) | `@angular/build:unit-test` options per project (browsers, includes/excludes, coverage, runner config) |
| `projects/igniteui-angular/vitest.config.ts` | Vitest runner config for the library (also used by extras) |
| `projects/igniteui-angular/test-utils/` | Shared test helpers and utilities |
| `projects/igniteui-angular/core/src/core/styles/spec/` | Sass style tests |
| `coverage/` | Code coverage output |

## Related Skills

- [`igniteui-angular-build`](../igniteui-angular-build/SKILL.md) — Building the library
- [`igniteui-angular-linting`](../igniteui-angular-linting/SKILL.md) — Linting code and styles
