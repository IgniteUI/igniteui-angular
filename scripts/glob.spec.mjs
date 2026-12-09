import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";

import { glob, globSync, toPosix } from "./glob.mjs";

describe("glob", () => {
  let root;

  before(() => {
    root = mkdtempSync(path.join(tmpdir(), "igx-glob-"));
    for (const dir of ["a/b", "dir.json"]) {
      mkdirSync(path.join(root, dir), { recursive: true });
    }
    for (const file of ["m.json", "tsconfig.json", "a/n.json", "a/tsconfig.json", "a/b/o.json", "a/b/p.scss"]) {
      writeFileSync(path.join(root, file), "{}");
    }
  });

  after(() => rmSync(root, { recursive: true, force: true }));

  test("returns sorted files relative to cwd with forward slashes", async () => {
    assert.deepEqual(await glob("**/*.json", { cwd: root }), [
      "a/b/o.json",
      "a/n.json",
      "a/tsconfig.json",
      "m.json",
      "tsconfig.json",
    ]);
  });

  test("leaves out directories that match the pattern", () => {
    assert.ok(!globSync("*.json", { cwd: root }).includes("dir.json"));
  });

  test("applies exclude patterns at every depth, the root included", () => {
    assert.deepEqual(globSync("**/*.json", { cwd: root, exclude: ["**/tsconfig.json"] }), [
      "a/b/o.json",
      "a/n.json",
      "m.json",
    ]);
  });

  test("accepts an exclude function that receives forward-slash paths", () => {
    const files = globSync("**/*", { cwd: root, exclude: (p) => p.startsWith("a/b") });
    assert.deepEqual(files, ["a/n.json", "a/tsconfig.json", "m.json", "tsconfig.json"]);
  });

  test("passes an exclude function the whole path of each file, not only its name", async () => {
    // Node's own exclude callback gets bare names for files ("o.json"), so a path check would never match.
    const exclude = (p) => p === "a/b/o.json";
    assert.deepEqual(globSync("**/*.json", { cwd: root, exclude }), [
      "a/n.json",
      "a/tsconfig.json",
      "m.json",
      "tsconfig.json",
    ]);
    assert.ok(!(await glob("**/*.json", { cwd: root, exclude })).includes("a/b/o.json"));
  });

  test("merges several patterns without duplicates", () => {
    assert.deepEqual(globSync(["*.json", "m.json"], { cwd: root }), ["m.json", "tsconfig.json"]);
  });

  test("returns absolute paths for absolute patterns", () => {
    const [file] = globSync(path.join(root, "a", "b", "*.scss"));
    assert.equal(file, toPosix(path.join(root, "a", "b", "p.scss")));
  });
});

describe("toPosix", () => {
  test("turns backslashes into forward slashes", () => {
    assert.equal(toPosix("a\\b\\c.scss"), "a/b/c.scss");
  });
});
