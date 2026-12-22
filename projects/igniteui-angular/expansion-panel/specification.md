# Expansion Panel specification

- [Expansion Panel specification](#expansion-panel-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Expansion-Panel-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igx-expansion-panel` component shows content in two states: a compact, always visible header with a title and a description, and an expanded body with more detailed content. The user toggles the body by interacting with the header. Several panels can be composed into an accordion (see `igx-accordion`).

### Objectives

- Collapsible body with animated expand and collapse.
- Templatable header, including the expand/collapse icon and its position.
- Option to disable user interaction with the header.
- Configurable animations.

### Acceptance criteria

1. The panel is collapsed by default and the developer can make it expanded initially.
2. The panel expands and collapses on header click, on the keyboard and through the API.
3. The developer can template the header (title, description, icon) and the body.
4. The developer can place the icon at the start or the end of the header, or hide it.
5. The developer can cancel the header interaction and the expand and collapse actions.
6. The developer can change or turn off the animations.
7. A disabled header ignores user interaction and is not in the tab order.

## User stories

### End-user stories

1. As an end user, I want to expand an area, so that I can see more detailed content.
2. As an end user, I want to collapse an area, so that I scroll less to reach further content.
3. As an end user, I want expanding and collapsing to be animated smoothly.
4. As an end user, I want to expand and collapse the area with the keyboard (`Enter`, `Space`, `Alt` + `ArrowDown`, `Alt` + `ArrowUp`).

### Developer stories

1. As a developer, I want a component that expands its content on user interaction and collapses it back, and I want to set its initial state.
2. As a developer, I want to template the header and the body.
3. As a developer, I want to show or hide the expand/collapse icon.
4. As a developer, I want to set the position of the expand/collapse icon.
5. As a developer, I want to provide my own expand/collapse icon.
6. As a developer, I want to compose several panels into an accordion.
7. As a developer, I want to cancel the default header interaction based on my own conditions.

## Functionality

### End-user experience

- The header is always visible and shows the title, the description, any other projected content and the expand/collapse icon.
- The body is rendered only while the panel is expanded and is animated in and out (`growVerIn` / `growVerOut` by default).
- The default icon is the `expand` icon when collapsed and the `collapse` icon when expanded.
- The title and the description show a native tooltip (the `title` attribute) with their `title` attribute or text content.
- A disabled header does not respond to clicks or keys and cannot be focused with `Tab`.

[Design definition](https://www.figma.com/file/GjfbpwcQ1Gh1XEsNwmhHMG/Expansion-Panel)

### Developer experience

```html
<igx-expansion-panel [(collapsed)]="isCollapsed" (contentExpanded)="onExpanded($event)">
    <igx-expansion-panel-header iconPosition="right" (interaction)="onInteraction($event)">
        <igx-expansion-panel-title>Title</igx-expansion-panel-title>
        <igx-expansion-panel-description>Description</igx-expansion-panel-description>
        <igx-expansion-panel-icon>
            <igx-icon>{{ isCollapsed ? 'add' : 'remove' }}</igx-icon>
        </igx-expansion-panel-icon>
    </igx-expansion-panel-header>
    <igx-expansion-panel-body>
        Detailed content, visible only when the panel is expanded.
    </igx-expansion-panel-body>
</igx-expansion-panel>
```

Setting `collapsed` does not play animations and does not emit events. `expand()`, `collapse()` and `toggle()` play the animations and emit the events. Setting `animationSettings` to `null` turns the animations off.

```typescript
this.panel.animationSettings = { openAnimation: slideInLeft, closeAnimation: slideOutRight };
```

Cancel the header interaction or the state change:

```typescript
public onInteraction(event: IExpansionPanelCancelableEventArgs) {
    event.cancel = this.isLocked;
}
```

### Localization

None. The panel has no resource strings.

### Keyboard navigation

The keys apply when the header has focus and is not disabled.

| Keys | Description |
|---|---|
| `Tab` | Moves focus to the header, then to the focusable content of the expanded body. |
| `Enter`, `Space` | Toggles the panel. The default action is prevented unless `interaction` is cancelled. |
| `Alt` + `ArrowDown` | Expands the panel. |
| `Alt` + `ArrowUp` | Collapses the panel. |

## API

### Inputs

`IgxExpansionPanelComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-expansion-panel-{n}` | The `id` attribute of the panel. |
| `collapsed` | `boolean` | `true` | Whether the body is hidden. Does not play animations. Supports two-way binding (`[(collapsed)]`). |
| `animationSettings` | `ToggleAnimationSettings` | `{ openAnimation: growVerIn, closeAnimation: growVerOut }` | The expand and collapse animations. `null` turns them off. |

`IgxExpansionPanelHeaderComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `lv` | `string` | `'3'` | The `aria-level` attribute of the header host. |
| `role` | `string` | `'heading'` | The `role` attribute of the header host. |
| `iconPosition` | `ExpansionPanelHeaderIconPosition` | `'left'` | The position of the icon: `'left' \| 'right' \| 'none'`. `'left'` is the start and `'right'` the end of the header. |
| `disabled` | `boolean` | `false` | Whether the header ignores user interaction. Removes the header from the tab order. |

`IgxExpansionPanelBodyComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `role` | `string` | `'region'` | The `role` attribute of the body. |
| `label` | `string` | `{panel id}-region` | The `aria-label` attribute of the body. |
| `labelledBy` | `string` | The header id | The `aria-labelledby` attribute of the body. Defaults to `{panel id}-header` when the panel has a header. |

### Outputs

`IgxExpansionPanelComponent`:

| Name | Type | Description |
|---|---|---|
| `contentExpanding` | `EventEmitter<IExpansionPanelCancelableEventArgs>` | Emitted before the panel expands. Cancelable. |
| `contentExpanded` | `EventEmitter<IExpansionPanelEventArgs>` | Emitted when the expand animation is done. |
| `contentCollapsing` | `EventEmitter<IExpansionPanelCancelableEventArgs>` | Emitted before the panel collapses. Cancelable. |
| `contentCollapsed` | `EventEmitter<IExpansionPanelEventArgs>` | Emitted when the collapse animation is done. |
| `collapsedChange` | `EventEmitter<boolean>` | Emitted when `collapsed` changes through the API or user interaction; used for two-way binding. |

`IgxExpansionPanelHeaderComponent`:

| Name | Type | Description |
|---|---|---|
| `interaction` | `EventEmitter<IExpansionPanelCancelableEventArgs>` | Emitted on header click or key interaction, before the panel changes. Cancelable. |

`IExpansionPanelEventArgs` has `event` and `owner` (the panel). `IExpansionPanelCancelableEventArgs` adds `cancel`.

### Methods

`IgxExpansionPanelComponent`:

| Signature | Description |
|---|---|
| `expand(evt?: Event): void` | Expands the panel with animation. Does nothing when it is already expanded. |
| `collapse(evt?: MouseEvent \| KeyboardEvent): void` | Collapses the panel with animation. Does nothing when it is already collapsed or collapsing. |
| `toggle(evt?: MouseEvent \| KeyboardEvent): void` | Expands a collapsed panel and collapses an expanded one. |
| `open(evt?: MouseEvent \| KeyboardEvent): void` | Same as `expand()`. |
| `close(evt?: MouseEvent \| KeyboardEvent): void` | Same as `collapse()`. |

### Properties

| Name | Type | Description |
|---|---|---|
| `IgxExpansionPanelHeaderComponent.id` | `string` | The id of the header button element: `{panel id}-header`. |
| `IgxExpansionPanelHeaderComponent.panel` | `IgxExpansionPanelBase` | The panel the header belongs to. |
| `IgxExpansionPanelHeaderComponent.iconRef` | `ElementRef` | The rendered icon element (custom or default); `null` when `iconPosition` is `'none'`. |
| `IgxExpansionPanelBodyComponent.panel` | `IgxExpansionPanelBase` | The panel the body belongs to. |
| `IgxExpansionPanelBodyComponent.element` | `ElementRef` | The body element. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-expansion-panel-header` | Content of `igx-expansion-panel` | The always visible header. |
| `igx-expansion-panel-body` | Content of `igx-expansion-panel` | The content shown only while the panel is expanded. |
| `igx-expansion-panel-title` | Content of the header | The title. Shows a tooltip with its text. |
| `igx-expansion-panel-description` | Content of the header | The description, after the title. Shows a tooltip with its text. |
| `igx-expansion-panel-icon` | Content of the header | Replaces the default expand/collapse icon. |

`IGX_EXPANSION_PANEL_DIRECTIVES` contains all of the above. `IgxExpansionPanelModule` is kept for backward compatibility.

### Theming

The panel is styled with `expansion-panel-theme()` and applied with the `tokens()` mixin. The theme controls the header and body backgrounds, the title, description and icon colors (including the focused and disabled states) and the border radius.

## Accessibility

### ARIA support

- The panel host has `aria-expanded` that reflects its state.
- The header host has `role="heading"` (`role` input) and `aria-level="3"` (`lv` input).
- The inner header element has `role="button"`, `tabindex="0"` (removed when disabled), `aria-expanded`, `aria-disabled` and `aria-controls` set to the panel id.
- The body has `role="region"`, `aria-label` (default `{panel id}-region`) and `aria-labelledby` (default: the header id).

### RTL support

The icon position classes use the inline start and end, so `'left'` places the icon at the start and `'right'` at the end of the header in both directions.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| `collapsed` does not animate | Use `expand()`, `collapse()` or `toggle()` to play animations and emit events. |
| Body is not in the DOM while collapsed | The body is projected only while the panel is expanded. |

## References

- [Expansion Panel documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/expansion-panel)
- [Accordion specification](../accordion/specification.md)
- [Design definition](https://www.figma.com/file/GjfbpwcQ1Gh1XEsNwmhHMG/Expansion-Panel)
