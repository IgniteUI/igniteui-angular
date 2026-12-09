import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import semver from "semver";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** The published packages whose ranges must follow the root package.json, which the tests run with. */
const LIBRARIES = ["projects/igniteui-angular", "projects/igniteui-angular-extras", "projects/igniteui-angular-i18n"];

/**
 * Compares a published package's ranges with the root package.json.
 * A dependency must have the root range. A peer range must contain the root range, so the tests never
 * run with a version the peer range excludes. Peers the root does not install, such as the library itself, are skipped.
 *
 * @param {{ dependencies?: Record<string, string>, devDependencies?: Record<string, string> }} rootManifest - The root package.json
 * @param {{ dependencies?: Record<string, string>, peerDependencies?: Record<string, string> }} libraryManifest - A published package.json
 * @param {string} name - The package name to show in the messages
 * @returns {string[]} One message per problem; empty when the ranges agree
 * @example
 * findRangeProblems(rootPkg, { dependencies: { fflate: "^0.8.1" } }, "igniteui-angular");
 * // ['igniteui-angular: dependency "fflate" is "^0.8.1", but the root package.json has "^0.8.2".']
 */
export function findRangeProblems(rootManifest, libraryManifest, name) {
  const rootRanges = { ...rootManifest.devDependencies, ...rootManifest.dependencies };
  const problems = [];

  for (const [pkg, range] of Object.entries(libraryManifest.dependencies ?? {})) {
    if (!(pkg in rootRanges)) {
      problems.push(`${name}: dependency "${pkg}" is not in the root package.json, so the tests never run with it.`);
    } else if (rootRanges[pkg] !== range) {
      problems.push(`${name}: dependency "${pkg}" is "${range}", but the root package.json has "${rootRanges[pkg]}".`);
    }
  }

  for (const [pkg, range] of Object.entries(libraryManifest.peerDependencies ?? {})) {
    if (pkg in rootRanges && !semver.subset(rootRanges[pkg], range)) {
      problems.push(
        `${name}: peer "${pkg}" allows "${range}", but the root package.json allows "${rootRanges[pkg]}", ` +
          "so the tests can run with a version the peer range excludes."
      );
    }
  }

  return problems;
}

const readJson = (file) => JSON.parse(readFileSync(path.join(repoRoot, file), "utf8"));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootManifest = readJson("package.json");
  const problems = LIBRARIES.flatMap((dir) => {
    const manifest = readJson(`${dir}/package.json`);
    return findRangeProblems(rootManifest, manifest, manifest.name);
  });

  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  console.log(`The ranges of ${LIBRARIES.length} published packages match the root package.json.`);
}
