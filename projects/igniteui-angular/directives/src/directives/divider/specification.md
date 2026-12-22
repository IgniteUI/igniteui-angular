# Divider specification

- [Divider specification](#divider-specification)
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

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0) |

## Overview

`igx-divider` (`IgxDividerComponent`) is a thin line that separates and groups content in lists and layouts. It can be solid or dashed, horizontal or vertical, and inset from one or both ends.

The component is standalone, uses `ViewEncapsulation.None` with its own stylesheet, and is exported from `igniteui-angular/directives`. `IgxDividerModule` exports it for backward compatibility. It replaced `IgxDividerDirective` in 22.1.0.

### Objectives

- Provide a simple separator for lists, menus, cards and layouts.
- Support solid and dashed lines, horizontal and vertical orientation, and insets.
- Expose the separator to assistive technologies.

### Acceptance criteria

1. The divider renders a solid horizontal line by default.
2. `type="dashed"` renders a dashed line.
3. `vertical` renders a vertical line.
4. `inset` insets the line from the start; with `middle` it insets the line from both ends.
5. The host has `role="separator"` by default and the role can be changed.
6. Each divider has a unique `id` by default.

## User stories

### End-user stories

- As an end user, I want related content separated by a line, so that I can see the groups at a glance.

### Developer stories

- As a developer, I want to add a horizontal or vertical separator with one element, so that I can group content.
- As a developer, I want to choose a solid or dashed line and inset it, so that it matches the design.
- As a developer, I want to change the role, so that a purely decorative divider is not announced.

## Functionality

### End-user experience

- A horizontal divider fills the width of its container and is 1px thick.
- A vertical divider is an inline flex element that is 1px wide and fills the height given by its container.
- A dashed divider shows repeating dashes instead of a solid line.
- An inset divider starts after the inset; a `middle` divider is inset from both ends and keeps a minimum length of 4px.

### Developer experience

```html
<igx-divider></igx-divider>
<igx-divider type="dashed"></igx-divider>
<igx-divider [vertical]="true"></igx-divider>
<igx-divider inset="16px"></igx-divider>
<igx-divider [middle]="true" inset="16px"></igx-divider>
```

The `inset` value is set to the `--inset` CSS custom property of the host, so any CSS length (`px`, `%`, `em`, `rem`) can be used.

### Localization

None. The divider renders no text.

### Keyboard navigation

None. The divider is not focusable.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-divider-<n>'` | The `id` attribute of the host. Generated with an incrementing number when not set. |
| `role` | `string` | `'separator'` | The `role` attribute of the host. |
| `type` | `IgxDividerType \| string` | `'solid'` | The line type: `'solid'` or `'dashed'`. |
| `middle` | `boolean` | `false` | Insets the line from both ends by `inset`. Accepts attribute values. |
| `vertical` | `boolean` | `false` | Lays the line out vertically. Accepts attribute values. |
| `inset` | `string` | `'0'` | The space between the line and its container edge, at the start, or at both ends with `middle`. |

### Outputs

None.

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `isSolid` | `boolean` | Read-only. `true` when `type` is `'solid'`. |
| `isDashed` | `boolean` | Read-only. `true` when `type` is `'dashed'`. |

`IgxDividerType` is a constant object (`SOLID: 'solid'`, `DASHED: 'dashed'`) and the union type of its values.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-divider` | Any element | The divider component. It has no content. |

### Theming

Use the `divider-theme()` Sass function with the `tokens()` mixin. It sets the line `color` and the `inset`.

The host has these classes:

- `igx-divider` - always, while `type` is set.
- `igx-divider--dashed` - when `type` is `'dashed'`.
- `igx-divider--vertical` - when `vertical` is `true`.
- `igx-divider--inset` - when `middle` is `true`.

The Indigo theme uses a shorter dash interval.

## Accessibility

### ARIA support

- The host has `role="separator"` by default. Set `role` to another value, for example `presentation`, for a decorative divider.
- The divider sets no `aria-orientation`, so a vertical divider is announced with the default horizontal orientation of the `separator` role.

### RTL support

The inset is applied with `inset-inline-start`, so in right-to-left documents a horizontal divider is inset from the right. A vertical divider is inset from the top.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Vertical size | A vertical divider has no height of its own; its container must give it one, for example through flex `stretch` alignment. |
| `middle` without `inset` | `middle` has a visible effect only when `inset` is set to a non-zero value. |
| No `aria-orientation` | Assistive technologies do not get the vertical orientation. |

## References

- [Divider topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/divider)
- [README](README.md)
