# Splitter specification

- [Splitter specification](#splitter-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Splitter-Specification) and updated to the current implementation (22.4.0) |

## Overview

The splitter (`igx-splitter`) is a layout component that splits the view horizontally or vertically into two or more areas called panes (`igx-splitter-pane`). A splitter bar between every two neighboring panes lets the user resize them by dragging or with the keyboard, and collapse or expand them.

### Objectives

- Lay out two or more panes side by side (horizontal) or stacked (vertical).
- Let the user resize and collapse panes with the pointer and the keyboard.
- Let the developer set the initial, minimum and maximum size of each pane, and turn off resizing or collapsing.
- Support nesting splitters to build complex layouts.

### Acceptance criteria

1. The panes are laid out in a row when `type` is `SplitterType.Horizontal` (the default) and in a column when it is `SplitterType.Vertical`.
2. A splitter bar is rendered between every two neighboring panes.
3. Dragging a splitter bar resizes the two panes next to it, within their `minSize` and `maxSize`, and emits `resizeStart`, `resizing` and `resizeEnd`.
4. The arrow keys on a focused splitter bar resize the panes by 10px per key press; `Ctrl` + arrow keys collapse or expand a pane.
5. The expander buttons on a splitter bar collapse and expand the panes next to it, unless `nonCollapsible` is set.
6. A pane with `resizable` set to `false`, or next to a collapsed pane, cannot be resized through its splitter bars.
7. Splitters can be nested in the panes of other splitters.

## User stories

### End-user stories

As an end user, I want to:

- see two or more content areas side by side with a divider between them, for example a design surface and its code view;
- resize the panes by dragging the splitter bar;
- focus the splitter bar with the keyboard and resize the panes with the arrow keys;
- scroll the content of a pane when it does not fit in it;
- collapse and expand panes.

### Developer stories

As a developer, I want to:

- render arbitrary content in a splitter pane;
- lay out the panes horizontally or vertically with an orientation property;
- set a default size for each pane;
- set a minimum and maximum size for each pane;
- make a pane not resizable, so that the user cannot drag its splitter bars;
- hide the collapse buttons, so that the user cannot collapse the panes;
- nest a splitter in a pane of another splitter.

## Functionality

### End-user experience

The panes are separated by splitter bars. Each bar has a drag handle in the middle and an expander (arrow) at each side of the handle:

- Dragging the bar resizes the two neighboring panes. The cursor changes to `col-resize` (horizontal splitter) or `row-resize` (vertical splitter) over a bar that can resize its panes.
- Clicking the start expander collapses the previous pane, or, when the next pane is collapsed, expands it. Clicking the end expander collapses the next pane, or, when the previous pane is collapsed, expands it. An expander that has nothing to do is hidden: the start expander when the previous pane is collapsed and the next is not, and the end expander when the next pane is collapsed and the previous is not.
- A collapsed pane is hidden (`display: none`), and the neighboring panes take its space.
- A pane scrolls its content when the content does not fit (`overflow: auto`).
- The bar thickness, the drag handle and the expanders follow `--ig-size` (small by default).

Design hand-off from the original specification:

- [Splitter with a design surface and a code view](https://i.ibb.co/7gn6p94/Dark-Panels.png)
- [Splitter with the left pane collapsed](https://i.ibb.co/vjYgQW2/Dark-Collapsed.png)
- [Light theme of a collapsed splitter](https://i.ibb.co/RPKWdCH/light.png)

### Developer experience

Define the panes as `igx-splitter-pane` children of `igx-splitter`. Import `IGX_SPLITTER_DIRECTIVES` (standalone) or `IgxSplitterModule`.

```html
<igx-splitter [type]="SplitterType.Vertical" (resizeEnd)="saveLayout($event)">
    <igx-splitter-pane size="30%" minSize="200px">Navigation</igx-splitter-pane>
    <igx-splitter-pane [(collapsed)]="detailsHidden">Details</igx-splitter-pane>
</igx-splitter>
```

Nest a splitter in a pane to build a more complex layout:

```html
<igx-splitter>
    <igx-splitter-pane>
        <igx-splitter [type]="SplitterType.Vertical">
            <igx-splitter-pane>...</igx-splitter-pane>
            <igx-splitter-pane>...</igx-splitter-pane>
        </igx-splitter>
    </igx-splitter-pane>
    <igx-splitter-pane>...</igx-splitter-pane>
</igx-splitter>
```

- `size`, `minSize` and `maxSize` accept pixel or percentage values. Percentages are relative to the splitter size.
- When a resize ends, the pane `size` is updated in the units the pane is sized in: percentage for `auto` and percentage sizes, pixels otherwise.
- Changing `type` at runtime resets the pane sizes to `auto`.
- Set `nonCollapsible` on the splitter to hide the expanders and turn off collapsing with `Ctrl` + arrow keys. Panes can still be collapsed through `collapsed` and `toggle()`.

### Localization

None. The splitter has no resource strings.

### Keyboard navigation

The keys work on a focused splitter bar. Arrow keys that do not match the orientation do nothing. Every arrow key and `Ctrl` + arrow key is prevented and does not propagate, also when it does not match the orientation; other keys propagate. Arrow keys combined with `Shift`, `Alt` or `Meta`, and `Ctrl` + arrow keys combined with another modifier, are not handled, not prevented and propagate.

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves the focus to the next / previous splitter bar that is in the tab order. |
| `Arrow Left` / `Arrow Right` | Horizontal splitter: moves the bar 10px left / right, resizing the two panes. Emits `resizeStart`, `resizing` and `resizeEnd`. Repeats while held. |
| `Arrow Up` / `Arrow Down` | Vertical splitter: moves the bar 10px up / down, resizing the two panes. Emits `resizeStart`, `resizing` and `resizeEnd`. Repeats while held. |
| `Ctrl` + `Arrow Left` / `Ctrl` + `Arrow Up` | Expands the next pane if it is collapsed, otherwise collapses the previous pane. Does nothing when `nonCollapsible` is set. Acts once while held. |
| `Ctrl` + `Arrow Right` / `Ctrl` + `Arrow Down` | Expands the previous pane if it is collapsed, otherwise collapses the next pane. Does nothing when `nonCollapsible` is set. Acts once while held. |

## API

### Inputs

`IgxSplitterComponent` (`igx-splitter`)

| Name | Type | Default | Description |
|---|---|---|---|
| `type` | `SplitterType` | `SplitterType.Horizontal` | The orientation. `Horizontal` lays the panes out in a row, `Vertical` in a column. Changing it resets the pane sizes. |
| `nonCollapsible` | `boolean` | `false` | Hides the expanders of the splitter bars and turns off collapsing with `Ctrl` + arrow keys. |

`IgxSplitterPaneComponent` (`igx-splitter-pane`)

| Name | Type | Default | Description |
|---|---|---|---|
| `size` | `string` | `'auto'` | The size of the pane, in `px` or `%`. Nullish values fall back to `'auto'`. Updated when a resize ends. |
| `minSize` | `string` | `undefined` | The minimum size of the pane while resizing, in `px` or `%` of the splitter size. |
| `maxSize` | `string` | `undefined` | The maximum size of the pane while resizing, in `px` or `%` of the splitter size. |
| `resizable` | `boolean` | `true` | When `false`, the splitter bars next to the pane cannot resize it. |
| `collapsed` | `boolean` | `false` | Whether the pane is collapsed (hidden). Supports two-way binding with `collapsedChange`. |

### Outputs

`IgxSplitterComponent`

| Name | Type | Description |
|---|---|---|
| `resizeStart` | `EventEmitter<ISplitterBarResizeEventArgs>` | Emitted when a drag or a keyboard resize starts. The arguments hold the `pane` before the bar and its `sibling` after it. |
| `resizing` | `EventEmitter<ISplitterBarResizeEventArgs>` | Emitted while the panes are resized. |
| `resizeEnd` | `EventEmitter<ISplitterBarResizeEventArgs>` | Emitted when the resize ends and the pane sizes are updated. |

`IgxSplitterPaneComponent`

| Name | Type | Description |
|---|---|---|
| `collapsedChange` | `EventEmitter<boolean>` | Emitted when the `collapsed` state changes, also when it is set through the input. |

### Methods

`IgxSplitterPaneComponent`

| Signature | Description |
|---|---|
| `toggle(): void` | Toggles the collapsed state of the pane. |

### Properties

`IgxSplitterComponent`

| Name | Type | Description |
|---|---|---|
| `panes` | `QueryList<IgxSplitterPaneComponent>` | The panes of the splitter. |
| `document` | `Document` | The document the splitter is rendered in. |

Exported types: `SplitterType` (`Horizontal`, `Vertical`), `ISplitterBarResizeEventArgs` (`pane`, `sibling`), `IGX_SPLITTER_DIRECTIVES`, `IgxSplitterModule`.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-splitter` | None | The splitter container. |
| `igx-splitter-pane` | None | A pane. Its content is projected as is. Only `igx-splitter-pane` children of the splitter are rendered. |
| `igx-splitter-bar` | None | Rendered by the splitter between neighboring panes. Not used directly. |

### Theming

The splitter is styled with the `splitter-theme()` Sass function. The bar, the drag handle and the expanders follow `--ig-size`; `--ig-splitter-size` sets the small size, and the medium and large steps add to it. The focused splitter bar shows a focus ring in the theme `focus-color`.

## Accessibility

### ARIA support

- `igx-splitter` has `aria-orientation` set to `horizontal` or `vertical`, by `type`.
- Each splitter bar has `role="separator"` and `aria-orientation` set to `horizontal` or `vertical`, by the splitter `type`.
- A splitter bar has `tabindex="0"` while it can resize or collapse its panes. It is removed from the tab order only when `nonCollapsible` is set and one of its panes is collapsed or not `resizable`.

### RTL support

In a `[dir="rtl"]` context, a horizontal splitter gets `flex-direction: row-reverse`, so the panes keep their left-to-right order and the arrow keys and drag work as in LTR.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The splitter has no size of its own. | Give the splitter a width and height, or place it in a container that sizes it. |
| Panes are not mirrored in RTL. | A horizontal splitter keeps the left-to-right pane order. |
| The expanders are not focusable. | Collapse and expand panes with the keyboard through `Ctrl` + arrow keys on the focused splitter bar. |
| `aria-valuenow`, `aria-valuemin` and `aria-valuemax` are not rendered. | The splitter bar does not expose its position to assistive technologies. |

## References

- [Splitter documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/splitter)
- [WAI-ARIA separator role](https://www.w3.org/TR/wai-aria-1.1/#separator)
- [WAI-ARIA window splitter pattern](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/)
- [README](README.md)
