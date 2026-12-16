# Icon specification

- [Icon specification](#icon-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Icon-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igx-icon` component shows an icon from a ligature-based icon font (such as Material Icons), a class-based icon font, or an SVG icon registered in `IgxIconService`. It lets developers use different icon sets interchangeably through a `family` and a `name`. Registering families, SVG icons and icon references is done with `IgxIconService`, which is described in its own specification.

### Objectives

- Show an icon from any registered icon family by its name.
- Support ligature fonts, class-based fonts and SVG icons.
- Show an active or an inactive (dimmed) state.

### Acceptance criteria

1. The developer can set the icon family.
2. The developer can set the icon name; for example `name="home"` in the `material` family shows a house.
3. The developer can switch the icon between active and inactive.
4. An SVG icon that is loaded after the component is created is shown when it finishes loading.

## User stories

### End-user stories

1. As an end user, I want icons to show a recognizable image or state.

### Developer stories

1. As a developer, I want to show icons from different icon families, so that I can use the icon sets my application needs.
2. As a developer, I want to show my own SVG icons the same way as font icons.
3. As a developer, I want to mark an icon as inactive.
4. As a developer, I want to read the resolved family, name and SVG of an icon.

## Functionality

### End-user experience

The icon is rendered inline, `1em` wide and high, in the theme color. An inactive icon uses the theme disabled color with reduced opacity. The icon size follows the theme `size` and the component size (`--ig-size`).

### Developer experience

```html
<!-- Material ligature icon (default family) -->
<igx-icon name="home"></igx-icon>

<!-- Ligature as content (backward compatibility) -->
<igx-icon>settings</igx-icon>

<!-- SVG icon registered with IgxIconService -->
<igx-icon family="svg-flags" name="aruba"></igx-icon>

<!-- Inactive -->
<igx-icon name="home" [active]="false"></igx-icon>
```

The component resolves `name` and `family` through `IgxIconService.getIconRef()`. A registered icon reference can redirect the pair to another family and name, and a family prefix is added to the name. The host gets the family class name (for example `material-icons`), and, for class-based (`font`) families, the icon name as a class. The rendered content depends on the family type:

- `liga`: the name is rendered as text.
- `svg`: the cached SVG is rendered; the icon updates when the service emits `iconLoaded` for its name and family.
- `font`: nothing is rendered; the classes draw the glyph.
- When `name` is not set, the projected content is rendered.

### Localization

None. The icon has no resource strings.

### Keyboard navigation

None. The icon is not focusable.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `family` | `string` | `IgxIconService.defaultFamily.name` (`'material'`) | The icon family. |
| `name` | `string` | `undefined` | The icon name in the family. |
| `active` | `boolean` | `true` | Whether the icon is active. When `false`, the host gets `igx-icon--inactive`. |
| `ariaHidden` | `boolean` | `true` | The `aria-hidden` attribute of the host. |

### Outputs

None.

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `getFamily` | `string` | The resolved family. Read-only. |
| `getName` | `string` | The resolved name, with the family prefix. Read-only. |
| `getActive` | `boolean` | The value of `active`. Read-only. |
| `getInactive` | `boolean` | The opposite of `active`. Read-only. |
| `getSvg` | `SafeHtml` | The cached SVG of the icon, or `null` when it is not an SVG icon or not loaded yet. Read-only. |
| `el` | `ElementRef` | The host element. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| Default content | Content projection | The ligature text; used only when `name` is not set. |

`IgxIconModule` is kept for backward compatibility.

### Theming

The icon is styled with `icon-theme()` and applied with the `tokens()` mixin. The theme sets the `color`, the `size` and the `disabled-color`. The `--ig-icon-size` CSS variable sets the size of an SVG icon.

## Accessibility

### ARIA support

- The host has `aria-hidden="true"` by default, so screen readers skip decorative icons. Set `ariaHidden` to `false` and provide an accessible name for an icon that conveys meaning.

### RTL support

The icon inherits the direction of its parent (`direction: inherit`). The component does not mirror icons.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Icon fonts are not bundled | The application must load the icon font, for example Material Icons, for font families. |
| SVG icons must be registered | SVG icons are shown only after they are added with `IgxIconService`. |

## References

- [Icon documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/icon)
- [Icon service documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/icon-service)
- [Material icons](https://fonts.google.com/icons)
