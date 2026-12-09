import { globSync as nodeGlobSync, promises as fsp, statSync } from "node:fs";
import path from "node:path";

/**
 * Turns a path into its forward-slash form, the form glob results and path-keyed maps use on every OS.
 *
 * @param {string} p - A file path
 * @returns {string} The path with `/` separators
 * @example
 * toPosix("projects\\igniteui-angular\\core"); // "projects/igniteui-angular/core"
 */
export function toPosix(p) {
  return String(p).replaceAll("\\", "/");
}

// Exclude globs go to Node, which skips whole folders with them. An exclude function runs on the results
// instead: Node calls its own exclude callback with bare names for files ("o.json"), so path checks fail.
function nodeOptions({ cwd = process.cwd(), exclude } = {}) {
  return {
    cwd,
    exclude: typeof exclude === "function" ? undefined : exclude,
  };
}

function onlyFiles(matches, cwd, exclude) {
  const keep = typeof exclude === "function" ? (p) => !exclude(p) : () => true;
  const files = new Set();
  for (const match of matches) {
    const file = toPosix(match);
    if (keep(file) && statSync(path.resolve(cwd, match)).isFile()) {
      files.add(file);
    }
  }
  return [...files].sort();
}

/**
 * Lists the files that match glob patterns, using the glob support built into Node.
 * Directories are left out, the paths use `/`, and the list is sorted.
 * A relative pattern gives paths relative to `cwd`; an absolute pattern gives absolute paths.
 *
 * @param {string | string[]} patterns - One or more glob patterns
 * @param {{ cwd?: string, exclude?: string[] | ((path: string) => boolean) }} [options] -
 *   `cwd` (default: `process.cwd()`) and `exclude`: glob patterns, or a function that gets each matched
 *   file's path (in the same form as the results) and returns `true` to leave it out
 * @returns {Promise<string[]>} The matching file paths
 * @example
 * const styles = await glob("projects/igniteui-angular/**\/*.component.scss", {
 *   exclude: ["projects/igniteui-angular/core/src/core/styles/**"],
 * });
 */
export async function glob(patterns, options = {}) {
  const opts = nodeOptions(options);
  const matches = [];
  for await (const match of fsp.glob(patterns, opts)) {
    matches.push(match);
  }
  return onlyFiles(matches, opts.cwd, options.exclude);
}

/**
 * The synchronous form of {@link glob}.
 *
 * @param {string | string[]} patterns - One or more glob patterns
 * @param {{ cwd?: string, exclude?: string[] | ((path: string) => boolean) }} [options] - See {@link glob}
 * @returns {string[]} The matching file paths
 * @example
 * const changes = globSync("**\/*.json", { cwd: "projects/igniteui-angular/migrations", exclude: ["**\/tsconfig.json"] });
 */
export function globSync(patterns, options = {}) {
  const opts = nodeOptions(options);
  return onlyFiles(nodeGlobSync(patterns, opts), opts.cwd, options.exclude);
}
