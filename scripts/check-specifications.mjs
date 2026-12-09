// @ts-check
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync } from "node:fs";
import { glob, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import report from "./report.mjs";

/**
 * Checks the component and feature specifications of the library
 * (`specification.md` and `<feature>.specification.md`).
 *
 * Errors (exit code 1), for problems the check can be sure about:
 * - A specification is missing a required section, has a test scenario or
 *   ownership section, has no revision history row, or has a table of
 *   contents whose links do not resolve or that misses a `##` or `###`
 *   heading.
 * - An entry point or directive folder has no specification file.
 * - With `--base <ref>` (pull requests): a changed specification has no new
 *   revision history row.
 *
 * Warnings (exit code 0), because only the author and the reviewers can tell
 * whether a change affects public API or behavior:
 * - With `--base <ref>`: a changed source file (component, directive,
 *   service, pipe, template, public barrel or i18n resource) has no change to
 *   its specification, the specification files of the nearest folder, up to
 *   the library root, that has any.
 *
 * Usage: `node scripts/check-specifications.mjs [--base origin/master]`
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIBRARY = "projects/igniteui-angular";

/** The `##` sections each specification must have. */
const REQUIRED_SECTIONS = [
    "Revision history",
    "Overview",
    "User stories",
    "Functionality",
    "API",
    "Accessibility",
    "Assumptions and limitations"
];

/** Sections that do not belong in a specification. */
const FORBIDDEN_SECTIONS = [/^test scenarios?$/i, /^tests?$/i, /^owned by/i, /^requires approval/i, /^signed off/i];

/** Entry point folders that hold no component of their own. */
const ENTRY_POINTS_WITHOUT_SPECIFICATION = new Set(["core", "directives", "grids/core"]);

/**
 * Directive folders that need no specification of their own: documented in
 * other specifications (checkbox), or internal (`@hidden`) directives, which
 * are not public API.
 */
const DIRECTIVES_WITHOUT_SPECIFICATION = new Set(["checkbox", "focus-ring", "scroll-inertia", "template-outlet", "typography"]);

const NOT_BEHAVIOR = /(^|\/)(migrations|schematics|test-utils|cypress|node_modules)\//;
const BEHAVIOR = /\.(component|directive|service|pipe)\.ts$|\.component\.html$|\/(index|public_api)\.ts$|\/i18n\/.+\.ts$/;

/**
 * Removes HTML tags, and any `<` or `>` left after them, from heading text.
 *
 * @param {string} text The heading text.
 * @returns {string} The text without tags.
 * @example stripTags("Foo <b>bar</b>"); // "Foo bar"
 */
function stripTags(text) {
    return text.replace(/<[^>]*>/g, "").replace(/[<>]/g, "");
}

/**
 * Creates the anchor GitHub generates for a heading.
 *
 * @param {string} text The heading text.
 * @returns {string} The anchor, without `#`.
 * @example slugify("Assumptions and limitations"); // "assumptions-and-limitations"
 */
export function slugify(text) {
    return stripTags(text)
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, "")
        .replace(/\s/g, "-");
}

/** @param {string} markdown */
function withoutCodeBlocks(markdown) {
    const lines = [];
    let fence = null;

    for (const line of markdown.split(/\r?\n/)) {
        const match = /^\s*(`{3,}|~{3,})/.exec(line);

        if (match && (!fence || match[1].startsWith(fence))) {
            fence = fence ? null : match[1];
            continue;
        }

        if (!fence) {
            lines.push(line);
        }
    }

    return lines;
}

/** @param {string} markdown */
function parseHeadings(markdown) {
    /** @type {Map<string, number>} */
    const seen = new Map();
    const headings = [];

    for (const line of withoutCodeBlocks(markdown)) {
        const match = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);

        if (!match) {
            continue;
        }

        const text = stripTags(match[2]).trim();
        const base = slugify(text);
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        headings.push({ level: match[1].length, text, slug: count ? `${base}-${count}` : base });
    }

    return headings;
}

/**
 * Counts the data rows of the `## Revision history` table.
 *
 * @param {string} markdown The specification.
 * @returns {number} The number of rows, 0 when there is no such section.
 * @example countRevisionRows(markdown); // 3
 */
export function countRevisionRows(markdown) {
    const section = markdown.split(/^## Revision history\s*$/im)[1]?.split(/^## /m)[0];

    if (section === undefined) {
        return 0;
    }

    const rows = section
        .split(/\r?\n/)
        .filter(line => line.trim().startsWith("|") && !/^\|[\s:|-]+\|$/.test(line.trim()));

    return Math.max(rows.length - 1, 0);
}

/**
 * Validates the structure of a specification.
 *
 * @param {string} markdown The specification.
 * @returns {string[]} The problems found, empty when it is valid.
 * @example validateSpecification(await readFile(file, "utf8")); // []
 */
export function validateSpecification(markdown) {
    const errors = [];
    const headings = parseHeadings(markdown);
    const titles = headings.filter(h => h.level === 1);
    const sections = new Set(headings.filter(h => h.level === 2).map(h => h.text.toLowerCase()));
    const slugs = new Set(headings.map(h => h.slug));
    const links = new Set(
        withoutCodeBlocks(markdown).flatMap(line => Array.from(line.matchAll(/\]\(#([^)\s]+)\)/g), m => m[1]))
    );

    if (titles.length !== 1 || headings[0]?.level !== 1) {
        errors.push("Start the file with one \"#\" title.");
    }

    for (const section of REQUIRED_SECTIONS) {
        if (!sections.has(section.toLowerCase())) {
            errors.push(`The specification is missing the "## ${section}" section.`);
        }
    }

    for (const heading of headings.filter(h => h.level > 1)) {
        if (FORBIDDEN_SECTIONS.some(pattern => pattern.test(heading.text))) {
            errors.push(`Remove the "${heading.text}" section. Specifications have no test scenario or ownership sections.`);
        }
    }

    if (sections.has("revision history") && countRevisionRows(markdown) === 0) {
        errors.push("Add a row to the revision history table.");
    }

    for (const link of links) {
        if (!slugs.has(link)) {
            errors.push(`The link "#${link}" does not match a heading.`);
        }
    }

    for (const heading of headings.filter(h => h.level === 2 || h.level === 3)) {
        if (!links.has(heading.slug)) {
            errors.push(`Add the "${heading.text}" heading to the table of contents.`);
        }
    }

    return errors;
}

/**
 * Tells whether a changed file can change the behavior or API that a
 * specification describes.
 *
 * @param {string} file A path relative to the repository root, with `/`.
 * @returns {boolean} True for library sources, templates, barrels and i18n resources.
 * @example isBehaviorFile("projects/igniteui-angular/combo/index.ts"); // true
 */
export function isBehaviorFile(file) {
    return file.startsWith(`${LIBRARY}/`) && !NOT_BEHAVIOR.test(file) && !file.endsWith(".spec.ts") && BEHAVIOR.test(file);
}

/** @param {string} file */
const isSpecification = file => /(^|\/)([^/]+\.)?specification\.md$/.test(file);

/**
 * Finds the specifications that describe a file: the specification files of
 * the nearest folder, up to the library root, that has any.
 *
 * @param {string} file A path relative to the repository root, with `/`.
 * @param {string[]} specifications All specification paths.
 * @returns {string[]} The owning specifications, empty when there are none.
 * @example findOwners("projects/igniteui-angular/combo/src/combo/combo.component.ts", specifications);
 */
export function findOwners(file, specifications) {
    for (let folder = path.posix.dirname(file); folder.startsWith(LIBRARY); folder = path.posix.dirname(folder)) {
        const owners = specifications.filter(spec => path.posix.dirname(spec) === folder).sort();

        if (owners.length) {
            return owners;
        }
    }

    return [];
}

/**
 * Parses the output of `git diff --name-status`.
 *
 * @param {string} output The command output.
 * @returns {{ status: string, path: string }[]} One entry per file; a rename gives its new path.
 * @example parseNameStatus("M\tREADME.md"); // [{ status: "M", path: "README.md" }]
 */
export function parseNameStatus(output) {
    return output
        .split(/\r?\n/)
        .filter(Boolean)
        .map(line => {
            const parts = line.split("\t");
            return { status: parts[0][0], path: parts[parts.length - 1] };
        });
}

/**
 * Finds the changed source files whose specifications did not change.
 *
 * @param {string[]} changed The changed paths.
 * @param {string[]} specifications All specification paths.
 * @returns {{ file: string, message: string }[]} One problem per file.
 * @example checkChangedFiles(["projects/igniteui-angular/combo/index.ts"], specifications);
 */
export function checkChangedFiles(changed, specifications) {
    const changedSet = new Set(changed);

    return changed.filter(isBehaviorFile).flatMap(file => {
        const owners = findOwners(file, specifications);

        return owners.length && !owners.some(owner => changedSet.has(owner))
            ? [{ file, message: `This file changed, but its specification did not. If the change affects public API or behavior, update ${owners.join(" or ")}.` }]
            : [];
    });
}

/**
 * Finds the required folders that have no specification file: neither a
 * `specification.md` nor a `<feature>.specification.md` for each of the
 * features the folder holds.
 *
 * @param {string[]} required The folders that need a specification.
 * @param {string[]} specifications All specification paths.
 * @returns {string[]} The folders without one.
 * @example findMissingSpecifications(["projects/igniteui-angular/combo"], []); // ["projects/igniteui-angular/combo"]
 */
export function findMissingSpecifications(required, specifications) {
    const present = new Set(specifications.map(spec => path.posix.dirname(spec)));
    return required.filter(folder => !present.has(folder));
}

/**
 * Tells whether a changed specification is missing a new revision history row.
 *
 * @param {string} before The specification at the base of the comparison.
 * @param {string} after The changed specification.
 * @returns {boolean} True when the revision history has no more rows than before.
 * @example missesRevisionRow(oldMarkdown, newMarkdown); // false
 */
export function missesRevisionRow(before, after) {
    return countRevisionRows(after) <= countRevisionRows(before);
}

/** The entry point and directive folders that need a `specification.md`. */
function requiredFolders() {
    /** @param {string} folder */
    const subfolders = folder =>
        !existsSync(path.join(ROOT, folder)) ? [] : readdirSync(path.join(ROOT, folder), { withFileTypes: true })
            .filter(entry => entry.isDirectory() && entry.name !== "node_modules")
            .map(entry => `${folder}/${entry.name}`);

    const entryPoints = [...subfolders(LIBRARY), ...subfolders(`${LIBRARY}/grids`)].filter(
        folder =>
            existsSync(path.join(ROOT, folder, "index.ts")) &&
            !ENTRY_POINTS_WITHOUT_SPECIFICATION.has(folder.slice(LIBRARY.length + 1))
    );
    const directives = subfolders(`${LIBRARY}/directives/src/directives`).filter(
        folder => !DIRECTIVES_WITHOUT_SPECIFICATION.has(path.posix.basename(folder))
    );

    return [...entryPoints, ...directives].sort();
}

async function listSpecifications() {
    const files = [];

    for await (const file of glob([`${LIBRARY}/**/specification.md`, `${LIBRARY}/**/*.specification.md`], {
        cwd: ROOT,
        exclude: name => path.basename(name) === "node_modules"
    })) {
        files.push(file.split(path.sep).join("/"));
    }

    return [...new Set(files)].sort();
}

/** @param {string[]} args */
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/** @param {string[]} argv */
async function main(argv) {
    const baseIndex = argv.indexOf("--base");
    const base = baseIndex >= 0 ? argv[baseIndex + 1] : undefined;
    const specifications = await listSpecifications();

    /** @type {{ file: string, message: string }[]} */
    const errors = [];
    /** @type {{ file: string, message: string }[]} */
    const warnings = [];

    for (const file of specifications) {
        for (const message of validateSpecification(await readFile(path.join(ROOT, file), "utf8"))) {
            errors.push({ file, message });
        }
    }

    for (const folder of findMissingSpecifications(requiredFolders(), specifications)) {
        errors.push({ file: folder, message: "This entry point or directive folder has no specification file. Add a specification.md." });
    }

    if (base) {
        // Compare the working tree, so that uncommitted and new files count too.
        const mergeBase = git("merge-base", base, "HEAD").trim();
        const changed = [
            ...parseNameStatus(git("diff", "--name-status", mergeBase)),
            ...git("ls-files", "--others", "--exclude-standard")
                .split(/\r?\n/)
                .filter(Boolean)
                .map(file => ({ status: "A", path: file }))
        ];

        for (const { status, path: file } of changed) {
            if (status === "M" && isSpecification(file) && file.startsWith(`${LIBRARY}/`)) {
                const before = git("show", `${mergeBase}:${file}`);
                const after = await readFile(path.join(ROOT, file), "utf8");

                if (missesRevisionRow(before, after)) {
                    errors.push({ file, message: "The specification changed. Add a row to its revision history table." });
                }
            }
        }

        warnings.push(...checkChangedFiles(changed.map(entry => entry.path), specifications));
    }

    /** @param {{ file: string, message: string }[]} list */
    const format = list => list.map(p => `  ${p.file}: ${p.message}`).join("\n");

    if (warnings.length) {
        report.warn(`[Specifications] ${warnings.length} warning(s):\n${format(warnings)}`);
    }

    if (errors.length) {
        process.exitCode = 1;
        report.error(`[Specifications] ${errors.length} error(s):\n${format(errors)}`);
    } else {
        report.success(`[Specifications] ✔ ${specifications.length} specification(s) checked`);
    }

    if (process.env.GITHUB_ACTIONS === "true") {
        for (const { file, message } of errors) {
            console.log(`::error file=${file}::${message}`);
        }

        for (const { file, message } of warnings) {
            console.log(`::warning file=${file}::${message}`);
        }

        if (process.env.GITHUB_STEP_SUMMARY && (errors.length || warnings.length)) {
            const rows = [
                ...errors.map(p => ({ ...p, level: "Error" })),
                ...warnings.map(p => ({ ...p, level: "Warning" }))
            ];

            appendFileSync(
                process.env.GITHUB_STEP_SUMMARY,
                `## Specification check\n\n| Level | File | Problem |\n|---|---|---|\n${rows
                    .map(p => `| ${p.level} | \`${p.file}\` | ${p.message.replaceAll("|", "\\|")} |`)
                    .join("\n")}\n`
            );
        }
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    await main(process.argv.slice(2));
}
