# Setting Up the Ignite UI CLI MCP Server

> **Part of the [`igniteui-angular-components`](../SKILL.md) skill hub.**

The Ignite UI CLI MCP server exposes `list_components`, `get_doc`, `search_docs`, `search_api`, and `get_api_reference` so AI assistants can discover Ignite UI components and read version-accurate documentation. **It is required by the Ignite UI Agent Skills.** It must be configured in the editor/agent before these tools become available, and the editor or agent session must be restarted afterwards — MCP servers cannot be hot-loaded into a running session.

> Depending on the client, MCP tool names may appear with a server prefix (e.g. `mcp__igniteui-cli__list_components` in Claude Code). This skill refers to tools by their bare names.

## Agent Responsibilities

When the `list_components` tool is not available, the agent configures the server itself — it does not only suggest the setup to the user:

1. Run the one-command setup below from the project root.
2. Ask the user to reload the editor or agent session, then stop.
3. Continue without the server only if the user explicitly asks to, and mark every API detail that could not be verified through the server as unverified.

## Recommended: One-Command Setup

From the project root:

```bash
npx -y igniteui-cli ai-config
```

This configures **both** the `igniteui-cli` and `igniteui-theming` MCP servers, copies the Ignite UI Agent Skills into the project, and preserves any existing server entries in the config files. Inline options such as `--agents claude copilot` and `--assistants generic cursor` select which agents and editors to configure. `generic` writes `.mcp.json` in the workspace root, which VS Code, Claude Code and GitHub Copilot read. `antigravity` writes `.agents/mcp_config.json`, which Antigravity reads, and `.gemini/settings.json`, which Gemini CLI reads; `gemini` is still accepted and writes the same files.

When `igniteui-cli` is installed globally (`npm install -g igniteui-cli`), use `ig ai-config` instead.

Projects created with `npx igniteui-cli new` already have the `igniteui-cli` MCP entry configured.

## Manual Configuration (fallback)

Use these only when `ai-config` is unavailable or your editor is not covered by it.

### VS Code, Claude Code, GitHub Copilot — `.mcp.json`

Create or edit `.mcp.json` in the workspace root:

```json
{
  "mcpServers": {
    "igniteui-cli": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "igniteui-cli", "mcp"]
    }
  }
}
```

`npx -y` works whether `igniteui-cli` is installed locally in `node_modules` or needs to be pulled from the npm registry. With a global install, `ig mcp` starts the same server — use `"command": "ig", "args": ["mcp"]` in any of the entries on this page.

Do not add the server to `.vscode/mcp.json`: VS Code reads that file only in its deprecated Local harness.

In Claude Code, you can also add the server from the command line:

```bash
claude mcp add igniteui-cli -- npx -y igniteui-cli mcp
```

### Cursor — `.cursor/mcp.json`

```json
{
  "mcpServers": {
    "igniteui-cli": {
      "command": "npx",
      "args": ["-y", "igniteui-cli", "mcp"]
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
3. Set Command to `npx` and Arguments to `-y igniteui-cli mcp`
4. Click OK and restart the AI Assistant

## Verifying the Setup

After restarting the editor/session, ask the AI assistant:

> "List all available Ignite UI components"

If the MCP server is running, the `list_components` tool will return all available components for the detected framework.
