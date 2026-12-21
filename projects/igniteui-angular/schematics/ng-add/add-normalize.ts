import * as path from 'path';

import type { Tree } from '@angular-devkit/schematics';
import { addPackageToPkgJson } from '../utils/dependency-handler';
import { workspaces } from '@angular-devkit/core';

const resetPackage = { 'minireset.css': '~0.0.4' };

export const resetImport =
    `/* CSS Reset, comment out if not required or using a different module */\n`
    + `@import 'minireset.css/minireset.css' layer(ig.reset);\n`;
export const lessResetImport = resetImport.replace('ig.reset', '~"ig.reset"');

const blankOut = (content: string): string =>
    content.replace(/url\(\s*[^)"'\s]*\s*\)|\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, text => text.startsWith('url(') ? text : text.replace(/[^\n]/g, ' '));

const endOfLoadRules = (content: string, indented: boolean): number => {
    const blank = blankOut(content);
    const last = [...blank.matchAll(/@(?:use|forward)\b/g)].pop();
    if (!last) {
        return -1;
    }

    let end = last.index!;
    for (let depth = 0; end < blank.length; end++) {
        const char = blank[end];
        if (char === '(') {
            depth++;
        } else if (char === ')') {
            depth--;
        } else if (depth === 0 && char === (indented ? '\n' : ';')) {
            break;
        }
    }
    if (!indented) {
        end = Math.min(end + 1, blank.length);
    }
    const rest = /^(?:[ \t]*\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/)*[ \t]*(?:\/\/[^\r\n]*)?(?=\r?\n|$)/.exec(content.slice(end));
    return rest ? end + rest[0].length : end;
};

/** Adds the import before the other styles, but after any `@use` and `@forward`, which Sass requires to be first. */
const insertImport = (content: string, styleExt: string): string => {
    if (styleExt === 'less') {
        return lessResetImport + content;
    }
    const index = endOfLoadRules(content, styleExt === 'sass');
    if (index === -1) {
        return resetImport + content;
    }
    return content.slice(0, index) + '\n' + resetImport + content.slice(index).replace(/^\r?\n/, '');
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
