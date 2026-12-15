import { watch } from 'node:fs';
import path from 'node:path';
import report from './report.mjs';
import { buildStyleEntries, lazyCompiler } from './sass.mjs';
import getArgs from './get-args.mjs';

const { 'no-initial': skipInitial } = getArgs();

const WATCH_DIR = 'projects/igniteui-angular';
// Editors save a file as several events (write, rename, change); rebuild once they settle.
const DEBOUNCE_MS = 50;

const compiler = lazyCompiler();

if (!skipInitial) {
  await buildStyleEntries(compiler.get);
}

const pending = new Set();
let timer;
let running = Promise.resolve();

// A build compiles only the entries whose files changed, so one build covers every file in the batch.
async function rebuildPending() {
  for (const changedPath of pending) {
    report.warn(`Change detected: ${changedPath}`);
  }
  pending.clear();

  try {
    await buildStyleEntries(compiler.get);
    report.success('Styles rebuilt 🎨');
  } catch (err) {
    report.error(err);
  }
}

const watcher = watch(WATCH_DIR, { recursive: true }, (_, filename) => {
  if (!filename?.endsWith('.scss')) return;

  pending.add(path.join(WATCH_DIR, filename));
  clearTimeout(timer);
  // Rebuilds run one after another, so a save during a rebuild is picked up by the next one.
  timer = setTimeout(() => {
    running = running.then(rebuildPending);
  }, DEBOUNCE_MS);
});

watcher.on('close', () => compiler.dispose());
report.info('Styles watcher started...');
