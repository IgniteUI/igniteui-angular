import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";

import { StyleCache } from "./style-cache.mjs";

describe("StyleCache", () => {
  let dir, file, entry, partial, output;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "igx-style-cache-"));
    file = path.join(dir, "cache", "manifest.json");
    entry = path.join(dir, "button.component.scss");
    partial = path.join(dir, "_theme.scss");
    output = path.join(dir, "button.component.css");
    writeFileSync(entry, "@use 'theme';");
    writeFileSync(partial, "$color: red;");
    writeFileSync(output, ".button{}");
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  function savedCache(fingerprint = "a") {
    const cache = StyleCache.load(file, fingerprint);
    cache.record(entry, [entry, partial]);
    cache.save();
    return StyleCache.load(file, fingerprint);
  }

  test("reuses an entry when none of its files changed and its output exists", () => {
    const cache = savedCache();
    assert.equal(cache.isFresh(entry, output), true);
    assert.deepEqual(cache.dependencies(entry), [entry, partial]);
  });

  test("rebuilds an entry when a file it loads changed", () => {
    const cache = savedCache();
    writeFileSync(partial, "$color: blue;");
    assert.equal(cache.isFresh(entry, output), false);
  });

  test("rebuilds an entry when a file it loads was deleted", () => {
    const cache = savedCache();
    rmSync(partial);
    assert.equal(cache.isFresh(entry, output), false);
  });

  test("rebuilds an entry whose output is missing", () => {
    const cache = savedCache();
    rmSync(output);
    assert.equal(cache.isFresh(entry, output), false);
  });

  test("rebuilds an entry it has no record of", () => {
    assert.equal(StyleCache.load(file, "a").isFresh(entry, output), false);
  });

  test("starts empty when the build settings changed", () => {
    savedCache("a");
    assert.equal(StyleCache.load(file, "b").isFresh(entry, output), false);
  });

  test("starts empty when the cache file is not valid JSON", () => {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, "{ not json");
    assert.equal(StyleCache.load(file, "a").isFresh(entry, output), false);
  });

  test("forgets entries that no longer exist", () => {
    const cache = savedCache();
    cache.prune([]);
    cache.save();
    assert.equal(StyleCache.load(file, "a").isFresh(entry, output), false);
  });

  test("sees a change made after an earlier check once its hashes are reset", () => {
    // A long-running watcher checks the same files again after they change.
    const cache = savedCache();
    assert.equal(cache.isFresh(entry, output), true);
    writeFileSync(partial, "$color: green;");
    cache.resetHashes();
    assert.equal(cache.isFresh(entry, output), false);
  });
});
