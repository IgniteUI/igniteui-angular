import type {
    Rule,
    SchematicContext,
    Tree
} from '@angular-devkit/schematics';
import { UpdateChanges } from '../common/UpdateChanges';
import { applyEdits, SassEdit, SassManualChange } from '../common/sass/changes';
import { argumentName, lineEnding, maskComments, normalizeName, splitArguments } from '../common/sass/scanner';
import { SassInclude, SassStylesheet } from '../common/sass/stylesheet';

const version = '22.4.0';

/** The wrapper parameters, in order. */
const PARAMETERS = ['$palette', '$exclude', '$roundness', '$elevation'];

/** The palette colors a wrapper takes from the palette passed to it. */
const COLORS = ['primary', 'secondary', 'info', 'success', 'warn', 'error'];

interface Wrapper {
    schema: string;
    /**
     * The surface and gray colors as Sass source, given the source reading a color of the palette
     * passed to the wrapper and the namespace prefix of the Ignite UI members.
     */
    surface: (color: (name: string) => string, prefix: string) => string;
    gray: (color: (name: string) => string, prefix: string) => string;
}

/** Sass source for `value`, or `replacement` when `value` equals `defaultValue`. */
const unless = (value: string, defaultValue: string, replacement: string) =>
    `if(sass(${value} != ${defaultValue}): ${value}; else: ${replacement})`;

/** A wrapper that takes the gray and surface colors of the design system's palette. */
const designWrapper = (variant: string, design: string): Wrapper => ({
    schema: `$${variant}-${design}-schema`,
    surface: (_, prefix) => `${prefix}color(${prefix}$${variant}-${design}-palette, surface)`,
    gray: (_, prefix) => `${prefix}color(${prefix}$${variant}-${design}-palette, gray)`
});

/** The theme mixins removed in favor of `theme()`, with the palette and schema each one built. */
const WRAPPERS = new Map<string, Wrapper>([
    ['light-theme', {
        schema: '$light-material-schema',
        surface: color => color('surface'),
        gray: color => unless(color('gray'), '#9e9e9e', '#000')
    }],
    ['dark-theme', {
        schema: '$dark-material-schema',
        surface: color => unless(color('surface'), '#fff', '#222'),
        gray: color => unless(color('gray'), '#9e9e9e', '#fff')
    }],
    ['bootstrap-light-theme', designWrapper('light', 'bootstrap')],
    ['bootstrap-dark-theme', designWrapper('dark', 'bootstrap')],
    ['fluent-light-theme', designWrapper('light', 'fluent')],
    ['fluent-dark-theme', designWrapper('dark', 'fluent')],
    ['indigo-light-theme', designWrapper('light', 'indigo')],
    ['indigo-dark-theme', designWrapper('dark', 'indigo')]
]);

const VARIABLE = /^(?:[\w-]+\.)?\$[\w-]+$/;

/**
 * The design system theme mixins, such as `light-theme()` and `indigo-dark-theme()`, are removed.
 * Each include is replaced by the `theme()` include the mixin made: the palette is rebuilt from
 * the colors of the one passed, with the legacy generator, and the design system's schema is passed.
 */
export default (): Rule => async (host: Tree, context: SchematicContext) => {
    context.logger.info(`Applying migration for Ignite UI for Angular to version ${version} - theme mixins`);

    const update = new UpdateChanges(__dirname, host, context);
    update.applyChanges();

    const manual: string[] = [];
    for (const path of update.sassFiles) {
        const content = host.read(path).toString();
        if (!/-theme\b/.test(content)) {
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

const migrateStylesheet = (sheet: SassStylesheet): { edits: SassEdit[]; manual: SassManualChange[] } => {
    const edits: SassEdit[] = [];
    const manual: SassManualChange[] = [];
    const indent = indentUnit(sheet.content);
    let paletteName: string;

    for (const [name, wrapper] of WRAPPERS) {
        for (const include of sheet.findIncludes(name, 'exact')) {
            const args = includeArguments(sheet, include);
            if (!args) {
                manual.push({ index: include.start, message: `Replace ${name}(), which is removed, with theme().` });
                continue;
            }

            const prefix = include.namespace ? `${include.namespace}.` : '';
            const lineStart = sheet.content.lastIndexOf('\n', include.start - 1) + 1;
            const lineIndent = /^[ \t]*/.exec(sheet.content.substring(lineStart))[0];
            const eol = lineEnding(sheet.content);
            let palette = args.get('$palette');

            if (!VARIABLE.test(palette)) {
                paletteName ??= freeName(sheet.content, '$legacy-palette');
                edits.push({ start: include.start, end: include.start, text: `${paletteName}: ${palette}${sheet.indented ? '' : ';'}${eol}${lineIndent}` });
                palette = paletteName;
            }

            const color = (key: string) => `${prefix}color(${palette}, ${key})`;
            const colors = [
                ...COLORS.slice(0, 2).map(key => `$${key}: ${color(key)}`),
                `$surface: ${wrapper.surface(color, prefix)}`,
                `$gray: ${wrapper.gray(color, prefix)}`,
                ...COLORS.slice(2).map(key => `$${key}: ${color(key)}`),
                `$generator: 'legacy'`
            ];
            const rest = [...args].filter(([param]) => param !== '$palette').map(([param, value]) => `${param}: ${value}`);

            const text = sheet.indented
                ? `theme($palette: ${prefix}palette(${colors.join(', ')}), $schema: ${prefix}${wrapper.schema}${rest.map(arg => `, ${arg}`).join('')})`
                : [
                    'theme(',
                    `${lineIndent}${indent}$palette: ${prefix}palette(`,
                    colors.map(arg => `${lineIndent}${indent}${indent}${arg}`).join(`,${eol}`),
                    `${lineIndent}${indent}),`,
                    [`$schema: ${prefix}${wrapper.schema}`, ...rest].map(arg => `${lineIndent}${indent}${arg}`).join(`,${eol}`),
                    `${lineIndent})`
                ].join(eol);

            edits.push({ start: include.nameStart, end: include.bodyEnd + 1, text });
        }
    }

    return { edits, manual };
};

/**
 * Returns the arguments of a wrapper include by parameter name, or null when the include can't be
 * rewritten: it passes no arguments, spreads a list, passes a parameter twice or one the wrapper
 * doesn't take, or has a content block.
 */
const includeArguments = (sheet: SassStylesheet, include: SassInclude): Map<string, string> | null => {
    if (include.bodyStart === undefined || include.hasContentBlock) {
        return null;
    }

    const body = maskComments(sheet.content).substring(include.bodyStart, include.bodyEnd);
    const args = new Map<string, string>();
    let position = 0;

    for (const param of splitArguments(body)) {
        const code = param.trim();
        if (!code) {
            continue;
        }
        if (code.endsWith('...')) {
            return null;
        }

        const name = argumentName(code);
        const parameter = name ? normalizeName(name) : PARAMETERS[position++];
        if (!PARAMETERS.includes(parameter) || args.has(parameter)) {
            return null;
        }
        args.set(parameter, name ? code.substring(code.indexOf(':') + 1).trim() : code);
    }

    return args.has('$palette') ? args : null;
};

/** The indentation the stylesheet uses: a tab, or its smallest indentation in spaces. */
const indentUnit = (content: string): string => {
    const indents = content.split('\n')
        .filter(line => line.trim())
        .map(line => /^[ \t]*/.exec(line)[0])
        .filter(Boolean);

    if (indents.some(indent => indent.startsWith('\t'))) {
        return '\t';
    }
    return ' '.repeat(Math.min(...indents.map(indent => indent.length), 4));
};

/** Returns `name`, or `name` with a number after it, so that the stylesheet doesn't use it yet. */
const freeName = (content: string, name: string): string => {
    let candidate = name;
    for (let i = 2; new RegExp(`\\${candidate}(?![\\w-])`).test(content); i++) {
        candidate = `${name}-${i}`;
    }
    return candidate;
};
