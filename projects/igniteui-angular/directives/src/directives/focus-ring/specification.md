# Focus ring specification

- [Focus ring specification](#focus-ring-specification)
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

`igxFocusRing` (`IgxFocusRingDirective`) tracks whether its host element was last reached with the keyboard, so that a component can show a focus ring for keyboard users only. It exposes the state as a read-only signal.

The directive is internal (`@hidden @internal`). It is exported from `igniteui-angular/directives` and used as a host directive by `IgxButtonBaseDirective`. It is not intended for application code.

### Objectives

- Let library components tell keyboard focus from pointer focus.
- Expose the state as a signal that host bindings can read.

### Acceptance criteria

1. `hasKeyboardFocus()` is `false` initially.
2. `hasKeyboardFocus()` becomes `true` when a key is released on the host.
3. `hasKeyboardFocus()` becomes `false` on `pointerdown` and on `focusout` of the host.

## User stories

### End-user stories

- As a keyboard user, I want to see which control has focus, so that I know where I am on the page.
- As a pointer user, I do not want a focus ring after I click a control, so that the interface stays clean.

### Developer stories

- As a library developer, I want to know whether a component was focused with the keyboard, so that I can apply its focused styles only then.

## Functionality

### End-user experience

A component that uses the directive shows its focused styles after the user tabs to it or presses a key on it, and hides them when the user presses a pointer on it or focus leaves it.

### Developer experience

Use the directive as a host directive and read the signal in a host binding:

```typescript
@Directive({
    host: { '[class.igx-button--focused]': '_hasKeyboardFocus()' },
    hostDirectives: [IgxFocusRingDirective]
})
export abstract class IgxButtonBaseDirective {
    protected readonly _hasKeyboardFocus = inject(IgxFocusRingDirective).hasKeyboardFocus;
}
```

The state changes on these host events:

| Event | `hasKeyboardFocus()` |
|---|---|
| `keyup` | `true` |
| `pointerdown` | `false` |
| `focusout` | `false` |

### Localization

None.

### Keyboard navigation

The directive does not change keyboard navigation. Any `keyup` on the host, including the `keyup` of the `Tab` key that moved focus to it, sets the keyboard focus state.

## API

### Inputs

None.

### Outputs

None.

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `hasKeyboardFocus` | `Signal<boolean>` | Read-only. `true` when the host was last reached or used with the keyboard. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxFocusRing]` | Any focusable element, usually as a host directive | Tracks keyboard focus of the host. |

### Theming

None. The directive sets no classes or styles; the component that uses it applies its own focused class.

## Accessibility

### ARIA support

None. The directive sets no ARIA attributes. It supports WCAG focus visibility by letting components show a focus ring for keyboard users.

### RTL support

None. The directive has no direction-specific behavior.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Internal API | The directive is `@hidden @internal` and may change without notice. |
| Event-based heuristic | Any `keyup` on the host sets the state, also when the host was focused with a pointer and a key was pressed later. Focus moved to the host programmatically does not set it. |
| Host events only | `focusout` bubbles, so focus leaving a descendant of the host also clears the state. |

## References

- [`IgxButtonBaseDirective`](../button/button-base.ts), the directive that uses it as a host directive
