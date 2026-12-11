import type {
    DirEntry,
    Rule,
    SchematicContext,
    Tree
} from '@angular-devkit/schematics';
import { SKIPPED_STYLE_DIRS, UpdateChanges } from '../common/UpdateChanges';

const version = '23.0.0';

const PREFIX = /--igx-/g;

/** Collects the CSS files under a folder, skipping dependency and build output folders. */
const collectCssFiles = (dir: DirEntry, files: string[]) => {
    for (const name of dir.subfiles) {
        if (name.endsWith('.css')) {
            files.push(dir.file(name).path);
        }
    }
    for (const name of dir.subdirs) {
        if (!SKIPPED_STYLE_DIRS.includes(name)) {
            collectCssFiles(dir.dir(name), files);
        }
    }
};

/**
 * The themes no longer read the `--igx-` custom properties, only the `--ig-` ones.
 * Renames them in the stylesheets and reports the templates and code that still set or read them.
 */
export default (): Rule => async (host: Tree, context: SchematicContext) => {
    context.logger.info(`Applying migration for Ignite UI for Angular to version ${version} - --igx- custom properties`);

    const update = new UpdateChanges(__dirname, host, context);
    update.applyChanges();

    const stylesheets = [...update.sassFiles];
    collectCssFiles(host.getDir('/'), stylesheets);

    for (const path of stylesheets) {
        const content = host.read(path).toString();
        if (content.includes('--igx-')) {
            host.overwrite(path, content.replace(PREFIX, '--ig-'));
        }
    }

    const manual = [...update.templateFiles, ...update.tsFiles]
        .filter(path => host.read(path).toString().includes('--igx-'));

    if (manual.length) {
        context.logger.warn('The themes no longer read the --igx- custom properties. Rename them to --ig- in the following files:');
        for (const path of manual) {
            context.logger.warn(`  - ${path}`);
        }
    }
};
