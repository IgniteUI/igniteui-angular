import * as path from 'path';

import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { setupTestTree } from '../common/setup.spec';

describe('Replace the removed theme mixins with theme()', () => {
    let appTree: UnitTestTree;
    const schematicRunner = new SchematicTestRunner('ig-migrate', path.join(__dirname, '../migration-collection.json'));
    const migrationName = 'migration-65';
    const testFilePath = '/testSrc/styles.scss';

    beforeEach(() => {
        appTree = setupTestTree();
    });

    const migrate = async (content: string, filePath = testFilePath) => {
        const warnings: string[] = [];
        const subscription = schematicRunner.logger.subscribe(entry => {
            if (entry.level === 'warn') {
                warnings.push(entry.message);
            }
        });
        appTree.create(filePath, content);
        const tree = await schematicRunner.runSchematic(migrationName, {}, appTree);
        subscription.unsubscribe();
        return { content: tree.readContent(filePath), warnings };
    };

    it('should replace light-theme() with the Material theme it made', async () => {
        const { content } = await migrate(`@include light-theme($my-palette);`);

        expect(content).toEqual(`@include theme(
    $palette: palette(
        $primary: color($my-palette, primary),
        $secondary: color($my-palette, secondary),
        $surface: color($my-palette, surface),
        $gray: if(sass(color($my-palette, gray) != #9e9e9e): color($my-palette, gray); else: #000),
        $info: color($my-palette, info),
        $success: color($my-palette, success),
        $warn: color($my-palette, warn),
        $error: color($my-palette, error),
        $generator: 'legacy'
    ),
    $schema: $light-material-schema
);`);
    });

    it('should replace dark-theme() with the dark Material theme it made', async () => {
        const { content } = await migrate(`@include dark-theme($my-palette);`);

        expect(content).toContain(`$surface: if(sass(color($my-palette, surface) != #fff): color($my-palette, surface); else: #222),`);
        expect(content).toContain(`$gray: if(sass(color($my-palette, gray) != #9e9e9e): color($my-palette, gray); else: #fff),`);
        expect(content).toContain(`$schema: $dark-material-schema`);
    });

    it('should take the gray and surface of a design system from its palette and keep the other arguments', async () => {
        const { content } = await migrate(`.dark {
    @include indigo-dark-theme($my-palette, $exclude: (igx-avatar), $roundness: 0);
}`);

        expect(content).toEqual(`.dark {
    @include theme(
        $palette: palette(
            $primary: color($my-palette, primary),
            $secondary: color($my-palette, secondary),
            $surface: color($dark-indigo-palette, surface),
            $gray: color($dark-indigo-palette, gray),
            $info: color($my-palette, info),
            $success: color($my-palette, success),
            $warn: color($my-palette, warn),
            $error: color($my-palette, error),
            $generator: 'legacy'
        ),
        $schema: $dark-indigo-schema,
        $exclude: (igx-avatar),
        $roundness: 0
    );
}`);
    });

    it('should name the arguments passed by position', async () => {
        const { content } = await migrate(`@include fluent-light-theme($my-palette, (igx-avatar), 0.5, false);`);

        expect(content).toContain(`$schema: $light-fluent-schema,
    $exclude: (igx-avatar),
    $roundness: 0.5,
    $elevation: false
);`);
    });

    it('should reference the members through the namespace of the mixin', async () => {
        const { content } = await migrate(`@use 'igniteui-angular/theming' as igx;

@include igx.bootstrap-light-theme($my-palette);`);

        expect(content).toContain(`@include igx.theme(
    $palette: igx.palette(
        $primary: igx.color($my-palette, primary),`);
        expect(content).toContain(`$surface: igx.color(igx.$light-bootstrap-palette, surface),`);
        expect(content).toContain(`$schema: igx.$light-bootstrap-schema
);`);
    });

    it('should keep a palette passed as an expression in a variable', async () => {
        const { content } = await migrate(`.theme {
    @include light-theme(palette($primary: red, $secondary: blue, $surface: white));
}`);

        expect(content).toContain(`.theme {
    $legacy-palette: palette($primary: red, $secondary: blue, $surface: white);
    @include theme(
        $palette: palette(
            $primary: color($legacy-palette, primary),`);
    });

    it('should use the indentation of the stylesheet', async () => {
        const { content } = await migrate(`.theme {
  @include light-theme($my-palette);
}`);

        expect(content).toContain(`.theme {
  @include theme(
    $palette: palette(
      $primary: color($my-palette, primary),`);
    });

    it('should replace a mixin of the indented syntax on one line', async () => {
        const { content } = await migrate(`+fluent-dark-theme($my-palette, $exclude: (igx-avatar))`, '/testSrc/styles.sass');

        expect(content).toEqual(`+theme($palette: palette($primary: color($my-palette, primary), $secondary: color($my-palette, secondary), `
            + `$surface: color($dark-fluent-palette, surface), $gray: color($dark-fluent-palette, gray), $info: color($my-palette, info), `
            + `$success: color($my-palette, success), $warn: color($my-palette, warn), $error: color($my-palette, error), `
            + `$generator: 'legacy'), $schema: $dark-fluent-schema, $exclude: (igx-avatar))`);
    });

    it('should report a mixin it cannot replace and leave it', async () => {
        const source = `@include light-theme($args...);`;
        const { content, warnings } = await migrate(source);

        expect(content).toEqual(source);
        expect(warnings.some(warning => warning.includes(`${testFilePath}:1 - Replace light-theme(), which is removed, with theme().`))).toBe(true);
    });

    it('should leave a mixin the stylesheet declares and mixins with longer names', async () => {
        const source = `@mixin light-theme($palette) {
    color: red;
}

@include light-theme($my-palette);
@include my-light-theme($my-palette);`;
        const { content } = await migrate(source);

        expect(content).toEqual(source);
    });
});
