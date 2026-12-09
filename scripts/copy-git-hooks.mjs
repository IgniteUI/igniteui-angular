import { cpSync, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** The hook files, relative to both `.hooks` and `.git/hooks`. */
export const HOOK_FILES = [
  "prepare-commit-msg",
  "scripts/common.js",
  "scripts/validate.js",
  "scripts/templates/default.js",
  "scripts/templateValidators/default-style-validator.js",
  "scripts/utils/issue-validator.js",
  "scripts/utils/line-limits.js",
];

/**
 * Installs the commit message hook from `.hooks` into `.git/hooks`. Runs on `npm install`.
 * CI installs and checkouts without a `.git` folder (worktrees, package tarballs) are skipped.
 *
 * @param {string} [root] - The repository root (default: this repository)
 * @param {NodeJS.ProcessEnv} [env] - The environment to check for CI variables (default: `process.env`)
 * @returns {boolean} `true` when the hooks were copied
 * @example
 * copyGitHooks(); // true in a regular clone
 */
export function copyGitHooks(root = repoRoot, env = process.env) {
  const gitDir = path.join(root, ".git");
  if (env.CI || env.TRAVIS || env.AZURE_PIPELINES || !existsSync(gitDir) || !statSync(gitDir).isDirectory()) {
    return false;
  }

  for (const file of HOOK_FILES) {
    const target = path.join(gitDir, "hooks", file);
    mkdirSync(path.dirname(target), { recursive: true });
    cpSync(path.join(root, ".hooks", file), target);
  }

  return true;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  copyGitHooks();
}
