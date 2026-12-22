# Setting Up the Theming MCP Server

> **Part of the [`igniteui-angular-theming`](../SKILL.md) skill hub.**

The Ignite UI Theming MCP server enables AI assistants to generate production-ready theming code. **It is required by the Ignite UI Agent Skills.** It must be configured in the editor/agent before the theming tools become available, and the editor or agent session must be restarted afterwards — MCP servers cannot be hot-loaded into a running session.

> Depending on the client, MCP tool names may appear with a server prefix (e.g. `mcp__igniteui-theming__detect_platform` in Claude Code). This skill refers to tools by their bare names.

## Agent Responsibilities

When the `detect_platform` tool is not available, the agent configures the server itself — it does not only suggest the setup to the user:

1. Run the one-command setup below from the project root.
2. Ask the user to reload the editor or agent session, then stop.
3. Continue without the server only if the user explicitly asks to, and mark every token name that could not be verified with `get_component_design_tokens` as unverified.

## Recommended: One-Command Setup

From the project root:

```bash
npx -y igniteui-cli ai-config
```

This configures **both** the `igniteui-theming` and `igniteui-cli` MCP servers, copies the Ignite UI Agent Skills into the project, and preserves any existing server entries in the config files. Inline options such as `--agents claude copilot` and `--assistants generic cursor` select which agents and editors to configure. `generic` writes `.mcp.json` in the workspace root, which VS Code, Claude Code and GitHub Copilot read. `antigravity` writes `.agents/mcp_config.json`, which Antigravity reads, and `.gemini/settings.json`, which Gemini CLI reads; `gemini` is still accepted and writes the same files. When `igniteui-cli` is installed globally (`npm install -g igniteui-cli`), use `ig ai-config` instead.

## Manual Configuration (fallback)

Use these only when `ai-config` is unavailable or your editor is not covered by it.

### VS Code, Claude Code, GitHub Copilot — `.mcp.json`

Create or edit `.mcp.json` in the workspace root:

```json
{
  "mcpServers": {
    "igniteui-theming": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "igniteui-theming", "igniteui-theming-mcp"]
    }
  }
}
```

`npx -y` works whether `igniteui-theming` is installed locally in `node_modules` or needs to be pulled from the npm registry.

Do not add the server to `.vscode/mcp.json`: VS Code reads that file only in its deprecated Local harness.

In Claude Code, you can also add the server from the command line:

```bash
claude mcp add igniteui-theming -- npx -y igniteui-theming igniteui-theming-mcp
```

### Cursor — `.cursor/mcp.json`

```json
{
  "mcpServers": {
    "igniteui-theming": {
      "command": "npx",
      "args": ["-y", "igniteui-theming", "igniteui-theming-mcp"]
    }
  }
}
```

### Antigravity — `.agents/mcp_config.json`

Add the same `mcpServers` entry as shown for Cursor above. Gemini CLI reads `.gemini/settings.json`, which takes the same entry.

### Claude Desktop

Edit the Claude Desktop config file (**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`, **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`) and add the same `mcpServers` entry as shown for Cursor above.

### WebStorm / JetBrains IDEs

1. Go to **Settings → Tools → AI Assistant → MCP Servers**
2. Click **+ Add MCP Server**
3. Set Command to `npx` and Arguments to `-y igniteui-theming igniteui-theming-mcp`
4. Click OK and restart the AI Assistant

## Verifying the Setup

After restarting the editor/session, ask the AI assistant:

> "Detect which Ignite UI platform my project uses"

If the MCP server is running, the `detect_platform` tool will analyze `package.json` and return the detected platform (e.g., `angular`).
