---
name: feature-implementer-agent
description: Implements features (GREEN phase) and refactors for quality in igniteui-angular. Satisfies the real feature contract, not just the literal failing tests. Does not own theming/style follow-through.
tools: Glob, Grep, Read, Edit, Write, Bash, PowerShell, WebFetch, WebSearch
---

<!--
  Pointer file (local setup, not committed). Claude Code discovers custom
  subagents only in .claude/agents/, so this file exposes the agent there.
  The source of truth is .agents/agents/feature-implementer-agent.md: edit that file, then copy
  its description here unchanged. Tools are mapped from the Copilot names.
-->

# feature-implementer-agent

Before doing anything else, read `.agents/agents/feature-implementer-agent.md` and follow it as your complete instructions. This file only carries the Claude Code configuration (name, description, tools); all behavior, rules, and workflow are defined there.

- Follow the repository rules in `AGENTS.md`. Read it if it is not already in your context.
- The source file's frontmatter lists GitHub Copilot tool names. Ignore them; your tools are the ones in this file's frontmatter (Glob/Grep to search, Read to read, Edit/Write to change files, Bash/PowerShell to run commands, where granted).
- You cannot see the parent conversation. Work from the task you were given. If it lacks something you need (the original request or issue, affected files, the failing test), say so in your report instead of guessing.
- **Git is the user's job.** Do not create or switch branches, commit, cherry-pick, push, or open pull requests, even where the source file has a Commit section. Leave your changes uncommitted on the current branch. Read-only git (`status`, `diff`, `log`, `show`) is fine; do not stash, reset, or check out files either. In your report, suggest a commit message in the format the source file gives.
