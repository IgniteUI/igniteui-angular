# Toast specification

- [Toast specification](#toast-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Toast-Specification) and updated to the current implementation (22.4.0) |

## Overview

The toast (`igx-toast`) is a small, non-interactive notification that shows a short message, for example feedback about an operation or a system message. It is shown on top of the application content, at the bottom, middle or top of the viewport, and hides automatically after a time. The user cannot dismiss it.

```html
<igx-toast #toast>Something happened</igx-toast>
```

### Objectives

Provide a component that shows system messages programmatically, primarily at the bottom of the screen. The toast has no actions and cannot be swiped off the screen.

### Acceptance criteria

1. The toast is shown with `open()` and hidden with `close()`, or automatically after `displayTime` when `autoHide` is `true`.
2. The toast is shown at the bottom center of the viewport by default; `positionSettings` changes the position and the animations.
3. The toast shows projected content and a text message passed to `open()`.
4. The toast does not take the focus and does not block the interaction with the application.
5. The toast is announced by screen readers.

## User stories

### End-user stories

As an end user, I want to:

- see a toast message on top of the application with information that I must be aware of;
- keep working with the application while the toast is shown.

### Developer stories

As a developer, I want to:

- show a toast programmatically, with a message that I pass when I show it;
- place any content in the toast;
- set how long the toast stays visible, or keep it visible until I hide it;
- set the position and the open and close animations of the toast.

## Functionality

### End-user experience

- The toast only takes the space its message needs. The current activity stays visible and interactive.
- The toast fades in at the bottom center of the viewport by default and fades out when it is hidden.
- The toast has no buttons and does not react to `Escape` or to clicks outside it. It is hidden after `displayTime` (4 seconds by default), or by the application when `autoHide` is `false`.

### Developer experience

Import `IgxToastComponent`. Show the toast with `open()`:

```html
<button igxButton (click)="toast.open()">Show toast</button>
<igx-toast #toast [displayTime]="2000">This is very important!</igx-toast>
```

- `open(message)` shows the toast with a text message. The message is rendered after the projected content, and it is kept for the next `open()` calls until another message is passed.
- `open(message, settings)` also replaces `positionSettings`.
- Calling `open()` while the toast is shown restarts the hide timer.
- `positionSettings` sets the position (`horizontalDirection`, `verticalDirection`, start points) and the `openAnimation` and `closeAnimation`:

```typescript
this.toast.positionSettings = {
    horizontalDirection: HorizontalAlignment.Center,
    verticalDirection: VerticalAlignment.Top,
    openAnimation: useAnimation(slideInTop),
    closeAnimation: useAnimation(slideOutBottom)
};
this.toast.open();
```

### Localization

None. The toast has no resource strings; the application provides the message.

### Keyboard navigation

None. The toast is not interactive and does not take the focus.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-toast-<n>'` | The `id` of the toast element. |
| `autoHide` | `boolean` | `true` | Whether the toast hides automatically after `displayTime`. |
| `displayTime` | `number` | `4000` | The time in milliseconds the toast is visible when `autoHide` is `true`. |
| `isVisible` | `boolean` | `false` | Whether the toast is shown. Setting it opens or closes the toast. |
| `positionSettings` | `PositionSettings` | Bottom center, with `fadeIn` and `fadeOut` animations | The position and the animations of the toast. |
| `role` | `string` | `'alert'` | The `role` attribute of the toast. |
| `ariaLive` | `string` | `'polite'` | The `aria-live` attribute of the toast. |
| `outlet` | `IgxOverlayOutletDirective \| ElementRef<HTMLElement>` | `undefined` | **Deprecated** since 21.2.0; define the toast in the intended place in the DOM tree instead. The container the toast is rendered in. |
| `positioning` | `'viewport' \| 'container'` | `'viewport'` | Inherited from the notifications base. The toast always positions itself relative to the viewport, so this input has no effect on it. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `opening` | `EventEmitter<ToggleViewCancelableEventArgs>` | Emitted before the toast is shown. Cancelable. |
| `opened` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the toast is shown. |
| `closing` | `EventEmitter<ToggleViewCancelableEventArgs>` | Emitted before the toast is hidden. Cancelable. |
| `closed` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the toast is hidden. |
| `appended` | `EventEmitter<ToggleViewEventArgs>` | Emitted when the toast is appended to its overlay. |

### Methods

| Signature | Description |
|---|---|
| `open(message?: string, settings?: PositionSettings): void` | Shows the toast. Sets the text message and the position settings when they are passed. Hides the toast after `displayTime` when `autoHide` is `true`. |
| `close(): void` | Hides the toast and stops the hide timer. |
| `toggle(): void` | Shows the toast when it is hidden or closing, otherwise hides it. |
| `reposition(): void` | Repositions the toast in its overlay. |
| `setOffset(deltaX: number, deltaY: number, offsetMode?: OffsetMode): void` | Offsets the toast by the given amounts; adds to the current offset by default, or sets it with `OffsetMode.Set`. |

### Properties

| Name | Type | Description |
|---|---|---|
| `element` | `HTMLElement` | The toast element (read-only). |
| `overlayId` | `string` | The id of the overlay the toast is rendered in (read-only). |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| Projected content | None | Any content placed in `igx-toast` is rendered before the text message. |

### Theming

The toast is styled with the `toast-theme()` Sass function (background, text and border colors, shadow and border radius). The toast opts out of the global typography classes.

## Accessibility

### ARIA support

- The toast has `role="alert"` (set with `role`) and `aria-live="polite"` (set with `ariaLive`), so that screen readers announce its content.

### RTL support

The content follows the document direction. With the default settings the toast is centered horizontally, so its position does not change in RTL.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The toast cannot be dismissed by the user. | It has no actions, does not close on `Escape` or an outside click, and cannot be swiped off. Use the snackbar for messages with actions. |
| The toast is positioned relative to the viewport. | It always uses a global position strategy; `positioning="container"` is not supported by the toast. |
| One message at a time. | Opening the toast again replaces the message; messages are not queued. |

## References

- [Toast documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/toast)
- [WAI-ARIA alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/)
- [README](README.md)
