# Navigation Drawer specification

- [Navigation Drawer specification](#navigation-drawer-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Navigation-Drawer-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igx-nav-drawer` component is a side container for navigation that gives quick access to the views of an application. It is hidden until the user opens it, or it is pinned next to the content on wide screens. A mini variant keeps a narrow strip (for example, icons) visible while the drawer is closed.

### Objectives

Provide an API for the most common side navigation cases: a temporary drawer above the content, a pinned (persistent or permanent) drawer next to the content, a responsive switch between them, a mini variant, and touch gestures.

### Acceptance criteria

1. The drawer is a container with open, closed, pinned and mini states.
2. The developer can open, close and toggle the drawer from code, with two-way binding or with the navigation directives.
3. The drawer emits events before and after it opens and closes.
4. The developer can place the drawer on the left or the right; the swipe direction follows the position.
5. The drawer pins itself on screens at least `pinThreshold` wide.
6. The end user can open and close the drawer with touch gestures.

## User stories

### End-user stories

1. As an end user, I want a navigation drawer that is hidden by default and gives quick access to the parts of the application.
2. As an end user, I want to open and close the drawer by clicking an icon or by swiping.
3. As an end user, I want the drawer to close when I click outside of it.
4. As an end user, I want the drawer to stay visible next to the content on large screens.
5. As an end user, I want a mini drawer that shows icons while closed and expands to the full drawer.

### Developer stories

1. As a developer, I want a temporary drawer that opens and closes and closes on a click outside of it.
2. As a developer, I want to enable swipe and pan gestures to open and close the drawer.
3. As a developer, I want to place the drawer on the left or the right.
4. As a developer, I want to set the width of the drawer; it always spans the full height.
5. As a developer, I want a pinned drawer that sits in the content flow and stays open until closed.
6. As a developer, I want the drawer to pin itself above a screen width threshold that I set in pixels.
7. As a developer, I want a mini variant that shows icons while closed and expands to the full drawer.
8. As a developer, I want to turn off the open and close animation.

## Functionality

### End-user experience

- **Unpinned** (default below `pinThreshold`): the drawer opens above the content with a dimmed overlay. Clicking the overlay closes the drawer. The drawer and the overlay are shown in the top layer with the HTML Popover API, so they are above other content without `z-index` settings.
- **Pinned**: the drawer is part of the content flow (relative position) and has no overlay. When pinned on the right, it is placed after the content (`order: 1`).
- **Mini**: when a mini template is provided, the closed drawer shows the mini template at the mini width instead of hiding; opening it shows the full template at the full width.
- Opening and closing are animated, unless `disableAnimation` is `true`. Animations are suppressed until the first render is painted.
- **Gestures** (touch only, unpinned): swiping from the drawer edge (within 50px, or 110% of the mini width) opens the drawer, and swiping toward the edge closes it. Panning drags the drawer; releasing it past half of its width opens or closes it. Movements below 5px are ignored.
- When no `igxDrawer` template is provided, the drawer shows default items that explain how to add content.

### Developer experience

```html
<igx-nav-drawer id="navigation" [(isOpen)]="drawerOpen" [(pin)]="pinned" [pinThreshold]="1024" position="left">
    <ng-template igxDrawer>
        <span igxDrawerItem [isHeader]="true">Email</span>
        <span igxDrawerItem igxRipple [active]="true">Inbox</span>
        <span igxDrawerItem igxRipple>Sent</span>
        <span igxDrawerItem [disabled]="true">Archive</span>
    </ng-template>
    <ng-template igxDrawerMini>
        <span igxDrawerItem igxRipple><igx-icon>inbox</igx-icon></span>
    </ng-template>
</igx-nav-drawer>

<button igxIconButton [igxNavToggle]="'navigation'"><igx-icon>menu</igx-icon></button>
```

The drawer registers itself in `IgxNavigationService` by its `id` when the service is provided, so `igxNavToggle` and `igxNavClose` can toggle and close it from anywhere in the application.

A pinned drawer is in the content flow, so the application layout must make room for it, for example with a flex row container.

### Localization

None. The drawer has no resource strings. The default content shown without an `igxDrawer` template is not localized.

### Keyboard navigation

None. The drawer does not handle keys. Focusable content in the drawer follows the native tab order. The drawer does not close on `Escape` and does not trap focus.

## API

### Inputs

`IgxNavigationDrawerComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-nav-drawer-{n}` | The `id` attribute of the drawer. Also the key under which the drawer is registered in `IgxNavigationService`. |
| `position` | `string` | `'left'` | The side of the drawer: `'left' \| 'right'`. |
| `enableGestures` | `boolean` | `true` | Whether touch swipe and pan gestures open and close the unpinned drawer. |
| `isOpen` | `boolean` | `false` | Whether the drawer is open. Supports two-way binding (`[(isOpen)]`). |
| `pin` | `boolean` | `false` | Whether the drawer is pinned in the content flow. Supports two-way binding (`[(pin)]`). |
| `pinThreshold` | `number` | `1024` | The minimum window width, in pixels, at which the drawer pins itself; it unpins below it. A falsy value turns this off. |
| `width` | `string` | Theme `size` | The width of the open drawer, as a CSS size. |
| `miniWidth` | `string` | Theme `size--mini` | The width of the mini drawer, as a CSS size. |
| `disableAnimation` | `boolean` | `false` | Turns off the open and close animation. |

`IgxNavDrawerItemDirective` (`[igxDrawerItem]`, exported as `igxDrawerItem`):

| Name | Type | Default | Description |
|---|---|---|---|
| `active` | `boolean` | `false` | Styles the item as selected. Ignored for headers and disabled items. |
| `disabled` | `boolean` | `false` | Styles the item as disabled. |
| `isHeader` | `boolean` | `false` | Styles the item as a group header. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `opening` | `EventEmitter<any>` | Emitted when the drawer starts opening. |
| `opened` | `EventEmitter<any>` | Emitted when the open transition of the drawer ends. |
| `closing` | `EventEmitter<any>` | Emitted when the drawer starts closing. |
| `closed` | `EventEmitter<any>` | Emitted when the close transition of the drawer ends. |
| `pinChange` | `EventEmitter<boolean>` | Emitted when `pinThreshold` pins or unpins the drawer; used for two-way binding of `pin`. |
| `isOpenChange` | `EventEmitter<boolean>` | Emitted when `isOpen` changes; used for two-way binding. |

The events have no arguments, and `opening` and `closing` cannot be cancelled.

### Methods

| Signature | Description |
|---|---|
| `open(): void` | Opens the drawer. Does nothing when it is open. |
| `close(): void` | Closes the drawer. Does nothing when it is closed. |
| `toggle(): void` | Opens a closed drawer and closes an open one. |

### Properties

None beyond the inputs.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `ng-template[igxDrawer]` | None | The content of the open drawer. |
| `ng-template[igxDrawerMini]` | None | The content of the closed drawer in the mini variant. Its presence turns the mini variant on. |
| `[igxDrawerItem]` | Element in a drawer template | Styles an element as a drawer item or header. |
| `[igxNavToggle]`, `[igxNavClose]` | Any element | Toggle or close a drawer by `id` through `IgxNavigationService` (from `igniteui-angular/core`). |

`IGX_NAVIGATION_DRAWER_DIRECTIVES` contains the component and the item, template and mini template directives. `IgxNavigationDrawerModule` is kept for backward compatibility.

### Theming

The drawer is styled with `navdrawer-theme()` and applied with the `tokens()` mixin. The theme controls the background, the border, the shadow, the item header, text and icon colors for the idle, hover, active and disabled states, the border radius of the drawer and its items, and the default widths (`size` and `size--mini`). `width` and `miniWidth` set the `--ig-nav-drawer-size` and `--ig-nav-drawer-size--mini` CSS variables on the host.

## Accessibility

### ARIA support

- The drawer content is rendered in a `nav` element, which is a navigation landmark.
- The drawer sets no other ARIA attributes. Disabled items are styled only; the developer sets `aria-disabled` and removes them from the tab order.

### RTL support

The drawer is positioned with inline start and end, so in a right-to-left document `position="left"` places it at the start (right) side and the closed drawer slides out toward that side. Touch gestures use physical directions based on `position`.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Pinned layout | A pinned drawer is relatively positioned; the application layout must make room for it. |
| Gestures | Gestures work only with touch input and only while the drawer is unpinned. |
| `pinThreshold` overrides `pin` | When `pinThreshold` is set, resizing the window across it changes `pin`. Set it to `0` to control `pin` manually. |
| Popover API | The unpinned drawer uses the HTML Popover API (`popover="manual"`). |
| Keyboard | No `Escape` handling or focus management. |

## References

- [Navigation Drawer documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/navdrawer)
- [Navbar specification](../navbar/specification.md)
- [Material Design navigation drawer](https://m3.material.io/components/navigation-drawer/overview)
