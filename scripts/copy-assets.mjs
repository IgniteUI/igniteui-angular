import { cpSync } from "node:fs";
import path from "node:path";

import { globSync } from "./glob.mjs";

const repoRoot = path.resolve(import.meta.dirname, "..");

/**
 * The non-TypeScript files each build copies into `dist`.
 * `from` and `to` are relative to the repository root, `pattern` and `exclude` to `from`.
 */
export const ASSET_TASKS = {
  migrations: {
    from: "projects/igniteui-angular/migrations",
    pattern: "**/*.json",
    exclude: ["**/tsconfig.json"],
    to: "dist/igniteui-angular/migrations",
  },
  "extras-migrations": {
    from: "projects/igniteui-angular-extras/migrations",
    pattern: "**/*.json",
    exclude: ["**/tsconfig.json"],
    to: "dist/igniteui-angular-extras/migrations",
  },
  schematics: {
    from: "projects/igniteui-angular/schematics",
    pattern: "**/*.json",
    exclude: ["**/tsconfig.json"],
    to: "dist/igniteui-angular/schematics",
  },
  "elements-package": {
    from: "projects/igniteui-angular-elements",
    pattern: "package.json",
    to: "dist/igniteui-angular-elements/browser",
  },
  "i18n-package": {
    from: "projects/igniteui-angular-i18n",
    pattern: "package.json",
    to: "dist/igniteui-angular-i18n",
  },
};

/**
 * Copies the files of one asset task into `dist`, keeping their folders.
 * Synchronous: the tsc step that runs next needs the files in place.
 *
 * @param {string} taskName - A key of {@link ASSET_TASKS}
 * @param {string} [root] - The repository root (default: this repository)
 * @returns {string[]} The copied files, as forward-slash paths relative to `root`
 */
export function copyAssets(taskName, root = repoRoot) {
  const task = ASSET_TASKS[taskName];
  if (!task) {
    throw new Error(`Unknown asset task "${taskName}". Known tasks: ${Object.keys(ASSET_TASKS).join(", ")}.`);
  }

  const from = path.join(root, task.from);
  const copied = [];

  for (const file of globSync(task.pattern, { cwd: from, exclude: task.exclude })) {
    cpSync(path.join(from, file), path.join(root, task.to, file));
    copied.push(`${task.to}/${file}`);
  }

  return copied;
}

if (import.meta.main) {
  const tasks = process.argv.slice(2);
  if (!tasks.length) {
    console.error(`Usage: node scripts/copy-assets.mjs <task...>\nTasks: ${Object.keys(ASSET_TASKS).join(", ")}`);
    process.exit(1);
  }
  for (const task of tasks) {
    console.log(`Copied ${copyAssets(task).length} file(s) for ${task}.`);
  }
}
