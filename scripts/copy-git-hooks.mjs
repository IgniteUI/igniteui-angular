import { cpSync, existsSync, statSync } from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");

/**
 * Installs the commit message hook from `.hooks` into `.git/hooks`. Runs on `npm install`.
 * CI installs and checkouts without a `.git` folder (worktrees, package tarballs) are skipped.
 *
 * @param {string} [root] - The repository root (default: this repository)
 * @param {NodeJS.ProcessEnv} [env] - The environment to check for CI variables (default: `process.env`)
 * @returns {boolean} `true` when the hooks were copied
 */
export function copyGitHooks(root = repoRoot, env = process.env) {
  const gitDir = path.join(root, ".git");
  if (env.CI || env.TRAVIS || env.AZURE_PIPELINES || !existsSync(gitDir) || !statSync(gitDir).isDirectory()) {
    return false;
  }

  cpSync(path.join(root, ".hooks"), path.join(gitDir, "hooks"), { recursive: true });
  return true;
}

if (import.meta.main) {
  copyGitHooks();
}
