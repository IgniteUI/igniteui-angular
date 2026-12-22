# Column pinning specification

- [Column pinning specification](#column-pinning-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Column-Pinning) and updated to the current implementation (22.4.0) |

## Overview

Column pinning keeps columns visible while the rest of the grid scrolls horizontally. A pinned column is moved to one of two fixed areas: the start area, rendered before the scrollable columns, or the end area, rendered after them. Only the unpinned columns scroll and are virtualized. Columns can be pinned to both areas at the same time.

The developer pins columns with the `pinned` input or with the column and grid API, and sets the default area with the `pinning` configuration of the grid. The end user pins columns through the column pinning UI (`igx-column-actions` with `igxColumnPinning`, provided in the grid toolbar as `igx-grid-toolbar-pinning`), the pin item of the Excel-style filtering menu, and, when column moving is enabled, by dragging a column into a pinned area.

### Objectives

- Let the developer pin and unpin columns declaratively and in code, to the start or the end of the grid.
- Provide out-of-the-box UI for the end user to pin and unpin columns, one at a time or all at once.
- Let the developer change where a column is inserted in the pinned area, or cancel pinning, in an event handler.

### Acceptance criteria

1. A pinned column renders in the start or the end pinned area, stays visible during horizontal scrolling, and keeps all column features (sorting, filtering, editing, summaries, selection, resizing).
2. Pinning a second column to the same area places it after the already pinned columns, unless an index is given.
3. `pinningPosition` on a column, or the `pinning.columns` setting of the grid, decides the area.
4. `columnPin` is emitted before the change and can be canceled or change the insert index; `columnPinned` is emitted after it.
5. Column groups and column layouts are pinned as a whole.
6. Unpinning restores the column to its original position among the unpinned columns, unless an index is given.

## User stories

### End-user stories

- As an end user, I want to pin one or more columns, so that I see them while I scroll the other columns.
- As an end user, I want to tell pinned columns apart from the rest of the grid.
- As an end user, I want the horizontal scrollbar to scroll only the unpinned columns.
- As an end user, I want to pin a column group as a whole, so that its columns stay together.
- As an end user, I want to sort, filter and edit pinned columns like the other columns.
- As an end user, I want to pin or unpin all columns at once from the toolbar.

### Developer stories

- As a developer, I want to pin and unpin columns declaratively and in code.
- As a developer, I want to pin columns to the start or the end of the grid, or to both.
- As a developer, I want to prevent specific columns from being pinned through the UI.
- As a developer, I want to change the position at which a column is inserted in the pinned area, or cancel the pinning.
- As a developer, I want a complete API, so that I can build my own pinning UI.

## Functionality

### End-user experience

- The pinned start area is rendered before the unpinned columns and the pinned end area after them, in the header, the rows, the filtering row and the summaries. The unpinned area has the horizontal scrollbar.
- The last column of the start area and the first column of the end area have a border that separates them from the unpinned columns.
- The width of the pinned areas is not limited: pinning is not refused when the unpinned area becomes small or invisible.
- Pinning or unpinning a column ends an open cell or row edit without committing it.

The column pinning UI is the [column actions](column-actions.specification.md) list with the pinning action:

- A checked checkbox means the column is pinned. Clicking it pins or unpins the column.
- Only top-level columns are listed; a column group is pinned and unpinned with all its children. Columns with `disablePinning` are not listed.
- The check-all button (default label "Pin All") pins all listed columns and the uncheck-all button (default label "Unpin All") unpins them.

In the grid toolbar, `igx-grid-toolbar-pinning` renders a button with an icon and the number of pinned columns (`pinnedColumnsCount`) that opens the column pinning UI in a drop-down; see the [grid toolbar specification](../toolbar/specification.md). The Excel-style filtering menu has a pin or unpin item for a column without `disablePinning`; see the [Excel-style filtering specification](../filtering/excel-style/specification.md).

With column moving enabled, dropping an unpinned column on a pinned column pins it next to the target, dropping a pinned column on an unpinned column unpins it, and dropping a column pinned to one area on a column of the other area changes its `pinningPosition`. A column with `disablePinning` cannot be dropped on a pinned column. See the [column moving specification](../moving/specification.md).

### Developer experience

Pin columns declaratively, and set the default pinning area of the grid:

```html
<igx-grid [data]="data" [pinning]="pinningConfig" (columnPin)="onColumnPin($event)">
    <igx-column field="ID" [pinned]="true"></igx-column>
    <igx-column field="Name" [pinned]="true" [pinningPosition]="startPosition"></igx-column>
    <igx-column field="Notes" [disablePinning]="true"></igx-column>
</igx-grid>
```

```typescript
public pinningConfig: IPinningConfig = { columns: ColumnPinningPosition.End };
public startPosition = ColumnPinningPosition.Start;

public onColumnPin(event: IPinColumnCancellableEventArgs) {
    // Always place "Name" first in its pinned area.
    if (event.column.field === 'Name' && !event.isPinned) {
        event.insertAtIndex = 0;
    }
}
```

Here `ID` is pinned to the end (the grid default) and `Name` to the start.

Pin and unpin in code:

```typescript
const column = this.grid.getColumnByName('Name');
column.pin();                                   // to its pinningPosition, after the pinned columns
column.unpin();                                 // back to its original position
this.grid.pinColumn('ID', 0, ColumnPinningPosition.Start);
this.grid.unpinColumn('ID');
```

`pin()` and `unpin()` return `false` when the column is already in the requested state or the index is out of range.

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. |
| `igx-tree-grid` | Supported. |
| `igx-hierarchical-grid` | Supported for the root grid and the child grids. Set `pinning` and the column settings of child grids on their `igx-row-island`. |
| `igx-pivot-grid` | Not supported. `pinColumn`, `unpinColumn`, `columnPin` and `columnPinned` are not part of the pivot grid public API. |

In a multi-row layout grid, pinning or unpinning a column of a column layout pins or unpins the whole layout; see the [multi-row layout specification](../multi-row-layout.specification.md). Row pinning uses the `rows` member of the same `pinning` configuration; see the [row pinning specification](../row-pinning.specification.md).

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_pinning_check_all_label` | Pin All | Check-all button of the column pinning UI. |
| `igx_grid_pinning_uncheck_all_label` | Unpin All | Uncheck-all button of the column pinning UI. |
| `igx_grid_toolbar_pinning_title` | Pinned columns | Default title of `igx-grid-toolbar-pinning`. |
| `igx_grid_toolbar_pinning_button_tooltip` | Open column pinning dropdown | Tooltip of the `igx-grid-toolbar-pinning` button. |
| `igx_grid_toolbar_actions_filter_prompt` | Filter columns list ... | Default filter prompt of the toolbar column pinning UI. |
| `igx_grid_excel_pin` | Pin column | Pin item of the Excel-style filtering menu. |
| `igx_grid_excel_unpin` | Unpin column | Unpin item of the Excel-style filtering menu, for a pinned column. |

### Keyboard navigation

Column pinning has no keyboard shortcuts. Keyboard navigation in the headers and the body follows the visible order: the columns pinned to the start, the unpinned columns, then the columns pinned to the end. Moving into or out of a pinned area scrolls the unpinned area as needed, also with `Ctrl` + `ArrowLeft`, `Ctrl` + `ArrowRight`, `Home` and `End`. For the keys of the column pinning UI, see the [column actions specification](column-actions.specification.md#keyboard-navigation).

## API

### Inputs

`IgxColumnComponent` (`igx-column`, `igx-column-group`, `igx-column-layout`):

| Name | Type | Default | Description |
|---|---|---|---|
| `pinned` | `boolean` | `false` | Whether the column is pinned. Supports two-way binding with `pinnedChange`. Setting it after initialization calls `pin()` or `unpin()`. |
| `pinningPosition` | `ColumnPinningPosition` | `pinning.columns` of the grid | The pinned area of the column: `Start` or `End`. |
| `disablePinning` | `boolean` | `false` | Leaves the column out of the column pinning UI and the pin item of the Excel-style filtering menu, and prevents dropping it on a pinned column. |

Grid (`IgxGridBaseDirective`; `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid`, `igx-row-island`):

| Name | Type | Default | Description |
|---|---|---|---|
| `pinning` | `IPinningConfig` | `{ columns: ColumnPinningPosition.Start }` | The pinning configuration. `columns` is the default area of the columns without `pinningPosition`. A new value is merged with the current one. |

### Outputs

`IgxColumnComponent`:

| Name | Type | Description |
|---|---|---|
| `pinnedChange` | `EventEmitter<boolean>` | Emitted when the column is pinned or unpinned, with the new state. |

Grid:

| Name | Type | Description |
|---|---|---|
| `columnPin` | `EventEmitter<IPinColumnCancellableEventArgs>` | Emitted before a column is pinned or unpinned. `isPinned` is the current state (`false` when pinning). Change `insertAtIndex` to change the position in the target area; set `cancel` to `true` to keep the current state. |
| `columnPinned` | `EventEmitter<IPinColumnEventArgs>` | Emitted after a column is pinned or unpinned. `isPinned` is the new state. |

### Methods

`IgxColumnComponent`:

| Signature | Description |
|---|---|
| `pin(index?: number, pinningPosition?: ColumnPinningPosition): boolean` | Pins the column at `index` in the area given by `pinningPosition`, or by the column `pinningPosition` when not passed; a passed position is stored in `pinningPosition`. Without `index`, the column is added after the top-level pinned columns of that area. A column in an unpinned group pins its top-level group. Returns `false` when the column is already pinned or `index` is outside `0` to the number of visible pinned columns in the area. |
| `unpin(index?: number): boolean` | Unpins the column and places it at `index` among the unpinned columns, or at its original position when `index` is not passed. A column in a pinned group unpins its top-level group. Returns `false` when the column is not pinned or `index` is outside `0` to the number of unpinned columns. |

Grid:

| Signature | Description |
|---|---|
| `pinColumn(columnName: string \| IgxColumnComponent, index?: number, pinningPosition?: ColumnPinningPosition): boolean` | Pins the column with the given field, or the given column. Same as `column.pin(index, pinningPosition)`. |
| `unpinColumn(columnName: string \| IgxColumnComponent, index?: number): boolean` | Unpins the column with the given field, or the given column. Same as `column.unpin(index)`. |

### Properties

Grid:

| Name | Type | Description |
|---|---|---|
| `pinnedColumns` | `IgxColumnComponent[]` | The visible pinned columns of both areas, column groups and their children included. |
| `pinnedStartColumns` | `IgxColumnComponent[]` | The visible columns pinned to the start. |
| `pinnedEndColumns` | `IgxColumnComponent[]` | The visible columns pinned to the end. |
| `unpinnedColumns` | `IgxColumnComponent[]` | The visible unpinned columns. |
| `pinnedColumnsCount` | `number` | The number of visible pinned columns, without column layouts. |

`IgxColumnComponent`:

| Name | Type | Description |
|---|---|---|
| `visibleIndex` | `number` | The index of the column in the visible order (start area, unpinned columns, end area), or `-1` when it is hidden. |

### Types

| Name | Members | Description |
|---|---|---|
| `IPinningConfig` | `columns?: ColumnPinningPosition`, `rows?: RowPinningPosition` | The pinning configuration of the grid. |
| `ColumnPinningPosition` | `Start`, `End` | The pinned area of a column. Exported from `igniteui-angular/core`. |
| `IPinColumnEventArgs` | `column: ColumnType`, `insertAtIndex: number`, `isPinned: boolean`, `owner?` | The arguments of `columnPinned`: the column, the index in the pinned or unpinned area it was inserted at, and its new state. |
| `IPinColumnCancellableEventArgs` | The members of `IPinColumnEventArgs`, `cancel: boolean` | The arguments of `columnPin`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxColumnPinning` (`IgxColumnPinningDirective`) | None | Turns `igx-column-actions` into the column pinning UI. See the [column actions specification](column-actions.specification.md). |
| `igx-grid-toolbar-pinning` (`IgxGridToolbarPinningComponent`) | None | The toolbar button and drop-down with the column pinning UI. See the [grid toolbar specification](../toolbar/specification.md). |

### Theming

The pinned areas are styled with `grid-theme()`: `$pinned-border-width`, `$pinned-border-style` and `$pinned-border-color` set the border between a pinned area and the unpinned columns. Pinned headers have the `igx-grid-th--pinned` class; the headers and cells of the separating column have the `--pinned-last` (start area) or `--pinned-first` (end area) modifier of `igx-grid-th` and `igx-grid__td`. The column pinning UI is styled with `column-actions-theme()`.

## Accessibility

### ARIA support

Pinning does not add ARIA attributes. Pinned headers and cells keep `role="columnheader"` and `role="gridcell"`; `aria-colindex` is the index of the column in the grid column collection plus one, not its visible position. Pinning or unpinning without an index does not reorder that collection, so `aria-colindex` does not change; pinning or unpinning at an index (also by dropping a column with column moving) reorders it.

### RTL support

No direction-specific logic: the start area is rendered before the unpinned columns and the end area after them in the row, and the layout follows the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Pinning makes sense with horizontal scrolling. | When all columns fit in the grid, pinned columns look like other columns, except for their position and border. |
| No limit on the width of the pinned areas. | Pinned columns can fill the grid and hide the unpinned area. |
| Column groups are pinned as a whole. | A child of a column group cannot be pinned alone; pinning it pins the top-level group. |
| `disablePinning` does not prevent pinning in code. | `pinned`, `pin()` and `pinColumn()` pin a column with `disablePinning`. |
| Canceling `columnPin` does not return `false`. | When `columnPin` is canceled, `pin()`, `unpin()`, `pinColumn()` and `unpinColumn()` return `undefined`. |

## References

- [Grid README](../../../grid/README.md)
- [Tree grid README](../../../tree-grid/src/README.md)
- [Hierarchical grid README](../../../hierarchical-grid/src/README.md)
- [Column pinning documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/column-pinning)
- [Column actions specification](column-actions.specification.md)
- [Column moving specification](../moving/specification.md)
- [Row pinning specification](../row-pinning.specification.md)
- [Grid toolbar specification](../toolbar/specification.md)
- [Excel-style filtering specification](../filtering/excel-style/specification.md)
- [Multi-column headers specification](../headers/multi-column-headers.specification.md)
