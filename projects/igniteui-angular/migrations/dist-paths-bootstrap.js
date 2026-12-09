/**
 * Test-time bootstrap. Registered via `--require` in the Vitest workers (see vitest.config.mjs) so
 * the `igniteui-angular/...` bare specifier used by migrations (to escape the
 * schematic encapsulation for the dynamic import helper) resolves against the
 * built migrations in dist instead of `node_modules` (which has no
 * igniteui-angular install in this repo).
 *
 * The compile-time path map in ./tsconfig.json points at the sources under
 * ../*; at runtime we point at the compiled output under
 * <repo>/dist/igniteui-angular/* so the require resolves to the emitted .cjs.
 */
const path = require("node:path");
const { registerHooks } = require("node:module");

const distRoot = path.resolve(__dirname, "../../../dist/igniteui-angular");
const PREFIXES = ["igniteui-angular/", "@infragistics/igniteui-angular/"];

registerHooks({
    resolve(specifier, context, nextResolve) {
        const prefix = PREFIXES.find((p) => specifier.startsWith(p));
        return prefix
            ? nextResolve(path.join(distRoot, specifier.slice(prefix.length)), context)
            : nextResolve(specifier, context);
    },
});
