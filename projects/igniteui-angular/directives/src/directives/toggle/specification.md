# Toggle specification

- [Toggle specification](#toggle-specification)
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

The toggle directives make any content collapsible and show it through the overlay service.

- `igxToggle` (`IgxToggleDirective`, exported as `toggle`) marks the content. The content is hidden while collapsed and is shown in an overlay when opened. It implements `IToggleView` and is the base of the drop-down, the notifications directive (toast, snackbar) and other overlay-based components.
- `igxToggleAction` (`IgxToggleActionDirective`, exported as `toggle-action`) turns its host element into a trigger that opens and closes any `IToggleView` target on click, positioned next to the host element.
- `igxOverlayOutlet` (`IgxOverlayOutletDirective`, exported as `overlay-outlet`, from `igniteui-angular/core`) marks an element as an overlay outlet container. The directive has no deprecation tag, but the settings that use it (`igxToggleOutlet` and the `outlet` overlay setting) are deprecated since 21.2.0.

Both toggle directives are standalone and are exported from `igniteui-angular/directives`. `IgxToggleModule` exports them for backward compatibility.

### Objectives

- Let developers make any content toggleable with one attribute.
- Show the content through the overlay service with configurable position, scroll and close behavior.
- Let a trigger element control a toggle by reference or by id.
- Let developers react to, and cancel, opening and closing.

### Acceptance criteria

1. The `igxToggle` content is hidden initially.
2. `open()`, `close()` and `toggle()` show and hide the content through the overlay service.
3. `opening` and `closing` are emitted before the change and can be canceled; `opened`, `closed` and `appended` are emitted after it.
4. Calling `open()` on an open toggle or `close()` on a collapsed toggle does nothing.
5. Clicking an `igxToggleAction` host toggles its target and positions the content next to the host.
6. A toggle with an `id` is registered in `IgxNavigationService`, and `igxToggleAction` can reference it by that id.
7. A toggle detaches its overlay when it is destroyed.

## User stories

### End-user stories

- As an end user, I want to click a button to show or hide related content, so that the page stays uncluttered.
- As an end user, I want the content to close when I click outside it, so that I can dismiss it quickly.

### Developer stories

- As a developer, I want to make any content toggleable, so that I can build drop-downs, menus and pop-ups.
- As a developer, I want to open, close and toggle the content from code, so that I can control it from any event.
- As a developer, I want to cancel opening or closing, so that I can keep the content in its current state when needed.
- As a developer, I want to pass overlay settings, so that I can control the position, the scroll behavior and the modality.
- As a developer, I want to connect a trigger to a toggle by id, so that the trigger and the content can live in different templates.
- As a developer, I want to reposition or offset the open content, so that it follows layout changes.

## Functionality

### End-user experience

- The content is hidden until it is opened.
- When opened through `igxToggleAction`, the content appears next to the trigger, is not modal, and closes when the user clicks outside the content and the trigger. Clicking the trigger again closes it.
- When opened through `open()` without settings, the overlay service defaults apply: the content is centered in the viewport, is modal and closes on outside click.

### Developer experience

Toggle the content from code through the exported reference:

```html
<button type="button" igxButton (click)="toggleRef.toggle()">Toggle</button>
<div igxToggle #toggleRef="toggle" (opening)="onOpening($event)" (closed)="onClosed($event)">
    <p>Toggleable content</p>
</div>
```

Use a trigger with a reference or a registered id:

```html
<button type="button" igxButton [igxToggleAction]="toggleRef" [overlaySettings]="settings">Toggle</button>
<div igxToggle #toggleRef="toggle">...</div>

<button type="button" igxButton igxToggleAction="myToggle">Toggle</button>
<div igxToggle id="myToggle">...</div>
```

Behavior details:

- `open(overlaySettings?)` does nothing while an open animation runs, or when the toggle is open and no close animation runs. Otherwise it removes the hidden state, attaches the element to the overlay service (unless it is still attached because a close animation runs), emits `opening` and shows the overlay. Canceling `opening` detaches the overlay and keeps the toggle collapsed.
- `close(event?)` does nothing when the toggle is collapsed or a close animation runs. Otherwise it hides the overlay and passes the event to the overlay `closing` event. `closing` is emitted for every close of the overlay, including outside click, and canceling it keeps the toggle open.
- After the overlay closes, the toggle is collapsed, the overlay is detached, `overlayId` is reset to an empty string and `closed` is emitted. The event that caused the close is passed to `closed` only when a close animation ran; without a close animation the overlay service does not forward it.
- `toggle(overlaySettings?)` opens the toggle when it is collapsed or closing, and closes it otherwise.
- On click, `igxToggleAction` builds the overlay settings from these defaults, overridden by its `overlaySettings` input: `target` is the host element, `positionStrategy` is a new `ConnectedPositioningStrategy`, `scrollStrategy` is a new `AbsoluteScrollStrategy`, `closeOnOutsideClick` is `true`, `modal` is `false` and `excludeFromOutsideClick` is the host element. When the settings have a position strategy, the strategy is cloned and `target` is set to the host element. Then it calls `toggle()` on the target with these settings.
- A string `igxToggleAction` value is resolved through `IgxNavigationService` on every click. `null` and empty string values are ignored and keep the previous target.

### Localization

None. The directives render no text.

### Keyboard navigation

The directives add no keyboard handling. An `igxToggleAction` on a native `button` responds to `Enter` and `Space` through the native click. `Escape` closes the content only when `closeOnEscape` is `true` in the overlay settings; the default is `false`.

## API

### Inputs

`IgxToggleDirective`:

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `undefined` | Identifier under which the toggle is registered in `IgxNavigationService` on init, and removed on destroy. |

`IgxToggleActionDirective`:

| Name | Type | Default | Description |
|---|---|---|---|
| `igxToggleAction` | `IToggleView \| string` | `undefined` | The target to toggle: a reference to an `IToggleView`, or the id under which it is registered in `IgxNavigationService`. |
| `overlaySettings` | `OverlaySettings` | `undefined` | Overlay settings that override the trigger defaults (see Developer experience). |
| `igxToggleOutlet` | `IgxOverlayOutletDirective \| ElementRef` | `undefined` | The outlet the overlay is attached to; shortcut for `overlaySettings.outlet`. **Deprecated** since 21.2.0; define the content at the intended position in the DOM instead. |

### Outputs

`IgxToggleDirective`:

| Name | Type | Description |
|---|---|---|
| `opening` | `EventEmitter<ToggleViewCancelableEventArgs>` | Emitted before the content is shown. Cancelable. |
| `appended` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the content is appended to the overlay container. |
| `opened` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the content is shown. |
| `closing` | `EventEmitter<ToggleViewCancelableEventArgs>` | Emitted before the content is hidden, with the browser event that caused it, if any. Cancelable. |
| `closed` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the content is hidden. Carries the browser event that caused it only when a close animation ran. |

`ToggleViewEventArgs` has `owner` (the toggle), `id` (the overlay id) and an optional `event`. `ToggleViewCancelableEventArgs` adds `cancel`.

### Methods

`IgxToggleDirective`:

| Signature | Description |
|---|---|
| `open(overlaySettings?: OverlaySettings): void` | Opens the toggle with the given overlay settings. |
| `close(event?: Event): void` | Closes the toggle. |
| `toggle(overlaySettings?: OverlaySettings): void` | Opens or closes the toggle, depending on its current state. |
| `reposition(): void` | Repositions the open content. |
| `setOffset(deltaX: number, deltaY: number, offsetMode?: OffsetMode): void` | Offsets the content along the axes. `OffsetMode.Add` (default) adds to the current offset; `OffsetMode.Set` replaces it. |

### Properties

`IgxToggleDirective`:

| Name | Type | Description |
|---|---|---|
| `overlayId` | `string` | Read-only. The id of the overlay that shows the content; an empty string while collapsed. |

`IgxOverlayOutletDirective`:

| Name | Type | Description |
|---|---|---|
| `element` | `ElementRef<HTMLElement>` | The host element of the outlet. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxToggle]` | Any element | Makes the element toggleable. Exported as `toggle`. |
| `[igxToggleAction]` | Any element, usually a button | Toggles its target on click. Exported as `toggle-action`. |
| `[igxOverlayOutlet]` | Any element | Marks the element as an overlay outlet container. Exported as `overlay-outlet`. Imported from `igniteui-angular/core`. The directive is not marked deprecated, but `igxToggleOutlet` and the `outlet` overlay setting that consume it are deprecated since 21.2.0; overlays use the HTML Popover API and render in place, so outlets are no longer needed. |

### Theming

The toggle has no theme function. Its classes are styled by the overlay styles in `core/src/core/styles/components/overlay/`:

- `igx-toggle` - applied while the content is open.
- `igx-toggle--hidden` - applied while the content is collapsed; sets `display: none`.
- `igx-toggle--hidden-webkit` - applied with `igx-toggle--hidden` in Safari before 17.5; hides the content with `visibility: hidden` and zero size instead of `display: none`.

## Accessibility

### ARIA support

- `igxToggle` sets `aria-hidden="true"` while collapsed and `aria-hidden="false"` while open.
- `igxToggleAction` sets no ARIA attributes. Components built on it add their own, for example `aria-expanded` and `aria-controls`.

### RTL support

The toggle has no direction-specific behavior. Positioning in right-to-left documents depends on the position strategy in the overlay settings.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The target of `igxToggleAction` must implement `IToggleView` | The directive calls `toggle(overlaySettings)` on it. |
| A string target must be registered | The id is resolved through `IgxNavigationService`; an unregistered id fails on click. |
| `igxToggleAction` overrides the position target | When the settings have a position strategy, `target` is always set to the host element. |
| No focus management | The directives do not move focus into or out of the content. |

## References

- [Toggle topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/toggle)
- [Overlay service](https://www.infragistics.com/products/ignite-ui-angular/angular/components/overlay)
- [README](README.md)
- [Notifications specification](../notification/specification.md)
