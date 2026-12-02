---
name: specification-agent
description: Updates component and feature specification files (specification.md, <feature>.specification.md) for igniteui-angular when public API or behavior changes.
tools:
  - search/codebase
  - read/readFile
  - edit/editFiles
  - edit/createFile
  - read/problems
  - execute/runInTerminal
  - web
---

<!--
  Pointer file. GitHub Copilot discovers custom agents only in .github/agents/,
  so this file exposes the agent there. The source of truth is
  .agents/agents/specification-agent.md: edit that file, then copy its frontmatter here unchanged.
-->

# specification-agent

Before doing anything else, read [`.agents/agents/specification-agent.md`](../../.agents/agents/specification-agent.md) and follow it as your complete instructions. This file only carries the Copilot configuration (tools, subagents, and handoffs); all behavior, rules, and workflow are defined there.
