import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";

import { ASSET_TASKS, copyAssets } from "./copy-assets.mjs";

function write(root, file, content = "{}") {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  writeFileSync(path.join(root, file), content);
}

describe("copyAssets", () => {
  let root;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "igx-copy-assets-"));
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  test("copies the JSON files of a task with their folders, but no tsconfig.json", () => {
    write(root, "projects/igniteui-angular/migrations/migration-collection.json", '{"schematics":{}}');
    write(root, "projects/igniteui-angular/migrations/update-21_0_0/changes/selectors.json");
    write(root, "projects/igniteui-angular/migrations/tsconfig.json");
    write(root, "projects/igniteui-angular/migrations/common/tsconfig.json");
    write(root, "projects/igniteui-angular/migrations/common/util.ts", "export {};");

    const copied = copyAssets("migrations", root);

    assert.deepEqual(copied, [
      "dist/igniteui-angular/migrations/migration-collection.json",
      "dist/igniteui-angular/migrations/update-21_0_0/changes/selectors.json",
    ]);
    // The copy is finished when copyAssets returns, so the tsc step that follows can rely on it.
    assert.equal(
      readFileSync(path.join(root, "dist/igniteui-angular/migrations/migration-collection.json"), "utf8"),
      '{"schematics":{}}'
    );
    assert.ok(!existsSync(path.join(root, "dist/igniteui-angular/migrations/tsconfig.json")));
    assert.ok(!existsSync(path.join(root, "dist/igniteui-angular/migrations/common/util.ts")));
  });

  test("copies a single package.json into its dist folder", () => {
    write(root, "projects/igniteui-angular-elements/package.json", '{"name":"elements"}');
    write(root, "projects/igniteui-angular-elements/src/package.json");

    assert.deepEqual(copyAssets("elements-package", root), ["dist/igniteui-angular-elements/browser/package.json"]);
  });

  test("defines every task the npm scripts call", () => {
    assert.deepEqual(Object.keys(ASSET_TASKS).sort(), [
      "elements-package",
      "extras-migrations",
      "i18n-package",
      "migrations",
      "schematics",
    ]);
  });

  test("throws for an unknown task", () => {
    assert.throws(() => copyAssets("nope", root), /Unknown asset task "nope"/);
  });
});
