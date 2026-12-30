import * as path from 'path';
import * as sass from 'sass';
import * as sassTrue from 'sass-true';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, '_index.scss');
// sass-embedded's sync compiler can garble multi-byte output
sassTrue.runSass({ describe, it, sass: 'sass' }, file, { loadPaths: ['node_modules'] });

describe('Cascade layers', () => {
    const core = '@include core();';
    const typography = '@include typography();';
    const theme = '@include theme($palette: $light-material-palette, $schema: $light-material-schema);';

    it.each([
        ['core, typography, theme', [core, typography, theme]],
        ['typography, core, theme', [typography, core, theme]],
        ['core, theme, typography', [core, theme, typography]]
    ])('should name ig.reset before any other layer when the order is %s', (_, includes) => {
        const { css } = sass.compileString(`@use '../themes' as *;\n${includes.join('\n')}`, {
            loadPaths: ['node_modules'],
            logger: sass.Logger.silent,
            url: new URL('./layers.scss', import.meta.url)
        });

        expect(css.match(/@layer ([^,;{\s]+)/)[1]).toBe('ig.reset');
    });
});
