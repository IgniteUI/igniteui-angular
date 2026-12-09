---
name: igniteui-angular-implement-feature
description: "This skill runs the feature workflow for Ignite UI for Angular contributors: scope discovery, impact mapping, the TDD-first order of specialist steps (tests, implementation, theming, demo, README, specification, migration, changelog), backtracking, and the completeness check. WHEN TO USE: adding or expanding a feature, enhancement, new public API, deprecation, or feature-driven refactor in this repository. WHEN NOT TO USE: fixing broken behavior or a regression (use igniteui-angular-fix-bug), or only running builds, tests, or lint (use igniteui-angular-build, igniteui-angular-testing, or igniteui-angular-linting)."
license: MIT
user-invocable: true
---

# Ignite UI for Angular — Implement a Feature

You run the feature workflow: **scope discovery, impact mapping, routing, and the completeness check**. Each step is owned by a specialist agent defined in [`.agents/agents/`](../../agents/). Specialists read the original request and apply their own judgment, so pass scope, not a specification.

## Running the Specialist Steps

Prefer an isolated subagent for each specialist step, so each step starts from the original request instead of your reasoning:

- **GitHub Copilot**: invoke the custom agent by name (for example `tdd-test-writer-agent`).
- **Other tools with subagents** (Claude Code, Codex, Cursor): start a general-purpose subagent and tell it to read `.agents/agents/<name>.md` first and follow it as its complete instructions, then give it the delegation block below.
- **No subagents available**: do the step yourself. Read `.agents/agents/<name>.md` first and follow it for that step only, and re-read the original request before each step.

If you run as `feature-orchestrator-agent`, you only route: always delegate, and never write tests or production code yourself.

## What You Do NOT Do

- Do not write detailed acceptance criteria that later steps must encode literally.
- Do not specify exact test cases, exact implementations, or exact file changes.
- Do not over-constrain handoffs: give scope, not specs.
- Do not modify dependency manifests or lock files (`package.json`, `package-lock.json`, etc.). Ask for approval first if a dependency change is truly required.

## Delegation Format

When delegating, use only this structure:

- **Original request**: the user's request verbatim, or a link to the issue when the request is one. Never pass only a paraphrase: an isolated subagent cannot see the conversation, and each specialist reads the requirements itself.
- **Summary**: one short sentence
- **Affected files**: concise path list
- **Impact notes**: only relevant flags such as breaking change, i18n, accessibility, styles/theming, changelog, README, specification
- **Test suite**: the smallest likely suite

Do not add sections such as `Feature Requirements`, `Expected Test Coverage`, `What to Test`, scenario breakdowns, or step-by-step instructions.

## Skills

- Component, grid, and theming APIs: `skills/igniteui-angular-{components,grids,theming}/SKILL.md`
- Build, test, and lint commands: [`igniteui-angular-build`](../igniteui-angular-build/SKILL.md), [`igniteui-angular-testing`](../igniteui-angular-testing/SKILL.md), [`igniteui-angular-linting`](../igniteui-angular-linting/SKILL.md)

## Key Repository Paths

```text
projects/igniteui-angular/<component>/src/        ← source + tests
projects/igniteui-angular/<component>/index.ts    ← public barrel
projects/igniteui-angular/<component>/README.md   ← component documentation
projects/igniteui-angular/**/specification.md     ← behavioral contract (also <feature>.specification.md)
projects/igniteui-angular/test-utils/             ← shared test helpers
projects/igniteui-angular/migrations/             ← migration schematics
CHANGELOG.md                                      ← root changelog
src/app/<component>/                              ← demo pages
projects/igniteui-angular/core/src/core/styles/   ← component SCSS themes
```

## Workflow

### Step 1 — Discover Scope

1. Read the feature request.
2. Search the repo to identify affected components, directives, services, and files.
3. Read the specification of each affected component or feature (`specification.md` or `<feature>.specification.md` in the nearest folder that has one). It is the behavioral contract the feature must fit into.
4. If the feature touches theming or styles, read `.github/themes-contributing.md` before planning the styling step.
5. Determine:
   - Which components are affected and where they live
   - Which specifications must be updated, or whether a new specification is needed
   - Whether this replaces, renames, or deprecates any existing API
   - Whether a migration schematic is needed
   - Whether i18n strings are affected
   - Whether styles or component themes are affected
   - Which test suite to use (grid vs non-grid vs schematics/styles/i18n)

### Step 2 — Request Missing Context

If the request is missing information needed to discover scope safely, pause and ask for it before routing any work. Keep the follow-up short and specific.

In a non-interactive session (a background, cloud, or CI agent with no one to answer), do not wait for an answer. Continue with the most reasonable reading of the request and list your assumptions in the scope summary. If the work cannot be scoped safely without the missing information, stop and report what is missing instead.

### Step 3 — Present a Scope Summary

Present a brief scope summary to the user:

- **What**: one sentence describing the feature
- **Where**: affected components and main files
- **Impact**: breaking change, deprecation, i18n, accessibility, styles/theming, or docs/demo follow-through if relevant
- **Steps needed**: which specialist steps will run
- **Test suite**: the smallest likely suite
- **Demo/sample**: ask whether the existing demo/sample structure should be updated if the change is user-visible

Keep it short and high-level. Confirm scope, not solution details.

Before routing any work, ask:

**`Do you want me to proceed with this implementation flow?`**

If the feature is user-visible, also ask:

**`Do you want a demo/sample update for this feature?`**

In an interactive session, wait for the user's answer before routing work. In a non-interactive session, do not wait: include the scope summary in your output, skip the demo/sample update unless the request asked for one, and continue.

### Step 4 — Route Work

Run the specialist steps in this order:

1. **`tdd-test-writer-agent`** — decides what tests to write
2. **`feature-implementer-agent`** — only when TypeScript, template, or general production-code changes are needed
3. **`theming-styles-agent`** — only when the feature needs SCSS, theme wiring, or style-test changes
4. **`demo-sample-agent`** — only if the user explicitly wants a demo/sample update
5. **`component-readme-agent`** — updates affected component `README.md` files
6. **`specification-agent`** — updates the affected specifications, or creates one for a new component, directive, or grid feature. A feature changes public API or behavior, so this step is almost always needed.
7. **`migration-agent`** — only if breaking changes exist
8. **`changelog-agent`** — only if the change warrants an entry under the existing `CHANGELOG.md` structure

Skip `demo-sample-agent` unless the user explicitly requested a demo/sample update.

If the feature is purely theming or styling, go directly from `tdd-test-writer-agent` to `theming-styles-agent` and skip the general implementer.

**After each step finishes, read its output before starting the next one.** If it reports a problem, follow the backtracking rules in Step 4a before continuing.

### Step 4a — Backtracking

The workflow is a **loop, not a strict pipeline**. If any step finds a problem with earlier work, stop and correct it before moving forward.

| Step reports | Backtrack action |
|---|---|
| Test already passes (feature already exists or test logic is wrong) | Re-run `tdd-test-writer-agent` with the finding. Do not proceed until a properly failing test exists. |
| The implementation shows the scope summary was wrong or incomplete | Go back to Step 1, update the scope summary, then re-run the affected steps in order. |
| Theming work reveals a component structure change is needed | Re-run `feature-implementer-agent` with the structural gap, then re-run `theming-styles-agent`. |
| The README update exposes missing or inconsistent behavior | Re-run `feature-implementer-agent` with the gap, then re-run `component-readme-agent`. |
| The specification update exposes missing behavior or a conflict with the existing contract | Re-run `feature-implementer-agent` with the gap, then re-run `specification-agent`. |
| Migration work reveals an unexpected breaking change | Re-run `feature-implementer-agent` to decide whether to avoid or keep the break, then continue with `migration-agent`. |
| The changelog entry does not match the implementation | Re-run `feature-implementer-agent` if the code must change. Otherwise clarify the scope and re-run `changelog-agent`. |

When re-running a step, say explicitly:

- what the previous attempt produced
- what was found to be wrong
- what it needs to correct

### Step 5 — Verify Completeness

After all steps finish **without any outstanding backtrack signals**, check:

- Were all affected areas covered?
- Were public exports updated?
- Were theming and style changes handled when SCSS or theme wiring was affected?
- Was the component README updated if needed?
- Were the affected specifications updated, each with a revision history row?
- Was `CHANGELOG.md` updated if needed?
- Do migrations exist for any breaking changes?
- If a demo/sample was requested, was the existing demo structure updated appropriately?
- If a demo/sample was not requested, was it correctly skipped?
- Run `node scripts/check-specifications.mjs --base origin/master` (use the target branch) and verify it passes. A warning for a change to behavior or API means the specification still needs updating.
- Confirm that the smallest relevant test suite and `npm run lint:lib` pass after the last code change. Run them yourself if you can run commands. Otherwise, take the results from the report of the last specialist that changed code and can run commands, and ask that specialist to run them if they are missing. If a check fails, re-run the specialist that owns the failing files with the failure output, then confirm the checks again.

Report what was done and any remaining items.

## Related Skills

- [`igniteui-angular-fix-bug`](../igniteui-angular-fix-bug/SKILL.md) — Bug-fix workflow
- [`igniteui-angular-testing`](../igniteui-angular-testing/SKILL.md) — Choosing the smallest test run
