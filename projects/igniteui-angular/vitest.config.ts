// projects/igniteui-angular/vitest.config.ts
import { defineConfig, mergeConfig, type Plugin } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism, totalmem } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StyleCache } from '../../scripts/style-cache.mjs';
import { perfProbeOptions } from './test-utils/perf-probe.node';

const __dirname = dirname(fileURLToPath(import.meta.url));
const nodeModules = resolve(__dirname, '../../node_modules');
const themeFile = resolve(__dirname, 'core/src/core/styles/themes/presets/igniteui-angular.scss');
let cachedTheme: string | null = null;

// The compiled theme is kept on disk and compiled again only when one of its Sass files changes.
const themeCacheDir = resolve(nodeModules, '.cache/igx-test-theme');
const themeCssFile = resolve(themeCacheDir, 'igniteui-angular.css');

async function compileTheme(): Promise<string> {
    const sassVersion = JSON.parse(readFileSync(resolve(nodeModules, 'sass-embedded/package.json'), 'utf-8')).version;
    const cache = StyleCache.load(resolve(themeCacheDir, 'manifest.json'), `sass-embedded@${sassVersion}`);
    if (cache.isFresh(themeFile, themeCssFile)) {
        return readFileSync(themeCssFile, 'utf-8');
    }

    const { compileAsync } = await import('sass-embedded');
    const result = await compileAsync(themeFile, { loadPaths: [nodeModules] });
    const loaded = result.loadedUrls.filter(url => url.protocol === 'file:').map(url => fileURLToPath(url));
    mkdirSync(themeCacheDir, { recursive: true });
    writeFileSync(themeCssFile, result.css);
    cache.record(themeFile, [themeFile, ...loaded]);
    cache.save();
    return result.css;
}

// Page-level styles the specs were written against (previously loaded by the Karma test target):
// full-height html/body and the icon/text fonts used by the components.
const testCss = readFileSync(resolve(__dirname, 'test.css'), 'utf-8');
// The fonts are committed (test-assets/fonts) and inlined as data URLs, so the page never loads them from the network.
const fontsDir = resolve(__dirname, 'test-assets/fonts');
const fontsCss = readFileSync(resolve(fontsDir, 'fonts.css'), 'utf-8').replace(
    /url\(\.\/([^)]+\.woff2)\)/g,
    (_, file: string) => `url(data:font/woff2;base64,${readFileSync(resolve(fontsDir, file)).toString('base64')})`
);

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

// Since Angular nukes everything aside from `resolve, test, optimizeDeps and plugins` from the custom config,
// we have to inject the theme scss file as a plugin instead of a `css` configuration.
// This is not ideal but it is what it is.
const scssThemePlugin: Plugin = {
    name: 'scss-theme-inject',
    async transformIndexHtml() {
        cachedTheme ??= await compileTheme();
        return [
            { tag: 'style', attrs: { 'data-test-fonts': '' }, children: fontsCss, injectTo: 'head' },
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
    // IGX_SHARD=<index>/<count> runs one part of the spec files; CI runs the library suite in parallel shards.
    // The unit-test builder has no --shard option, so the shard comes in through this config.
    ...(process.env['IGX_SHARD'] ? { shard: process.env['IGX_SHARD'] } : {}),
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
