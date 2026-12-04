# Scroll inertia directive specification

- [Scroll inertia directive specification](#scroll-inertia-directive-specification)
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

`IgxScrollInertiaDirective` (`[igxScrollInertia]`) is an internal directive (`@hidden`) that drives the scrolling of the virtualized `igxFor` containers. It listens for mouse wheel and touch events on the parent element of its host and scrolls a separate scroll container, such as the `igxFor` virtual scrollbar, by setting its `scrollTop` or `scrollLeft`. Wheel scrolling can be smoothed, and touch swipes continue with inertia after the finger is lifted.

It is used by `igx-display-container`, the display container of `igxFor`, and therefore by the grids and the other components built on `igxFor`. It is exported from `igniteui-angular/directives`, together with `IgxScrollInertiaModule`, but it is not part of the documented public API.

### Objectives

- Scroll a virtualized area whose scrollbar is a separate element.
- Smooth mouse wheel scrolling, and continue touch swipes with inertia.
- Do not scroll the virtualized area while a scrollable element inside it can still scroll in the same direction.
- Do not scroll the page while the virtualized area can still scroll vertically.

### Acceptance criteria

1. Wheel and touch listeners (`wheel`, `touchstart`, `touchmove`, `touchend`) are added to the parent element of the host, outside the Angular zone and as non-passive listeners, and removed when the directive is destroyed.
2. Without `IgxScrollInertiaScrollContainer`, wheel and touch events are ignored and no error is thrown.
3. A vertical directive scrolls the container vertically on a wheel event without `Shift`.
4. A horizontal directive scrolls the container horizontally on a horizontal wheel event, and on a vertical wheel event with `Shift`.
5. Wheel events with `Ctrl` are ignored, so the browser can zoom.
6. A wheel event is ignored while an element in its composed path, between the event target and `igx-display-container`, can still scroll in the direction of the event.
7. When `smoothingDuration` is `0`, a wheel event scrolls the container at once; otherwise the scroll is animated.
8. Touch moves scroll the container on both axes. The horizontal scroll starts only after the touch has moved `swipeToleranceX` pixels horizontally.
9. On `touchend` after a fast enough swipe, the scroll continues with inertia that slows down over time. A new `touchstart` stops it.

## User stories

### End-user stories

- As an end user, I want to scroll a grid or a virtualized list with the mouse wheel or touchpad, so that I can browse its content.
- As an end user, I want a swipe on a touch device to continue scrolling after I lift my finger, so that I can move through long lists quickly.
- As an end user, I want a scrollable element inside a grid cell to scroll before the grid does, so that I can read its whole content.
- As an end user, I want the page not to scroll while the grid can still scroll, so that the grid does not move out of view.

### Developer stories

- As a library developer, I want one directive that maps wheel and touch input onto a separate virtual scrollbar, so that every `igxFor` container scrolls the same way.

## Functionality

### End-user experience

Mouse wheel:

- In a vertical container, the vertical wheel delta scrolls the container vertically. The scroll step is `wheelStep` pixels per normalized wheel delta.
- In a horizontal container, the horizontal wheel delta scrolls the container horizontally, and so does the vertical wheel delta while `Shift` is pressed.
- The delta is normalized: `wheelDeltaX` / `wheelDeltaY` are divided by 120 (with a minimum step of `1 / wheelStep`), and `deltaX` / `deltaY` are divided by 30 in pixel mode and then clamped to `[-1, 1]`.
- When `smoothingDuration` is not `0`, the scroll is animated over several animation frames with an ease-out curve, scaled by `smoothingStep`.
- A vertical scroll that leaves room to scroll further prevents the default action and stops the propagation of the event, so the page does not scroll. A horizontal scroll within the scrollable range prevents the default action, so the browser does not navigate back or forward on macOS.

Touch:

- `touchstart` stops any running inertia.
- `touchmove` scrolls the container vertically with the finger. The horizontal scroll starts only once the touch has moved `swipeToleranceX` pixels horizontally, and is then offset by that tolerance so it does not jump.
- `touchend` averages the speeds of the last five moves. If the speed is above 0.1 pixels per millisecond and the last move was longer than 2 pixels, the scroll continues with inertia. The inertia moves at a constant speed until the first breakpoint, then slows down, and stops after a fixed time. `inertiaDuration` stretches the inertia, and `inertiaStep` scales its distance.
- Inertia scrolls horizontally only when the vertical speed at `touchend` is at most `inertiaDeltaY` times the horizontal speed, and vertically only when it is at least `inertiaDeltaX` times the horizontal speed.
- In a vertical container, the touch events stop propagating while the container can still scroll vertically, and `touchmove` also prevents the default action.

### Developer experience

The directive is placed on the `ng-template` of the `igx-display-container` component:

```html
<ng-template
    #display_container
    igxScrollInertia
    [IgxScrollInertiaScrollContainer]="scrollContainer"
    [IgxScrollInertiaDirection]="scrollDirection">
</ng-template>
```

`igx-display-container` exposes the directive instance as `_scrollInertia`. Setting its `smoothingDuration` to `0` makes wheel scrolling synchronous, as the `igxFor` and grid tests do.

### Localization

None.

### Keyboard navigation

None. The directive handles only wheel and touch events.

## API

The selector is `[igxScrollInertia]`. `IgxScrollInertiaModule` imports and exports the directive for applications that use NgModules.

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `IgxScrollInertiaDirection` | `string` | `undefined` | The scroll axis, `'vertical'` or `'horizontal'`. |
| `IgxScrollInertiaScrollContainer` | `HTMLElement` | `undefined` | The element whose `scrollTop` / `scrollLeft` the directive changes. Its first child is used to find the scrollable size. |
| `wheelStep` | `number` | `50` | Pixels scrolled per normalized wheel delta. |
| `inertiaStep` | `number` | `1.5` | Multiplier of the inertia distance. Its sign also sets the direction of the touch scroll. |
| `smoothingStep` | `number` | `1.5` | Multiplier of the distance of each frame of the smooth wheel scroll. |
| `smoothingDuration` | `number` | `0.5` | Duration factor of the smooth wheel scroll. `0` turns smoothing off. |
| `swipeToleranceX` | `number` | `20` | Horizontal distance, in pixels, a touch must move before it scrolls horizontally. |
| `inertiaDeltaY` | `number` | `3` | Ratio of vertical to horizontal speed up to which the inertia scrolls horizontally. |
| `inertiaDeltaX` | `number` | `2` | Ratio of vertical to horizontal speed from which the inertia scrolls vertically. |
| `inertiaDuration` | `number` | `0.5` | Duration factor of the touch inertia. |

### Outputs

None.

### Methods

None, apart from the Angular lifecycle hooks.

### Properties

None.

### Theming

None.

## Accessibility

### ARIA support

None. The directive renders no markup.

### RTL support

The directive does not read the text direction. It adds the horizontal wheel or touch delta to the current `scrollLeft` of the container.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Internal directive | Marked `@hidden`. Its inputs can change without a deprecation. |
| Listeners on the parent element | The events are handled on the parent element of the host, which for `ng-template` is the element that holds the template, `igx-display-container`. |
| Child scrolling stops at `igx-display-container` | Only the elements in the composed path before `igx-display-container` are checked for their own scrolling. |
| Cached first child | The first child of `IgxScrollInertiaScrollContainer` is read once and cached. |
| Touch scrolls both axes | `touchmove` sets both `scrollLeft` and `scrollTop` of the container, whatever `IgxScrollInertiaDirection` is. |

## References

- [`igxFor` directive](../for-of/README.md)
