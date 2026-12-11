import * as path from 'path';

import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { setupTestTree } from '../common/setup.spec';

describe('Update the --igx- custom properties to --ig-', () => {
    let appTree: UnitTestTree;
    const schematicRunner = new SchematicTestRunner('ig-migrate', path.join(__dirname, '../migration-collection.json'));
    const migrationName = 'migration-64';

    beforeEach(() => {
        appTree = setupTestTree();
    });

    const migrate = async () => {
        const warnings: string[] = [];
        const subscription = schematicRunner.logger.subscribe(entry => {
            if (entry.level === 'warn') {
                warnings.push(entry.message);
            }
        });
        const tree = await schematicRunner.runSchematic(migrationName, {}, appTree);
        subscription.unsubscribe();
        return { tree, warnings };
    };

    it('should rename the --igx- custom properties in Sass and CSS stylesheets', async () => {
        appTree.create('/testSrc/appPrefix/component/test.component.scss', `.avatar {
    --igx-avatar-background: var(--igx-primary-500);
}`);
        appTree.create('/testSrc/appPrefix/component/test.component.sass', `.avatar
  color: var(--igx-avatar-color)`);
        appTree.create('/testSrc/styles.css', `:root {
    --igx-avatar-background: red;
}`);

        const { tree } = await migrate();

        expect(tree.readContent('/testSrc/appPrefix/component/test.component.scss')).toEqual(`.avatar {
    --ig-avatar-background: var(--ig-primary-500);
}`);
        expect(tree.readContent('/testSrc/appPrefix/component/test.component.sass')).toEqual(`.avatar
  color: var(--ig-avatar-color)`);
        expect(tree.readContent('/testSrc/styles.css')).toEqual(`:root {
    --ig-avatar-background: red;
}`);
    });

    it('should leave the stylesheets in node_modules as they are', async () => {
        const content = `:root { --igx-avatar-background: red; }`;
        appTree.create('/node_modules/some-lib/styles.css', content);

        const { tree } = await migrate();

        expect(tree.readContent('/node_modules/some-lib/styles.css')).toEqual(content);
    });

    it('should report the --igx- custom properties in templates and code, and leave them as they are', async () => {
        const template = `<igx-avatar style="--igx-avatar-background: red"></igx-avatar>`;
        const code = `element.style.setProperty('--igx-avatar-background', 'red');`;
        appTree.create('/testSrc/appPrefix/component/test.component.html', template);
        appTree.create('/testSrc/appPrefix/component/test.component.ts', code);

        const { tree, warnings } = await migrate();

        expect(tree.readContent('/testSrc/appPrefix/component/test.component.html')).toEqual(template);
        expect(tree.readContent('/testSrc/appPrefix/component/test.component.ts')).toEqual(code);
        expect(warnings.some(warning => warning.includes('/testSrc/appPrefix/component/test.component.html'))).toBe(true);
        expect(warnings.some(warning => warning.includes('/testSrc/appPrefix/component/test.component.ts'))).toBe(true);
    });

    it('should report nothing without --igx- custom properties', async () => {
        appTree.create('/testSrc/appPrefix/component/test.component.html', `<igx-avatar></igx-avatar>`);

        const { warnings } = await migrate();

        expect(warnings.some(warning => warning.includes('--igx-'))).toBe(false);
    });
});
