---
name: igniteui-angular-fix-bug
description: "This skill runs the bug-fix workflow for Ignite UI for Angular contributors: investigation and root-cause analysis, the Bug Knowledge handoff block, the TDD-first order of specialist steps (reproduction test, minimal fix, theming, demo, README, specification, migration, changelog), escalation for non-reproducible or by-design reports, and multi-branch fixes for supported versions. WHEN TO USE: investigating and fixing a bug report, regression, or incorrect behavior in this repository. WHEN NOT TO USE: adding new behavior or public API (use igniteui-angular-implement-feature), or only running builds, tests, or lint (use igniteui-angular-build, igniteui-angular-testing, or igniteui-angular-linting)."
license: MIT
user-invocable: true
---

# Ignite UI for Angular — Fix a Bug

You run the bug-fix workflow: **investigation, root-cause analysis, impact mapping, routing, and the completeness check**. Each fix step is owned by a specialist agent defined in [`.agents/agents/`](../../agents/). Specialists read the original bug report and apply their own judgment, so pass scope and root cause, not a specification.

## Running the Specialist Steps

Prefer an isolated subagent for each specialist step, so each step starts from the bug report instead of your reasoning:

- **GitHub Copilot**: invoke the custom agent by name (for example `tdd-test-writer-agent`).
- **Other tools with subagents** (Claude Code, Codex, Cursor): start a general-purpose subagent and tell it to read `.agents/agents/<name>.md` first and follow it as its complete instructions, then give it the Bug Knowledge block below.
- **No subagents available**: do the step yourself. Read `.agents/agents/<name>.md` first and follow it for that step only, and re-read the bug report and Bug Knowledge block before each step.

If you run as `bug-fixing-orchestrator-agent`, you only investigate and route: always delegate, and never write tests or production code yourself.

If you cannot run commands or change GitHub, as `bug-fixing-orchestrator-agent` cannot, get test and lint results as Step 5 describes. Leave every other command or GitHub action the workflow calls for to the user, such as `npm start`, issue labels and comments, branches, cherry-picks, and pull requests, and list them in your report.

## What You Do NOT Do

- Do not specify exact test cases, exact implementations, or exact file changes.
- Do not over-constrain handoffs: give scope and root cause, not specs.
- Do not modify dependency manifests or lock files (`package.json`, `package-lock.json`, etc.). Ask for approval first if a dependency change is truly required.

## Delegation Format

Always include a **Bug Knowledge** block when delegating:

- **Original report**: the bug report verbatim, or a link to the issue when the report is one. Never pass only a paraphrase: an isolated subagent cannot see the conversation, and each specialist reads the report itself.
- **Bug report**: one short sentence summarizing expected vs. actual behavior
- **Root cause**: one short sentence explaining why the bug occurs
- **Affected files**: concise path list of source files relevant to the fix
- **Failing test**: path and description of the reproduction test (once `tdd-test-writer-agent` has written it)
- **Impact notes**: only relevant flags such as breaking change, i18n, accessibility, styles/theming, changelog, README, specification, multi-branch
- **Test suite**: the smallest relevant test command

Later steps, especially `bug-fixing-implementer-agent`, use this block to skip redundant investigation.

Do not add sections such as `Fix Requirements`, `Expected Test Coverage`, `What to Test`, or step-by-step instructions.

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

### Step 1 — Investigate and Root-Cause

1. Read the bug report carefully.
2. Identify reproduction steps and expected vs. actual behavior. Read the specification of the affected component or feature (`specification.md` or `<feature>.specification.md` in the nearest folder that has one) to confirm the expected behavior. If the specification and the report disagree, say so in the scope summary: the fix may be "by design", or the specification may be wrong.
3. Check for related issues or PRs that provide additional context.
4. Search the repo to find relevant components, services, and files.
5. Examine existing tests related to the behavior.
6. Trace the code path that triggers the bug.
7. Identify the root cause **before** routing any work.
8. If the bug touches theming or styles, confirm whether the fix lives in SCSS, theme wiring, or general component logic.

Run `npm start` if the bug involves UI behavior or user interaction to visually confirm the issue.

### Step 2 — Request Missing Context

If the report is missing information needed to reproduce or scope the bug safely, pause and ask for it before routing any work. Keep the follow-up short and specific.

In a non-interactive session (a background, cloud, or CI agent with no one to answer), do not wait for an answer. Continue with the most reasonable reading of the report and list your assumptions in the scope summary. If the bug cannot be reproduced or scoped safely without the missing information, follow the "Cannot reproduce" row in [Edge Cases and Escalation](#edge-cases-and-escalation) instead.

### Step 3 — Present a Scope Summary

Present a brief scope summary to the user:

- **Bug**: one sentence describing the issue
- **Root cause**: one sentence explaining why it happens
- **Where**: affected components and main files
- **Impact**: breaking change, accessibility, i18n, styles/theming, multi-branch, or docs follow-through if relevant
- **Steps needed**: which specialist steps will run
- **Test suite**: the smallest likely suite
- **Demo/sample**: ask whether the existing demo/sample structure should be updated if the change is user-visible

Keep it short and high-level. Confirm scope, not solution details.

Before routing any work, ask:

**`Do you want me to proceed with this implementation flow?`**

If the fix is user-visible, also ask:

**`Do you want a demo/sample update for this feature?`**

In an interactive session, wait for the user's answer before routing work. In a non-interactive session, do not wait: include the scope summary in your output, skip the demo/sample update unless the report asked for one, and continue.

### Step 4 — Route Work

Run the specialist steps in this order, each with the Bug Knowledge block:

1. **`tdd-test-writer-agent`** — writes a failing test that reproduces the bug
2. **`bug-fixing-implementer-agent`** — implements the minimum fix only when the fix needs TypeScript, template, or general production-code changes
3. **`theming-styles-agent`** — only when the fix needs SCSS, theme wiring, or style-test changes
4. **`demo-sample-agent`** — only if the user explicitly wants a demo/sample update
5. **`component-readme-agent`** — only if public API or documented behavior changed
6. **`specification-agent`** — only if public API or the behavior described in the specification changed, or the specification was wrong
7. **`migration-agent`** — only if the fix introduces a breaking change
8. **`changelog-agent`** — only if the fix warrants an entry under an existing `CHANGELOG.md` section; otherwise leave `CHANGELOG.md` unchanged

Skip `demo-sample-agent` unless the user explicitly requested a demo/sample update.

If the bug is purely in theming or styling, go directly from `tdd-test-writer-agent` to `theming-styles-agent` and skip the general implementer.

If `bug-fixing-implementer-agent` reports that the reproduction test is wrong, re-run `tdd-test-writer-agent` with that finding before continuing. If it reports that the root cause differs from the scope summary, decide whether to go back to Step 1.

### Step 5 — Verify Completeness

After all steps finish, check:

- Does the newly added failing test now pass?
- Were all affected areas covered?
- Were public exports preserved or updated?
- Were theming and style changes handled when SCSS or theme wiring was affected?
- Was the component README updated if needed?
- Were the affected specifications updated if needed, each with a revision history row?
- Was `CHANGELOG.md` updated?
- Do migrations exist for any breaking changes?
- If a demo/sample was requested, was the existing demo structure updated appropriately?
- If a demo/sample was not requested, was it correctly skipped?
- Is multi-branch cherry-picking needed?
- Run `node scripts/check-specifications.mjs --base origin/<target branch>` and verify it passes. Review its warnings: a warning for a change to behavior or API means the specification still needs updating; a warning for a change without behavior or API impact can stay, but say so in the PR description.
- Confirm that the smallest relevant test suite and `npm run lint:lib` pass after the last code change. Run them yourself if you can run commands. Otherwise, take the results from the report of the last specialist that changed code and can run commands, and ask that specialist to run them if they are missing. If a check fails, re-run the specialist that owns the failing files with the failure output, then confirm the checks again.

Report what was done and any remaining items.

## Edge Cases and Escalation

| Scenario | Action |
| --- | --- |
| Cannot reproduce | Set `status: cannot-reproduce`. Comment with environment and steps tried. Ask the reporter for clarification. Do not route to specialists. |
| By design / not a bug | Set `status: by-design` or `status: not a bug`. Comment referencing the relevant API documentation. Do not route to specialists. |
| Third-party issue | Set `status: third-party-issue`. Document the external cause in the issue. Do not route to specialists. |
| Fix requires breaking change | Route to `migration-agent` after the fix is implemented. Ensure the changelog entry includes `BREAKING CHANGE`. |
| Unrelated test failures | Note them in the PR description. Do not attempt to fix unrelated failures. |

## Multi-branch Fixes

Only create PRs for **supported versions**. Before acting, read [SECURITY.md](../../../SECURITY.md) to get the current list of supported versions. Do **not** create PRs for any version marked as unsupported there.

When a bug exists in multiple supported release branches:

1. Read `SECURITY.md` and collect all versions currently marked as supported.
2. Determine which of those supported branches are actually affected — a bug introduced in a later version does not need a fix in earlier branches.
3. Target the fix at the **oldest affected supported branch** first.
4. Cherry-pick the commit to each newer supported branch up to and including `master`.
5. Create separate PRs for each cherry-pick.
6. Note all target branches in the original PR description.

## Reproduction Sample *(strongly recommended)*

After the fix is verified, create a minimal reproduction that demonstrates the bug before the fix and confirms correct behavior after.

Do not commit the reproduction to the fix branch. Instead:

1. Create a branch: `repro/<issue-number>-<short-description>` from the fix branch.
2. Reference it in the PR description under a "Reproduction Sample" heading.

Skip only if the bug is purely internal logic with no UI or interaction component. If skipping, explain why in the PR description.

## Commit

Branch: `fix/<issue-number>-<short-description>`. If your tool requires its own branch prefix (for example, Copilot cloud agent creates `copilot/` branches), use that prefix with the same `fix-<issue-number>-<short-description>` and `repro-<issue-number>-<short-description>` names.
Use the conventional commit format: `fix(<component>): <short description> (#<issue>)`

- `<component>` is the affected component/directive (e.g., `grid`, `combo`, `date-picker`). Use `*` if the scope spans multiple components.
- Keep the subject concise, lowercase, and in imperative mood. Minimum 15 characters.
- Line length limit: 80 characters.

Example: `fix(grid): prevent crash on hidden column resize (#1234)`
For breaking changes, include `BREAKING CHANGE:` in the commit body.

The PR must follow the [PR template](../../../.github/PULL_REQUEST_TEMPLATE.md) checklist and include:

- `Closes #<issue-number>` in the description
- Summary of the bug and root cause analysis
- Explanation of the fix
- Any added or modified tests
- Risk of regression on related features
- Whether cherry-picking to other branches is needed

## Related Skills

- [`igniteui-angular-implement-feature`](../igniteui-angular-implement-feature/SKILL.md) — Feature workflow
- [`igniteui-angular-testing`](../igniteui-angular-testing/SKILL.md) — Choosing the smallest test run
