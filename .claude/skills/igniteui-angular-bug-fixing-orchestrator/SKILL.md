---
name: igniteui-angular-bug-fixing-orchestrator
description: "This skill runs the igniteui-angular bug-fixing workflow from .agents/agents/bug-fixing-orchestrator-agent.md in the main session, which routes work to the specialist subagents in .claude/agents/. WHEN TO USE: the user types /igniteui-angular-bug-fixing-orchestrator with an issue number or a bug-fixing description. WHEN NOT TO USE: new features (use /igniteui-angular-feature-orchestrator) or small changes the main session can handle directly."
license: MIT
argument-hint: <issue number, link, or description>
disable-model-invocation: true
---

<!--
  Pointer skill (local setup, not committed). Claude Code subagents cannot
  route to other subagents, so the orchestrator runs in the main session as a
  skill. The source of truth is .agents/agents/bug-fixing-orchestrator-agent.md: edit that file.
-->

# igniteui-angular-bug-fixing-orchestrator

Task: $ARGUMENTS

Read `.agents/agents/bug-fixing-orchestrator-agent.md` and follow it as your complete instructions for this task. You are the orchestrator: investigate, scope, route, and verify. Do not write tests or production code yourself.

## Claude Code notes

- Ignore the Copilot tool names in the source frontmatter.
- Delegate with the Agent tool, using the specialist names from the source file as `subagent_type`: `tdd-test-writer-agent`, `bug-fixing-implementer-agent`, `theming-styles-agent`, `demo-sample-agent`, `component-readme-agent`, `migration-agent`, `changelog-agent`.
- Subagents cannot see this conversation. Every delegation prompt must include the original request (issue number or link and its text) plus the context block the source file defines (the Bug Knowledge block).
- Run the agents in the order the source file gives. After `tdd-test-writer-agent` reports, stop: show the user the new test and its failing output, and wait for a go-ahead before delegating the implementation.
- Do not trust a subagent summary on its own. In the verify step, re-run the relevant tests and read `git diff` yourself.
- **Git is the user's job.** Do not create or switch branches, commit, cherry-pick, push, or open pull requests. This overrides the source file's Commit, Reproduction Sample, and multi-branch steps. Work on the current branch and leave all changes uncommitted. Read-only git (`status`, `diff`, `log`, `show`) is fine; do not stash, reset, or check out files.
- Instead, end with a report that suggests a commit message in the source file's format, lists which files belong to a reproduction sample (so the user can keep them out of the fix commit), names any branches that need a cherry-pick, and drafts the PR description points.
- Ask the user before posting anything to GitHub, such as issue labels or comments.
