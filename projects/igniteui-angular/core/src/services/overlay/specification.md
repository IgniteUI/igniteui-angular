# Overlay specification

- [Overlay specification](#overlay-specification)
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
    - [Overlay settings](#overlay-settings)
    - [Position strategies](#position-strategies)
    - [Scroll strategies](#scroll-strategies)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Methods](#methods)
    - [Static methods](#static-methods)
    - [Events](#events)
    - [Types](#types)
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
| 1 | 2026-12-03 | Moved from the wiki (Overlay-Specification) and updated to the current implementation (22.4.0) |

## Overview

`IgxOverlayService` is a root-provided Angular service that shows an element or a dynamically created component above the other page content. The service places the overlay in the browser top layer with the HTML Popover API, positions it with a position strategy, reacts to scrolling with a scroll strategy, and handles closing on outside click and on `Escape`. Components such as the drop-down, combo, select, date and time pickers, dialog, snackbar, toast and tooltip use it through `IgxToggleDirective` or directly.

### Objectives

- Show and position any `ElementRef` or component type above all other elements.
- Position the content relative to the viewport, to a container, to a target element or to a point.
- Handle mouse and keyboard interactions: outside click, `Escape` and scrolling.
- Support modal and non-modal overlays, and open and close animations.

### Acceptance criteria

1. `attach()` registers an element or a component and returns an overlay id; `show()`, `hide()`, `reposition()`, `setOffset()` and `detach()` work with that id.
2. The content is placed by the position strategy of the overlay settings, and the scroll strategy reacts to scrolling.
3. A modal overlay draws a backdrop and blocks pointer interaction with the page under it.
4. With `closeOnOutsideClick`, a click outside the content closes the overlay; with `closeOnEscape`, `Escape` closes the last visible overlay.
5. `opening` and `closing` can be canceled; `opened` and `closed` fire after the animations end.
6. `detach()` restores the element to its original place in the DOM and destroys a dynamically created component.

## User stories

### End-user stories

None. The overlay is a service. End users interact with the components that use it.

### Developer stories

1. As a developer, I want to show a drop-down, date picker, time picker, context menu, tooltip or dialog above all other page elements.
2. As a developer, I want to choose how the overlay reacts to scrolling.
3. As a developer, I want to show content at a fixed position of the viewport (top, middle, bottom, left, center, right).
4. As a developer, I want to show content next to an anchor element or a point, in a chosen direction.
5. As a developer, I want content that does not fit in the viewport to be flipped, pushed or shrunk into view.
6. As a developer, I want to make the overlay modal or non-modal.
7. As a developer, I want to show content positioned inside a container element.
8. As a developer, I want to cancel opening and closing, and to know when the animations finish.

## Functionality

### End-user experience

The content appears above the page with the open animation of its position strategy (by default a fade for global positioning and a vertical scale for connected positioning). A modal overlay dims the page with a backdrop; clicking the backdrop closes the overlay when `closeOnOutsideClick` is `true`. A non-modal overlay leaves the page interactive. When the browser window is resized, all overlays are repositioned.

### Developer experience

The developer injects `IgxOverlayService` and calls `attach()` with an `ElementRef` or a component type and optional settings. `attach()` returns an id. The developer then calls `show(id)`, `reposition(id)`, `setOffset(id, ...)` and `hide(id)` as needed; the same instance can be shown and hidden many times. Finally `detach(id)` removes the overlay and releases its resources. `hideAll()` and `detachAll()` act on every overlay.

```typescript
private overlay = inject(IgxOverlayService);

public open(target: HTMLElement) {
    const settings = IgxOverlayService.createRelativeOverlaySettings(target, RelativePosition.Below);
    this.id = this.overlay.attach(MyPopupComponent, this.viewContainerRef, settings);
    this.overlay.show(this.id);
}

public close() {
    this.overlay.hide(this.id);
    this.overlay.detach(this.id);
}
```

When `attach()` is called:

- For a component type with a `ViewContainerRef`, the component is created in that container. For a component type without one, it is created in the root environment injector, with the optional `injector` of `OverlayCreateSettings` as element injector, and attached to the application. If the component is destroyed from outside, the overlay detaches itself.
- `contentAppending` is emitted; a handler can replace `settings` in the event arguments.
- The service creates a wrapper `div` (class `igx-overlay__wrapper`, attribute `popover="manual"`) and a content `div` (class `igx-overlay__content`, or `igx-overlay__content--modal` for a modal overlay), and moves the element into the content.
- The wrapper is inserted where the element was in the DOM (a hidden placeholder keeps the original position), in `outlet` when it is set, or in `document.body` when the element has no parent. With `ContainerPositionStrategy` the wrapper is put in an absolutely positioned container (`inset: 0`) inside that parent.
- The `--component-size` or `--ig-size` value of the element is kept on the content element.
- `contentAppended` is emitted, the scroll strategy is initialized and attached, and the overlay starts to handle outside clicks, window resizes and `Escape`.

When `show(id, settings?)` is called, `opening` is emitted and can be canceled. The optional settings are merged into the overlay settings; a new scroll strategy replaces the old one. The wrapper is shown with `showPopover()`, the content is positioned, the modal class `igx-overlay__wrapper--modal` is added for a modal overlay, and the open animation plays. `opened` is emitted after the animation ends, or at once when there is no animation.

When `hide(id)` is called, `closing` is emitted and can be canceled. The close animation plays, the wrapper is hidden with `hidePopover()`, and `closed` is emitted.

When `detach(id)` is called, running animations are finished, the scroll strategy is detached, the position strategy is disposed (when it has a `dispose()` method), the overlay stops handling outside clicks, window resizes and `Escape`, the element is moved back to its original place and a dynamically created component is destroyed. `detach()` does not emit `closing`. Finishing a running open or close animation emits `opened` or `closed`; otherwise `detach()` emits neither.

### Overlay settings

`OverlaySettings` controls how the content is shown. When a setting is not provided, the default applies.

| Name | Type | Default | Description |
|---|---|---|---|
| `target` | `Point \| HTMLElement` | `undefined` | The element or point the content is attached to. Used by the connected, auto and elastic strategies; ignored by the global and container strategies. |
| `positionStrategy` | `IPositionStrategy` | `new GlobalPositionStrategy()` | How the content is positioned. |
| `scrollStrategy` | `IScrollStrategy` | `new NoOpScrollStrategy()` | How the overlay reacts to scrolling. |
| `modal` | `boolean` | `true` | Draws a backdrop behind the content and blocks pointer interaction with the page. |
| `closeOnOutsideClick` | `boolean` | `true` | Closes the overlay when the user clicks outside the content. |
| `closeOnEscape` | `boolean` | `false` | Closes the overlay when the user presses `Escape` while it is the last visible overlay. |
| `outlet` | `IgxOverlayOutletDirective \| ElementRef` | `undefined` | The element the wrapper is appended to. **Deprecated** since 21.2.0; define the overlay content where it should be in the DOM instead. |

`OverlayCreateSettings` extends `OverlaySettings` with `injector?: Injector`, added to the injectors of the dynamically created component.

### Position strategies

Every position strategy implements `IPositionStrategy`, takes optional `PositionSettings` in its constructor, and exposes them as `settings`. The settings not provided are taken from the strategy defaults.

| Strategy | Behavior |
|---|---|
| `GlobalPositionStrategy` | Positions the content in the viewport with `horizontalDirection` (`Left`, `Center`, `Right`) and `verticalDirection` (`Top`, `Middle`, `Bottom`), using flex alignment of the wrapper. Defaults: center, middle, `fadeIn` and `fadeOut` animations. |
| `ContainerPositionStrategy` | Like `GlobalPositionStrategy`, but relative to the container the wrapper is placed in (the element's original parent, or `outlet`). The wrapper is sized and positioned to the container's bounding rectangle and follows the container when it moves or is resized. `dispose()` stops following the container. |
| `ConnectedPositioningStrategy` | Positions the content relative to `target`, starting at the point given by `horizontalStartPoint` and `verticalStartPoint`, in the direction given by `horizontalDirection` and `verticalDirection`. Without a target, the start point is the top left corner of the viewport. Defaults: start point left, bottom; direction right, bottom; `scaleInVerTop` and `scaleOutVerTop` animations. |
| `AutoPositionStrategy` | Positions like `ConnectedPositioningStrategy`. When the content does not fit in the viewport on an axis, it flips the direction and start point on that axis if the flipped content fits entirely, and reverses the animation on that axis. Otherwise it pushes the content into the viewport with a translation, without moving it past the left or top edge of the viewport. |
| `ElasticPositionStrategy` | Positions like `ConnectedPositioningStrategy`. When the content does not fit in the viewport, it reduces the content width or height (adds class `igx-overlay__content--elastic`), but not below `minSize`. With a `Center` or `Middle` direction, it also translates the content so the reduction is split between both sides. |

The auto and elastic strategies fit the content only when it is shown; a `reposition()` keeps the result of the last fit.

`PositionSettings`:

| Name | Type | Description |
|---|---|---|
| `horizontalDirection` | `HorizontalAlignment` | The direction in which the content is shown (connected strategies) or its horizontal place (global and container strategies). |
| `verticalDirection` | `VerticalAlignment` | The direction in which the content is shown (connected strategies) or its vertical place (global and container strategies). |
| `horizontalStartPoint` | `HorizontalAlignment` | The horizontal point of the target where the content starts. Ignored by the global and container strategies. |
| `verticalStartPoint` | `VerticalAlignment` | The vertical point of the target where the content starts. Ignored by the global and container strategies. |
| `openAnimation` | `AnimationReferenceMetadata` | The animation played when the overlay opens. |
| `closeAnimation` | `AnimationReferenceMetadata` | The animation played when the overlay closes. |
| `minSize` | `Size` | The size the content can shrink to with `ElasticPositionStrategy`. Default `{ width: 0, height: 0 }`. |
| `offset` | `number` | The distance in pixels between the content and the target. It applies on an axis only when the direction and the start point on that axis are the same (for example `Bottom` and `Bottom`), and moves the content away from the target. |

### Scroll strategies

Every scroll strategy extends `ScrollStrategy` and implements `IScrollStrategy`. The overlay calls `initialize()` and `attach()` in `attach()`, and `detach()` in `detach()`.

| Strategy | Behavior |
|---|---|
| `NoOpScrollStrategy` | Does nothing. The overlay stays in place when the page scrolls. |
| `BlockScrollStrategy` | Prevents scrolling while the overlay is attached: cancels `wheel` and `touchmove` on the document, and resets an element scrolled in another way, for example with the keyboard, to the scroll position recorded at its first `scroll` event. |
| `CloseScrollStrategy` | Hides the overlay when the scroll position changes by more than 10 pixels on either axis. Takes an optional `scrollContainer`; by default it listens to all scroll events on the document. Scrolling inside the overlay content does not close it. |
| `AbsoluteScrollStrategy` | Repositions the overlay on every scroll, so it moves with the page content. Takes an optional `scrollContainer`; by default it listens to all scroll events on the document. Scrolling inside the overlay content is ignored. |

### Localization

None. The service has no resource strings.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Escape` | Hides the last visible overlay, in the order the overlays were attached, when its `closeOnEscape` is `true`. The `keydown` event is passed to `closing`, and to `closed` when a close animation runs. Only one overlay closes per key press. |

The service does not move or trap focus. Focus handling is up to the content.

## API

### Methods

`IgxOverlayService`:

| Signature | Description |
|---|---|
| `attach(element: ElementRef, settings?: OverlaySettings): string` | Registers an element and returns the overlay id. Returns `null` and logs a warning when the content cannot be attached. |
| `attach(component: Type<any>, settings?: OverlayCreateSettings): string` | Creates the component in the root scope and registers it. Returns the overlay id. |
| `attach(component: Type<any>, viewContainerRef: ViewContainerRef, settings?: OverlaySettings): string` | Creates the component in `viewContainerRef` and registers it. Returns the overlay id. |
| `show(id: string, settings?: OverlaySettings): void` | Shows the overlay. The optional settings are merged into the overlay settings. |
| `hide(id: string, event?: Event): void` | Hides the overlay. The optional event is passed to `closing`, and to `closed` when a close animation runs. |
| `hideAll(): void` | Hides all overlays. |
| `detach(id: string): void` | Removes the overlay and releases its resources. |
| `detachAll(): void` | Removes all overlays. |
| `reposition(id: string): void` | Positions the content again. Does nothing when the overlay is not visible. |
| `setOffset(id: string, deltaX: number, deltaY: number, offsetMode?: OffsetMode): void` | Translates the content. `OffsetMode.Add` (default) adds the deltas to the current offset; `OffsetMode.Set` replaces it. |

`IPositionStrategy`:

| Signature | Description |
|---|---|
| `position(contentElement: HTMLElement, size?: Size, document?: Document, initialCall?: boolean, target?: Point \| HTMLElement): void` | Positions the content element. |
| `clone(): IPositionStrategy` | Returns a copy of the strategy and its settings. |

`IScrollStrategy`:

| Signature | Description |
|---|---|
| `initialize(document: Document, overlayService: IgxOverlayService, id: string): void` | Initializes the strategy for an overlay. |
| `attach(): void` | Starts listening to scrolling. |
| `detach(): void` | Stops listening to scrolling. |

### Static methods

| Signature | Description |
|---|---|
| `IgxOverlayService.createAbsoluteOverlaySettings(position?: AbsolutePosition, useContainerStrategy?: boolean): OverlaySettings` | Returns non-modal settings with `GlobalPositionStrategy`, or `ContainerPositionStrategy` when `useContainerStrategy` is `true`, `NoOpScrollStrategy` and `closeOnOutsideClick: true`. `position` is `Center` (default, fade animations), `Top` or `Bottom` (slide animations). |
| `IgxOverlayService.createAbsoluteOverlaySettings(position?: AbsolutePosition, outlet?: IgxOverlayOutletDirective \| ElementRef): OverlaySettings` | **Deprecated** since 21.2.0; use the `useContainerStrategy` overload. Uses `ContainerPositionStrategy` and sets `outlet`. |
| `IgxOverlayService.createRelativeOverlaySettings(target: Point \| HTMLElement, position?: RelativePosition, strategy?: RelativePositionStrategy): OverlaySettings` | Returns non-modal settings for `target` with `NoOpScrollStrategy` and `closeOnOutsideClick: true`. `strategy` is `Auto` (default), `Connected` or `Elastic`. `position` is `Default` (below the target, left aligned), `Above`, `Below`, `Before` or `After`. |

### Events

`IgxOverlayService` events are `EventEmitter` properties.

| Name | Type | Description |
|---|---|---|
| `opening` | `EventEmitter<OverlayCancelableEventArgs>` | Emitted before the content is shown and before the open animation. Cancelable. |
| `opened` | `EventEmitter<OverlayEventArgs>` | Emitted after the content is shown and the open animation ends. |
| `closing` | `EventEmitter<OverlayClosingEventArgs>` | Emitted before the content is hidden and before the close animation. Cancelable. `event` holds the click or key event that closed it, if any. |
| `closed` | `EventEmitter<OverlayEventArgs>` | Emitted after the content is hidden and the close animation ends. |
| `contentAppending` | `EventEmitter<OverlayEventArgs>` | Emitted in `attach()` before the content is moved into the overlay. Has `elementRef`, `componentRef` and `settings`; the handler can replace `settings`. |
| `contentAppended` | `EventEmitter<OverlayEventArgs>` | Emitted in `attach()` after the content is moved into the overlay. |
| `animationStarting` | `EventEmitter<OverlayAnimationEventArgs>` | Emitted before the open or close animation starts. Has `animationPlayer` and `animationType` (`'open' \| 'close'`). |

### Types

| Name | Description |
|---|---|
| `HorizontalAlignment` | `Left = -1`, `Center = -0.5`, `Right = 0`. |
| `VerticalAlignment` | `Top = -1`, `Middle = -0.5`, `Bottom = 0`. |
| `AbsolutePosition` | `Bottom`, `Top`, `Center`. |
| `RelativePosition` | `Above`, `Below`, `Before`, `After`, `Default`. |
| `RelativePositionStrategy` | `Connected`, `Auto`, `Elastic`. |
| `OffsetMode` | `Add`, `Set`. |
| `Point` | A class with `x` and `y`. |
| `Size` | `width` and `height`. |
| `OverlayEventArgs` | `id`, `componentRef?`, `elementRef?`, `settings?`, `event?`. |
| `OverlayCancelableEventArgs` | `OverlayEventArgs` with `cancel`. |
| `OverlayClosingEventArgs` | `OverlayEventArgs` with `cancel` and `event`. |
| `OverlayAnimationEventArgs` | `id`, `animationPlayer`, `animationType`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxOverlayOutlet]` (`IgxOverlayOutletDirective`, exported as `overlay-outlet`) | Any element | Marks an element as an overlay outlet for the `outlet` setting. The directive is not marked deprecated, but the `outlet` setting is **deprecated** since 21.2.0; overlays are rendered in place and in the top layer. |

### Theming

The modal backdrop is styled with `overlay-theme()`, which takes `$background-color` for the backdrop color, and is included by the global theme. The theme tokens apply to `.igx-overlay__wrapper--modal` and `.igx-overlay__content--modal`. The wrapper overrides the browser popover styles so that the overlay keeps its own positioning.

## Accessibility

### ARIA support

The service renders no ARIA roles or states. The content shown in the overlay provides its own roles, such as `dialog` or `listbox`. The wrapper has `popover="manual"` so that the browser places it in the top layer.

### RTL support

The service does not mirror positions in right-to-left documents. `Left` and `Right` in `PositionSettings` are physical directions; components that support RTL set them themselves.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Popover API | The wrapper is placed in the top layer only when the browser supports `showPopover()`. Otherwise the overlay is still shown, without the top layer. |
| Scroll position with elastic positioning | A scroll position set in `opening` can be wrong with `ElasticPositionStrategy`, because the content can be resized after that. |
| Fit on show only | `AutoPositionStrategy` and `ElasticPositionStrategy` fit the content when it is shown. `reposition()` and window resize keep the last fit. |
| Close scroll tolerance | The 10 pixel tolerance of `CloseScrollStrategy` cannot be changed. |
| Focus | The service does not trap focus in modal overlays and does not block keyboard interaction with the page. |
| Physical directions | Positions are not mirrored in RTL. |

## References

- [Overlay documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/overlay-main)
- [Position strategies documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/overlay-position)
- [Scroll strategies documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/overlay-scroll)
- [HTML Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API)
- [Angular CDK overlay](https://material.angular.dev/cdk/overlay/overview)
