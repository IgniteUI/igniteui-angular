import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildOutputs,
  checkBlock,
  diffOutputs,
  parseAgent,
  parseSkill,
  renderPointer,
  renderSkillPointer,
} from "./sync-agents.mjs";

const SKILL = [
  "---",
  "name: demo-skill",
  "description: \"Runs demo work. WHEN TO USE: demos. WHEN NOT TO USE: anything else.\"",
  "license: MIT",
  "user-invocable: true",
  "---",
  "",
  "# Demo Skill",
  "",
].join("\n");

const SOURCE = [
  "---",
  "name: demo-agent",
  "description: Does demo work.",
  "copilot:",
  "  tools:",
  "    - read",
  "  handoffs:",
  "    - label: \"Next\"",
  "      agent: other-agent",
  "claude:",
  "  tools: Read, Grep",
  "---",
  "",
  "# Demo Agent",
  "",
].join("\n");

describe("parseAgent", () => {
  test("keeps neutral fields verbatim and dedents each tool block", () => {
    const agent = parseAgent(SOURCE, "demo-agent.md");

    assert.equal(agent.name, "demo-agent");
    assert.deepEqual(agent.fields, ["name: demo-agent", "description: Does demo work."]);
    assert.deepEqual(agent.blocks.copilot, [
      "tools:",
      "  - read",
      "handoffs:",
      "  - label: \"Next\"",
      "    agent: other-agent",
    ]);
    assert.deepEqual(agent.blocks.claude, ["tools: Read, Grep"]);
  });

  test("reads files with CRLF line endings", () => {
    const agent = parseAgent(SOURCE.replace(/\n/g, "\r\n"), "demo-agent.md");

    assert.deepEqual(agent.blocks.claude, ["tools: Read, Grep"]);
  });

  test("keeps blank lines inside a block but drops the ones that end it", () => {
    const text = SOURCE.replace(
      "      agent: other-agent\n",
      "      prompt: >\n        First paragraph.\n\n        Second paragraph.\n   \n\n",
    );
    const agent = parseAgent(text, "demo-agent.md");

    assert.deepEqual(agent.blocks.copilot.slice(-4), [
      "    prompt: >",
      "      First paragraph.",
      "",
      "      Second paragraph.",
    ]);
  });

  test("rejects a top-level key that is neither neutral nor a tool block", () => {
    const text = SOURCE.replace("claude:", "tools:");

    assert.throws(() => parseAgent(text, "demo-agent.md"), /unknown frontmatter key "tools"/);
  });

  test("rejects a name that does not match the file name", () => {
    assert.throws(() => parseAgent(SOURCE, "other-agent.md"), /must match the file name/);
  });

  test("rejects a definition without any tool block", () => {
    const text = "---\nname: demo-agent\ndescription: Does demo work.\n---\n";

    assert.throws(() => parseAgent(text, "demo-agent.md"), /at least one tool block/);
  });

  test("rejects a tool block that is not valid YAML", () => {
    const text = SOURCE.replace("  tools:\n    - read/readFile", "  tools: [");

    assert.throws(() => parseAgent(text, "demo-agent.md"), /"copilot:" block: unclosed "\[": "tools: \["/);
  });
});

describe("checkBlock", () => {
  test("accepts the YAML that agent frontmatter uses", () => {
    const block = [
      "# Copilot configuration",
      "tools: [read/readFile, 'search/codebase'] # flow list",
      "agents:",
      "- other-agent",
      "handoffs:",
      "  - label: \"1. Next: \\\"quoted\\\"\"",
      "    agent: other-agent",
      "    prompt: >-",
      "      First paragraph: with a colon.",
      "",
      "      Second paragraph.",
      "    send: false",
      "  -",
      "    label: 'It''s next'",
      "target: vscode",
    ];

    assert.equal(checkBlock(block), null);
  });

  for (const [problem, block, expected] of [
    ["an unclosed flow list", ["tools: ["], /unclosed "\["/],
    ["mismatched brackets", ["tools: [a}"], /unexpected "}"/],
    ["an unclosed quote", ["handoffs:", "  - label: \"Next"], /unclosed "/],
    ["text after a closing quote", ["label: \"Next\" now"], /text after the closing quote/],
    ["a colon and space in a plain value", ["prompt: Read this: now"], /quote a value that contains ": "/],
    ["an indentation that matches no level above", ["handoffs:", "    - label: a", "  agent: b"], /indentation/],
    ["a plain value that spans two lines", ["prompt: one", "  two"], /keep a value on one line or use ">"/],
    ["a list item among mapping keys", ["tools:", "  agents: a", "  - b"], /list item where a "key:" is expected/],
    ["a key among list items", ["tools:", "  - a", "  b: c"], /expected a "- " list item/],
    ["a key set twice", ["handoffs:", "  - label: a", "    label: b"], /"label" is set more than once/],
    ["a tab in the indentation", ["tools:", "\t- a"], /tabs/],
    ["an anchor", ["tools: &list"], /"&" is not supported/],
  ]) {
    test(`rejects ${problem}`, () => {
      assert.match(checkBlock(block) ?? "", expected);
    });
  }

  test("rejects a key that is already a neutral field", () => {
    assert.match(checkBlock(["name: other"], ["name", "description"]) ?? "", /"name" is set more than once/);
  });
});

describe("renderPointer", () => {
  test("gives each tool only its own configuration and links the source", () => {
    const agent = parseAgent(SOURCE, "demo-agent.md");
    const copilot = renderPointer(agent, "copilot");
    const claude = renderPointer(agent, "claude");

    assert.match(copilot, /^---\nname: demo-agent\ndescription: Does demo work\.\ntools:\n {2}- read\nhandoffs:/);
    assert.doesNotMatch(copilot, /Read, Grep/);
    assert.match(claude, /^---\nname: demo-agent\ndescription: Does demo work\.\ntools: Read, Grep\n---\n/);
    assert.match(claude, /\[`\.agents\/agents\/demo-agent\.md`\]\(\.\.\/\.\.\/\.agents\/agents\/demo-agent\.md\)/);
  });

  test("tells the agent to read AGENTS.md only when it is not already in its context", () => {
    const copilot = renderPointer(parseAgent(SOURCE, "demo-agent.md"), "copilot");

    assert.match(copilot, /read \[`AGENTS\.md`\]\(\.\.\/\.\.\/AGENTS\.md\) unless it is already in your context, then read \[`\.agents\/agents\/demo-agent\.md`\]/);
  });
});

describe("buildOutputs", () => {
  test("writes a file only for the tools the agent configures", () => {
    const copilotOnly = SOURCE.replace(/claude:\n {2}tools: Read, Grep\n/, "");
    const outputs = buildOutputs({ "demo-agent.md": copilotOnly });

    assert.deepEqual([...outputs.keys()], [".github/agents/demo-agent.md"]);
  });

  test("writes a Claude Code skill pointer for every shared skill", () => {
    const outputs = buildOutputs({}, { "demo-skill": SKILL });

    assert.deepEqual([...outputs.keys()], [".claude/skills/demo-skill/SKILL.md"]);
  });
});

describe("parseSkill", () => {
  test("keeps name and description verbatim and drops the other keys", () => {
    const skill = parseSkill(SKILL.replace(/\n/g, "\r\n"), "demo-skill");

    assert.equal(skill.name, "demo-skill");
    assert.deepEqual(skill.fields, [
      "name: demo-skill",
      "description: \"Runs demo work. WHEN TO USE: demos. WHEN NOT TO USE: anything else.\"",
    ]);
  });

  test("rejects a name that does not match the folder", () => {
    assert.throws(() => parseSkill(SKILL, "other-skill"), /must match the folder name/);
  });

  test("rejects a description that spans several lines", () => {
    const text = SKILL.replace(/description: .*/, "description: >\n  Runs demo work.");

    assert.throws(() => parseSkill(text, "demo-skill"), /single line/);
  });
});

describe("renderSkillPointer", () => {
  test("links the shared skill and says where its relative links resolve from", () => {
    const pointer = renderSkillPointer(parseSkill(SKILL, "demo-skill"));

    assert.match(pointer, /^---\nname: demo-skill\ndescription: "Runs demo work\.[^\n]*"\n---\n/);
    assert.doesNotMatch(pointer, /license:|user-invocable:/);
    assert.match(pointer, /\[`\.agents\/skills\/demo-skill\/SKILL\.md`\]\(\.\.\/\.\.\/\.\.\/\.agents\/skills\/demo-skill\/SKILL\.md\)/);
    assert.match(pointer, /relative links in that file from its own folder, `\.agents\/skills\/demo-skill\/`/);
  });
});

describe("diffOutputs", () => {
  const outputs = buildOutputs({ "demo-agent.md": SOURCE });
  const current = (file) => outputs.get(file);

  test("reports nothing when the files match, ignoring CRLF line endings", () => {
    const existing = new Map([...outputs].map(([file, text]) => [file, text.replace(/\n/g, "\r\n")]));

    assert.deepEqual(diffOutputs(outputs, existing), { write: [], remove: [], conflicts: [] });
  });

  test("reports a hand-written file at an output path as a conflict instead of overwriting it", () => {
    const existing = new Map([
      [".github/agents/demo-agent.md", "---\nname: demo-agent\n---\n\nHand-written agent.\n"],
    ]);
    const { write, conflicts } = diffOutputs(outputs, existing);

    assert.deepEqual(conflicts, [".github/agents/demo-agent.md"]);
    assert.ok(!write.includes(".github/agents/demo-agent.md"));
  });

  test("reports missing and changed files", () => {
    const stale = current(".github/agents/demo-agent.md").replace("Does demo work.", "Old description.");
    const existing = new Map([[".github/agents/demo-agent.md", stale]]);

    assert.deepEqual(diffOutputs(outputs, existing).write, [
      ".github/agents/demo-agent.md",
      ".claude/agents/demo-agent.md",
    ]);
  });

  test("removes generated files whose source is gone but keeps hand-written ones", () => {
    const existing = new Map([
      [".github/agents/demo-agent.md", current(".github/agents/demo-agent.md")],
      [".claude/agents/demo-agent.md", current(".claude/agents/demo-agent.md")],
      [".claude/agents/old-agent.md", current(".claude/agents/demo-agent.md")],
      [".claude/agents/hand-written.md", "---\nname: hand-written\n---\n"],
    ]);

    assert.deepEqual(diffOutputs(outputs, existing).remove, [".claude/agents/old-agent.md"]);
  });
});
