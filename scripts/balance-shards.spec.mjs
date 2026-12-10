import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { assignShards, durationsFromReport, specKey } from "./balance-shards.mjs";

describe("specKey", () => {
  test("keeps the path from projects/igniteui-angular/ on, with forward slashes", () => {
    assert.equal(specKey("/repo/projects/igniteui-angular/grids/grid.spec.ts"), "projects/igniteui-angular/grids/grid.spec.ts");
    assert.equal(specKey("C:\\repo\\projects\\igniteui-angular\\a.spec.ts"), "projects/igniteui-angular/a.spec.ts");
  });
});

describe("durationsFromReport", () => {
  test("maps each spec file to its run time in seconds", () => {
    const report = {
      testResults: [
        { name: "/repo/projects/igniteui-angular/b.spec.ts", startTime: 1000, endTime: 13460 },
        { name: "/repo/projects/igniteui-angular/a.spec.ts", startTime: 0, endTime: 250 },
      ],
    };
    assert.deepEqual(durationsFromReport(report), {
      "projects/igniteui-angular/a.spec.ts": 0.3,
      "projects/igniteui-angular/b.spec.ts": 12.5,
    });
  });
});

describe("assignShards", () => {
  test("places every file in exactly one shard", () => {
    const files = ["a", "b", "c", "d", "e", "f", "g"];
    const shards = assignShards(files, 3, { a: 5, b: 1 });
    assert.deepEqual(shards.flat().sort(), files);
    assert.equal(shards.length, 3);
  });

  test("balances by duration, not by count", () => {
    const durations = { big: 100, m1: 40, m2: 40, s1: 10, s2: 10, s3: 10, s4: 10 };
    const shards = assignShards(Object.keys(durations), 2, durations);
    const loads = shards.map((files) => files.reduce((sum, f) => sum + durations[f], 0));
    // Split by count, the shards would be 4 and 3 files: 190 against 30.
    assert.deepEqual(loads, [110, 110]);
  });

  test("gives every shard the same answer for the same input, whatever the input order", () => {
    const durations = { a: 3, b: 3, c: 2, d: 2, e: 1 };
    const one = assignShards(["a", "b", "c", "d", "e"], 2, durations);
    const two = assignShards(["e", "d", "c", "b", "a"], 2, durations);
    assert.deepEqual(one, two);
  });

  test("weighs a file with no recorded duration as the median recorded one", () => {
    const durations = { a: 1, b: 2, c: 9 };
    const shards = assignShards(["a", "b", "c", "new"], 2, durations);
    // c (9) alone; a + b + new (median 2) = 5 on the other shard.
    assert.deepEqual(shards.find((files) => files.includes("c")), ["c"]);
  });

  test("returns empty shards when there are more shards than files", () => {
    assert.deepEqual(assignShards(["a"], 3, {}), [["a"], [], []]);
  });
});
