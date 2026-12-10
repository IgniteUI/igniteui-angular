import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { findRangeProblems } from "./check-manifests.mjs";

const root = {
  dependencies: { "@angular/core": "^22.3.0", fflate: "^0.8.2", rxjs: "^7.8.2" },
  devDependencies: { "igniteui-webcomponents": "^7.5.0", "igniteui-theming": "^30.3.0" },
};

describe("findRangeProblems", () => {
  test("accepts dependencies with the root range and peers that contain the root range", () => {
    const library = {
      dependencies: { fflate: "^0.8.2", "igniteui-theming": "^30.3.0" },
      peerDependencies: { "@angular/core": "22", rxjs: "^7.8.0" },
    };
    assert.deepEqual(findRangeProblems(root, library, "lib"), []);
  });

  test("reports a dependency whose range differs from the root range", () => {
    const library = { dependencies: { "igniteui-theming": "^30.2.0" } };
    assert.deepEqual(findRangeProblems(root, library, "lib"), [
      'lib: dependency "igniteui-theming" is "^30.2.0", but the root package.json has "^30.3.0".',
    ]);
  });

  test("reports a dependency that the root package.json does not install", () => {
    const library = { dependencies: { "left-pad": "^1.3.0" } };
    assert.deepEqual(findRangeProblems(root, library, "lib"), [
      'lib: dependency "left-pad" is not in the root package.json, so the tests never run with it.',
    ]);
  });

  test("reports a peer range that does not contain the root range", () => {
    const library = { peerDependencies: { "igniteui-webcomponents": "~7.5.0" } };
    assert.deepEqual(findRangeProblems(root, library, "lib"), [
      'lib: peer "igniteui-webcomponents" allows "~7.5.0", but the root package.json allows "^7.5.0", so the tests can run with a version the peer range excludes.',
    ]);
  });

  test("skips peers the root package.json does not install, such as the library itself", () => {
    const library = { peerDependencies: { "igniteui-angular": "^22.0.0" } };
    assert.deepEqual(findRangeProblems(root, library, "extras"), []);
  });
});
