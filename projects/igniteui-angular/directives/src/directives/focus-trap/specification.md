# Focus trap specification

- [Focus trap specification](#focus-trap-specification)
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

`igxFocusTrap` (`IgxFocusTrapDirective`) keeps the `Tab` key focus inside its host element. When the user tabs past the last focusable element, focus moves to the first one, and `Shift` + `Tab` from the first one moves focus to the last one. When the host has no focusable elements, focus stays on the host.

The directive is standalone and is exported from `igniteui-angular/directives`. `IgxFocusTrapModule` exports it for backward compatibility. The dialog uses it to trap focus while it is open.

### Objectives

- Keep keyboard focus inside modal content, such as dialogs and pop-ups.
- Move focus only between elements that are in the sequential tab order.
- Let developers turn the trap on and off at runtime.

### Acceptance criteria

1. `Tab` moves focus to the next focusable element inside the host, in DOM order, and wraps from the last to the first.
2. `Shift` + `Tab` moves focus to the previous focusable element, and wraps from the first to the last.
3. When the host has no focusable elements, `Tab` and `Shift` + `Tab` focus the host.
4. Only elements in the sequential tab order are focused (see Developer experience).
5. Focus moves relative to the focused element, also when that element is not in the tab order.
6. The trap works for hosts and focused elements in shadow roots.
7. When `igxFocusTrap` is `false`, `Tab` keeps its default behavior.

## User stories

### End-user stories

- As a keyboard user, I want focus to stay inside an open dialog, so that I do not tab to content behind it.
- As a keyboard user, I want focus to wrap around, so that I can reach every control of the dialog with `Tab` or `Shift` + `Tab`.

### Developer stories

- As a developer, I want to trap focus inside an element with one attribute, so that I can build accessible modal content.
- As a developer, I want to turn the trap off at runtime, so that focus can leave the element when it is no longer modal.

## Functionality

### End-user experience

While the trap is on, `Tab` and `Shift` + `Tab` never move focus out of the host. `Alt` + `Tab` and `Alt` + `Shift` + `Tab` (`Option` + `Tab` on macOS, which Safari uses to move the focus to links) are trapped the same way. `Tab` combined with `Ctrl` or `Meta`, and the other keys, keep their default behavior.

### Developer experience

```html
<form [igxFocusTrap]="true" tabindex="0">
    <input type="text" name="uname">
    <input type="password" name="psw">
    <button>Sign in</button>
</form>
```

The directive handles `keydown` of the `Tab` key on the host through its own instance of the internal key-bindings service, so it does not share the bindings of a component on the same element (for example `<igx-calendar igxFocusTrap>`). It finds the focusable elements inside the host, focuses the next one (or the previous one with `Shift`) after the focused element in DOM order, wrapping at the ends, and prevents the default action. A held `Tab` keeps moving the focus. A key press during an IME composition is ignored. The focused element is the active element of the host's root node (document or shadow root); when that is a shadow host, focus moves relative to the shadow host.

An element is focusable when it is in the sequential tab order:

- Candidates are `a[href]`, `button`, `input` (except `type="hidden"`), `select`, `textarea`, the first `summary` of a `details` element, `[contenteditable]` and `[tabindex]` elements.
- An element with a `tabindex` attribute is in the tab order only when its `tabIndex` is not negative.
- A `contenteditable` element without `tabindex` is in the tab order only when it is an editing host: it is editable and its parent is not.
- Disabled elements (`:disabled` or `[disabled]`, including the controls of a disabled `fieldset`) are skipped.
- Elements inside an `[inert]` or `aria-hidden="true"` container are skipped.
- Of a group of native radio buttons with the same `name` (and form), only the checked radio is focusable, or the first enabled one when none is checked.
- Elements that are not rendered or not visible (`display: none`, `visibility: hidden`, the `hidden` attribute, the content of a collapsed `details`) are skipped, through `checkVisibility()`. When `checkVisibility()` is not supported, elements are treated as visible.

### Localization

None.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Tab` | Focuses the next focusable element inside the host; from the last one, focuses the first one. Focuses the host when it has no focusable elements. |
| `Shift` + `Tab` | Focuses the previous focusable element inside the host; from the first one, focuses the last one. Focuses the host when it has no focusable elements. |
| `Alt` + `Tab`, `Alt` + `Shift` + `Tab` | Same as `Tab` and `Shift` + `Tab`. |
| `Ctrl` + `Tab`, `Meta` + `Tab` (with or without `Shift`) | Not handled. The browser default runs. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxFocusTrap` | `boolean` | `true` | Whether the `Tab` key focus is trapped within the host. Accepts attribute values. Bound to the `focusTrap` property. |

### Outputs

None.

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `focusTrap` | `boolean` | The value of the `igxFocusTrap` input. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxFocusTrap]` | Any element | Traps the `Tab` key focus within the element. |

### Theming

None.

## Accessibility

### ARIA support

The directive sets no ARIA attributes. It supports the modal dialog pattern of the WAI-ARIA Authoring Practices, where focus must stay inside the dialog. Elements inside `aria-hidden="true"` and `inert` containers are never focused.

### RTL support

None. Focus order follows the DOM order in both directions.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Focus inside the host | The keydown handler is on the host, so the trap works only after focus is inside it. The directive does not move focus into the host. |
| Host focus fallback | For the host to receive focus when it has no focusable elements, it must be focusable, for example with `tabindex="0"`. |
| DOM order | Focus moves in DOM order; positive `tabindex` values do not change the order. |
| Light DOM only | Elements inside the shadow roots of descendant elements are not found by the query and are not part of the trap order. |
| Event handling | The default action of `Tab` is prevented while the trap is on, so other `Tab` handlers that rely on it do not run. |

## References

- [README](README.md)
- [Dialog specification](../../../../dialog/specification.md)
