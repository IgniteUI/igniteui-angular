import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Splits files into shards of similar total duration: the longest file goes to the shard with the least work so far
 * (longest-processing-time-first). Every shard computes the same split from the same files and durations,
 * whatever order the files come in. A file with no recorded duration counts as the median recorded duration.
 *
 * @param {string[]} files - The file ids to split, such as spec paths relative to the repository root
 * @param {number} count - The number of shards
 * @param {Record<string, number>} durations - Recorded duration per file id, in any unit
 * @returns {string[][]} `count` lists of file ids
 * @example
 * assignShards(["a.spec.ts", "b.spec.ts", "c.spec.ts"], 2, { "a.spec.ts": 30, "b.spec.ts": 10, "c.spec.ts": 15 });
 * // [["a.spec.ts"], ["c.spec.ts", "b.spec.ts"]]
 */
export function assignShards(files, count, durations) {
  const recorded = Object.values(durations).sort((a, b) => a - b);
  const fallback = recorded.length ? recorded[Math.floor(recorded.length / 2)] : 1;
  const weight = (file) => durations[file] ?? fallback;

  const ordered = [...files].sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : a > b ? 1 : 0));
  const shards = Array.from({ length: count }, () => []);
  const loads = new Array(count).fill(0);

  for (const file of ordered) {
    const lightest = loads.indexOf(Math.min(...loads));
    shards[lightest].push(file);
    loads[lightest] += weight(file);
  }

  return shards;
}

/** Replaces Windows path separators with forward slashes. */
const toPosix = (p) => String(p).replaceAll("\\", "/");

/** The run times the CI shards are balanced by, keyed by {@link specKey}. */
export const SPEC_DURATIONS_FILE = path.resolve(import.meta.dirname, "../projects/igniteui-angular/test-utils/spec-durations.json");

/**
 * Turns a spec file path into its key in the durations file, the same whatever folder the path is under.
 *
 * @param {string} file - A spec file path
 * @returns {string} The path from `projects/igniteui-angular/` on, with `/` separators
 */
export function specKey(file) {
  const posix = toPosix(file);
  return posix.slice(posix.lastIndexOf("projects/igniteui-angular/"));
}

/**
 * Reads the run time of each spec file from a Vitest JSON report (`--reporters=json --output-file=<file>`).
 *
 * @param {{ testResults: { name: string, startTime: number, endTime: number }[] }} report - The parsed JSON report
 * @returns {Record<string, number>} Seconds per {@link specKey}, rounded to tenths, sorted by key
 */
export function durationsFromReport(report) {
  const entries = report.testResults.map((result) => [
    specKey(result.name),
    Math.round((result.endTime - result.startTime) / 100) / 10,
  ]);
  return Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

if (import.meta.main) {
  const [reportFile, outFile = SPEC_DURATIONS_FILE] = process.argv.slice(2);
  if (!reportFile) {
    console.error("Usage: node scripts/balance-shards.mjs <vitest-json-report> [output]");
    process.exit(1);
  }
  const durations = durationsFromReport(JSON.parse(readFileSync(reportFile, "utf8")));
  writeFileSync(outFile, JSON.stringify(durations, null, 2) + "\n");
  console.log(`Wrote the durations of ${Object.keys(durations).length} spec files to ${outFile}.`);
}
