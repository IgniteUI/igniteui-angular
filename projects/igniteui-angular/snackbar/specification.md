# Snackbar specification

- [Snackbar specification](#snackbar-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Snackbar-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-snackbar` (`IgxSnackbarComponent`) gives brief feedback about an operation. It shows a short message and, optionally, a single action (for example "Undo"). By default it appears at the bottom center of the viewport, above the page content, and hides itself after a timeout.

The snackbar extends `IgxNotificationsDirective`, which extends `IgxToggleDirective`. It is shown through the overlay service as a non-modal overlay that does not close on outside click or `Escape`.

### Objectives

- Let developers notify users about an operation with minimal setup.
- Let users react to the operation with one optional action.
- Allow custom content, a custom action button, custom position and custom animations.

### Acceptance criteria

1. The snackbar shows a text message, projected content, or both.
2. The snackbar can show one action button; clicking it emits `clicked`.
3. The snackbar hides automatically after `displayTime` milliseconds when `autoHide` is `true`.
4. The snackbar is displayed above other content and does not block input.
5. The position and the open and close animations can be customized.
6. The snackbar can be positioned relative to the viewport or to its nearest positioned container.

## User stories

### End-user stories

- As an end user, I want to see a short message after I perform an important action, so that I know it succeeded.
- As an end user, I want an action in the message, such as "Undo", so that I can react to the operation.
- As an end user, I want the message to go away on its own, so that it does not get in my way.

### Developer stories

- As a developer, I want to show a snackbar with a message passed at runtime, so that I can reuse one snackbar for several notifications.
- As a developer, I want to add one action button and handle its click, so that users can undo or follow up an operation.
- As a developer, I want to control whether and when the snackbar hides, so that I can keep important messages visible.
- As a developer, I want to change the position and the animations, so that the snackbar fits the application layout.

## Functionality

### End-user experience

- The snackbar fades in when opened and fades out when closed.
- It shows a single message area and, at the end, an optional action button.
- It hides after 4 seconds by default. The user can still interact with the rest of the page while it is visible.
- Clicking the action button emits `clicked`; the snackbar does not close by itself on click.

### Developer experience

Open the snackbar with `open()` and optionally pass the message:

```html
<button type="button" igxButton (click)="snackbar.open('Message sent')">Send</button>
<igx-snackbar #snackbar></igx-snackbar>
```

Add an action:

```html
<igx-snackbar #snackbar actionText="Undo" (clicked)="undo(); snackbar.close()">
    Item deleted
</igx-snackbar>
```

Project a custom action button. When an element with `igxButton` is projected, the default action button is not rendered:

```html
<igx-snackbar #snackbar>
    Item deleted
    <button type="button" igxButton (click)="undo()">Undo</button>
</igx-snackbar>
```

Display the snackbar inside its nearest positioned ancestor:

```html
<div style="position: relative; height: 300px;">
    <igx-snackbar #snackbar positioning="container">Saved</igx-snackbar>
</div>
```

Message and content precedence: the message passed to `open(message)` is rendered first, followed by the projected content. Both are shown when both are set. Calling `open()` without an argument keeps the last message.

### Localization

The snackbar has no resource strings. The message and the action text are provided by the developer.

### Keyboard navigation

The snackbar itself does not receive focus and has no keyboard handlers.

| Keys | Description |
|---|---|
| `Tab` / `Shift + Tab` | Moves focus to or from the action button, which is a native `button` in the page tab order. |
| `Enter` / `Space` | Activates the focused action button and emits `clicked`. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-snackbar-<n>'` | The `id` of the snackbar, rendered as the host `id` attribute. |
| `actionText` | `string` | `undefined` | The text of the default action button. The button is rendered only when this is set and no `igxButton` element is projected. |
| `positionSettings` | `PositionSettings` | Bottom center; `fadeIn` open animation (`.35s`), `fadeOut` close animation (`.2s`) | The position and the open and close animations. |
| `autoHide` | `boolean` | `true` | Whether the snackbar hides after `displayTime`. |
| `displayTime` | `number` | `4000` | The time, in milliseconds, the snackbar stays visible when `autoHide` is `true`. |
| `isVisible` | `boolean` | `false` | Opens or closes the snackbar. Returns `true` while it is open. |
| `positioning` | `'viewport' \| 'container'` | `'viewport'` | `'viewport'` uses `GlobalPositionStrategy`; `'container'` uses `ContainerPositionStrategy` and positions the snackbar in its nearest positioned ancestor. |
| `ariaLive` | `string` | `'polite'` | The value of the host `aria-live` attribute. |
| `outlet` | `IgxOverlayOutletDirective \| ElementRef<HTMLElement>` | `undefined` | **Deprecated** since 21.2.0; use `positioning`. The container of the overlay. When set, `ContainerPositionStrategy` is used. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `clicked` | `EventEmitter<IgxSnackbarComponent>` | Emitted when the default action button is clicked. |
| `animationStarted` | `EventEmitter<ToggleViewEventArgs>` | Emitted when the snackbar is opened (after `opened`). |
| `animationDone` | `EventEmitter<ToggleViewEventArgs>` | Emitted when the snackbar is closed (after `closed`). |
| `opening` | `EventEmitter<ToggleViewCancelableEventArgs>` | Emitted before the snackbar opens. Set `cancel` to `true` to keep it closed. |
| `opened` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the snackbar opens. |
| `closing` | `EventEmitter<ToggleViewCancelableEventArgs>` | Emitted before the snackbar closes. Set `cancel` to `true` to keep it open. |
| `closed` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the snackbar closes. |
| `appended` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the content is appended to the overlay. |

### Methods

| Signature | Description |
|---|---|
| `open(message?: string): void` | Opens the snackbar. When `message` is passed, it replaces the current message. Starts the auto-hide timer when `autoHide` is `true`. |
| `close(): void` | Closes the snackbar and clears the auto-hide timer. |
| `toggle(): void` | Opens the snackbar when it is closed or closing; otherwise closes it. |
| `reposition(): void` | Repositions the snackbar overlay. |
| `setOffset(deltaX: number, deltaY: number, offsetMode?: OffsetMode): void` | Offsets the snackbar overlay. `OffsetMode.Add` (default) adds to the current offset; `OffsetMode.Set` replaces it. |

### Properties

| Name | Type | Description |
|---|---|---|
| `overlayId` | `string` | The id of the overlay the snackbar is rendered in. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-snackbar` | Component selector | The snackbar component. |
| Default content | `<ng-content>` | Content rendered in the message area, after the message. |
| `[igxButton]` | `<ng-content select="[igxButton]">` | A custom action button. When present, the default `actionText` button is not rendered. |

### Theming

Use the `snackbar-theme()` Sass function to style the snackbar. It accepts `$background`, `$text-color`, `$button-color`, `$border-radius` and `$shadow`. The host has the `igx-snackbar` class with the `igx-snackbar__message` and `igx-snackbar__button` elements.

## Accessibility

### ARIA support

- The host has `aria-live="polite"` by default; change it with `ariaLive`.
- While closed, the host has `aria-hidden="true"` (inherited from `igxToggle`).
- The default action button is a native `button` with `type="button"`, so it does not submit a surrounding form.

### RTL support

The snackbar follows the document direction. The action button is placed at the end of the message.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| One action | The snackbar renders at most one default action button. |
| No stacking management | The snackbar does not close other open snackbars. Opening several shows them at the same position. |
| Not closed by `Escape` or outside click | The overlay is opened with `closeOnEscape` and `closeOnOutsideClick` set to `false`. Close it with `close()`, `isVisible` or `autoHide`. |
| The action does not close the snackbar | Call `close()` in the `clicked` handler when needed. |

## References

- [Snackbar documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/snackbar)
- [Toggle directive](../directives/src/directives/toggle/)
- [Overlay service](../core/src/services/overlay/)
