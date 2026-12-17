# Column resizing specification

- [Column resizing specification](#column-resizing-specification)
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
    - [Grid types](#grid-types)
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
| 1 | 2026-12-04 | Moved from the wiki (Column-Resizing) and updated to the current implementation (22.4.0) |

## Overview

Fixed column widths do not always fit the content: some cells are cut off and some columns waste space. Column resizing lets the end user change the width of a column by dragging the edge of its header, and auto-size it to its content with a double click. The resizing is deferred: while the end user drags, a resize line shows the new edge, and the column takes its new width only when the drag ends.

The developer enables resizing per column, limits it with a minimum and a maximum width, auto-sizes columns in code, and can size columns to their content when they are first rendered with the `auto` width.

### Objectives

- Let the end user resize columns by dragging the header edge, within limits set by the developer.
- Let the end user and the developer auto-size a column to its widest visible content.
- Support widths in pixels and in percentages, and keep a percentage width in percentages after resizing.
- Notify the developer when a column is resized.

### Acceptance criteria

1. A column with `resizable` set to `true` renders a resize handle at the end edge of its header, with the `col-resize` cursor.
2. Pressing and dragging the handle shows a resize line that cannot go beyond the `minWidth` and `maxWidth` of the column; releasing the pointer applies the new width.
3. Double-clicking the handle auto-sizes the column to the widest visible cell or header, within `minWidth` and `maxWidth`.
4. `autosize()` auto-sizes a column in code; `width="auto"` sizes a column to its content when it is first rendered.
5. `columnResized` is emitted with the previous and the new width.
6. A column with a percentage width keeps a percentage width after resizing and auto-sizing.

## User stories

### End-user stories

- As an end user, I want to resize columns, so that their content fits better.
- As an end user, I want a cursor that shows where I can resize a column.
- As an end user, I want to see the new edge of the column while I drag, so that I resize precisely.
- As an end user, I want to auto-size a column by double-clicking its edge, so that I see all its content.
- As an end user, I want to resize pinned columns and the columns of column groups.

### Developer stories

- As a developer, I want to choose which columns the end user can resize.
- As a developer, I want to set the minimum and maximum width of a column, so that it cannot be resized too much.
- As a developer, I want to auto-size columns to their content in code, or when they are first rendered.
- As a developer, I want to be notified when a column is resized.
- As a developer, I want to style the resize line.

## Functionality

### End-user experience

Resizing:

- A resizable column has a resize handle at the end edge of its header. The handle shows the `col-resize` cursor.
- Pressing the main mouse button on the handle shows the resize line, a vertical line over the header and the body, at the pointer position. The line follows the pointer but stops at the positions that match `minWidth` and `maxWidth`.
- Releasing the mouse button hides the line and sets the new width of the column. The grid updates its layout and shows a horizontal scrollbar when the columns no longer fit.
- A column narrower than its minimum width cannot be made narrower.

Auto-sizing:

- Double-clicking the handle sets the width of the column to the width of its widest visible cell or its header, including the filtering cell of the quick filtering row, limited by `minWidth` and `maxWidth`. Only the rendered (visible) rows are measured.
- When `autosizeHeader` is `false`, the header is not measured.

Width units:

- With a pixel width, the new width is in pixels. With a percentage width, the new width is converted to a percentage of the grid width, so the column stays responsive; the result can differ slightly from the drop position.
- `minWidth` and `maxWidth` can be in pixels or percentages, independently of `width`.

Default minimum width: when `minWidth` is not set, the minimum width depends on the size of the grid: `80px` (large), `64px` (medium) or `56px` (small).

Pinned columns can be resized like the other columns; resizing changes the width of the pinned area, and the pinned area is not limited in width.

Column groups have no resize handle. A column group is as wide as its visible children, so resizing a child column resizes the group header. In a multi-row layout grid, resizing a column of a column layout distributes the change over the columns that end at the same edge, within their minimum and maximum widths; see the [multi-row layout specification](../multi-row-layout.specification.md).

### Developer experience

Enable resizing and limit the width:

```html
<igx-grid [data]="data" (columnResized)="onColumnResized($event)">
    <igx-column field="ID" width="100px" [resizable]="true" minWidth="60px" maxWidth="230px"></igx-column>
    <igx-column field="Name" width="20%" [resizable]="true" minWidth="60px"></igx-column>
    <igx-column field="Description" width="auto" [resizable]="true"></igx-column>
</igx-grid>
```

```typescript
public onColumnResized(event: IColumnResizeEventArgs) {
    console.log(`${event.column.field}: ${event.prevWidth} -> ${event.newWidth}`);
}
```

Auto-size in code:

```typescript
const column = this.grid.getColumnByName('Name');
column.autosize();      // by the visible cells and the header
column.autosize(true);  // by the header only
```

`width="auto"` sizes the column to the widest cell or header in view when the column is first rendered, and keeps that width while scrolling. `recalculateAutoSizes()` on the grid measures the `auto` columns again, for example after the data changes.

`columnWidth` on the grid sets the default width of the columns that have no `width`.

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. |
| `igx-tree-grid` | Supported. |
| `igx-hierarchical-grid` | Supported for the root grid and the child grids. The columns of a child grid are declared on its `igx-row-island`. |
| `igx-pivot-grid` | The pivot grid resizes its row dimension headers with its own resize handle and line; see the [pivot grid specification](../../../pivot-grid/specification.md). |

### Localization

None. Resizing has no text.

### Keyboard navigation

Resizing and auto-sizing need a mouse; there are no keyboard shortcuts for them. Use `autosize()` or `width` to size columns in code.

## API

### Inputs

`IgxColumnComponent` (`igx-column`):

| Name | Type | Default | Description |
|---|---|---|---|
| `resizable` | `boolean` | `false` | Renders the resize handle, so the end user can resize and auto-size the column. |
| `width` | `string` | The grid `columnWidth`, or a width computed from the grid width | The width of the column in pixels (`'100px'` or `'100'`), in percentages (`'20%'`), or `'auto'` to size it to its content. Supports two-way binding with `widthChange`. On a column group it is read-only and returns the sum of the widths of the visible children. |
| `minWidth` | `string` | `''` | The minimum width for resizing and auto-sizing, in pixels or percentages. Values that do not start with a number are ignored. When empty, the default minimum width of the grid size is used. |
| `maxWidth` | `string` | `undefined` | The maximum width for resizing and auto-sizing, in pixels or percentages. |
| `autosizeHeader` | `boolean` | `true` | Whether auto-sizing includes the header. When `false`, auto-sizing measures only the cells. |

Grid (`IgxGridBaseDirective`; `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid`, `igx-row-island`):

| Name | Type | Default | Description |
|---|---|---|---|
| `columnWidth` | `string` | `undefined` | The default width of the columns without `width`. |

### Outputs

`IgxColumnComponent`:

| Name | Type | Description |
|---|---|---|
| `widthChange` | `EventEmitter<string>` | Emitted when `width` is set, with the new width. |

Grid:

| Name | Type | Description |
|---|---|---|
| `columnResized` | `EventEmitter<IColumnResizeEventArgs>` | Emitted after the end user resizes a column by dragging (only when the width changes) or auto-sizes it with a double click. Not emitted by `autosize()` or when `width` is set in code. |

### Methods

`IgxColumnComponent`:

| Signature | Description |
|---|---|
| `autosize(byHeaderOnly = false): void` | Sets the width to the widest visible cell or header, within `minWidth` and `maxWidth`; with `byHeaderOnly`, to the width of the header. A percentage width stays in percentages. Does nothing on a column group. |

Grid:

| Signature | Description |
|---|---|
| `recalculateAutoSizes(): void` | Measures again the columns with `width="auto"`. |

### Properties

None beyond the inputs.

### Event arguments

| Name | Members | Description |
|---|---|---|
| `IColumnResizeEventArgs` | `column: ColumnType`, `prevWidth: string`, `newWidth: string`, `owner?` | The resized column, its width before the resize and its new width. |

### Templates and directives

None. The resize handle and the resize line are rendered by the grid.

### Theming

Resizing is styled with `grid-theme()`: `$resize-line-color` sets the color of the resize line. The handle has the `igx-grid-th__resize-handle` class and the line the `igx-grid-th__resize-line` class.

## Accessibility

### ARIA support

None. The resize handle and the resize line have no role and are not focusable.

### RTL support

The resize handle is placed at the inline end edge of the header (`inset-inline-end`), so it is on the left edge in a right-to-left document. The width change is computed from the horizontal pointer movement in screen coordinates: moving the pointer right makes the column wider, in both directions.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Mouse only. | Resizing listens to mouse events and needs the main mouse button; there is no keyboard or touch resizing. |
| Auto-sizing measures only rendered rows. | Rows outside the virtualized view are not measured. |
| Column groups have no handle. | Resize their child columns. |
| `columnResized` is emitted only by the UI. | `autosize()` and setting `width` emit `widthChange` on the column, not `columnResized`. |

## References

- [Grid README](../../../grid/README.md)
- [Column resizing documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/column-resizing)
- [Columns specification](../columns/specification.md)
- [Multi-column headers specification](../headers/multi-column-headers.specification.md)
- [Multi-row layout specification](../multi-row-layout.specification.md)
- [Column pinning specification](../column-actions/column-pinning.specification.md)
