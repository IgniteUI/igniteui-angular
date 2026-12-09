import { watch } from 'node:fs';
import path from 'node:path';
import * as sass from 'sass-embedded';
import report from './report.mjs';
import { createStylesBuilder } from './sass.mjs';
import getArgs from './get-args.mjs';

const { 'no-initial': skipInitial } = getArgs();

const WATCH_DIR = 'projects/igniteui-angular';
// Editors save a file as several events (write, rename, change); rebuild once they settle.
const DEBOUNCE_MS = 50;

const compiler = await sass.initAsyncCompiler();
const builder = createStylesBuilder(compiler);

if (!skipInitial) {
  await builder.build();
}

const pending = new Set();
let timer;
let running = Promise.resolve();

async function rebuildPending() {
  const changed = [...pending];
  pending.clear();

  for (const changedPath of changed) {
    report.warn(`Change detected: ${changedPath}`);

    try {
      await builder.rebuild(changedPath);
    } catch (err) {
      report.error(err);
    }
  }

  report.success('Styles rebuilt 🎨');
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
