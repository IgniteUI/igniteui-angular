# {Component or feature name} specification

<!--
  Copy this file next to the code it describes:
  - `specification.md` when the folder holds one component or feature, for example
    `projects/igniteui-angular/slider/specification.md` or
    `projects/igniteui-angular/grids/core/src/moving/specification.md`.
  - `<feature>.specification.md` when the folder holds several features, or the
    feature has no folder of its own, for example
    `projects/igniteui-angular/grids/core/src/column-actions/column-pinning.specification.md`.
  Never use the `spec` name: `*.spec.ts` files are tests.

  Keep every `##` section, even when its content is "None". Leave out the `###`
  subsections that do not apply, and add your own where they help. Update the
  table of contents by hand: every `##` and `###` heading needs an entry, and
  every entry must link to a heading. `scripts/check-specifications.mjs`
  validates this. Remove these comments.
-->

- [{Component or feature name} specification](#component-or-feature-name-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Objectives](#objectives)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
    - [Developer experience](#developer-experience)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Templates and directives](#templates-and-directives)
    - [Theming](#theming)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

<!-- Add a row for every change. The version is the specification's own revision number, starting at 1. There is no author column: git records who changed what. -->

| Version | Date | Notes |
|---|---|---|
| 1 | YYYY-MM-DD | Initial specification |

## Overview

<!-- What the component or feature is and what problem it solves, in a few sentences. -->

### Objectives

### Acceptance criteria

<!-- A numbered list of what must be true for the component or feature to be complete. -->

## User stories

### End-user stories

<!-- "As an end user, I want to ..., so that ..." -->

### Developer stories

<!-- "As a developer, I want to ..., so that ..." -->

## Functionality

### End-user experience

<!-- How it looks and behaves. Keep design hand-off links, such as Figma files, here. -->

### Developer experience

<!-- How a developer uses it, with short code examples. -->

```html
<igx-component [input]="value" (output)="handler($event)"></igx-component>
```

### Localization

<!-- The resource strings it uses and how RTL and culture-specific formatting affect it. -->

### Keyboard navigation

| Keys | Description |
|---|---|
| `Tab` | |

## API

<!-- Describe the public API as it is in the code: members that an entry point exports and that are not private, protected, @hidden or @internal, plus the template bindings that applications use, such as the output of a two-way binding. Leave out internal classes, services and members. Mark deprecated members with the version and the replacement. -->

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|

### Outputs

| Name | Type | Description |
|---|---|---|

### Methods

| Signature | Description |
|---|---|

### Properties

| Name | Type | Description |
|---|---|---|

### Templates and directives

| Name | Context | Description |
|---|---|---|

### Theming

<!-- The Sass theme function, the CSS custom properties, and the parts a developer can style. -->

## Accessibility

### ARIA support

<!-- The roles, states and properties it renders, and when they change. -->

### RTL support

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|

## References

<!-- Links to the product documentation, related specifications and design files. -->
