// projects/igniteui-angular/vitest.config.ts
import { defineConfig, mergeConfig, type Plugin } from 'vitest/config';
import { BaseSequencer, type BrowserCommand, type TestSpecification } from 'vitest/node';
import { readFileSync } from 'node:fs';
import { availableParallelism, totalmem } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileAsync } from 'sass-embedded';
import { assignShards, SPEC_DURATIONS_FILE, specKey } from '../../scripts/balance-shards.mjs';
import { perfProbeOptions } from './test-utils/perf-probe.node';

const __dirname = dirname(fileURLToPath(import.meta.url));
const nodeModules = resolve(__dirname, '../../node_modules');
const themeFile = resolve(__dirname, 'core/src/core/styles/themes/presets/igniteui-angular.scss');
let cachedTheme: string | null = null;

// Page-level styles the specs were written against (previously loaded by the Karma test target):
// full-height html/body and the icon/text fonts used by the components.
const testCss = readFileSync(resolve(__dirname, 'test.css'), 'utf-8');
const fontStylesheets = [
    'https://fonts.googleapis.com/icon?family=Material+Icons',
    'https://fonts.googleapis.com/css?family=Titillium+Web:300,400,600,700'
];

// Spec files share one page per worker (isolate: false), and a page grows to this much renderer memory
// over a full run. Vitest's default of cores - 1 workers then swaps on a typical dev machine, which is
// slower than fewer workers. CI keeps Vitest's default; VITEST_MAX_WORKERS overrides both.
const PAGE_MEMORY_BUDGET = 2.5 * 1024 ** 3;
const localWorkers = Math.max(1, Math.min(availableParallelism() - 1, Math.floor(totalmem() / PAGE_MEMORY_BUDGET)));

// The browser's mouse cursor starts at the top-left corner of the page, where the test fixtures render, so Chromium
// sends them real hover events (isTrusted) whenever content appears under it. Those events arrive at moments that
// depend on rendering time and race the hover simulated by the specs (a tooltip shown again after a click, for
// example). test-setup.ts moves the cursor off the page before each spec file.
const moveMouseOffPage: BrowserCommand<[]> = async (context) => {
    await context.page.mouse.move(-1, -1);
};

// Vitest shards by file count, but a grid spec runs ~100x longer than a pipe spec, so the IGX_SHARD shards are
// balanced by the run times in test-utils/spec-durations.json (the testing skill says how to refresh it).
class DurationShardSequencer extends BaseSequencer {
    public override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
        const { index, count } = this.ctx.config.shard!;
        const durations = JSON.parse(readFileSync(SPEC_DURATIONS_FILE, 'utf-8')) as Record<string, number>;
        const mine = new Set(assignShards(files.map(file => specKey(file.moduleId)), count, durations)[index - 1]);
        return files.filter(file => mine.has(specKey(file.moduleId)));
    }
}

// Since Angular nukes everything aside from `resolve, test, optimizeDeps and plugins` from the custom config,
// we have to inject the theme scss file as a plugin instead of a `css` configuration.
// This is not ideal but it is what it is.
const scssThemePlugin: Plugin = {
    name: 'scss-theme-inject',
    async transformIndexHtml() {
        if (!cachedTheme) {
            const result = await compileAsync(themeFile, {
                loadPaths: [nodeModules],
            });
            cachedTheme = result.css;
        }
        return [
            ...fontStylesheets.map(href => ({ tag: 'link', attrs: { rel: 'stylesheet', href }, injectTo: 'head' as const })),
            { tag: 'style', children: cachedTheme, injectTo: 'head' },
            { tag: 'style', children: testCss, injectTo: 'head' }
        ];
    },
};

const config = defineConfig({
  plugins: [scssThemePlugin],
  resolve: {
    alias: [
        // TODO: Fix this since it's mighty annoying to have to do this for every project
        // Exact match only: a plain 'fflate' key also matches 'fflate/browser' and re-aliases it.
        { find: /^fflate$/, replacement: 'fflate/browser' },
    ]
  },
  test: {
    ...(process.env['CI'] ? {} : { maxWorkers: localWorkers }),
    // IGX_SHARD=<index>/<count>: the unit-test builder has no --shard option, so CI passes the shard here.
    ...(process.env['IGX_SHARD'] ? { shard: process.env['IGX_SHARD'], sequence: { sequencer: DurationShardSequencer } } : {}),
    // IGX_LONG_STACKS=1 keeps zone.js long stack traces (see test-setup.ts) for debugging async failures.
    provide: { longStacks: !!process.env['IGX_LONG_STACKS'] },
    restoreMocks: true,
    browser: {
        viewport: { width: 1280, height: 720 },
        screenshotFailures: false,
        commands: { moveMouseOffPage }
    }
  }
});

// Opt-in perf probe (IGX_PERF_PROBE=1); adds nothing otherwise.
export default mergeConfig(config, { test: perfProbeOptions(resolve(__dirname, '../..')) });
