# Focus specification

- [Focus specification](#focus-specification)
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
    - [Integration scenarios](#integration-scenarios)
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
| 1 | 2026-12-03 | Moved from the wiki (igxFocusDirective-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igxFocus` directive moves the focus to the element it is applied on, when the element appears in the DOM or when its input becomes `true`.

```html
<input type="text" [igxFocus]="true" />
```

### Objectives

- Focus an element as soon as it is rendered.
- Focus an element on demand through the directive API.
- Focus the editable element of Ignite UI editors, such as the native input of `igx-checkbox`.

### Acceptance criteria

1. The host element is focused after it is rendered when `igxFocus` is `true` or set without a value.
2. The host element is not focused when `igxFocus` is `false`.
3. Setting `igxFocus` to `true` later focuses the element again.
4. `trigger()` focuses the element while the focus state is `true`.
5. On a component that provides an edit element, the edit element is focused.

## User stories

### End-user stories

- As an end user, I want the focus to move to the element I need to work with as soon as it appears, so that I can start typing without clicking it.

### Developer stories

- As a developer, I want to focus an element whenever it appears in the DOM.
- As a developer, I want to focus an element on demand from code.
- As a developer, I want `igxFocus` on an Ignite UI editor component to focus its input element.

## Functionality

### End-user experience

The element receives the focus in the next animation frame after the input is set. The page does not scroll to the element (`focus({ preventScroll: true })`).

### Developer experience

```html
<!-- Focus on render -->
<input type="text" igxFocus />

<!-- Focus conditionally -->
<igx-input-group>
    <input igxInput [igxFocus]="isEditing" />
</igx-input-group>

<!-- Focus on demand -->
<input #focusRef="igxFocus" [igxFocus]="false" />
<button type="button" (click)="focusRef.focused = true">Focus</button>
```

The element to focus is resolved in this order:

1. The `getEditElement()` result of the first `NG_VALUE_ACCESSOR` on the same element, when it has that method (for example `igx-combo` and `igx-date-picker`).
2. The edit element of an Ignite UI editor on the same element, such as the native input of `igx-checkbox`, `igx-radio` and `igx-switch`.
3. The host element.

The directive is exported as `igxFocus` and can be imported as the standalone `IgxFocusDirective` or through `IgxFocusModule`.

### Integration scenarios

The grid, tree grid and hierarchical grid cells use `igxFocus` to focus the cell editor when the cell enters edit mode.

### Localization

None.

### Keyboard navigation

None. The directive moves the focus; it does not handle keys.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxFocus` (`focused`) | `boolean` | `true` | Whether the element should be focused. Setting it to `true` focuses the element in the next animation frame. An empty attribute is `true`. |

### Outputs

None.

### Methods

| Signature | Description |
|---|---|
| `trigger(): void` | Focuses the element in the next animation frame when `focused` is `true`. |

### Properties

| Name | Type | Description |
|---|---|---|
| `focused` | `boolean` | The focus state of the directive (the value of `igxFocus`). It does not report whether the element has the focus. Setting it calls `trigger()`. |
| `nativeElement` | `HTMLElement` | The element the directive focuses: the edit element of the host component, or the host element. Read-only. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxFocus]` | Any focusable element or Ignite UI editor | The focus directive. Template reference: `#ref="igxFocus"`. |

### Theming

None.

## Accessibility

### ARIA support

None. The directive adds no roles or attributes. Moving the focus without a user action can disorient screen reader users; use it where the user expects the focus to move, such as opening an editor or a dialog.

### RTL support

None.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Focusable host | The resolved element must be focusable: a form control, a link, or an element with a `tabindex`. |
| `focused` is the requested state | It does not change when the element loses the focus, and setting it to the same value again focuses the element again. |
| Asynchronous focus | The focus is moved in the next animation frame, so the element is not focused yet when the setter or `trigger()` returns. |

## References

- [Text selection specification](../text-selection/specification.md)
