---
applyTo: "projects/igniteui-angular/**"
---

# Specifications

Each component, directive, service and grid feature has a specification next to its code: `specification.md`, or `<feature>.specification.md` when a folder holds several features or a feature has no folder of its own. It is the behavioral contract: public API, keyboard navigation, ARIA, and documented behavior and limitations. The specification of a file is in the nearest folder, up to `projects/igniteui-angular/`, that has one. See the "Specifications" section of `AGENTS.md`.

## Writing code

- Read the specification before you change the code. Keep the behavior it describes, unless the change is meant to change it.
- Update the specification in the same change when public API is added, changed, deprecated or removed, or when keyboard navigation, ARIA, default values or documented behavior change. Add a row to its `## Revision history` table.
- A new component, directive or grid feature needs a new specification, copied from `.github/SPECIFICATION_TEMPLATE.md`. Internal (`@hidden`) components and directives have none.
- Document the public API only: members that an entry point exports and that are not `private`, `protected`, `@hidden` or `@internal`, plus the template bindings that applications use, such as the output of a two-way binding. Describe observable behavior, not how the code implements it.
- Wrappers of web components (`chat`, `grids/lite`, and the form-control directive for `igc-rating` and `igc-color-picker`) are specified in the web component repository (`IgniteUI/igniteui-webcomponents`, `IgniteUI/igniteui-grid-lite`). Their Angular specification links to it and describes only what the wrapper adds: inputs, outputs, templates and forms integration. Change component behavior in the web component and its specification.

## Reviewing

- Report a pull request that changes public API or behavior but not the matching specification. Name the specification file and the members or behavior that are missing from it.
- Report a specification change that does not match the code: API that does not exist, wrong types or defaults, or behavior the code does not have.
- Report a specification change without a new revision history row, and a `##` or `###` heading that is missing from the table of contents.
- Report test scenario, ownership, approval or sign-off sections. Specifications do not have them.
- Report internal members, classes or services, and implementation details, in a specification.
- Report web component behavior copied into the specification of a wrapper. Only what the wrapper adds belongs there.
- Don't report a missing specification update for refactors, internal fixes, tests or styles that leave public API and behavior unchanged, even when the `Specifications` check warns about them.
