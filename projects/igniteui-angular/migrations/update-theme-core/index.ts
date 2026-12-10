import type {
    Rule,
    SchematicContext,
    Tree
} from '@angular-devkit/schematics';
import { UpdateChanges } from '../common/UpdateChanges';
import { addArgument, applyEdits, removalRange, SassEdit, SassManualChange } from '../common/sass/changes';
import { argumentName, leadingCommentsEnd, maskComments, normalizeName, splitArguments } from '../common/sass/scanner';
import { SassInclude, SassStylesheet } from '../common/sass/stylesheet';

const version = '23.0.0';

/** The mixins that build a global theme, with the 1-based position of their `$exclude` parameter. */
const THEME_MIXINS = new Map([
    ['theme', 3],
    ['light-theme', 2],
    ['dark-theme', 2]
]);

/** The `core()` parameters, in order, which `theme()` takes as well. */
const CORE_PARAMETERS = ['$print-layout', '$enhanced-accessibility'];

/**
 * `theme()` now emits the core styles on its first call in a stylesheet, so `core()` is no longer
 * needed before it. Each stylesheet keeps the output it had:
 *
 * - A stylesheet that calls `core()` and a theme mixin at its root drops `core()`. The first theme
 *   at the root takes its `$print-layout` and `$enhanced-accessibility`.
 * - A stylesheet that calls a theme mixin without `core()` emitted no core styles, for example
 *   because the app loads them with a prebuilt theme or the stylesheet is a component's. Its theme
 *   mixins get `core` in `$exclude`.
 * - A stylesheet that calls `core()` without a theme mixin at its root keeps it.
 */
export default (): Rule => async (host: Tree, context: SchematicContext) => {
    context.logger.info(`Applying migration for Ignite UI for Angular to version ${version}`);

    const update = new UpdateChanges(__dirname, host, context);
    update.applyChanges();

    const manual: string[] = [];
    for (const path of update.sassFiles) {
        const content = host.read(path).toString();
        if (!/\b(core|theme)\b/.test(content)) {
            continue;
        }

        const result = migrateStylesheet(new SassStylesheet(content, path.endsWith('.sass')));
        for (const { index, message } of result.manual) {
            manual.push(`${path}:${content.substring(0, index).split('\n').length} - ${message}`);
        }
        if (result.edits.length) {
            host.overwrite(path, applyEdits(content, result.edits));
        }
    }

    if (manual.length) {
        context.logger.warn('Some stylesheets need changes the migration could not make. Review the following:');
        for (const change of manual) {
            context.logger.warn(`  - ${change}`);
        }
    }
};

interface Argument {
    /** The argument's name, or null for one passed by position. */
    name: string | null;
    /** The argument's code, without the comments in front of it. */
    code: string;
    /** Offset of the argument's code in the stylesheet. */
    start: number;
    end: number;
}

/** Returns the arguments an include passes, without a trailing comma. */
const includeArguments = (sheet: SassStylesheet, include: SassInclude): Argument[] => {
    if (include.bodyStart === undefined) {
        return [];
    }

    const body = maskComments(sheet.content).substring(include.bodyStart, include.bodyEnd);
    const args: Argument[] = [];
    let offset = include.bodyStart;

    for (const param of splitArguments(body)) {
        const codeStart = leadingCommentsEnd(param);
        const code = param.substring(codeStart).trim();
        if (code) {
            const start = offset + codeStart;
            args.push({ name: argumentName(code), code, start, end: start + code.length });
        }
        offset += param.length + 1;
    }

    return args;
};

/** Whether a statement starting at `index` sits at the root of the stylesheet, outside any block. */
const isAtRoot = (sheet: SassStylesheet, index: number): boolean => {
    if (sheet.indented) {
        const lineStart = sheet.content.lastIndexOf('\n', index - 1) + 1;
        return !/\S/.test(sheet.content.substring(lineStart, index)) && !/^[ \t]/.test(sheet.content.substring(lineStart));
    }

    let depth = 0;
    for (let i = 0; i < index; i++) {
        if (sheet.code[i] === '{') {
            depth++;
        } else if (sheet.code[i] === '}') {
            depth--;
        }
    }
    return depth === 0;
};

const migrateStylesheet = (sheet: SassStylesheet): { edits: SassEdit[]; manual: SassManualChange[] } => {
    const edits: SassEdit[] = [];
    const manual: SassManualChange[] = [];
    const themes = [...THEME_MIXINS.keys()]
        .flatMap(name => sheet.findIncludes(name, 'exact').map(include => ({ include, name })))
        .sort((a, b) => a.include.start - b.include.start);
    if (!themes.length) {
        return { edits, manual };
    }

    const cores = sheet.findIncludes('core', 'exact');
    if (cores.length) {
        const rootTheme = themes.find(({ include }) => isAtRoot(sheet, include.start));
        const rootCores = cores.filter(include => isAtRoot(sheet, include.start));
        if (rootTheme && rootCores.length) {
            dropCore(sheet, rootCores, rootTheme, edits, manual);
        }
        return { edits, manual };
    }

    for (const [name, parameterIndex] of THEME_MIXINS) {
        const result = addArgument(sheet, name, { name: '$exclude', value: '(core)', kind: 'mixin', parameterIndex });
        edits.push(...result.edits);
        manual.push(...result.manual);
    }
    for (const { include, name } of themes) {
        excludeCore(sheet, include, name, edits, manual);
    }
    return { edits, manual };
};

/** Removes the `core()` includes and passes their arguments to the first theme at the root. */
const dropCore = (sheet: SassStylesheet, cores: SassInclude[], theme: { include: SassInclude; name: string },
    edits: SassEdit[], manual: SassManualChange[]) => {
    const moved = new Map<string, string>();

    for (const core of cores) {
        const args = includeArguments(sheet, core);
        if (core.hasContentBlock || args.some(arg => arg.code.endsWith('...'))) {
            manual.push({ index: core.start, message: 'Remove core(), which theme() replaces, and pass its arguments to theme().' });
            return;
        }
        args.forEach((arg, i) => {
            const name = arg.name ? normalizeName(arg.name) : CORE_PARAMETERS[i];
            const value = arg.name ? arg.code.substring(arg.code.indexOf(':') + 1).trim() : arg.code;
            moved.set(name, value);
        });
    }

    if (moved.size) {
        if (theme.name !== 'theme') {
            manual.push({
                index: theme.include.start,
                message: `Replace ${theme.name}() with theme(), which takes the arguments of core(), and remove core().`
            });
            return;
        }

        const passed = includeArguments(sheet, theme.include).map(arg => arg.name && normalizeName(arg.name));
        const additions = [...moved].filter(([name]) => !passed.includes(name)).map(([name, value]) => `${name}: ${value}`);
        if (additions.length) {
            edits.push(...addArguments(sheet, theme.include, additions));
        }
    }

    for (const core of cores) {
        edits.push({ ...removalRange(sheet.content, core.start, core.end), text: '' });
    }
};

/**
 * Adds `core` to the `$exclude` list a theme mixin passes. `addArgument` passes `$exclude: (core)`
 * to the others, except to one passing `$exclude` by position, which is left for manual review.
 */
const excludeCore = (sheet: SassStylesheet, include: SassInclude, name: string, edits: SassEdit[], manual: SassManualChange[]) => {
    const args = includeArguments(sheet, include);
    const exclude = args.find(arg => arg.name && normalizeName(arg.name) === '$exclude');

    if (!exclude) {
        if (args.filter(arg => !arg.name).length >= THEME_MIXINS.get(name)) {
            manual.push({ index: include.start, message: `Add core to the $exclude list of ${name}(), unless the stylesheet should emit the core styles.` });
        }
        return;
    }

    const valueStart = exclude.start + exclude.code.indexOf(':') + 1;
    const value = sheet.content.substring(valueStart, exclude.end).trim();
    const list = /^\(([\s\S]*)\)$/.exec(value);
    if (list && !/[()]/.test(list[1])) {
        const items = list[1].trim();
        if (!items.split(',').map(item => item.trim()).includes('core')) {
            const open = sheet.content.indexOf('(', valueStart);
            edits.push({ start: open + 1, end: open + 1, text: items ? 'core, ' : 'core' });
        }
        return;
    }

    manual.push({ index: include.start, message: `Add core to the $exclude list of ${name}(), unless the stylesheet should emit the core styles.` });
};

/**
 * Adds arguments after the last one an include passes: on the same line for arguments on one line,
 * or each on a line of its own, in the same indentation, for one argument per line. A comment that
 * closes the last argument's line stays on it.
 */
const addArguments = (sheet: SassStylesheet, include: SassInclude, additions: string[]): SassEdit[] => {
    const content = sheet.content;
    const code = maskComments(content);
    const args = includeArguments(sheet, include);
    const last = args[args.length - 1];
    const eol = content.includes('\r\n') ? '\r\n' : '\n';

    if (!content.substring(include.bodyStart, last.start).includes('\n')) {
        return [{ start: last.end, end: last.end, text: `, ${additions.join(', ')}` }];
    }

    const lineStart = content.lastIndexOf('\n', last.start - 1) + 1;
    const indent = /^[ \t]*/.exec(content.substring(lineStart))[0];
    const lines = additions.map(addition => `${eol}${indent}${addition}`).join(',');
    const comma = /^\s*,/.exec(code.substring(last.end, include.bodyEnd));
    const afterLast = comma ? code.indexOf(',', last.end) + 1 : last.end;
    let lineEnd = content.indexOf('\n', afterLast);
    if (lineEnd === -1 || lineEnd > include.bodyEnd) {
        // the closing bracket shares the last argument's line
        return [{ start: afterLast, end: afterLast, text: `${comma ? '' : ','}${lines}${comma ? ',' : ''}` }];
    }
    lineEnd -= content[lineEnd - 1] === '\r' ? 1 : 0;
    return [
        ...(comma ? [] : [{ start: last.end, end: last.end, text: ',' }]),
        { start: lineEnd, end: lineEnd, text: `${lines}${comma ? ',' : ''}` }
    ];
};
