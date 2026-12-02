# Project Context

Concise context for ACS-aware tools. The authoritative working rules and the
full coding standards live in [`AGENTS.md`](../../AGENTS.md).
Read it before making changes; if it disagrees with this file, it wins.

## Stack

- Language: TypeScript
- Framework: Angular 22+
- Tests: Vitest — browser mode (Playwright Chromium) via the `@angular/build:unit-test` builder for component tests; Node for schematics, migrations, and Sass style tests. Run a subset with `ng test igniteui-angular --no-watch --include '<glob>'`
- Packaging: ng-packagr, Angular Package Format with multiple entry points
- Styles: Sass themes built on `igniteui-theming`

## Architecture

- `projects/igniteui-angular/<component>/`: component entry points; public API is exported from `<component>/index.ts`
- `specification.md` / `<feature>.specification.md`: the behavioral contract of each component, directive, service and grid feature, next to its code. See "Specifications" in `AGENTS.md`.
- `projects/igniteui-angular/core/`: shared core code and theme infrastructure (`src/core/styles/`)
- `projects/igniteui-angular/grids/`: grid, tree grid, hierarchical grid, pivot grid
- `projects/igniteui-angular/migrations/`: `ng update` migrations, registered in `migration-collection.json`
- `projects/igniteui-angular/schematics/`: `ng add` schematics
- `projects/igniteui-angular-elements/`, `projects/igniteui-angular-i18n/`: Angular Elements and i18n packages
- `src/app/`: demo application
- `skills/`: public, user-facing skills that ship with the package
- `.agents/`: contributor-facing agents, internal skills, and this context

## Workflow

Read the specification of the code you change first. TDD first (failing test), then
implementation, then theming/styles follow-through, demo update (only if requested),
component README, specification update (when public API or behavior changes),
migration (breaking changes only), and `CHANGELOG.md`. Route work through the agents in `.agents/agents/`; see
[`.agents/README.md`](../README.md).

Use the internal skills instead of guessing:

- Build: [`.agents/skills/igniteui-angular-build`](../skills/igniteui-angular-build/SKILL.md)
- Testing: [`.agents/skills/igniteui-angular-testing`](../skills/igniteui-angular-testing/SKILL.md)
- Linting: [`.agents/skills/igniteui-angular-linting`](../skills/igniteui-angular-linting/SKILL.md)
- Skill authoring: [`.agents/skills/igniteui-angular-skill-authoring`](../skills/igniteui-angular-skill-authoring/SKILL.md)

Before finishing, run the smallest relevant test suite, `npm run lint:lib`, and
`node scripts/check-specifications.mjs --base origin/<target branch>`.

## Do not change without explicit instruction

- `package.json`, `package-lock.json`, or any other dependency manifest or lock file
- Public API names, selectors, or entry points without a migration plan
- A new component entry point (confirm naming and placement first)
