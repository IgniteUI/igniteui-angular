# Button specification

- [Button specification](#button-specification)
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
| 1 | 2026-12-03 | Moved from the wiki (Button-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igxButton` directive turns an element, such as a `button`, `a`, `span` or `div`, into a styled, fully functional button. It extends `IgxButtonBaseDirective`, the shared base of `igxButton` and [`igxIconButton`](icon-button.specification.md), which provides the disabled state, the focused state, the `buttonClick` output and the `button` role.

```html
<button type="button" igxButton="outlined">Click me</button>
```

### Objectives

- Give any element the look and behavior of a button with a single attribute.
- Offer the `flat`, `contained`, `outlined` and `fab` button types, styled by the current theme.
- Support the selected state that `igx-buttongroup` uses.

### Acceptance criteria

1. The button renders the `flat`, `contained`, `outlined` or `fab` type; `flat` is the default.
2. The button can be disabled.
3. The button shows a focused state when it has keyboard focus, or when `focusVisible` is set.
4. The button emits `buttonClick` and `buttonSelected` when it is clicked.
5. The button supports a selected state for use in a button group.

## User stories

### End-user stories

- As an end user, I want to click a button to perform an action.
- As an end user, I want the button to show its disabled, focused and selected states, so that I know whether and how I can interact with it.

### Developer stories

- As a developer, I want to turn a native `button`, an anchor or another element into a button, so that it matches the theme of the application.
- As a developer, I want to choose the button type, so that I can express the importance of the action.
- As a developer, I want to disable the button, so that the user cannot trigger an action that is not available.
- As a developer, I want to show the focused state of a button while the focus is on another element, so that a composite widget can mark the button as its active entry.

## Functionality

### End-user experience

The button types:

- `flat` - the default type; transparent background and text in the theme color.
- `contained` - a filled background in the theme color and a subtle shadow.
- `outlined` - like `flat`, with a thin outline around the button.
- `fab` - a floating action button; a filled, rounded button.

A disabled button uses the disabled colors of the theme and does not react to the pointer (`pointer-events: none`). The focused state appears when the button gets focus from the keyboard and disappears on `pointerdown` or when the focus leaves the button. The CSS transitions are enabled only after the first render, so the button does not animate its resting styles when it appears.

### Developer experience

```html
<button type="button" igxButton>Flat</button>
<button type="button" igxButton="contained" [disabled]="isDisabled" (buttonClick)="save()">Save</button>
<a igxButton="outlined" href="/details">Details</a>
<span igxButton="fab" role="button" tabindex="0" aria-label="Add">
    <igx-icon>add</igx-icon>
</span>
```

An empty, `null` or `undefined` type falls back to `flat`. The size follows the `--ig-size` CSS custom property (`--ig-size-small`, `--ig-size-medium` or `--ig-size-large`). The host element gets the `igx-button` class, a type modifier class (`igx-button--flat`, `igx-button--contained`, `igx-button--outlined`, `igx-button--fab`), `igx-button--disabled` while disabled, `igx-button--focused` while focused, and `igx-button--ready` after the first render.

The directive can be imported as the standalone `IgxButtonDirective` or through `IgxButtonModule`, which also exports `IgxIconButtonDirective`.

### Localization

None. The button renders no text of its own.

### Keyboard navigation

The directive does not handle keys. A native `button` or `a` keeps its native behavior.

| Keys | Description |
|---|---|
| `Tab` / `Shift + Tab` | Moves the focus to or from the button, when the host element is focusable. A keyboard event on the button shows its focused state. |
| `Enter` / `Space` | Activate a native `button`; `Enter` also follows an `a` with `href`. The resulting `click` emits `buttonClick` and `buttonSelected`. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxButton` (`type`) | `IgxButtonType` | `'flat'` | The type of the button. Write-only. |
| `disabled` | `boolean` | `false` | Whether the button is disabled. Sets the `disabled` attribute and the `igx-button--disabled` class. |
| `focusVisible` | `boolean` | `false` | Whether the button shows its focused state while the focus is on another element, for example a list that marks the button as its active entry with `aria-activedescendant`. The button also shows the focused state when it has keyboard focus, whatever the value. |
| `selected` | `boolean` | `false` | Whether the button is selected. Rendered as the `data-selected` attribute (`"true"` or `"false"`). Mainly used by `igx-buttongroup`, which watches the attribute to update its selection; it has no visual effect when set on its own. |
| `igxLabel` (`label`) | `string \| null \| undefined` | | Sets the `aria-label` attribute. While it has a value, it replaces any other `aria-label`; clearing it removes only the value it set. Write-only. **Deprecated** since 22.3.2; use the native `aria-label` attribute. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `buttonClick` | `EventEmitter<MouseEvent>` | Emitted when the button is clicked. |
| `buttonSelected` | `EventEmitter<IButtonEventArgs>` | Emitted when the button is clicked, with `{ button }` as the argument. It is not emitted on initialization. |

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `nativeElement` | `HTMLElement` | The host element. Read-only. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxButton]` | Any element | The button directive. |
| `IgxFocusRingDirective` | Host directive | Internal host directive that tracks keyboard focus for the focused state. |

### Types

| Name | Description |
|---|---|
| `IgxButtonType` | `'flat' \| 'contained' \| 'outlined' \| 'fab'`. |
| `IButtonEventArgs` | `{ button: IgxButtonDirective; owner?: any }`. |

### Theming

The `button-theme()` Sass function styles all button types. For a single type use `flat-button-theme()`, `contained-button-theme()`, `outlined-button-theme()` or `fab-button-theme()`. A theme computes the hover, focus, active and disabled states from a few key colors, for example:

```scss
$custom-contained-button: contained-button-theme($background: #09f);
```

## Accessibility

### ARIA support

- The host element gets `role="button"`. A `role` set in the template overrides it, for example `role="menuitem"`.
- `disabled` sets the `disabled` attribute on the host, which disables a native `button`. On other elements, set `aria-disabled` and `tabindex` in the template where needed.
- The deprecated `igxLabel` sets `aria-label`. Use the native `aria-label` attribute instead; the directive does not remove an `aria-label` it did not set.
- On elements other than `button` and `a`, add `tabindex="0"` so the button is reachable by keyboard.

### RTL support

The button has no direction-specific behavior; its content follows the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No keyboard activation on non-native hosts | On a `span` or `div`, `Enter` and `Space` do not fire `click`; the directive adds no key handlers. Prefer a native `button` or `a`. |
| `selected` has no effect on its own | It renders `data-selected`, which `igx-buttongroup` reads; the button has no selected styles of its own. |
| `buttonSelected` fires on every click | It does not track the selected state and fires whether the click selects or deselects the button. `igx-buttongroup` handles selection through `buttonClick`. |
| Disabled non-native elements still receive `click` from code | The disabled styles set `pointer-events: none`, but the `disabled` attribute has no effect on elements other than form controls. |

## References

- [Icon button specification](icon-button.specification.md)
- [Button README](README.md)
- [Button documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/button)
