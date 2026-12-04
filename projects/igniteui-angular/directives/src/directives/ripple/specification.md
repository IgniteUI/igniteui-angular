# Ripple specification

- [Ripple specification](#ripple-specification)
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
| 1 | 2026-12-03 | Moved from the wiki (Ripple-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igxRipple` directive shows a ripple animation on an element when the user presses the mouse button on it, as visual feedback for the action.

```html
<button type="button" igxButton="contained" igxRipple="#e41c77" igxRippleCentered>
    <igx-icon>edit</igx-icon>
</button>
```

### Objectives

- Indicate a user action with a ripple animation that starts on `mousedown`.
- Let the developer set the color, duration, origin and target of the ripple, and turn it off.

### Acceptance criteria

1. A `mousedown` on the host element starts a ripple animation.
2. The ripple can run on a child element selected by a CSS selector.
3. The ripple can start at the pointer position or be centered.
4. The duration and color of the ripple can be set.
5. The ripple can be disabled.

## User stories

### End-user stories

- As an end user, I want visual feedback when I press an element, so that I know my action was registered.

### Developer stories

- As a developer, I want to add a ripple effect to an element with a single attribute.
- As a developer, I want to set the color and duration of the ripple, so that it matches my design.
- As a developer, I want the ripple to run on a child element of the host, so that I can use it in a composite component.
- As a developer, I want to disable the ripple conditionally.

## Functionality

### End-user experience

On `mousedown`, the directive adds a `span` with the `igx-ripple__inner` class to the target element and adds the `igx-ripple` class to the target. The span is a circle whose diameter equals the larger of the target's width and height, positioned absolutely and centered on the pointer position. The target clips the ripple to its bounds. It animates with the Web Animations API from `opacity: 0.5; transform: scale(.3)` to `opacity: 0; transform: scale(2)` with an `ease-out` easing. When the animation ends, the span is removed; the `igx-ripple` class is removed after the last running ripple ends. Several quick presses run several ripples at the same time. The animation runs outside the Angular zone.

### Developer experience

```html
<!-- Default ripple -->
<button type="button" igxButton igxRipple>Click</button>

<!-- Custom color, duration and centered origin -->
<button type="button" igxButton igxRipple="rgba(255, 255, 255, .3)" [igxRippleDuration]="800" igxRippleCentered>Click</button>

<!-- Ripple on a child element -->
<div igxRipple igxRippleTarget=".card-header">
    <div class="card-header">Header</div>
    <div class="card-body">Body</div>
</div>

<!-- Disabled ripple -->
<button type="button" igxButton igxRipple [igxRippleDisabled]="isTouchDevice">Click</button>
```

The directive can be imported as the standalone `IgxRippleDirective` or through `IgxRippleModule`.

### Localization

None.

### Keyboard navigation

None. The ripple reacts only to `mousedown`.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxRipple` (`rippleColor`) | `string` | | The background color of the ripple, any CSS color value. Without a value, the color comes from the theme. |
| `igxRippleTarget` (`rippleTarget`) | `string` | `''` | A CSS selector for a descendant of the host element on which the ripple runs. When it is empty or matches no element, the ripple runs on the host element. |
| `igxRippleDuration` (`rippleDuration`) | `number` | `600` | The duration of the animation in milliseconds. |
| `igxRippleCentered` (`centered`) | `boolean` | `false` | Whether the ripple is placed at a fixed position (the top-left corner of the target) instead of the pointer position. Write-only. |
| `igxRippleDisabled` (`rippleDisabled`) | `boolean` | `false` | Whether the ripple is disabled. |

### Outputs

None.

### Methods

None.

### Properties

None beyond the inputs.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxRipple]` | Any element | The ripple directive. |

### Theming

The `ripple-theme()` Sass function sets the ripple color (`$color`). Its tokens are scoped to `[igxRipple]`, and the ripple host inherits `--ig-theme` and `--ig-theme-variant` from its parent. The `igxRipple` input overrides the theme color with an inline `background`. The ripple span sets `position: absolute` inline, so the host size does not change even when the ripple styles are not included.

## Accessibility

### ARIA support

None. The ripple is decorative and adds no roles or attributes to the host; the ripple span has no content.

### RTL support

The ripple starts at the pointer position, so it behaves the same in RTL.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Mouse events only | The ripple listens to `mousedown` only. Touch input shows a ripple only through the compatibility mouse events of the browser. Keyboard activation shows no ripple. |
| Centered origin | With `igxRippleCentered` the ripple circle is placed at the top-left corner of the target. Because its diameter equals the larger dimension of the target, it is centered only on square targets. |
| Target positioning | The ripple span is absolutely positioned, so the target should be a positioned element (for example `position: relative`). The `igx-ripple` class only clips the overflow of the target. |
| Web Animations API | The animation uses `Element.animate()`. |

## References

- [Ripple README](README.md)
- [Ripple documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/ripple)
