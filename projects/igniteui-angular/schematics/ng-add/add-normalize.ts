import * as path from 'path';

import type { Tree } from '@angular-devkit/schematics';
import { addPackageToPkgJson } from '../utils/dependency-handler';
import { workspaces } from '@angular-devkit/core';

const resetPackage = { 'minireset.css': '~0.0.4' };

export const resetImport =
    `/* CSS Reset, comment out if not required or using a different module */\n`
    + `@import 'minireset.css/minireset.css' layer(ig.reset);\n`;
export const lessResetImport = resetImport.replace('ig.reset', '~"ig.reset"');

/** Adds the import before the other styles, but after any `@use` and `@forward`, which Sass requires to be first. */
const insertImport = (content: string, styleExt: string): string => {
    if (styleExt === 'less') {
        return lessResetImport + content;
    }
    const loadRule = styleExt === 'sass' ? /^@(?:use|forward)\b.*(?:\r?\n|$)/gm : /^@(?:use|forward)\b[^;]*;.*(?:\r?\n|$)/gm;
    const lastRule = [...content.matchAll(loadRule)].pop();
    if (!lastRule) {
        return resetImport + content;
    }
    const index = lastRule.index! + lastRule[0].length;
    const before = content.slice(0, index);
    return before + (before.endsWith('\n') ? '' : '\n') + resetImport + content.slice(index);
};

export const addResetCss = (workspace: workspaces.WorkspaceDefinition, host: Tree): boolean => {
    let status = false;
    let addPackage;
    const styleExts = ['scss', 'sass', 'css', 'less'];
    workspace.projects.forEach(project => {
        if (!project.sourceRoot) {
            return;
        }
        const styleExt = styleExts.find(ext => host.exists(path.posix.join(project.sourceRoot!, `styles.${ext}`)));
        if (!styleExt) {
            return;
        }
        const stylesFile = path.posix.join(project.sourceRoot, `styles.${styleExt}`);
        const content = (host.read(stylesFile) ?? Buffer.alloc(0)).toString();
        if (content.indexOf(`minireset.css/minireset`) === -1) {
            host.overwrite(stylesFile, insertImport(content, styleExt));
            addPackage = resetPackage;
        }
    });

    if (addPackage) {
        const name = Object.keys(resetPackage)[0];
        status = addPackageToPkgJson(host, name, (resetPackage as Record<string, string>)[name], 'dependencies');
    }

    return status;
};
