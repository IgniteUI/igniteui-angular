# Overview  
Ignite UI for Angular version accepts contributions, as long as they follow the guidelines explained below. When contributing you would have to follow these steps:

1. Fork the repository or make a branch (if you have the necessary rights)
2. Perform the changes in your fork/branch
3. Create a pull request with your changes and reference the issue you're working on

Your pull request will undergo a review and if approved will be merged. All checks for the pull request should pass before a pull request is merged.

In order to perform all the necessary checks before pulling your changes in, you need to run

    npm install
    npm test

[General Naming and Coding Guidelines](../../../wiki/General-Naming-and-Coding-Guidelines-for-Ignite-UI-for-Angular)  
[CSS Naming Convention](../css-naming-convention.md)  

# Workflow
When working on an issue for the Ignite UI for Angular repository, you need to be aware of and to follow a correct status workflow. We have created a number of status labels in order to communicate well what the current status of a single issue/pull request is. The statuses are as follows:

## Development - applicable to issues

### Statuses
1. `status: new` this is the initial status of an issue. This label is placed automatically.
2. `status: in-review` this is the status once someone picks up the issue and starts looking at it. Change the status to in-review when you pick it up.
3. `status: in-development` this is the status once you start working on an issue. Assign the issue to yourself if it hasn't been assigned already and remove the previous status and assign it an in development status.
4. `status: by-design` this is the status of an issue that has been reviewed and has been determined that the current design of the feature is such that the issue describes the correct behavior as incorrect. Remove other statuses and place this status if you've reviewed the issue.
5. `status: third-party-issue` this is the status of an issue that has been reviewed, has been determined to be an issue, but the root case is not in the Ignite UI for Angular code. Example would be browser specific bugs caused by the particular browser's rendering or JavaScript engines, or an issue with the Angular framework. Remove other statuses and place only this one if you're the one performing the investigation.
6. `status: not-to-fix` this is the status of issues that derive from our code, but have been decided to leave as is. This is done when fixes require general design and/or architecture changes and are very risky.
7. `status: already-fixed` this status indicates that the issue is already fixed in the source code. When setting this status assign the person that logged the issue so that he can verify the issue is fixed in the respective development branch. Remove other statuses and place this status if you've reviewed the issue.
8. `status: cannot-reproduce` this status indicates that you cannot reproduce the issue in the source code. A reason may be because the issue is already fixed. When setting this status assign the person that logged the issue so that he can respond with more details on how to reproduce it.
9. `status: not a bug` this is the status of an issue that you reviewed and concluded that it's not a bug. You should comment explaining the reasons why you think the issue is not a bug.
10. `status: resolved` this is the status of an issue that has been fixed and there are active pull requests related to it.

Example status workflows:

`status: in-review` => `status: in-development` => `status: resolved` (PR is created)

`status: in-review` => `status: by-design` (Issue can be closed)

`status: in-review` => `status: third-party-issue` (Issue can be closed)

`status: in-review` => `status: not-to-fix` (Issue can be closed)

### Versioning

When creating an issue assign a `version:` label. Add `version:` labels for each version for which the issue is applicable.  
When creating a PR assign a `version:` label for the corresponding version branch the PR is targeting.

### Severity

When logging issue you should assign `severity:` label. If you cannot determine the issue severity use the `severity: medium` as initial label and a developer will re-evaluate it when doing investigation.

1. `severity: low` the issue is unnoticeable or barely noticeable in uncommon interactions with the feature. The issue does not affect end-user experience, or any of the general functionalities of the feature. The feature works fine if the issue persists to exist.
2. `severity: medium` the issue is noticeable, but only in certain scenarios, which are not commonly anticipated. The issue affects end-user experience to a lesser degree, but does not affect the general functionalities of the feature. The feature behaviors may be affected by this issue when new behaviors are added, or new integration scenarios are developed.
3. `severity: high` the issue is noticeable in common interaction scenarios. The issue affects the end-user experience significantly, and affects one or more of the general functionalities of the feature. The feature behaviors are affected by the issue, causing one or more of the behaviors to malfunction.
4. `severity: critical` the issue appears in a core interaction scenarios (80% use-cases). The issue is immediately noticeable by end-users and stops their interaction flow (an exception is thrown which prevents the user to continue their work with the UI, or breaks the UI completely). The issues affects one or more of the core functionalities of the feature causing them or the entire feature to stop functioning. 

### Triaging

Issues that block other issues completion are marked with `triage: blocking` status.

### Priority

Issues that need to be addressed immediately are marked with `priority: high` status.

## Testing - applicable to pull requests
1. `status: awaiting-test` this is the initial status of pull requests. If you're performing the pull request, please place this status on it. Pull requests are accepted if and only if all status checks pass, review is performed, and the pull request has been tested and contains `status: verified`.
2. `status: in-test` place this status once you pick up the pull request for testing.
3. `status: verified` place this status once you've tested the pull request, have verified that the issue is fixed, and have included all necessary automated tests for the issue.
4. `status: not-fixed` place this status once you've tested the pull request and you are still able to reproduce the issue it's attempting to fix. Then assign the developer back on the pull request.

Example status workflows:

`status: awaiting-test` => `status: in-test` => `status: verified` (PR can be merged if all prerequisites are met)

`status: awaiting-test` => `status: in-test` => `status: not-fixed` => `status: in-development` => `status: awaiting-test`

## Accessibility (a11y)
Accessibility is an integral part of any UI component. We as a team are committed to deliver fully-accessible UI components. Every developer should take into account the following standards and should implement and test for compliance with them:  
 * Section 508 compliance.  
 * [WCAG 2.2](https://www.w3.org/TR/WCAG22/) Level AA compliance (mandatory).  
 * WAI-ARIA  
 * Full keyboard navigation  

## Localization - applicable to issues and pull requests
1. `status: pending-localization` this status tells that there are changes in the localization strings that need to be translated. When you make such changes, put this status badge without removing the other applicable ones and assign a person to do the translations.
2. `status: localized` this status is for issues that were with a pending translation status and have already been localized. Place this status label once these translation changes have been included in the current pull request, or the changes are already pulled with a different pull request.

## Localization (i18n) - applicable to components' string resources
There are several ways to localize components' string resources. For more information on how it works, refer to our [Documentation - Localization (i18n)](https://www.infragistics.com/products/ignite-ui-angular/angular/components/general/localization#localization-i18n-1).

**NOTE** As of 21.1.x, the localization resource strings have been moved to the [`igniteui-i18n`](https://github.com/IgniteUI/igniteui-i18n) repository under `projects/igniteui-i18n-resources`. The package `igniteui-angular-i18n` under `./projects/igniteui-angular-i18n` remains as a source of the localization resources for Ignite UI for Angular, that derives the resources from [`igniteui-i18n`](https://github.com/IgniteUI/igniteui-i18n).

**NOTE (21.0.x and lower)** The localization resource strings live inside the `igniteui-angular` repository under `./projects/igniteui-angular-i18n`.

A npm package should be published each time we release new version of Ignite UI for Angular. Its version should correspond to the version of the igniteui-angular npm package.
One could localize an application by importing the corresponding localized resource strings from the localization package (`igniteui-angular-i18n`) and use the methods described in the previous bullet to localize the whole application or part of it.

### Resource strings keys naming convention
Each key in the `IResourceStrings` (and `IGridResourceStrings`, `ITimePickerResourceStrings`, etc.) is prefixed with components' selector and followed by the resource string key. Having components' selectors as prefixes allows us to have same resource strings keys for more than one component.
Example: _igx_grid_groupByArea_message_.

# Commit message conventions
When committing a message you need to follow this template convention:
`<type>(<scope>): <subject> <issue|optional>`

1. `<type>` - The type is the conventional type of the commit message. All possible choices you can find [here](https://github.com/pvdlg/conventional-commit-types#commit-types).
2. `<scope>` - The scope is the context on which you are worked on. It could be current directive, component etc. 
	If you are unable to determine your working context you can leave it as "(*)".
3. `<subject>` - The subject (first line of the Commit message) is the most critical. So be sure you have clear and easy understandable description about the commit.
	The limit of the subject is at least `15` characters.
4. `<issue>` - The issue is the refenrece of the github task you have. Be aware that you are able to link more than one issue. For instance `(#123 #456)`. 
	Also there is another important point, for `(fix, feat, test) types` you are obliged to add at least one issue reference.
5. The limits you have per line is `80` characters.
### example: "feat(checkbox): add ripple, indeterminate state, and label #123"

# Fixing a bug  
When fixing a bug you need to follow these guidelines:

1. Leave a comment above your change in the format `<initials> <date> <Issue Number|Issue Link> <Comment for the change>`
   * e.g. `K.D. June 28th, 2016 #1234 Adding this comment as an example`
   * e.g. `K.D. June 28th, 2016 https://github.com/IgniteUI/ignite-ui/issues/1234 Adding this comment as an example`
2. Write unit tests that cover your change. The test should fail prior to your change and pass after it. Make sure that it really fails when it should!
3. Run lint and tests and make sure they all pass
4. Pull request your changes and reference the issue. Use the enforced commit message format with applicable type, scope, etc.
5. Don't forget to make the necessary status updates, as described in the workflow section.

When bug fixes are applicable to multiple branches, there will be additional steps between 3 and 4. So if let’s say we have a 5.2.x, 5.3.x, and a master branch the process will look like this:

1.	If the bug is in 5.2.x, then switch the branch your branching from to `5.2.x`. For code example purposes let's say the new branch is called `fixing-bug-52x`.
2.	Commit your changes to your `fixing-bug-52x` branch.
3.	Push and PR to the `5.2.x` branch.
4.	Switch to the `5.3.x` branch.
5.  Create a new branch.  For code example purposes let's say the new branch is called `fixing-bug-53x`.
6.  Cherry pick your commit from the `fixing-bug-52x` branch: `git cherry-pick fixing-bug-52x`
7.  Push to your `fixing-bug-53x` branch and PR to the `5.3.x` branch.
8.	Repeat steps 4-7 for all other applicable branches including `master`.

# New feature development
In order to contribute code to a new feature, you need to follow these guidelines.

1. Work on implementation in your fork/branch.
2. Follow a test-driven development process (TDD) to ensure full code coverage.
3. Document all newly added public methods, inputs, outputs and properties.
4. Update the specification of the component or feature, or create one for a new component, directive or grid feature. See [Specifications](#specifications).
5. Make sure all static code analysis and tests pass before opening a pull request.
6. Test the component with screen reader and browser tools for accessibility compliance.
7. Reference the issue you've been working on in your commit message and pull request title/description.
8. Don't forget to make the necessary status updates, as described in the workflow section.

# Specifications
Each component, directive, service and grid feature has a specification next to its code. The specification is the behavioral contract: it contains the overview and user stories, the functionality, the public API, the keyboard navigation and accessibility, and the assumptions and limitations. Reviewers, consumers and future contributors read it to learn the intended behavior.

**File name and location**
- `specification.md` when the folder holds one component or feature, for example `projects/igniteui-angular/slider/specification.md` or `projects/igniteui-angular/grids/core/src/moving/specification.md`.
- `<feature>.specification.md` when the folder holds several features, or the feature has no folder of its own, for example `projects/igniteui-angular/grids/core/src/column-actions/column-pinning.specification.md`.
- The file name is always `specification`, never `spec`, so that it is not confused with the `*.spec.ts` test files.
- The specification of a file is in the nearest folder, up to `projects/igniteui-angular/`, that has one.

**Rules**
- **A new component, directive or grid feature ships with a specification.** Copy [`SPECIFICATION_TEMPLATE.md`](SPECIFICATION_TEMPLATE.md) and add it in the same pull request as the code. Drafting the public API, the keyboard navigation and the accessibility before the implementation helps decide them early; before the pull request is merged, make the specification match the code.
- **A change to public API or behavior updates the specification in the same pull request.** A property, input, output, method, template or theming member that is added, renamed, deprecated or removed belongs in the API section. A new keyboard interaction, ARIA role or state, default value, constraint or limitation belongs in the matching section.
- **Document the public API only.** A specification describes the members that an entry point exports and that are not `private`, `protected`, `@hidden` or `@internal`, plus the template bindings that applications use, such as the output of a two-way binding. It describes the behavior that users and developers can observe, not how the code implements it: no internal classes, services or members, and no internal timing or data structures. Internal (`@hidden`) components and directives have no specification.
- **Record the change.** Add a row to the `## Revision history` table with the next revision number (the last row's number plus one; not the package version), the date and a short note. There is no author column: git records who changed what.
- **Web component wrappers link to the web component specification.** For a component that wraps a web component (such as `igx-chat` or `igx-grid-lite`), the behavior is specified in the web component repository. The Angular specification links to it and describes only the wrapper: its inputs, outputs, templates and forms integration.
- **Keep the table of contents current.** You maintain it by hand. Every `##` and `###` heading needs an entry with an anchor that resolves.
- Specifications have no test scenario, ownership, approval or sign-off sections. Keep design hand-off links, such as Figma files, under `### End-user experience`.

**CI check**

The `Specifications` workflow runs `scripts/check-specifications.mjs` on every pull request.

It fails, like the lint check, when:
- a specification is missing a required section, has a test scenario or ownership section, has no revision history row, or has a broken table of contents;
- a specification changed without a new revision history row;
- an entry point or directive folder has no specification file (`specification.md` or `<feature>.specification.md`).

It adds a warning to the pull request (in the changed files and the job summary) when a component, directive, service, pipe, template, public barrel (`index.ts`, `public_api.ts`) or i18n resource changed, but its specification did not. The check can't tell whether such a change affects public API or behavior, so the warning does not block the merge. The author and the reviewers decide: if the change affects public API or behavior, update the specification; if it does not (a refactor, an internal fix), tick the N/A option of the specification item in the pull request template.

Run it locally before you push, with the branch you target as the base:

    node scripts/check-specifications.mjs --base origin/master

# Breaking changes and migrations
If the bug fix or new feature development requires changes to released public API or behavior in a way that'll no longer be compatible with an existing user code base:

1. Describe in the appropriate section in the [CHANGELOG.md](https://github.com/IgniteUI/igniteui-angular/blob/master/CHANGELOG.md)
2. Add a `BREAKING CHANGE:` section to the commit message body or footer. See https://www.conventionalcommits.org
3. Check if the change can be migrated by `ng update` schematics and add to the project migrations. See [Update Migrations wiki](https://github.com/IgniteUI/igniteui-angular/wiki/Update-Migrations) for available functionality and instructions.

## Deprecating selectors
When deprecating selectors the following code should be placed inside `OnInit` method of the class the selector belongs to:
`
import { isDevMode } from '@angular/core';
...
if (isDevMode()) {
    console.log('your deprecation message');
}
`
Write migrations.

## Deprecating members
When a property or method is deprecated a few steps have to be done:
1. Add the `@deprecated` tag after the member description (since it's a block tag), followed by the version in which the member has been deprecated and what can be used instead. Example:
    ```ts
    /**
     * Enables selecting multiple buttons.
     *
     * @deprecated in version 16.1.0. Use the `selectionMode` property instead.
     */
    @Input()
    public get multiSelection() { /* ... */ }
    public set multiSelection(value: boolean) { /* ... */ }

    /**
     * The data record that populates the row
     *
     * @deprecated in version 12.1.0. Use the `data` property instead.
     */
    public getRowData(): any {
        return this.data;
    }
    ```
    Note: Use full specific version followed by full stop and if possible keep the alternative use short and in the same line.
2. Ensure that the deprecated member is no longer used in Ignite UI for Angular codebase, samples and documentation snippets.
3. Write migrations.

# Testing a PR
In order to test a pull request that is awaiting test, perform the following actions.

1. Checkout the master branch locally. *Depending on the PR target this can also be a version branch.*
2. Verify that the issue describes correctly the current behavior of the feature/control.
3. If you reproduce the issue, checkout the pull request locally.

  Replace the `<PULL_ID>` with the respective pull number in the following:
  ```bash
  git fetch igniteui-angular +refs/pull/<PULL_ID>/merge
  git checkout -qf FETCH_HEAD
  ```
  > Note that the above assumes the remote for this repo is "igniteui-angular" but "https://github.com/IgniteUI/igniteui-angular.git" can be used as well. This uses a detached and temporary ref to quickly get PR merged state the same as the CI builds so there's no branch to dispose of after switching away. If you do want to make some changes, consider creating a branch from the pull request one or check out the [Checking out pull requests locally](https://help.github.com/articles/checking-out-pull-requests-locally/) article.
4. Verify that the expected behavior is observed with the changes in the pull request.
5. Return the pull request in a not fixed state if you're still reproducing the issue.
6. Don't forget to make the necessary status updates, as described in the workflow section.

# Running the Dev Demos
The developer demos for testing purposes are runnable:

```bash
npm i
npm start
```

If you cannot find a suitable demo for a component, when trying to test and reproduce an issue or scenario, then add a new demo for the scenario.


