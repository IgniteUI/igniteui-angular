import { EmptyTree } from '@angular-devkit/schematics';
import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import * as path from 'path';
import { lessResetImport, resetImport } from './add-normalize';
import { DEPENDENCIES_MAP, PackageTarget, PackageEntry } from '../utils/dependency-handler';
import { ProjectType } from '../utils/util';

describe('ng-add schematics', () => {
    const collectionPath = path.join(__dirname, '../collection.json');
    const runner: SchematicTestRunner = new SchematicTestRunner('cli-schematics', collectionPath);
    let tree: UnitTestTree;
    const sourceRoot = 'testSrc';
    const ngJsonConfig = {
        version: 1,
        projects: {
            testProj: {
                root: '/',
                sourceRoot,
                projectType: ProjectType.Application,
                architect: {
                    serve: {},
                    build: {
                        options: {
                            main: `${sourceRoot}/main.ts`,
                            polyfills: `${sourceRoot}/polyfills.ts`,
                            scripts: []
                        }
                    },
                    test: {
                        options: {
                            main: `${sourceRoot}/test.ts`,
                            polyfills: `${sourceRoot}/polyfills.ts`,
                            scripts: []
                        }
                    },
                }
            }
        }
    };

    const pkgJsonConfig = {
        dependencies: {},
        devDependencies: {}
    };

    beforeEach(() => {
        tree = new UnitTestTree(new EmptyTree());
        tree.create('/angular.json', JSON.stringify(ngJsonConfig));
        tree.create('/package.json', JSON.stringify(pkgJsonConfig));
        tree.create(`${sourceRoot}/main.ts`, '// test comment');
        tree.create(`${sourceRoot}/test.ts`, '// test comment');
    });

    it('should include ALL dependencies in map', () => {
        const pkgJson = require('../../package.json');
        const allDependencies = Object.assign({}, pkgJson.dependencies, pkgJson.peerDependencies, pkgJson.igxDevDependencies);
        for (const key of Object.keys(allDependencies)) {
            const expectedPackages: PackageEntry = {
                name: key,
                target: expect.anything() as any
            };
            expect(DEPENDENCIES_MAP).toContainEqual(expectedPackages);
        }
    });

    it('should add packages to package.json dependencies', async () => {
        const expectedDeps = DEPENDENCIES_MAP.filter(dep => dep.target === PackageTarget.REGULAR).map(dep => dep.name);
        const expectedDevDeps = DEPENDENCIES_MAP.filter(dep => dep.target === PackageTarget.DEV).map(dep => dep.name);
        await runner.runSchematic('ng-add', { normalizeCss: false }, tree);
        const pkgJsonData = JSON.parse(tree.readContent('/package.json'));
        expect(pkgJsonData.dependencies).toBeTruthy();
        expect(pkgJsonData.devDependencies).toBeTruthy();
        // Check for explicit dependencies
        expect(Object.keys(pkgJsonData.dependencies).length).toEqual(expectedDeps.length);
        expect(Object.keys(pkgJsonData.devDependencies).length).toEqual(expectedDevDeps.length);
        for (const dependency of expectedDeps) {
            expect(pkgJsonData.dependencies.hasOwnProperty(dependency)).toEqual(true);
        }
        for (const dependency of expectedDevDeps) {
            expect(pkgJsonData.devDependencies.hasOwnProperty(dependency)).toEqual(true);
        }
    });

    it('should add the CLI only to devDependencies', async () => {
        await runner.runSchematic('ng-add', { normalizeCss: false }, tree);
        const pkgJsonData = JSON.parse(tree.readContent('/package.json'));

        const version = require('../../package.json')['igxDevDependencies']['@igniteui/angular-schematics'];
        expect(pkgJsonData.devDependencies['@igniteui/angular-schematics']).toBe(version);
        expect(pkgJsonData.dependencies['@igniteui/angular-schematics']).toBeFalsy();
    });

    it.each([
        ['scss', resetImport],
        ['sass', resetImport],
        ['css', resetImport],
        ['less', lessResetImport]
    ])('should add the css reset in the ig.reset layer of styles.%s', async (ext, expected) => {
        tree.create(`${sourceRoot}/styles.${ext}`, 'body {}\n');
        await runner.runSchematic('ng-add', { resetCss: true }, tree);

        expect(tree.readContent(`${sourceRoot}/styles.${ext}`)).toBe(`${expected}body {}\n`);
        expect(JSON.parse(tree.readContent('/package.json')).dependencies['minireset.css']).toBeTruthy();
        // An entry in angular.json can't be layered
        expect(tree.readContent('/angular.json')).not.toContain('minireset');
    });

    it.each([
        ['scss', `@use 'a' with (\n  $b: 1\n);\n@use 'c';\n`],
        ['scss', `@forward 'a';`],
        ['sass', `@use 'a'\n@use 'c'\n`]
    ])('should add the css reset after the @use and @forward rules of styles.%s', async (ext, rules) => {
        tree.create(`${sourceRoot}/styles.${ext}`, `${rules}body\n`.replace(';body', ';\nbody'));
        await runner.runSchematic('ng-add', { resetCss: true }, tree);

        expect(tree.readContent(`${sourceRoot}/styles.${ext}`)).toBe(`${rules.trimEnd()}\n${resetImport}body\n`);
    });

    it.each([
        ['scss', `@use 'a';\n/*\n@use 'b';\n*/\nbody {}\n`, `@use 'a';\nRESET/*\n@use 'b';\n*/\nbody {}\n`],
        ['scss', `@use 'a' with (\n  $sep: ';',\n  $b: 1\n);\nbody {}\n`, `@use 'a' with (\n  $sep: ';',\n  $b: 1\n);\nRESETbody {}\n`],
        ['scss', `@use 'a'; // note\nbody {}\n`, `@use 'a'; // note\nRESETbody {}\n`],
        ['scss', `@use 'a'; /* note\n  continued */\nbody {}\n`, `@use 'a'; /* note\n  continued */\nRESETbody {}\n`],
        ['sass', `@use 'a' with (\n  $b: 1\n)\nbody\n`, `@use 'a' with (\n  $b: 1\n)\nRESETbody\n`],
        ['sass', `@use 'a' with (\n  $map: (x: 1)\n)\nbody\n`, `@use 'a' with (\n  $map: (x: 1)\n)\nRESETbody\n`],
        ['scss', `@use 'a'; @use 'b';\nbody {}\n`, `@use 'a'; @use 'b';\nRESETbody {}\n`],
        ['scss', `@use 'a';\n  @use 'b';\nbody {}\n`, `@use 'a';\n  @use 'b';\nRESETbody {}\n`],
        ['sass', `@use 'a' with (\n  $map: (light: (primary: red))\n)\nbody\n`, `@use 'a' with (\n  $map: (light: (primary: red))\n)\nRESETbody\n`],
        ['sass', `@use 'a' with ($map: (x: (y: (z: 1))))\nbody\n`, `@use 'a' with ($map: (x: (y: (z: 1))))\nRESETbody\n`],
        ['scss', `@use 'a' with ($image: url(https://example.com/a.png));\nbody {}\n`, `@use 'a' with ($image: url(https://example.com/a.png));\nRESETbody {}\n`],
        ['scss', `$background: url(//cdn.example.com/a.png); @use 'sass:math';\nbody {}\n`, `$background: url(//cdn.example.com/a.png); @use 'sass:math';\nRESETbody {}\n`]
    ])('should add the css reset outside comments and @use configurations of styles.%s: %j', async (ext, content, expected) => {
        tree.create(`${sourceRoot}/styles.${ext}`, content);
        await runner.runSchematic('ng-add', { resetCss: true }, tree);

        expect(tree.readContent(`${sourceRoot}/styles.${ext}`)).toBe(expected.replace('RESET', resetImport));
    });

    it('should not add the css reset twice', async () => {
        tree.create(`${sourceRoot}/styles.scss`, `@import 'minireset.css/minireset';\n`);
        await runner.runSchematic('ng-add', { resetCss: true }, tree);

        expect(tree.readContent(`${sourceRoot}/styles.scss`)).toBe(`@import 'minireset.css/minireset';\n`);
    });

});
