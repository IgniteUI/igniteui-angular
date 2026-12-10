import * as path from 'path';

import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { setupTestTree } from '../common/setup.spec';

describe('Update the core styles of the themes', () => {
    let appTree: UnitTestTree;
    const schematicRunner = new SchematicTestRunner('ig-migrate', path.join(__dirname, '../migration-collection.json'));
    const testFilePath = `/testSrc/appPrefix/component/test.component.scss`;

    beforeEach(() => {
        appTree = setupTestTree();
    });

    const migrationName = 'migration-64';

    const migrate = async (content: string, filePath = testFilePath): Promise<string> => {
        appTree.create(filePath, content);
        const tree = await schematicRunner.runSchematic(migrationName, {}, appTree);
        return tree.readContent(filePath);
    };

    describe('a stylesheet that calls core() and theme() at its root', () => {
        it('should remove core()', async () => {
            expect(await migrate(
                `@use 'igniteui-angular/theming' as *;

@include core();
@include typography($font-family: $material-typeface);
@include theme($palette: $light-material-palette, $schema: $light-material-schema);`
            )).toEqual(
                `@use 'igniteui-angular/theming' as *;

@include typography($font-family: $material-typeface);
@include theme($palette: $light-material-palette, $schema: $light-material-schema);`
            );
        });

        it('should remove core() through a namespace', async () => {
            expect(await migrate(
                `@use 'igniteui-angular/theming' as igx;

@include igx.core();
@include igx.theme($palette: igx.$light-material-palette);`
            )).toEqual(
                `@use 'igniteui-angular/theming' as igx;

@include igx.theme($palette: igx.$light-material-palette);`
            );
        });

        it('should pass the arguments of core() to theme()', async () => {
            expect(await migrate(
                `@include core($print-layout: false, $enhanced-accessibility: true);
@include theme($palette: $palette);`
            )).toEqual(
                `@include theme($palette: $palette, $print-layout: false, $enhanced-accessibility: true);`
            );
        });

        it('should pass the arguments core() takes by position to theme(), each on a line of its own', async () => {
            expect(await migrate(
                `@include core(false);
@include theme(
    $palette: $palette,
    $schema: $schema // the brand schema
);`
            )).toEqual(
                `@include theme(
    $palette: $palette,
    $schema: $schema, // the brand schema
    $print-layout: false
);`
            );
        });

        it('should keep an argument theme() passes already', async () => {
            expect(await migrate(
                `@include core($print-layout: false);
@include theme($palette: $palette, $print-layout: true);`
            )).toEqual(
                `@include theme($palette: $palette, $print-layout: true);`
            );
        });

        it('should leave the themes in a scope as they are', async () => {
            expect(await migrate(
                `@include core();
@include theme($palette: $palette);

.dark {
    @include theme($palette: $dark-palette, $schema: $dark-material-schema);
}`
            )).toEqual(
                `@include theme($palette: $palette);

.dark {
    @include theme($palette: $dark-palette, $schema: $dark-material-schema);
}`
            );
        });

        it('should leave core() with arguments, and report it, when the theme at the root is light-theme()', async () => {
            const content = `@include core($print-layout: false);
@include light-theme($palette);`;
            expect(await migrate(content)).toEqual(content);
        });

        it('should remove core() before light-theme()', async () => {
            expect(await migrate(
                `@include core();
@include light-theme($palette);`
            )).toEqual(
                `@include light-theme($palette);`
            );
        });
    });

    describe('a stylesheet that calls core() without a theme at its root', () => {
        it('should keep core() when the themes are in scopes', async () => {
            const content = `@include core();

.light {
    @include theme($palette: $palette);
}

.dark {
    @include theme($palette: $dark-palette, $schema: $dark-material-schema);
}`;
            expect(await migrate(content)).toEqual(content);
        });

        it('should keep core() without a theme', async () => {
            const content = `@include core();
@include typography();`;
            expect(await migrate(content)).toEqual(content);
        });
    });

    describe('a stylesheet that calls theme() without core()', () => {
        it('should exclude core from theme()', async () => {
            expect(await migrate(
                `:host {
    @include theme($palette: $palette, $schema: $dark-material-schema);
}`
            )).toEqual(
                `:host {
    @include theme($palette: $palette, $schema: $dark-material-schema, $exclude: (core));
}`
            );
        });

        it('should exclude core from each theme, on a line of its own for one argument per line', async () => {
            expect(await migrate(
                `.light {
    @include theme($palette: $palette);
}

.dark {
    @include theme(
        $palette: $dark-palette,
        $schema: $dark-material-schema
    );
}`
            )).toEqual(
                `.light {
    @include theme($palette: $palette, $exclude: (core));
}

.dark {
    @include theme(
        $palette: $dark-palette,
        $schema: $dark-material-schema,
        $exclude: (core)
    );
}`
            );
        });

        it('should exclude core from a theme with its palette passed by position', async () => {
            expect(await migrate(
                `@include theme($palette);`
            )).toEqual(
                `@include theme($palette, $exclude: (core));`
            );
        });

        it('should add core to the $exclude list a theme passes', async () => {
            expect(await migrate(
                `@include theme($palette: $palette, $exclude: (igx-avatar, igx-badge));`
            )).toEqual(
                `@include theme($palette: $palette, $exclude: (core, igx-avatar, igx-badge));`
            );
        });

        it('should add core to an empty $exclude list', async () => {
            expect(await migrate(
                `@include theme($palette: $palette, $exclude: ());`
            )).toEqual(
                `@include theme($palette: $palette, $exclude: (core));`
            );
        });

        it('should leave an $exclude list that has core', async () => {
            const content = `@include theme($palette: $palette, $exclude: (igx-avatar, core));`;
            expect(await migrate(content)).toEqual(content);
        });

        it('should leave an $exclude list that is not a literal, and report it', async () => {
            const content = `@include theme($palette: $palette, $exclude: $excluded);`;
            expect(await migrate(content)).toEqual(content);
        });

        it('should leave a theme that passes $exclude by position, and report it', async () => {
            const content = `@include theme($palette, $schema, (igx-avatar));`;
            expect(await migrate(content)).toEqual(content);
        });

        it('should exclude core from light-theme() and dark-theme()', async () => {
            expect(await migrate(
                `.light {
    @include light-theme($palette);
}

.dark {
    @include dark-theme($palette, $exclude: (igx-avatar));
}`
            )).toEqual(
                `.light {
    @include light-theme($palette, $exclude: (core));
}

.dark {
    @include dark-theme($palette, $exclude: (core, igx-avatar));
}`
            );
        });

        it('should exclude core in the indented syntax', async () => {
            expect(await migrate(
                `:host
  +theme($palette: $palette)`,
                '/testSrc/appPrefix/component/test.component.sass'
            )).toEqual(
                `:host
  +theme($palette: $palette, $exclude: (core))`
            );
        });
    });

    it('should leave a theme mixin the stylesheet declares itself', async () => {
        const content = `@mixin theme($palette) {
    color: red;
}

@include theme($palette: $palette);`;
        expect(await migrate(content)).toEqual(content);
    });
});
