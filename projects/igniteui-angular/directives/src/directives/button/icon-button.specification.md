# Icon button specification

- [Icon button specification](#icon-button-specification)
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
    - [Types](#types)
    - [Theming](#theming)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Moved from the wiki (Icon-Button-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igxIconButton` directive turns an element, usually a native `button`, into a button that shows an icon. It extends `IgxButtonBaseDirective`, the base it shares with [`igxButton`](button.specification.md), which provides the disabled state, the focused state, the `buttonClick` output and the `button` role.

```html
<button type="button" igxIconButton="outlined">
    <igx-icon>home</igx-icon>
</button>
```

### Objectives

- Use an icon as a fully functional button.
- Offer the `flat`, `outlined` and `contained` types, styled by the current theme.

### Acceptance criteria

1. The icon button supports the `flat`, `outlined` and `contained` types; `contained` is the default.
2. The icon button supports a disabled state.
3. The icon button supports the small, medium and large sizes through the `--ig-size` CSS custom property.
4. The icon button can be used with the keyboard and with a pointer device.

## User stories

### End-user stories

- As an end user, I want to click an icon button to perform an action.
- As an end user, I want to click an icon button that navigates to a URL.
- As an end user, I want distinct visual states (disabled, focused, hovered), so that I know whether and how I can interact with the button.
- As an end user, I want to use the icon button with the keyboard and with a pointer device.

### Developer stories

- As a developer, I want to create an icon button with the `igxIconButton` directive.
- As a developer, I want to set the type, so that I control the visual style of the button.
- As a developer, I want to disable the icon button.
- As a developer, I want to customize the size and appearance of the icon button.

## Functionality

### End-user experience

The icon button comes in three types, `flat`, `outlined` and `contained` (default), and three sizes, small, medium (default) and large. It is styled by the current theme. A disabled icon button uses the disabled colors of the theme and does not react to the pointer (`pointer-events: none`). The focused state appears when the button gets focus from the keyboard and disappears on `pointerdown` or when the focus leaves the button. The CSS transitions are enabled only after the first render.

### Developer experience

```html
<button type="button" igxIconButton="flat" [disabled]="!canEdit" (buttonClick)="edit()" aria-label="Edit">
    <igx-icon>edit</igx-icon>
</button>
<a igxIconButton href="/home" aria-label="Home">
    <igx-icon>home</igx-icon>
</a>
```

An empty, `null` or `undefined` type falls back to `contained`. Set the size with the `--ig-size` CSS custom property, for example `--ig-size: var(--ig-size-small)`. The host element gets the `igx-icon-button` class, a type modifier class (`igx-icon-button--flat`, `igx-icon-button--outlined`, `igx-icon-button--contained`), `igx-button--disabled` while disabled, `igx-button--focused` while focused, and `igx-icon-button--ready` after the first render.

The directive can be imported as the standalone `IgxIconButtonDirective` or through `IgxButtonModule`.

### Localization

None. The icon button renders no text of its own.

### Keyboard navigation

The directive does not handle keys. A native `button` or `a` keeps its native behavior.

| Keys | Description |
|---|---|
| `Tab` / `Shift + Tab` | Moves the focus to or from the icon button, when the host element is focusable. A keyboard event on the button shows its focused state. |
| `Enter` / `Space` | Activate a native `button`; `Enter` also follows an `a` with `href`. The resulting `click` emits `buttonClick`. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxIconButton` (`type`) | `IgxIconButtonType` | `'contained'` | The type of the icon button. Write-only. |
| `disabled` | `boolean` | `false` | Whether the icon button is disabled. Sets the `disabled` attribute and the `igx-button--disabled` class. |
| `focusVisible` | `boolean` | `false` | Whether the icon button shows its focused state while the focus is on another element, for example a list that marks the button as its active entry with `aria-activedescendant`. The button also shows the focused state when it has keyboard focus, whatever the value. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `buttonClick` | `EventEmitter<MouseEvent>` | Emitted when the icon button is clicked. |

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `nativeElement` | `HTMLElement` | The host element. Read-only. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxIconButton]` | Any element, usually `button` or `a` | The icon button directive. Project an `igx-icon` as its content. |
| `IgxFocusRingDirective` | Host directive | Internal host directive that tracks keyboard focus for the focused state. |

### Types

| Name | Description |
|---|---|
| `IgxIconButtonType` | `'flat' \| 'contained' \| 'outlined'`. |

### Theming

The `icon-button-theme()` Sass function styles all icon button types. For a single type use `flat-icon-button-theme()`, `contained-icon-button-theme()` or `outlined-icon-button-theme()`.

## Accessibility

### ARIA support

- The host element gets `role="button"`. A `role` set in the template overrides it.
- `disabled` sets the `disabled` attribute on the host, which disables a native `button`. The directive does not set `aria-disabled`; on other elements set it in the template where needed.
- The icon has no accessible name of its own. Give the button an `aria-label`.

### RTL support

The icon button has no direction-specific behavior.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No keyboard activation on non-native hosts | On a `span` or `div`, `Enter` and `Space` do not fire `click`; the directive adds no key handlers. Prefer a native `button` or `a`. |
| No selected state | Unlike `igxButton`, the icon button has no `selected` input or `buttonSelected` output. |

## References

- [Button specification](button.specification.md)
- [Icon button documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/icon-button)
- [WAI-ARIA button role](https://www.w3.org/TR/wai-aria-1.2/#button)
