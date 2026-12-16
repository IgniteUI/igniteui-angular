import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
    checkChangedFiles,
    countRevisionRows,
    findMissingSpecifications,
    findOwners,
    isBehaviorFile,
    missesRevisionRow,
    parseNameStatus,
    slugify,
    validateSpecification
} from "./check-specifications.mjs";

const VALID = `# Slider specification

- [Slider specification](#slider-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
  - [Functionality](#functionality)
  - [API](#api)
  - [Accessibility](#accessibility)
  - [Assumptions and limitations](#assumptions-and-limitations)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-02 | Moved from the wiki |

## Overview

### Acceptance criteria

## User stories

## Functionality

\`\`\`bash
# a comment, not a heading
\`\`\`

## API

## Accessibility

## Assumptions and limitations
`;

describe("slugify", () => {
    test("creates GitHub heading anchors", () => {
        assert.equal(slugify("Assumptions and limitations"), "assumptions-and-limitations");
        assert.equal(slugify("`igxGrid` API (inputs)"), "igxgrid-api-inputs");
        assert.equal(slugify("Home/End keys"), "homeend-keys");
    });

    test("removes HTML tags and the angle brackets left after them", () => {
        assert.equal(slugify("Foo <b>bar</b>"), "foo-bar");
        assert.equal(slugify("A <scr<script>ipt>B"), "a-iptb");
    });
});

describe("validateSpecification", () => {
    test("accepts a specification with the required structure", () => {
        assert.deepEqual(validateSpecification(VALID), []);
    });

    test("reports heading text without HTML tags or angle brackets", () => {
        const errors = validateSpecification(`${VALID}\n### A <scr<script>ipt>B\n`);

        assert.ok(errors.some(error => error.includes('"A iptB"')));
        assert.ok(errors.every(error => !/[<>]/.test(error)));
    });

    test("reports a missing required section", () => {
        const errors = validateSpecification(VALID.replace("## API\n", "").replace("  - [API](#api)\n", ""));

        assert.equal(errors.length, 1);
        assert.match(errors[0], /missing the "## API" section/);
    });

    test("rejects test scenario and ownership sections", () => {
        const markdown = `${VALID}\n## Test scenarios\n\n### Owned by\n`;
        const errors = validateSpecification(markdown);

        assert.ok(errors.some(e => /"Test scenarios"/.test(e)));
        assert.ok(errors.some(e => /"Owned by"/.test(e)));
    });

    test("requires at least one revision history row", () => {
        const errors = validateSpecification(VALID.replace("| 1 | 2026-12-02 | Moved from the wiki |\n", ""));

        assert.ok(errors.some(e => /revision history/i.test(e)));
    });

    test("reports a table of contents link that does not resolve", () => {
        const errors = validateSpecification(VALID.replace("(#api)", "(#public-api)"));

        assert.ok(errors.some(e => /#public-api/.test(e)));
    });

    test("reports a heading that is missing from the table of contents", () => {
        const errors = validateSpecification(VALID.replace("    - [Acceptance criteria](#acceptance-criteria)\n", ""));

        assert.equal(errors.length, 1);
        assert.match(errors[0], /"Acceptance criteria".*table of contents/);
    });

    test("ignores headings inside fenced code blocks", () => {
        assert.deepEqual(validateSpecification(VALID), []);
    });
});

describe("countRevisionRows", () => {
    test("counts the data rows of the revision history table", () => {
        const markdown = VALID.replace("| 1 | 2026-12-02 | Moved from the wiki |", "| 1 | 2026-12-02 | Moved |\n| 2 | 2026-12-03 | Updated |");

        assert.equal(countRevisionRows(markdown), 2);
    });

    test("returns 0 without a revision history section", () => {
        assert.equal(countRevisionRows("# Title\n"), 0);
    });
});

describe("missesRevisionRow", () => {
    const updated = VALID.replace("| 1 | 2026-12-02 | Moved from the wiki |", "| 1 | 2026-12-02 | Moved from the wiki |\n| 2 | 2026-12-08 | Updated |");

    test("reports a changed specification without a new revision row", () => {
        assert.equal(missesRevisionRow(VALID, VALID.replace("## API\n", "## API\n\nA new input.\n")), true);
    });

    test("passes when a revision row was added", () => {
        assert.equal(missesRevisionRow(VALID, updated), false);
    });
});

describe("isBehaviorFile", () => {
    test("counts component, directive, service and pipe sources, templates and barrels", () => {
        for (const file of [
            "projects/igniteui-angular/combo/src/combo/combo.component.ts",
            "projects/igniteui-angular/combo/src/combo/combo.component.html",
            "projects/igniteui-angular/directives/src/directives/mask/mask.directive.ts",
            "projects/igniteui-angular/grids/core/src/summaries/grid-summary.service.ts",
            "projects/igniteui-angular/grids/core/src/common/pipes.pipe.ts",
            "projects/igniteui-angular/combo/index.ts",
            "projects/igniteui-angular/grids/core/src/public_api.ts",
            "projects/igniteui-angular/core/src/core/i18n/resources.ts"
        ]) {
            assert.equal(isBehaviorFile(file), true, file);
        }
    });

    test("skips tests, styles, migrations, schematics, test utilities and other projects", () => {
        for (const file of [
            "projects/igniteui-angular/combo/src/combo/combo.component.spec.ts",
            "projects/igniteui-angular/combo/src/combo/combo.component.scss",
            "projects/igniteui-angular/migrations/update-22_0_0/index.ts",
            "projects/igniteui-angular/schematics/ng-add/index.ts",
            "projects/igniteui-angular/test-utils/grid-samples.spec.ts",
            "projects/igniteui-angular/cypress/support/index.ts",
            "src/app/combo/combo.sample.ts",
            "projects/igniteui-angular-elements/src/index.ts"
        ]) {
            assert.equal(isBehaviorFile(file), false, file);
        }
    });
});

describe("findOwners", () => {
    const specifications = [
        "projects/igniteui-angular/combo/specification.md",
        "projects/igniteui-angular/grids/core/src/filtering/excel-style/specification.md",
        "projects/igniteui-angular/grids/core/src/column-actions/column-hiding.specification.md",
        "projects/igniteui-angular/grids/core/src/column-actions/column-pinning.specification.md"
    ];

    test("returns the specification of the nearest folder that has one", () => {
        assert.deepEqual(
            findOwners("projects/igniteui-angular/combo/src/combo/combo.component.ts", specifications),
            ["projects/igniteui-angular/combo/specification.md"]
        );
        assert.deepEqual(
            findOwners("projects/igniteui-angular/grids/core/src/filtering/excel-style/esf.component.ts", specifications),
            ["projects/igniteui-angular/grids/core/src/filtering/excel-style/specification.md"]
        );
    });

    test("returns every feature specification of a shared folder", () => {
        assert.deepEqual(
            findOwners("projects/igniteui-angular/grids/core/src/column-actions/column-actions.component.ts", specifications),
            [
                "projects/igniteui-angular/grids/core/src/column-actions/column-hiding.specification.md",
                "projects/igniteui-angular/grids/core/src/column-actions/column-pinning.specification.md"
            ]
        );
    });

    test("returns nothing when no folder up to the library root has a specification", () => {
        assert.deepEqual(findOwners("projects/igniteui-angular/slider/src/slider/slider.component.ts", specifications), []);
    });
});

describe("parseNameStatus", () => {
    test("parses added, modified, deleted and renamed files", () => {
        assert.deepEqual(parseNameStatus("A\ta.md\nM\tb.ts\nD\tc.ts\nR095\told.ts\tnew.ts\n"), [
            { status: "A", path: "a.md" },
            { status: "M", path: "b.ts" },
            { status: "D", path: "c.ts" },
            { status: "R", path: "new.ts" }
        ]);
    });
});

describe("checkChangedFiles", () => {
    const specifications = ["projects/igniteui-angular/combo/specification.md"];
    const source = "projects/igniteui-angular/combo/src/combo/combo.component.ts";

    test("reports a source file that changed without its specification", () => {
        const warnings = checkChangedFiles([source], specifications);

        assert.equal(warnings.length, 1);
        assert.equal(warnings[0].file, source);
        assert.match(warnings[0].message, /combo\/specification\.md/);
    });

    test("passes when the specification changed too", () => {
        assert.deepEqual(checkChangedFiles([source, specifications[0]], specifications), []);
    });

    test("ignores files that are not behavior files or have no specification", () => {
        assert.deepEqual(checkChangedFiles([
            "projects/igniteui-angular/combo/src/combo/combo.component.spec.ts",
            "projects/igniteui-angular/slider/src/slider/slider.component.ts"
        ], specifications), []);
    });
});

describe("findMissingSpecifications", () => {
    test("lists the required folders that have no specification.md", () => {
        const required = ["projects/igniteui-angular/combo", "projects/igniteui-angular/slider"];
        const specifications = [
            "projects/igniteui-angular/combo/specification.md",
            "projects/igniteui-angular/slider/src/slider/thumb.specification.md"
        ];

        assert.deepEqual(findMissingSpecifications(required, specifications), ["projects/igniteui-angular/slider"]);
    });

    test("accepts <feature>.specification.md files in the folder", () => {
        const required = ["projects/igniteui-angular/progressbar"];
        const specifications = ["projects/igniteui-angular/progressbar/linear-progress-bar.specification.md"];

        assert.deepEqual(findMissingSpecifications(required, specifications), []);
    });
});
