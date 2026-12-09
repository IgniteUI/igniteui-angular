import path, { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { cpSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import report from './report.mjs';
import { glob } from './glob.mjs';
import { StyleCache } from './style-cache.mjs';

const SHARED_SASS_CONFIG = {
  style: 'compressed',
  silenceDeprecations: ['if-function'],
};

// Shared Sass `loadPaths` so `@use` specifiers can be written relative to these
// roots instead of long relative paths. `projects/igniteui-angular` lets any
// theme/component partial reference another package by its folder, e.g.
// `@use 'badge/src/badge/themes/light/tokens'`.
const LOAD_PATHS = [
  'node_modules',
  'projects/igniteui-angular',
  'projects/igniteui-angular/core/src/core/',
];

const THEMES = {
  SRC: 'projects/igniteui-angular/core/src/core/styles/themes/presets',
  DIST: '../dist/igniteui-angular/styles',
  THEMING: {
    SRC: 'projects/igniteui-angular/core/src/core/styles/',
    DIST: 'dist/igniteui-angular/lib/core/styles/',
  },
  CONFIG: {
    ...SHARED_SASS_CONFIG,
    loadPaths: LOAD_PATHS,
    sourceMap: true,
    sourceMapEmbed: true,
  },
};

const BASE_STYLES = {
  SRC: 'projects/igniteui-angular/**/*.styles.scss',
  CONFIG: {
    ...SHARED_SASS_CONFIG,
    loadPaths: LOAD_PATHS,
    sourceMap: false,
  },
};

const COMPONENT_STYLES = {
  SRC: 'projects/igniteui-angular/**/*.component.scss',
  EXCLUDE: ['projects/igniteui-angular/core/src/core/styles/**/*.scss'],
  CONFIG: {
    ...SHARED_SASS_CONFIG,
    loadPaths: LOAD_PATHS,
    sourceMap: true,
    sourceMapEmbed: true,
  },
};

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Records what each component style entry loaded, so later builds compile only the entries whose files changed.
const STYLE_CACHE_FILE = 'node_modules/.cache/igx-component-styles/manifest.json';

function installedVersion(pkg) {
  try {
    return JSON.parse(readFileSync(path.join('node_modules', pkg, 'package.json'), 'utf8')).version;
  } catch {
    return 'missing';
  }
}

// Everything besides the Sass files that changes the output: this script (compiler options and
// post-processing), the compiler, the post-processors and their browser data, and the browser list.
function styleBuildFingerprint() {
  const hash = createHash('sha1').update(readFileSync(fileURLToPath(import.meta.url)));
  for (const pkg of ['sass-embedded', 'postcss', 'autoprefixer', 'browserslist', 'caniuse-lite', 'baseline-browser-mapping']) {
    hash.update(`${pkg}@${installedVersion(pkg)}\n`);
  }
  hash.update(readFileSync('projects/igniteui-angular/.browserslistrc'));
  return hash.digest('hex');
}

function loadedFiles(result) {
  return result.loadedUrls.filter((url) => url.protocol === 'file:').map((url) => fileURLToPath(url));
}
const DEST_DIR = path.join.bind(null, resolve(__dirname, THEMES.DIST));

const stripComments = () => {
  return {
    postcssPlugin: 'postcss-strip-comments',
    OnceExit(root) {
      root.walkComments((node) => node.remove());
    },
  };
};

stripComments.postcss = true;

// The compiler and the post-processors take about 0.3 s to load, so they load only when an entry
// needs compiling: a build with nothing to compile stays fast.
let postProcessorPromise;

function getPostProcessor() {
  postProcessorPromise ??= Promise.all([import('postcss'), import('autoprefixer')]).then(
    ([{ default: postcss }, { default: autoprefixer }]) =>
      // Autoprefixer resolves browserslist from each file's `from` path, i.e. projects/igniteui-angular/.browserslistrc.
      postcss([
        autoprefixer({
          cascade: false,
        }),
        stripComments,
      ])
  );
  return postProcessorPromise;
}

async function initCompiler() {
  const sass = await import('sass-embedded');
  return sass.initAsyncCompiler();
}

/**
 * Starts the Sass compiler the first time it is needed.
 *
 * @returns {{ get: () => Promise<import('sass-embedded').AsyncCompiler>, dispose: () => Promise<void> }}
 *   `get` returns the compiler, `dispose` stops it if it was started
 */
function lazyCompiler() {
  let compilerPromise;
  return {
    get: () => (compilerPromise ??= initCompiler()),
    dispose: async () => {
      if (compilerPromise) await (await compilerPromise).dispose();
    },
  };
}

function stripBom(s) {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}

async function createFile(outputFile, content) {
  await mkdir(path.dirname(outputFile), { recursive: true });
  await writeFile(outputFile, content, 'utf-8');
}

async function buildThemePresets() {
  const paths = await glob(`${THEMES.SRC}/**/*.scss`);
  const compiler = await initCompiler();
  const postProcessor = await getPostProcessor();

  try {
    await Promise.all(
      paths.map(async (srcPath) => {
        const result = await compiler.compileAsync(srcPath, THEMES.CONFIG);
        const fileName = srcPath
          .replace(/\.scss$/, '.css')
          .replace(THEMES.SRC, '');

        let outCss = stripBom(postProcessor.process(result.css, { from: srcPath, map: false }).css);

        const outputFile = DEST_DIR(fileName);

        // Write external source map alongside the CSS and reference it.
        if (result.sourceMap) {
          const mapFile = DEST_DIR('maps' + fileName + '.map');
          await createFile(mapFile, JSON.stringify(result.sourceMap));
          const relMap = path.relative(path.dirname(outputFile), mapFile);
          outCss += `\n\n/*# sourceMappingURL=${relMap} */`;
        }

        await createFile(outputFile, outCss);
      })
    );
  } finally {
    await compiler.dispose();
  }
}

/**
 * Creates the builder for the component and base style entries, which tracks what each entry loads.
 *
 * @param {import('sass-embedded').AsyncCompiler | (() => Promise<import('sass-embedded').AsyncCompiler>)} compiler -
 *   A compiler, or a function that returns one when the first entry needs compiling
 * @returns {{ build: (options?: { force?: boolean }) => Promise<{ compiled: number, total: number }>, rebuild: (changedPath: string) => Promise<void> }}
 */
export function createStylesBuilder(compiler) {
  const getCompiler = typeof compiler === 'function' ? compiler : async () => compiler;

  // Reverse dependency map: absolute dep path -> Set of absolute entry point paths
  const depMap = new Map();

  // Forward map: absolute entry path -> Set of absolute dep paths
  const entryDeps = new Map();

  let cache = null;

  function trackDeps(depPaths, entryPath) {
    const absEntry = path.resolve(entryPath);
    let forward = entryDeps.get(absEntry);

    if (!forward) {
      forward = new Set();
      entryDeps.set(absEntry, forward);
    }

    for (const depPath of depPaths) {
      const dep = path.resolve(depPath);

      forward.add(dep);

      let reverse = depMap.get(dep);

      if (!reverse) {
        reverse = new Set();
        depMap.set(dep, reverse);
      }

      reverse.add(absEntry);
    }
  }

  function clearEntryDeps(absEntry) {
    const deps = entryDeps.get(absEntry);

    if (!deps) return;

    for (const dep of deps) {
      const reverse = depMap.get(dep);
      if (!reverse) continue;

      reverse.delete(absEntry);
      if (reverse.size === 0) depMap.delete(dep);
    }

    entryDeps.delete(absEntry);
  }

  async function compileComponent(srcPath) {
    const result = await (await getCompiler()).compileAsync(srcPath, COMPONENT_STYLES.CONFIG);
    const postProcessor = await getPostProcessor();
    const files = loadedFiles(result);

    trackDeps(files, srcPath);
    cache?.record(srcPath, [srcPath, ...files]);

    let css = stripBom(postProcessor.process(result.css, { from: srcPath, map: false }).css);

    if (result.sourceMap) {
      const smBase64 = Buffer.from(JSON.stringify(result.sourceMap)).toString('base64');
      css += `\n\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,${smBase64} */`;
    }

    await createFile(srcPath.replace(/\.scss$/, '.css'), css);
  }

  async function compileBase(srcPath) {
    const result = await (await getCompiler()).compileAsync(srcPath, BASE_STYLES.CONFIG);
    const postProcessor = await getPostProcessor();
    const files = loadedFiles(result);

    trackDeps(files, srcPath);
    cache?.record(srcPath, [srcPath, ...files]);

    const css = stripBom(postProcessor.process(result.css, { from: srcPath, map: false }).css);
    const exportName =
      path.basename(srcPath, '.styles.scss').toUpperCase().replace(/-/g, '_') + '_CSS';
    const ts = [
      '// Auto-generated — do not edit manually. Re-run build:styles to update.',
      `export const ${exportName} = ${JSON.stringify(css)};`,
      '',
    ].join('\n');

    const outPath = srcPath.replace(/\.scss$/, '.ts');
    const existing = await readFile(outPath, 'utf-8').catch(() => null);

    if (existing !== ts) await createFile(outPath, ts);
  }

  return {
    /**
     * Compiles the component and base style entries. Entries whose loaded files are unchanged since the
     * last build, and whose output exists, are skipped unless `force` is set.
     *
     * @param {{ force?: boolean }} [options] - `force` compiles every entry
     * @returns {Promise<{ compiled: number, total: number }>} How many entries were compiled, out of how many
     */
    async build({ force = false } = {}) {
      const fingerprint = styleBuildFingerprint();
      cache = force ? new StyleCache(STYLE_CACHE_FILE, fingerprint) : StyleCache.load(STYLE_CACHE_FILE, fingerprint);

      const [componentPaths, basePaths] = await Promise.all([
        glob(COMPONENT_STYLES.SRC, { exclude: COMPONENT_STYLES.EXCLUDE }),
        glob(BASE_STYLES.SRC),
      ]);

      depMap.clear();
      entryDeps.clear();

      let compiled = 0;
      const compileUnlessFresh = (srcPath, outputPath, compile) => {
        if (cache.isFresh(srcPath, outputPath)) {
          // Skipped entries still feed the dependency map that watch mode uses.
          trackDeps(cache.dependencies(srcPath), srcPath);
          return;
        }
        compiled++;
        return compile(srcPath);
      };

      await Promise.all([
        ...componentPaths.map((p) => compileUnlessFresh(p, p.replace(/\.scss$/, '.css'), compileComponent)),
        ...basePaths.map((p) => compileUnlessFresh(p, p.replace(/\.scss$/, '.ts'), compileBase)),
      ]);

      cache.prune([...componentPaths, ...basePaths]);
      cache.save();

      return { compiled, total: componentPaths.length + basePaths.length };
    },

    async rebuild(changedPath) {
      cache?.resetHashes();
      const affected = depMap.get(path.resolve(changedPath));

      // Not in the dep map (new file, renamed, etc.) — fall back to full build
      if (!affected?.size) return this.build();

      await Promise.all(
        [...affected].map((absEntry) => {
          clearEntryDeps(absEntry);

          const relEntry = path.relative(process.cwd(), absEntry);

          return relEntry.endsWith('.component.scss')
            ? compileComponent(relEntry)
            : compileBase(relEntry);
        })
      );

      cache?.save();
    },
  };
}

/**
 * Compiles the component styles, skipping the entries whose files did not change since the last build.
 *
 * @param {{ force?: boolean }} [options] - `force` compiles every entry
 * @returns {Promise<void>}
 * @example
 * await buildComponents({ force: true });
 */
export async function buildComponents({ force = false } = {}) {
  const start = performance.now();
  const compiler = lazyCompiler();
  let result;

  try {
    result = await createStylesBuilder(compiler.get).build({ force });
  } finally {
    await compiler.dispose();
  }

  report.success(
    `Component styles generated in ${((performance.now() - start) / 1000).toFixed(2)}s ` +
      `(compiled ${result.compiled} of ${result.total}, the rest unchanged)`
  );
}

// `generators/_base.scss` reaches into these sibling packages' derived-theme
// partials via deep relative paths so consumers can `@use` the `theme()`
// mixin to build a custom theme. ng-packagr never copies loose .scss assets,
// so without this they simply don't exist in the published package. Each is
// copied here preserving its original path under `projects/igniteui-angular`,
// so the relative segment count in `generators/_base.scss`'s own imports to
// them stays stable — see `fixGeneratorsCrossPackageImports` for the one
// depth adjustment that's still needed.
const CROSS_PACKAGE_DERIVED_THEMES = [
  'grids/themes/_derived.scss',
  'grids/core/src/column-actions/themes/_derived.scss',
  'grids/core/src/filtering/excel-style/themes/_derived.scss',
  'grids/core/src/toolbar/themes/_derived.scss',
  'paginator/src/paginator/themes/_derived.scss',
  'query-builder/src/query-builder/themes/_derived.scss',
];

async function copyCrossPackageDerivedThemes() {
  for (const rel of CROSS_PACKAGE_DERIVED_THEMES) {
    const srcPath = path.join('projects/igniteui-angular', rel);
    const destPath = path.join('dist/igniteui-angular/lib', rel);

    // The packaged `core` styles drop the `src/core` segment
    // (core/src/core/styles -> lib/core/styles), so every embedded reference
    // to it needs the same segment dropped to stay resolvable.
    let content = await readFile(srcPath, 'utf8');
    content = content.replaceAll('core/src/core/styles/', 'core/styles/');

    await mkdir(path.dirname(destPath), { recursive: true });
    await writeFile(destPath, content, 'utf8');
  }
}

// Dropping `src/core` also shortens the distance from `generators/_base.scss`
// to the sibling-package partials above by two segments. Only the packaged
// copy needs the shorter path — the source file must keep the deeper one to
// stay resolvable when compiling straight from the monorepo.
async function fixGeneratorsCrossPackageImports() {
  const genPath = path.join(
    THEMES.THEMING.DIST,
    'themes/generators/_base.scss'
  );
  let content = await readFile(genPath, 'utf8');
  content = content.replaceAll('../../../../../../', '../../../../');
  await writeFile(genPath, content, 'utf8');
}

export async function buildThemes() {
  const start = performance.now();

  // Move theming files
  cpSync(THEMES.THEMING.SRC, THEMES.THEMING.DIST, { recursive: true });
  await copyCrossPackageDerivedThemes();
  await fixGeneratorsCrossPackageImports();

  // Build theme presets
  console.info('Building themes...');
  try {
    await buildThemePresets();
  } catch (err) {
    report.error(err);
    throw err;
  }
  report.success(
    `Themes generated in ${((performance.now() - start) / 1000).toFixed(2)}s`
  );
}
