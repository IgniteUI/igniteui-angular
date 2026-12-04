# Notifications specification

- [Notifications specification](#notifications-specification)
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

`IgxNotificationsDirective` is the abstract base of the notification components, `igx-toast` and `igx-snackbar`. It extends `IgxToggleDirective` and adds what notifications share: a polite live region, automatic hiding after a display time, and non-modal overlay settings.

The directive has no selector and cannot be used on its own. It is exported from `igniteui-angular/directives`.

### Objectives

- Share the show, hide and auto-hide behavior of the toast and the snackbar.
- Show notifications without blocking the page and announce them to screen readers.

### Acceptance criteria

1. `open()` shows the notification in a non-modal overlay that does not close on outside click or `Escape`.
2. When `autoHide` is `true`, the notification closes `displayTime` milliseconds after it opens; opening it again restarts the timer.
3. `close()` cancels the pending auto-hide and closes the notification.
4. Setting `isVisible` opens or closes the notification.
5. The host has `aria-live="polite"` by default.

## User stories

### End-user stories

- As an end user, I want short notifications that do not block the page and go away on their own, so that they do not interrupt my work.
- As a screen reader user, I want notifications to be announced, so that I do not miss them.

### Developer stories

- As a developer, I want the toast and the snackbar to share their timing and visibility API, so that they behave the same way.
- As a developer, I want to control the display time and whether the notification hides on its own, so that important messages stay visible.
- As a developer, I want to bind the visibility to a property, so that I can show a notification declaratively.

## Functionality

### End-user experience

The notification appears above the page without blocking it. Clicks outside it and the `Escape` key do not close it. With the defaults, it hides after 4 seconds.

### Developer experience

The toast and the snackbar inherit these inputs:

```html
<igx-toast #toast [displayTime]="2000" [autoHide]="true">Saved</igx-toast>
<igx-snackbar [isVisible]="showSnackbar" [autoHide]="false">Connection lost</igx-snackbar>
```

Behavior details:

- `open()` clears the pending auto-hide timer and calls `IgxToggleDirective.open()` with these overlay settings: `positionStrategy` set by the subclass, `closeOnEscape: false`, `closeOnOutsideClick: false`, `modal: false` and `outlet` set to the `outlet` input. When `autoHide` is `true`, it then starts a timer that calls `close()` after `displayTime` milliseconds.
- `close()` clears the pending auto-hide timer and calls `IgxToggleDirective.close()`.
- Setting `isVisible` to `true` while hidden opens the notification in the next animation frame. Setting it to `false` while visible closes it right away. Setting it to the current state does nothing.
- The subclasses create the position strategy before they call `open()`. The snackbar uses a `ContainerPositionStrategy` when `outlet` is set or `positioning` is `'container'`, and a `GlobalPositionStrategy` otherwise. The toast always uses a `GlobalPositionStrategy`.
- The opening, opened, closing, closed and appended events and the `toggle()`, `reposition()` and `setOffset()` methods are inherited from `IgxToggleDirective`.

### Localization

None. The directive renders no text; the message comes from the subclass content.

### Keyboard navigation

None. The notification is not focused when it opens and `Escape` does not close it.

## API

### Inputs

Inherited from `IgxToggleDirective`: `id`.

| Name | Type | Default | Description |
|---|---|---|---|
| `ariaLive` | `string` | `'polite'` | The `aria-live` attribute of the host. |
| `autoHide` | `boolean` | `true` | Whether the notification closes after `displayTime`. Accepts attribute values. |
| `displayTime` | `number` | `4000` | The time in milliseconds the notification stays visible when `autoHide` is `true`. |
| `isVisible` | `boolean` | `false` | Opens or closes the notification. Returns `true` while it is not collapsed. Accepts attribute values. |
| `positioning` | `'viewport' \| 'container'` | `'viewport'` | Whether the notification is positioned relative to the viewport or to its nearest positioned container. Applied by the subclass. |
| `outlet` | `IgxOverlayOutletDirective \| ElementRef<HTMLElement>` | `undefined` | The container the notification is attached to. **Deprecated** since 21.2.0; define the component at the intended position in the DOM and use `positioning` instead. |

### Outputs

Inherited from `IgxToggleDirective`: `opening`, `appended`, `opened`, `closing`, `closed`.

### Methods

Inherited from `IgxToggleDirective`: `toggle()`, `reposition()`, `setOffset()`.

| Signature | Description |
|---|---|
| `open(): void` | Shows the notification and starts the auto-hide timer when `autoHide` is `true`. The subclasses override it to accept a message. |
| `close(): void` | Cancels the auto-hide timer and hides the notification. |

### Properties

Inherited from `IgxToggleDirective`: `overlayId`.

### Templates and directives

None. The directive is abstract and has no selector.

### Theming

None. The theming of the notifications is defined by the toast and the snackbar.

## Accessibility

### ARIA support

- The host has `aria-live="polite"` by default, so screen readers announce the content when they are idle. Set `ariaLive` to `'assertive'` for urgent messages or `'off'` to turn announcements off.
- Inherited from `IgxToggleDirective`: `aria-hidden="true"` while hidden and `aria-hidden="false"` while visible.
- The subclasses add their roles, for example `role="alert"` on the toast.

### RTL support

None in the base directive. The position depends on the position strategy and settings of the subclass.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Abstract base | The subclass must set the protected `strategy` field before calling `super.open()`. |
| `isVisible` opens asynchronously | Opening through `isVisible` happens in the next animation frame, so the state does not change synchronously. |
| Timer and visibility | The auto-hide timer runs regardless of focus or hover; the notification closes even while the user interacts with it. |
| `positioning` on the toast | The toast inherits `positioning` but always uses a `GlobalPositionStrategy`. |

## References

- [Toast specification](../../../../toast/specification.md)
- [Snackbar specification](../../../../snackbar/specification.md)
- [Toggle specification](../toggle/specification.md)
