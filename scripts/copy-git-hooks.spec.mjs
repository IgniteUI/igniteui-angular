import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";

import { copyGitHooks } from "./copy-git-hooks.mjs";

const HOOK_FILES = ["prepare-commit-msg", "scripts/validate.js", "scripts/utils/line-limits.js"];

describe("copyGitHooks", () => {
  let root;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "igx-hooks-"));
    for (const file of HOOK_FILES) {
      mkdirSync(path.dirname(path.join(root, ".hooks", file)), { recursive: true });
      writeFileSync(path.join(root, ".hooks", file), `// ${file}`);
    }
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  test("copies every hook file into .git/hooks, creating the folders", () => {
    mkdirSync(path.join(root, ".git"));

    assert.equal(copyGitHooks(root, {}), true);

    for (const file of HOOK_FILES) {
      assert.equal(readFileSync(path.join(root, ".git/hooks", file), "utf8"), `// ${file}`);
    }
  });

  test("skips CI installs", () => {
    mkdirSync(path.join(root, ".git"));

    assert.equal(copyGitHooks(root, { CI: "true" }), false);
    assert.ok(!existsSync(path.join(root, ".git/hooks")));
  });

  test("skips checkouts without a .git folder, such as worktrees and package tarballs", () => {
    writeFileSync(path.join(root, ".git"), "gitdir: /elsewhere");

    assert.equal(copyGitHooks(root, {}), false);
  });
});
