# Banner specification

- [Banner specification](#banner-specification)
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
    - [Expand and collapse](#expand-and-collapse)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Event arguments](#event-arguments)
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
| 1 | 2026-12-02 | Moved from the wiki (Banner-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-banner` shows a message, with an optional illustration and one or two actions, at the full width of its container, typically above the app content and below a navigation bar. It is less transient than a snackbar and less obtrusive than a dialog: it stays until the user acts on it and lies in the flow of the page, pushing the content below it.

### Objectives

- Let developers show context-specific information with minimal effort.
- Show a message with an optional icon and a set of actions.
- Let the message and the actions be fully templated.

Simple layout:

![Simple layout](https://image.ibb.co/iAYizK/Simple.png)

Complex layout:

![Complex layout](https://image.ibb.co/iQCMmz/Complex.png)

### Acceptance criteria

1. The developer can add a banner with a message.
2. The developer can add an optional `igx-icon` illustration before the message.
3. The banner shows a default dismiss button when no actions are provided.
4. The developer can provide custom actions, for example one or two buttons, in `igx-banner-actions`.
5. The developer can open, close and toggle the banner, and react to the opening, opened, closing and closed events.
6. The `opening` and `closing` events are cancelable.
7. The banner spans the width of its parent, is inline with the content, and pushes the content when it opens.
8. The banner stays open until the user acts on it or it is closed through the API.
9. Several banners can be open at the same time without affecting each other.

## User stories

### End-user stories

- As an end user, I want to be informed of non-critical events in an unobtrusive way.
- As an end user, I want to read a message in the banner, so that I understand my current situation.
- As an end user, I want an icon that helps me understand the message.
- As an end user, I want to take actions that are relevant to the message.

### Developer stories

- As a developer, I want to add a banner to my application, so that I can inform the end user or ask them something.
- As a developer, I want to add a message to the banner.
- As a developer, I want at least one button, so that the end user can confirm that they have been notified.
- As a developer, I want to add a second button, so that the end user can make a choice.
- As a developer, I want to customize the banner content, so that it suits my app, for example with more content, inputs, checkboxes or radio buttons.
- As a developer, I want to handle events when the banner opens and closes, and cancel them.
- As a developer, I want to control whether the banner is shown through a bound property.

## Functionality

### End-user experience

The banner follows the Material Design guidelines. It appears inline with the rest of the content, on the same plane (no elevation), and pushes the content below it as it expands. It consists of:

1. Content: a text message, optionally preceded by an icon illustration. The message can also hold custom content.
2. Actions: a short set of actions, usually affirmative or dismissive. Without custom actions, a single "Dismiss" button closes the banner.

The message and the actions wrap to separate lines when there is not enough room for both on one line. Other interactions with the page do not close the banner.

### Developer experience

Import `IGX_BANNER_DIRECTIVES` (or `IgxBannerModule`) from `igniteui-angular/banner`.

```html
<igx-banner #banner (closing)="onClosing($event)">
    <igx-icon>wifi_off</igx-icon>
    You have lost connection to the internet.
    <igx-banner-actions>
        <button type="button" igxButton="flat" (click)="banner.close()">Continue offline</button>
        <button type="button" igxButton="flat" (click)="reconnect()">Turn on Wi-Fi</button>
    </igx-banner-actions>
</igx-banner>
<button type="button" (click)="banner.open()">Show banner</button>
```

- The `igx-icon` elements projected as direct children are rendered as the illustration. The rest of the content is the message.
- When `igx-banner-actions` is projected, it replaces the default dismiss button.
- `open()`, `close()` and `toggle()` emit `opening` or `closing` first; when the event is canceled, the state does not change. When the animation ends, `opened` or `closed` is emitted.
- `animationSettings` overrides the open and close animations; by default the banner uses the animations of the expansion panel.

### Expand and collapse

The `expanded` input controls the visibility of the banner declaratively:

- Setting `expanded` at runtime opens or closes the banner with the animations. The initial value is applied without an animation.
- Changing `expanded` does not emit `opening`, `opened`, `closing` or `closed`. The events are emitted only for `open()`, `close()`, `toggle()` and the default dismiss button.
- If `expanded` changes during an animation, the running animation stops and the opposite animation starts from the point where the previous one stopped.

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_banner_button_dismiss` | `Dismiss` | The text of the default dismiss button. |

The strings are set with the `resourceStrings` input or the global resource API, and the banner updates when the global resources change.

### Keyboard navigation

The banner has no keyboard handling of its own. The default dismiss button and the custom actions are in the tab sequence and are activated with `Enter` or `Space`.

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves the focus to the next or previous action. |
| `Enter` / `Space` | Activates the focused action, for example the dismiss button. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `expanded` | `boolean` | `false` | Whether the banner is expanded (visible). Runtime changes open or close the banner with animations and do not emit events. |
| `animationSettings` | `ToggleAnimationSettings` | The expansion panel animations | The open and close animations. |
| `resourceStrings` | `IBannerResourceStrings` | Current global resources (EN) | The resource strings of the banner. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `opening` | `EventEmitter<BannerCancelEventArgs>` | Emitted before the banner opens through `open()` or `toggle()`. Cancelable. |
| `opened` | `EventEmitter<BannerEventArgs>` | Emitted after the banner opens through `open()` or `toggle()`. |
| `closing` | `EventEmitter<BannerCancelEventArgs>` | Emitted before the banner closes through `close()`, `toggle()` or the dismiss button. Cancelable. |
| `closed` | `EventEmitter<BannerEventArgs>` | Emitted after the banner closes through `close()`, `toggle()` or the dismiss button. |

### Methods

| Signature | Description |
|---|---|
| `open(event?: MouseEvent): void` | Opens the banner. Emits `opening` and, after the animation, `opened`. |
| `close(event?: MouseEvent): void` | Closes the banner. Emits `closing` and, after the animation, `closed`. |
| `toggle(event?: MouseEvent): void` | Opens the banner when it is collapsed, and closes it otherwise. |

### Properties

| Name | Type | Description |
|---|---|---|
| `collapsed` | `boolean` | Read-only. Whether the banner is collapsed. |
| `element` | `HTMLElement` | Read-only. The host element. |
| `elementRef` | `ElementRef<HTMLElement>` | The host element reference. |
| `cssClass` | `string` | The host class. Default `igx-banner-host`. |

### Event arguments

| Name | Members | Description |
|---|---|---|
| `BannerEventArgs` | `owner: IgxBannerComponent`, `event?: Event` | Arguments of `opened` and `closed`. |
| `BannerCancelEventArgs` | `owner: IgxBannerComponent`, `event?: Event`, `cancel: boolean` | Arguments of `opening` and `closing`. Set `cancel` to `true` to stop the operation. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-banner` | None | The banner component (`IgxBannerComponent`). Projects its direct child `igx-icon` elements as the illustration and the rest of the content as the message. |
| `igx-banner-actions` | None | Container for custom actions (`IgxBannerActionsDirective`). Replaces the default dismiss button. |
| `IGX_BANNER_DIRECTIVES` | None | `IgxBannerComponent` and `IgxBannerActionsDirective` for standalone imports. |
| `IgxBannerModule` | None | `NgModule` that exports `IGX_BANNER_DIRECTIVES`, kept for backwards compatibility. |

### Theming

The banner is styled with `banner-theme()`, which sets the `$banner-background`, the `$banner-message-color`, the `$banner-border-color` (a bottom border), the `$banner-illustration-color` and the `$border-radius`. The message and illustration colors are derived from the background when not set.

## Accessibility

### ARIA support

The banner renders an `igx-expansion-panel` with:

- `role="status"` and `aria-live="polite"`, so that screen readers announce the message when it appears.
- `aria-hidden` set to `true` when the banner is collapsed.
- `aria-expanded` from the expansion panel.

The panel body has `role="region"`. The default dismiss button is a native `button`.

### RTL support

The banner has no direction-specific code. Its layout uses flexbox, so the order of the illustration, the message and the actions follows the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| `expanded` does not emit events. | Use `open()`, `close()` or `toggle()` when the events are needed. |
| Every direct child `igx-icon` goes to the illustration. | The illustration container is rendered when a content query finds an `igx-icon` anywhere in the content, including inside `igx-banner-actions`. |
| The banner takes the width of its parent. | Place it where it should be shown, for example below the navigation bar. |
| Custom actions must close the banner themselves. | Call `close()` from the action handlers. |

## References

- [Banner documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/banner)
- [Material Design banners](https://m2.material.io/components/banners)
