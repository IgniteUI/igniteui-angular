# Tooltip specification

- [Tooltip specification](#tooltip-specification)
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
    - [Positioning and arrow](#positioning-and-arrow)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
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
| 1 | 2026-12-03 | Moved from the wiki (Tooltip-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igxTooltip` and `igxTooltipTarget` directives show a tooltip for an element. `igxTooltip` makes an element a tooltip; it extends `igxToggle` and is shown in an overlay. `igxTooltipTarget` marks the element that has the tooltip; it extends `igxToggleAction` and adds the show and hide interactions, delays, the arrow and the sticky mode. A target can also show a plain text tooltip without an `igxTooltip` element.

```html
<button igxButton [igxTooltipTarget]="tooltipRef">Hover me</button>
<span #tooltipRef="tooltip" igxTooltip>Hello there, I am a tooltip!</span>
```

### Objectives

- Show a tooltip when the end user hovers the target, and hide it when the pointer leaves.
- Let the developer show and hide the tooltip from code.
- Let the developer configure the delays, the position, the triggers, an arrow, and disable the tooltip.
- Support simple text and rich content.
- Support a sticky mode, where the end user closes the tooltip with a close button or `Escape`.

### Acceptance criteria

1. The tooltip is initially hidden.
2. The tooltip is shown after `showDelay` when the target is hovered, and hidden after `hideDelay` when the pointer leaves the target.
3. The tooltip stays open while the pointer is over the tooltip.
4. `showTooltip()` and `hideTooltip()` show and hide the tooltip without the delays.
5. The default position is below the target, centered.
6. `tooltipShow` and `tooltipHide` are emitted and can be canceled.
7. `Escape` closes the tooltip.
8. A disabled tooltip is not shown by interaction.
9. In sticky mode, the tooltip shows a close button and is not hidden when the pointer leaves.
10. One tooltip can be used by several targets.

## User stories

### End-user stories

- As an end user, I want to see a tooltip when I hover an element, and have it hidden when I stop hovering.
- As an end user, I want to move the pointer to the tooltip and interact with its content.
- As an end user, I want to close any tooltip with `Escape`.

### Developer stories

- As a developer, I want to show a tooltip for an element on hover, and hide it when the element is no longer hovered.
- As a developer, I want to show and hide the tooltip from code.
- As a developer, I want to set the delays before the tooltip is shown and hidden.
- As a developer, I want to set the position of the tooltip and show an arrow.
- As a developer, I want to choose the events that show and hide the tooltip.
- As a developer, I want to provide a plain text or any custom content.
- As a developer, I want to disable the tooltip.
- As a developer, I want a sticky tooltip that the end user closes, with a default or custom close button.

## Functionality

### End-user experience

The tooltip is a small overlay next to its target, below and centered by default, with an offset of 6px. It opens with a scale-in animation (150ms) and closes with a fade-out (75ms). A plain text tooltip has a maximum width of 200px; a tooltip with custom content has no maximum width. When the tooltip does not fit in the viewport, it is repositioned. A sticky tooltip shows a close icon (`close`) after its content.

### Developer experience

Import `IgxTooltipDirective` and `IgxTooltipTargetDirective` (`IGX_TOOLTIP_DIRECTIVES`, or `IgxTooltipModule`) from `igniteui-angular/directives`.

```html
<!-- Plain text tooltip -->
<igx-icon igxTooltipTarget [tooltip]="'Infragistics Inc. HQ'">info</igx-icon>

<!-- Rich content, delays, arrow and position -->
<button igxButton #target="tooltipTarget" [igxTooltipTarget]="tooltipRef"
    [showDelay]="500" [hideDelay]="500" [hasArrow]="true" [positionSettings]="topSettings">Hover me</button>
<div #tooltipRef="tooltip" igxTooltip>
    <h3>Title</h3>
    <p>Details</p>
</div>

<!-- Custom triggers -->
<igx-icon [igxTooltipTarget]="tooltipRef" showTriggers="click,focus" hideTriggers="keypress,blur">info</igx-icon>

<!-- Sticky tooltip with a custom close button -->
<igx-icon [igxTooltipTarget]="tooltipRef" [sticky]="true" [closeButtonTemplate]="customClose">info</igx-icon>
<ng-template #customClose>
    <button igxButton>Close</button>
</ng-template>
```

Show and hide:

- The target listens for the `showTriggers` (default `pointerenter`) and `hideTriggers` (default `pointerleave,click`) events. Triggers are separated by commas or spaces.
- A show trigger emits `tooltipShow` and then shows the tooltip after `showDelay`. When the trigger is a hover event (`mouseenter`, `mouseover`, `pointerenter`, `pointerover`) and the target is no longer hovered when the delay ends, the tooltip is not shown.
- A hide trigger hides the tooltip after a fixed 180ms plus `hideDelay`. `tooltipHide` is emitted when the tooltip starts closing.
- A hide trigger, or a click on the target, before the tooltip is shown cancels the pending show. When the same event is both a show and a hide trigger, it toggles the tooltip.
- The tooltip element itself always uses `pointerenter` and `pointerleave`: hovering the tooltip keeps it open, leaving it hides it.
- `showTooltip()` emits `tooltipShow` and shows the tooltip without `showDelay`. `hideTooltip()` hides it without `hideDelay`.
- When `tooltipDisabled` is `true`, show triggers, hide triggers and `showTooltip()` do nothing; `hideTooltip()` still hides the tooltip.
- The tooltip is hidden when its target is destroyed.

Sticky mode:

- When `sticky` is `true`, a close button is appended to the tooltip when it is shown, and the tooltip `role` becomes `status`.
- Hide triggers do not hide a sticky tooltip, and a sticky tooltip that is shown is not shown again by a show trigger. It is hidden by the close button (after `hideDelay`), by `Escape`, or by `hideTooltip()`.
- `closeButtonTemplate` replaces the default close icon. It is rendered only in sticky mode.

Several targets:

- One `igxTooltip` can be assigned to several targets. When another target shows it, it is closed at once for the previous target and shown for the new one, with the new target's settings (arrow, sticky state, close button).
- Changes to `sticky` or `closeButtonTemplate` of a target that does not currently own the tooltip do not change the tooltip.

Overlay:

- The target uses the `TooltipPositionStrategy` with `positionSettings`, the `AbsoluteScrollStrategy`, `closeOnOutsideClick: false` and `closeOnEscape: true`. `overlaySettings` are merged over these defaults.

### Positioning and arrow

`positionSettings` are merged over the default settings (bottom, centered, offset 6, scale-in and fade-out animations). The arrow is a `span[data-arrow]` inside the tooltip element; it is hidden unless `hasArrow` is `true`. The `TooltipPositionStrategy` places it from the placement that matches the position settings:

| Placement | Horizontal direction | Horizontal start point | Vertical direction | Vertical start point |
|---|---|---|---|---|
| `top` | `Center` | `Center` | `Top` | `Top` |
| `top-start` | `Right` | `Left` | `Top` | `Top` |
| `top-end` | `Left` | `Right` | `Top` | `Top` |
| `bottom` | `Center` | `Center` | `Bottom` | `Bottom` |
| `bottom-start` | `Right` | `Left` | `Bottom` | `Bottom` |
| `bottom-end` | `Left` | `Right` | `Bottom` | `Bottom` |
| `right` | `Right` | `Right` | `Middle` | `Middle` |
| `right-start` | `Right` | `Right` | `Bottom` | `Top` |
| `right-end` | `Right` | `Right` | `Top` | `Bottom` |
| `left` | `Left` | `Left` | `Middle` | `Middle` |
| `left-start` | `Left` | `Left` | `Bottom` | `Top` |
| `left-end` | `Left` | `Left` | `Top` | `Bottom` |

When the settings match none of these, the arrow is placed as for `bottom`. The arrow gets the `igx-tooltip--top`, `igx-tooltip--bottom`, `igx-tooltip--left` or `igx-tooltip--right` class. To place the arrow differently, extend `TooltipPositionStrategy` and override `positionArrow(arrow: HTMLElement, arrowFit: ArrowFit)`:

```typescript
export class CustomStrategy extends TooltipPositionStrategy {
    public override positionArrow(arrow: HTMLElement, arrowFit: ArrowFit): void {
        Object.assign(arrow.style, {
            left: '-0.25rem',
            transform: 'rotate(-45deg)',
            [arrowFit.direction]: '-0.25rem',
        });
    }
}
```

### Localization

None. The directives have no resource strings. The default close icon is hidden from assistive technology and has no text.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Escape` | Closes the last visible overlay in the order the overlays were attached, which is the tooltip when it is the most recently attached visible overlay, including a sticky tooltip. |

Keyboard events such as `focus`, `blur` or `keypress` can show or hide the tooltip when they are set as `showTriggers` or `hideTriggers`.

## API

### Inputs

`IgxTooltipTargetDirective`:

| Name | Type | Default | Description |
|---|---|---|---|
| `igxTooltipTarget` | `IgxTooltipDirective` | `undefined` | The tooltip of the target. Values that are not an `IgxTooltipDirective` are ignored. |
| `tooltip` | `string` | `undefined` | A plain text tooltip. Used only when no `igxTooltipTarget` is set; it creates an `igx-tooltip` element with the text. |
| `showDelay` | `number` | `200` | The milliseconds before the tooltip is shown by a show trigger. |
| `hideDelay` | `number` | `300` | The milliseconds before the tooltip is hidden by a hide trigger or the close button. |
| `tooltipDisabled` | `boolean` | `false` | Prevents showing the tooltip by interaction and by `showTooltip()`. |
| `hasArrow` | `boolean` | `false` | Shows the arrow of the tooltip. |
| `sticky` | `boolean` | `false` | Keeps the tooltip open until the close button, `Escape` or `hideTooltip()` closes it. |
| `closeButtonTemplate` (`closeTemplate`) | `TemplateRef<any>` | `undefined` | Replaces the default close icon in sticky mode. |
| `positionSettings` | `PositionSettings` | `TooltipPositionSettings` | The position and animation settings of the tooltip. |
| `showTriggers` | `string` | `'pointerenter'` | The events on the target that show the tooltip, separated by commas or spaces. |
| `hideTriggers` | `string` | `'pointerleave,click'` | The events on the target that hide the tooltip, separated by commas or spaces. |
| `overlaySettings` | `OverlaySettings` | `undefined` | Inherited from `igxToggleAction`. Merged over the tooltip overlay defaults. |
| `igxToggleOutlet` (`outlet`) | `IgxOverlayOutletDirective \| ElementRef` | `undefined` | Inherited. The overlay outlet. **Deprecated** since 21.2.0; overlays use the HTML Popover API, so define the tooltip in the intended DOM position or use the `container` overlay setting. |

`IgxTooltipDirective`:

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-tooltip-${n}` | The id of the tooltip, bound to the `id` attribute. |
| `context` | `any` | `undefined` | Any data related to the tooltip. |
| `role` | `'tooltip' \| 'status'` | `'tooltip'` | The `role` attribute of the tooltip. Set to `status` while a sticky target owns it. |

### Outputs

`IgxTooltipTargetDirective`:

| Name | Type | Description |
|---|---|---|
| `tooltipShow` | `EventEmitter<ITooltipShowEventArgs>` | Emitted before the countdown to showing the tooltip, and by `showTooltip()`. Set `cancel` to `true` to prevent showing. |
| `tooltipHide` | `EventEmitter<ITooltipHideEventArgs>` | Emitted when the tooltip starts closing for this target. Set `cancel` to `true` to keep it open. |

`IgxTooltipDirective` inherits `opening`, `opened`, `closing`, `closed` and `appended` from `igxToggle`.

### Methods

`IgxTooltipTargetDirective`:

| Signature | Description |
|---|---|
| `showTooltip(): void` | Shows the tooltip without `showDelay`. Emits `tooltipShow`. Does nothing when `tooltipDisabled` is `true`. |
| `hideTooltip(): void` | Hides the tooltip without `hideDelay`. |

`IgxTooltipDirective`:

| Signature | Description |
|---|---|
| `markForCheck(): void` | Marks the tooltip for change detection. |
| `open(overlaySettings?)`, `close()`, `toggle(overlaySettings?)`, `reposition()`, `setOffset(deltaX, deltaY, offsetMode?)` | Inherited from `igxToggle`. |

### Properties

`IgxTooltipTargetDirective`:

| Name | Type | Description |
|---|---|---|
| `nativeElement` | `any` | Read-only. The target element. |
| `tooltipHidden` | `boolean` | Read-only. `true` when there is no tooltip or it is hidden. |

`IgxTooltipDirective`:

| Name | Type | Description |
|---|---|---|
| `arrow` | `HTMLElement` | Read-only. The arrow element. |
| `overlayId` | `string` | Read-only. Inherited. The id of the overlay that shows the tooltip. |

### Types

| Name | Description |
|---|---|
| `ITooltipShowEventArgs` | `target: IgxTooltipTargetDirective`, `tooltip: IgxTooltipDirective`, `cancel: boolean`, `owner?`. |
| `ITooltipHideEventArgs` | `target: IgxTooltipTargetDirective`, `tooltip: IgxTooltipDirective`, `cancel: boolean`, `owner?`. |
| `TooltipPositionStrategy` | Extends `AutoPositionStrategy`. Positions the tooltip and its arrow. `positionArrow(arrow, arrowFit)` can be overridden. |
| `ArrowFit` | `arrowRect`, `tooltipRect`, `direction` (`'top' \| 'bottom' \| 'right' \| 'left'`, the direction the arrow points), `top`, `left`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxTooltip]` | None | `IgxTooltipDirective`. Exported as `tooltip`. |
| `[igxTooltipTarget]` | None | `IgxTooltipTargetDirective`. Exported as `tooltipTarget`. |
| `closeButtonTemplate` | None | A `TemplateRef` rendered as the close button in sticky mode. |
| `IGX_TOOLTIP_DIRECTIVES` | None | Both directives, for standalone imports. |
| `IgxTooltipModule` | None | `NgModule` that exports both directives, kept for backwards compatibility. |

### Theming

The tooltip is styled with `tooltip-theme()`, which sets the `$background`, the `$text-color` (derived from the background when not set), the `$border-radius` and the `$shadow`. The shown tooltip has the `igx-tooltip` class and the hidden one `igx-tooltip--hidden`. The arrow has the `igx-tooltip--top`, `igx-tooltip--bottom`, `igx-tooltip--left` or `igx-tooltip--right` class. A plain text tooltip (`[data-default]`) has a maximum width of 200px.

## Accessibility

### ARIA support

- The tooltip has `role="tooltip"`, or `role="status"` in sticky mode, and an `id`.
- The hidden tooltip has `aria-hidden="true"` (from `igxToggle`).
- The default close icon has `aria-hidden="true"`.
- The target gets no ARIA attributes. To associate the tooltip with the target, set `aria-describedby` on the target to the tooltip `id`.

### RTL support

The tooltip has no direction-dependent behavior. Positions and the arrow use physical directions (`left`, `right`), so the developer chooses the position settings for an RTL layout.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Custom position strategies and the arrow. | With `hasArrow`, a custom `overlaySettings.positionStrategy` must extend `TooltipPositionStrategy`, or the arrow is not positioned. |
| Unknown position settings. | The arrow is placed as for the `bottom` placement. |
| Triggers apply to the target only. | The tooltip element always uses `pointerenter` and `pointerleave`. |
| `hideDelay` is not the full hide delay. | A fixed 180ms is added before `hideDelay` on a hide trigger. |
| `tooltipDisabled` also blocks `showTooltip()`. | `hideTooltip()` still works. |
| The close button is not focusable. | The default close icon is not a button; sticky tooltips are closed with the pointer, `Escape` or the API. A custom template can provide a button. |
| The target gets no ARIA attributes. | Set `aria-describedby` on the target. |

## References

- [Tooltip README](README.md)
- [Tooltip documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/tooltip)
- [Toggle directive](../toggle/README.md)
