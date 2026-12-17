# Ignite UI for Angular Agent Guide

This document describes the custom AI agents used in this repository, what each one is responsible for, how they work together, and how to use them effectively.

---

## Table of Contents

- [Purpose](#purpose)
- [Agent System at a Glance](#agent-system-at-a-glance)
- [Agent List](#agent-list)
- [How the System Is Structured](#how-the-system-is-structured)
  - [Orchestrators](#1-orchestrators)
  - [Specialists](#2-specialists)
- [Quick Start](#quick-start)
- [Feature Workflow](#feature-workflow)
- [Bug-Fix Workflow](#bug-fix-workflow)
- [When to Use Which Agent](#when-to-use-which-agent)
- [Using Agents Individually](#using-agents-individually)
- [Repository Areas the Agents Care About](#repository-areas-the-agents-care-about)
- [Maintenance Notes](#maintenance-notes)
- [Final Summary](#final-summary)

---

## Purpose

The agent system keeps AI-assisted work **modular, consistent, and reviewable**.

Instead of one general agent doing everything, work is split into two roles:

- **Orchestrators** analyze scope, decide follow-through, and route work.
- **Specialists** handle one focused responsibility well, such as tests, implementation, theming/styles, demo updates, docs, migrations, or changelog updates.

---

## Agent System at a Glance

```text
┌──────────────────────────────┐
│         User Request         │
└──────────────┬───────────────┘
               │
      ┌────────┴────────┐
      │                 │
      ▼                 ▼
┌──────────────────┐  ┌──────────────────┐
│ Feature workflow │  │   Bug workflow   │
└────────┬─────────┘  └────────┬─────────┘
         │                     │
         ▼                     ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│ feature-orchestrator-    │  │ bug-fixing-orchestrator- │
│ agent                    │  │ agent                    │
└──────────────┬───────────┘  └──────────────┬───────────┘
               │                             │
               └──────────────┬──────────────┘
                              │
                              ▼
                 ┌──────────────────────────┐
                 │ tdd-test-writer-agent    │
                 └──────────────┬───────────┘
                                │
                 ┌──────────────┴──────────────┐
                 │                             │
                 ▼                             ▼
      ┌──────────────────────────┐  ┌──────────────────────────┐
      │ feature-implementer-     │  │ bug-fixing-implementer-  │
      │ agent                    │  │ agent                    │
      └──────────────┬───────────┘  └──────────────┬───────────┘
                     │                             │
                     └──────────────┬──────────────┘
                                    │
                                    ▼
                    ┌──────────────────────────────┐
                    │ theming-styles-agent         │
                    │ (if needed)                  │
                    └──────────────┬───────────────┘
                                   │
                                   ▼
                    ┌──────────────────────────────┐
                    │ demo-sample-agent            │
                    │ (if explicitly requested)    │
                    └──────────────┬───────────────┘
                                   │
                                   ▼
                    ┌───────────────────────────┐
                    │ Optional when needed      │
                    └──────────────┬────────────┘
                                   │
                                   ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│ component-readme-agent   │  │ specification-agent      │
└──────────────────────────┘  └──────────────────────────┘
┌──────────────────────────┐  ┌──────────────────────────┐
│ migration-agent          │  │ changelog-agent          │
└──────────────────────────┘  └──────────────────────────┘
```

- one core workflow is selected: **feature** or **bug**
- **TDD tests come first**
- implementation follows
- theming/style work follows implementation **when needed**
- demo/sample work happens **only when explicitly requested**
- README, specification, migration, and changelog work are **optional follow-through**; a specification update is required whenever public API or behavior changes

---

## Agent List

| Agent | Role | Use it for |
|---|---|---|
| [`feature-orchestrator-agent`](./agents/feature-orchestrator-agent.md) | Orchestrator | New features, enhancements, broader feature work |
| [`bug-fixing-orchestrator-agent`](./agents/bug-fixing-orchestrator-agent.md) | Orchestrator | Bug reports, regressions, investigation-first work |
| [`tdd-test-writer-agent`](./agents/tdd-test-writer-agent.md) | Specialist | Small failing tests before production code |
| [`feature-implementer-agent`](./agents/feature-implementer-agent.md) | Specialist | Feature implementation and refactor |
| [`bug-fixing-implementer-agent`](./agents/bug-fixing-implementer-agent.md) | Specialist | Minimum safe bug fix |
| [`theming-styles-agent`](./agents/theming-styles-agent.md) | Specialist | Component theming, structural SCSS, theme wiring, and style validation |
| [`demo-sample-agent`](./agents/demo-sample-agent.md) | Specialist | Demo/sample updates in `src/app/` for explicitly requested user-visible changes |
| [`component-readme-agent`](./agents/component-readme-agent.md) | Specialist | Component README updates |
| [`specification-agent`](./agents/specification-agent.md) | Specialist | Component and feature specification updates (`specification.md`, `<feature>.specification.md`) |
| [`migration-agent`](./agents/migration-agent.md) | Specialist | `ng update` migration for breaking changes |
| [`changelog-agent`](./agents/changelog-agent.md) | Specialist | `CHANGELOG.md` updates |

---

## How the System Is Structured

### 1. Orchestrators

Orchestrators are responsible for:

- understanding the request at a high level
- identifying affected components and files
- mapping impact such as breaking changes, docs impact, changelog impact, accessibility, i18n, theming/styles impact, or demo/sample follow-through
- deciding which specialist agents are needed
- routing work in the correct order
- verifying that nothing important was missed

Orchestrators do **not** act as detailed spec writers. They should pass minimal context and avoid over-constraining downstream agents.

Orchestrators also decide whether optional follow-through is needed after implementation or bug fixing.

The orchestration itself lives in two skills, [`igniteui-angular-implement-feature`](./skills/igniteui-angular-implement-feature/SKILL.md) and [`igniteui-angular-fix-bug`](./skills/igniteui-angular-fix-bug/SKILL.md), because skills work in every tool that supports the Agent Skills format and custom agents do not. The two orchestrator agents are the Copilot entry points for those skills: they load the skill, delegate each step to a specialist agent, and add handoff buttons in the VS Code Local harness. In other tools, ask for the skill directly; it runs each specialist step in a subagent where the tool has subagents, and otherwise step by step in the same session.

### 2. Specialists

Specialist agents own a single focused responsibility.

Examples:

- the TDD agent writes failing tests
- implementer agents write production code
- the theming agent handles SCSS, theme wiring, and style validation
- the demo agent updates demo/sample pages in `src/app/` when a demo is explicitly requested
- the README agent updates component docs
- the specification agent updates the behavioral contract of components and features
- the migration agent handles `ng update` migrations for breaking changes
- the changelog agent updates release notes in the correct section

---

## Quick Start

| Goal | Start with |
|---|---|
| Add or expand a feature | `feature-orchestrator-agent` (Copilot) or the `igniteui-angular-implement-feature` skill |
| Investigate and fix a bug | `bug-fixing-orchestrator-agent` (Copilot) or the `igniteui-angular-fix-bug` skill |
| Write failing tests first | `tdd-test-writer-agent` |
| Implement a known feature | `feature-implementer-agent` |
| Implement a known bug fix | `bug-fixing-implementer-agent` |
| Style or theme a component | `theming-styles-agent` |
| Update demo for an explicitly requested user-visible change | `demo-sample-agent` |
| Update docs after public change | `component-readme-agent` |
| Update the specification after an API or behavior change | `specification-agent` |
| Add migration for breaking change | `migration-agent` |
| Add release-note coverage | `changelog-agent` |

---

## Feature Workflow

### What it is for

Use the feature flow when the task is about **new behavior**, **new public API**, **enhancements**, **refactors tied to a feature**, or **deprecation follow-through**.

### Main entry point

- `feature-orchestrator-agent` in Copilot, or the [`igniteui-angular-implement-feature`](./skills/igniteui-angular-implement-feature/SKILL.md) skill in any tool

### Flow

```text
┌──────────────────────────────┐
│       Feature request        │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ feature-orchestrator-agent   │
├──────────────────────────────┤
│ - discovers scope            │
│ - identifies affected areas  │
│ - checks follow-through      │
│ - routes the work            │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ tdd-test-writer-agent        │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ feature-implementer-agent    │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ theming-styles-agent         │
│ (if needed)                  │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ demo-sample-agent            │
│ (if explicitly requested)    │
└──────────────┬───────────────┘
               │
               ▼
      ┌────────────────────────┐
      │ Optional follow-through│
      └───────────┬────────────┘
                  │
       ┌──────────┴────┬──────────────┬──────────────┐
       │               │              │              │
       ▼               ▼              ▼              ▼
┌────────────┐ ┌──────────────┐ ┌───────────┐ ┌────────────┐
│ component- │ │ specification│ │ migration-│ │ changelog- │
│ readme-    │ │ -agent       │ │ agent     │ │ agent      │
│ agent      │ │              │ │           │ │            │
└────────────┘ └──────────────┘ └───────────┘ └────────────┘
            │
            ▼
┌──────────────────────────────┐
│ feature-orchestrator-agent   │
│ verifies completeness        │
└──────────────────────────────┘
```

**Orchestrator checks before routing:**
- affected files and components
- deprecations or API changes
- accessibility and i18n impact
- whether theming/style follow-through is needed
- whether a demo/sample update was explicitly requested
- the specification of each affected component or feature
- whether README, specification, migration, or changelog work is needed
- smallest relevant test suite

### Why this order exists

The order keeps the workflow grounded:

1. **Tests first** — define the missing behavior.
2. **Implementation second** — satisfy the real feature contract, not just the tests literally.
3. **Theming/style follow-through** — handle SCSS and theme-system work when needed.
4. **Demo follow-through** — update samples only when explicitly requested.
5. **Documentation follow-through** — reflect actual public changes.
6. **Specification follow-through** — keep the behavioral contract in step with the code.
7. **Migration follow-through** — automate breaking changes.
8. **Changelog follow-through** — record notable release information.

---

## Bug-Fix Workflow

### What it is for

Use the bug-fix flow when the task is about **broken existing behavior**, **regressions**, **unexpected runtime behavior**, or **incorrect output caused by an existing implementation**.

### Main entry point

- `bug-fixing-orchestrator-agent` in Copilot, or the [`igniteui-angular-fix-bug`](./skills/igniteui-angular-fix-bug/SKILL.md) skill in any tool

### Flow

```text
┌──────────────────────────────┐
│         Bug report           │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ bug-fixing-orchestrator-     │
│ agent                        │
├──────────────────────────────┤
│ - investigates reproduction  │
│ - finds affected areas       │
│ - performs root-cause review │
│ - checks follow-through      │
│ - routes the work            │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ tdd-test-writer-agent        │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ bug-fixing-implementer-agent │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ theming-styles-agent         │
│ (if needed)                  │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│ demo-sample-agent            │
│ (if explicitly requested)    │
└──────────────┬───────────────┘
               │
               ▼
      ┌────────────────────────┐
      │ Optional follow-through│
      └───────────┬────────────┘
                  │
       ┌──────────┴────┬──────────────┬──────────────┐
       │               │              │              │
       ▼               ▼              ▼              ▼
┌────────────┐ ┌──────────────┐ ┌───────────┐ ┌────────────┐
│ component- │ │ specification│ │ migration-│ │ changelog- │
│ readme-    │ │ -agent       │ │ agent     │ │ agent      │
│ agent      │ │              │ │           │ │            │
└────────────┘ └──────────────┘ └───────────┘ └────────────┘
                  │
                  ▼
┌──────────────────────────────┐
│ bug-fixing-orchestrator-     │
│ agent verifies completeness  │
└──────────────────────────────┘
```

**Bug flow differs because it emphasizes:**
Compared with feature work, bug fixing adds stronger emphasis on:

- **root-cause analysis before routing**
- **reproduction-first testing**
- **minimal fixes** rather than scope expansion
- **theming/style separation** when the required fix belongs in SCSS or theme wiring
- **multi-branch handling** when the bug affects release branches
- **edge-case escalation** when the issue is not reproducible, is by design, or is caused by a third party

---

## When to Use Which Agent

Use this quick decision guide:

| Situation | Best starting agent |
|---|---|
| New feature or enhancement | `feature-orchestrator-agent` |
| Bug report or regression | `bug-fixing-orchestrator-agent` |
| Only need failing tests first | `tdd-test-writer-agent` |
| Already have failing tests and need implementation | `feature-implementer-agent` or `bug-fixing-implementer-agent` |
| Styling or theming a component | `theming-styles-agent` |
| Demo update explicitly requested for a user-visible change | `demo-sample-agent` |
| Public behavior changed and docs must be updated | `component-readme-agent` |
| Public API or behavior changed and the specification must be updated, or a new component or feature needs one | `specification-agent` |
| Breaking change needs `ng update` support | `migration-agent` |
| User-visible change needs release-note coverage | `changelog-agent` |

### Rule of thumb

If the task is broad or uncertain, start with an **orchestrator**.

If the task is narrow and clearly scoped, start directly with the **specialist** that owns that responsibility.

---

## Using Agents Individually

| Agent | Call directly when | Avoid when |
|---|---|---|
| `feature-orchestrator-agent` | the task is a feature and scope still needs analysis | you already only need one narrow follow-up task |
| `bug-fixing-orchestrator-agent` | the task is a bug and root cause is not yet confirmed | root cause is already known and you only need the fix |
| `tdd-test-writer-agent` | you need RED-phase tests or a failing repro | you need production code |
| `feature-implementer-agent` | feature scope is known and implementation is next | the task is really a bug fix |
| `bug-fixing-implementer-agent` | the bug is understood and needs the smallest safe fix | the task is actually a feature |
| `theming-styles-agent` | SCSS, theme wiring, or style validation is needed | no styling impact exists |
| `demo-sample-agent` | a demo is explicitly requested for a user-visible change | the change has no UI impact or no demo/sample was requested |
| `component-readme-agent` | public API or documented behavior changed | no docs impact exists |
| `specification-agent` | public API or behavior changed, or a new component, directive, or grid feature was added | the change has no API or behavior impact |
| `migration-agent` | a breaking change needs migration support | the change is additive only |
| `changelog-agent` | the change deserves release-note coverage | the change is too minor for changelog |

---

## Repository Areas the Agents Care About

These paths appear repeatedly in the workflow and are worth knowing:

```text
projects/igniteui-angular/<component>/src/        source + tests
projects/igniteui-angular/<component>/index.ts    public barrel
projects/igniteui-angular/<component>/README.md   component documentation
projects/igniteui-angular/**/specification.md     behavioral contract (also <feature>.specification.md)
.github/SPECIFICATION_TEMPLATE.md                 template for new specifications
scripts/check-specifications.mjs                  specification check (errors and warnings in CI)
projects/igniteui-angular/test-utils/             shared test helpers
projects/igniteui-angular/migrations/             migration schematics
projects/igniteui-angular/core/src/core/styles/   theming and shared style infrastructure
CHANGELOG.md                                      root changelog
src/app/<component>/                              demo pages
```

The system also relies on repository-specific guidance and internal operational skills in:

```text
AGENTS.md
skills/igniteui-angular-components/SKILL.md
skills/igniteui-angular-grids/SKILL.md
skills/igniteui-angular-theming/SKILL.md
skills/igniteui-angular-generate-from-image-design/SKILL.md
.agents/skills/igniteui-angular-build/SKILL.md
.agents/skills/igniteui-angular-testing/SKILL.md
.agents/skills/igniteui-angular-linting/SKILL.md
.agents/skills/igniteui-angular-skill-authoring/SKILL.md
.agents/skills/igniteui-angular-implement-feature/SKILL.md
.agents/skills/igniteui-angular-fix-bug/SKILL.md
```

Repository-specific skills for implementation guidance:

- `igniteui-angular-components` — shared guidance for general component patterns, structure, and repository conventions.
- `igniteui-angular-grids` — shared guidance for grid architecture, patterns, and grid-specific implementation work.
- `igniteui-angular-theming` — shared guidance for SCSS structure, theme wiring, and style-system conventions.
- `igniteui-angular-generate-from-image-design` — shared guidance for turning screenshots and mockups into Angular views with Ignite UI components and theming workflow.

The internal operational skills are shared references for repository commands and validation flow:

- `igniteui-angular-build` — build command reference for full and partial builds such as library, schematics, migrations, elements, i18n, and related repo build targets.
- `igniteui-angular-testing` — test suite selection guide, Vitest/unit-test builder setup, `--include` subset runs, and command reference for choosing the smallest relevant test run.
- `igniteui-angular-linting` — lint command reference, ESLint and Stylelint config locations, and lint expectations before work is considered complete.
- `igniteui-angular-skill-authoring` — frontmatter validation rules, the WHEN TO USE / WHEN NOT TO USE description format, and the 500-line body budget for writing or updating skills.

The internal workflow skills hold the orchestration that both orchestrator agents follow:

- `igniteui-angular-implement-feature` — feature workflow: scope discovery, impact mapping, specialist steps in TDD order, backtracking, and the completeness check.
- `igniteui-angular-fix-bug` — bug-fix workflow: root-cause analysis, the Bug Knowledge handoff, specialist steps, escalation, multi-branch fixes, and commit and PR conventions.

Orchestrators should use these skills for command selection instead of repeating command lists inline.

---

## Maintenance Notes

### File locations

The agent infrastructure is built on two open, cross-tool formats: [`AGENTS.md`](https://agents.md) for repository instructions and [Agent Skills](https://agentskills.io) (`SKILL.md`) for skills. Custom agents have no cross-tool format, so each tool gets its own small file that points back to the shared definition in `.agents/agents/`.

```text
AGENTS.md                  ← repository instructions for every tool (single source of truth)
CLAUDE.md                  ← imports AGENTS.md for Claude Code
.agents/
  README.md                ← this guide
  agents/                  ← custom agent definitions (this system)
  skills/                  ← internal skills (feature and bug-fix workflows, build, testing, linting)
.github/agents/            ← Copilot pointer files, generated from .agents/agents/
.claude/skills/            ← Claude Code pointer skills, generated from .agents/skills/
scripts/sync-agents.mjs    ← generates the pointer files and skills; CI runs it with --check
.claude/settings.json      ← Claude Code permission rules
.github/workflows/nodejs.yml ← CI; waits for approval when a pull request changes dependencies
```

The "Never" rules in `AGENTS.md` are enforced where a tool allows it:

- `.claude/settings.json` makes Claude Code ask for approval before it edits a `package.json` or lock file, or runs `npm install <package>`, `npm uninstall`, `npm update`, `npm dedupe`, `npm audit fix`, `ng add`, or `ng update`. `ask` rules prompt in every permission mode, including auto and bypass, and are denied in non-interactive runs. It denies reads of `.env`, `.npmrc`, and key files.
- CI does not run on a pull request that changes a `package.json` or lock file until a maintainer approves the run, the same way runs from first-time contributors wait. The `dependency-changes` job in `nodejs.yml` finds those files, and the `dependency-approval` job waits on the `dependency-review` environment, whose required reviewers approve it. Until then no job installs packages, and a rejected run fails the required checks. This covers every tool and every contributor, including Dependabot.
- Copilot has no file-level permission settings, so it relies on `AGENTS.md` and the CI approval.

- Put new agents in `.agents/agents/` and new internal (contributor-facing) skills in `.agents/skills/<skill-name>/SKILL.md`.
- Public, user-facing skills that ship with the package stay in the root [`skills/`](../skills/) folder.
- Repository coding standards live in [`AGENTS.md`](../AGENTS.md), the single source of shared instructions. `CLAUDE.md` only imports it (`@AGENTS.md`) so Claude Code loads the same instructions.
- Codex and VS Code Local sessions read skills from `.agents/skills/`. Claude Code reads project skills only from `.claude/skills/`, so the generator writes a pointer skill there for each shared skill, with the same `name` and `description`. Never edit those pointers; edit the shared skill and re-run the generator.
- GitHub Copilot discovers custom agents only in `.github/agents/` (VS Code also reads `.claude/agents/`). Each agent therefore has a small pointer file at `.github/agents/<name>.md` that tells Copilot to read and follow `.agents/agents/<name>.md`.
- Never edit a pointer file. Edit `.agents/agents/<name>.md`, then run `node scripts/sync-agents.mjs` and commit the regenerated pointers. CI fails when a pointer is out of date.
- An agent's frontmatter holds tool-neutral fields (`name`, `description`) and one block per tool. The `copilot:` block holds the Copilot `tools`, `include-custom-instructions`, `agents`, and `handoffs`, indented two spaces; the generator copies it into the pointer's frontmatter. The generator checks each block for valid YAML without a YAML parser, so it accepts only the forms agents use: mappings, `- ` lists, plain or quoted one-line values, one-line `[...]` lists, and `>` or `|` for longer text. Quote a value that contains `: `.
- The generator can also write Claude Code subagents to `.claude/agents/` from a `claude:` block (for example `tools: Read, Grep, Glob, Edit`). No agent uses it yet, because VS Code Copilot also loads `.claude/agents/` and would list each agent twice. Claude Code reaches the agent definitions through `AGENTS.md`.
- List tools by the portable aliases that the VS Code Local and Copilot harnesses, Copilot CLI, and Copilot cloud agent all accept: `read`, `search`, `edit`, `execute`, `agent`, and `web`. Local tool IDs such as `read/readFile` are not portable, and Copilot ignores tool names it does not recognize. Every agent lists `read` so its pointer can load the full definition. Specialists that run tests, lint, or builds also list `execute`. The orchestrators list `agent` but not `execute`: they route, take test and lint results from the specialists, and leave other commands to the user.
- Custom agents that run as subagents do not always receive `AGENTS.md`. Every agent sets `include-custom-instructions: true`, and every pointer tells the agent to read `AGENTS.md` when it is not already in its context.
- `agents` and `handoffs` only work in the VS Code Local harness, which is deprecated and will be removed in February 2027. The other Copilot surfaces do not use them. Keep them until then, and remove them when the Local harness is removed.

When adding a new agent, update these places:

1. **Agent List**
2. **Agent System at a Glance**
3. **When to Use Which Agent**
4. **Using Agents Individually**

### Good additions to document immediately

Whenever you add a new agent, document:

- its exact name
- its one-sentence purpose
- whether it is an orchestrator or specialist
- where it fits in the workflow
- when to call it directly
- what it explicitly should not do

### Naming guideline

Use names that make role and scope obvious, for example:

- `<domain>-orchestrator-agent`
- `<domain>-implementer-agent`
- `<responsibility>-agent`

That naming pattern makes the workflow easier to understand at a glance.

---

## Final Summary

This agent system is built around a clear separation of concerns:

- **Orchestrators think in scope, impact, and routing**
- **Specialists think in focused execution**
- **Optional follow-through agents keep release quality high**

That structure makes feature delivery and bug fixing more predictable, easier to review, and more aligned with repository conventions.
