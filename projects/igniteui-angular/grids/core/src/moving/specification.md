# Column moving specification

- [Column moving specification](#column-moving-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Column-Moving) and updated to the current implementation (22.4.0) |

## Overview

Column moving lets the end user reorder the columns of a grid by dragging a column header and dropping it before or after another header. The move is deferred: the columns keep their order while the header is dragged, and only a drop on a valid target reorders them. The developer enables the feature with the `moving` input of the grid and can also move columns in code.

### Objectives

- Let the end user reorder columns with a drag and drop gesture, with visual feedback for the dragged column and the drop position.
- Let the developer move columns in code, by visible index or next to a target column.
- Notify the developer when moving starts, while it is in progress and when it ends, and allow canceling it.

### Acceptance criteria

1. With `moving` set to `true`, dragging a column header shows a copy (ghost) of the header under the pointer, and dropping it on another header of the same level and parent moves the column before or after that header.
2. A drop indicator shows on which side of the target header the column will be dropped.
3. Dropping outside a valid target, or pressing `Escape` while dragging, cancels the move.
4. Holding the dragged header near the left or right edge of the header row scrolls the columns horizontally.
5. `columnMovingStart`, `columnMoving` and `columnMovingEnd` are emitted; `columnMoving` and `columnMovingEnd` can be canceled.
6. Dropping an unpinned column among pinned columns pins it, and dropping a pinned column among unpinned columns unpins it.

## User stories

### End-user stories

- As an end user, I want to drag a column header and drop it at a new position, so that I change the order of the columns.
- As an end user, I want a visual clue that a column is being dragged, and where it can be dropped.
- As an end user, I want to move a column to a position that is out of view, so that I can reorder a wide grid.
- As an end user, I want to cancel a move with `Escape` or by dropping the header outside the headers.
- As an end user, I want to pin or unpin a column by dragging it into or out of a pinned area.

### Developer stories

- As a developer, I want to enable column moving for the grid, so that the end user can reorder columns.
- As a developer, I want to move columns in code, to a visible index or next to another column.
- As a developer, I want to be notified when column moving starts and ends, and to cancel a move.

## Functionality

### End-user experience

Drag and drop:

- The end user presses the pointer on a column header or a column group header and moves it. `columnMovingStart` is emitted on the pointer move after the press; when the pointer passes the drag tolerance, a ghost of the header appears under the pointer. The dragged header gets the `igx-grid__drag-col-header` class.
- While the ghost is over a valid target, a drop indicator appears on the left or right edge of the target header, depending on which half of the header the pointer is over, and the ghost icon shows that the column can be dropped. Over other elements the ghost shows a blocked icon.
- Dropping on a valid target moves the column before or after it. Dropping anywhere else ends the drag without a move.
- `Escape` cancels the drag; the columns are not reordered.
- While a column is dragged, the grid renders scroll areas at the left edge (after the columns pinned to the start) and the right edge of the header row. Holding the ghost over one of them scrolls the unpinned columns in that direction until the ghost leaves the area, so the column can be dropped on headers that were out of view.

Valid targets: a header is a valid target when the grid has `moving` enabled, the header is in the same grid, it is not the dragged column, it has the same level and the same parent column group as the dragged column, and it is not pinned when the dragged column has `disablePinning`.

Pinning:

- Pinned columns can be reordered among themselves, and unpinned columns among themselves.
- Dropping an unpinned column on a pinned column pins it in the area of the target, next to it. Dropping a pinned column on an unpinned column unpins it next to the target. Dropping a column pinned to one area on a column of the other area moves it to that area.

Column groups: only columns and column groups of the same level and the same parent can be reordered; a column group moves with all its children. See the [multi-column headers specification](../headers/multi-column-headers.specification.md).

The state of the other features is kept when columns are moved: hidden columns keep their place relative to the other columns, and sorting, filtering, grouping, paging and cell selection are preserved. An open cell or row edit is ended without committing it when `columnMovingEnd` is emitted, also when the move is then canceled or rejected.

When `moving` is enabled, the Excel-style filtering menu has a move section with "move left" and "move right" buttons that move the column one position among its siblings, into or out of a pinned area at its edges; see the [Excel-style filtering specification](../filtering/excel-style/specification.md).

Groupable columns can be dragged to the group-by area even when `moving` is `false`; see the [group by specification](../grouping/specification.md).

### Developer experience

Enable column moving and handle the events:

```html
<igx-grid [data]="data" [moving]="true"
    (columnMovingStart)="onMovingStart($event)" (columnMovingEnd)="onMovingEnd($event)">
    <igx-column field="ID"></igx-column>
    <igx-column field="Name"></igx-column>
    <igx-column field="City"></igx-column>
</igx-grid>
```

```typescript
public onMovingStart(event: IColumnMovingStartEventArgs) {
    console.log(`Moving ${event.source.field}`);
}

public onMovingEnd(event: IColumnMovingEndEventArgs) {
    // Keep "ID" as the first column.
    if (event.target.field === 'ID') {
        event.cancel = true;
    }
}
```

Move columns in code:

```typescript
const idColumn = this.grid.getColumnByName('ID');
const nameColumn = this.grid.getColumnByName('Name');

idColumn.move(2);
this.grid.moveColumn(idColumn, nameColumn, DropPosition.BeforeDropTarget);
```

`move(index)` moves the column to a visible index; `moveColumn()` moves it before or after a target column. Both work when `moving` is `false`, and both emit `columnMovingEnd`, which can cancel the move.

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. |
| `igx-tree-grid` | Supported. |
| `igx-hierarchical-grid` | Supported for the root grid and the child grids. Set `moving` for child grids on their `igx-row-island`. A column cannot be dropped on a header of another grid. |
| `igx-pivot-grid` | Not supported. `moving`, `moveColumn()` and the moving events are not public API of the pivot grid; the pivot grid arranges its columns through its dimensions. |

### Localization

Column moving has no text of its own. The move section of the Excel-style filtering menu uses:

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_excel_filter_moving_header` | move | Header of the move section. |
| `igx_grid_excel_filter_moving_left` | move left | Move left button. |
| `igx_grid_excel_filter_moving_left_short` | left | Move left button in the smallest menu size. |
| `igx_grid_excel_filter_moving_right` | move right | Move right button. |
| `igx_grid_excel_filter_moving_right_short` | right | Move right button in the smallest menu size. |

### Keyboard navigation

Moving by drag and drop needs a pointer. The keyboard alternative is the move section of the Excel-style filtering menu.

| Keys | Description |
|---|---|
| `Escape` | While a column is dragged, cancels the move. |

## API

### Inputs

Grid (`IgxGridBaseDirective`; `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid`, `igx-row-island`):

| Name | Type | Default | Description |
|---|---|---|---|
| `moving` | `boolean` | `false` | Enables column moving by drag and drop for all columns of the grid. |

### Outputs

Grid:

| Name | Type | Description |
|---|---|---|
| `columnMovingStart` | `EventEmitter<IColumnMovingStartEventArgs>` | Emitted when the drag of a header starts. |
| `columnMoving` | `EventEmitter<IColumnMovingEventArgs>` | Emitted on every pointer move while a header is dragged. Set `cancel` to `true` to end the drag without a move. |
| `columnMovingEnd` | `EventEmitter<IColumnMovingEndEventArgs>` | Emitted before a column is moved, by a drop on a valid target, `move()`, `moveColumn()` and the Excel-style filtering move buttons. Set `cancel` to `true` to keep the current order. |

### Methods

Grid:

| Signature | Description |
|---|---|
| `moveColumn(column: IgxColumnComponent, target: IgxColumnComponent, pos: DropPosition = DropPosition.AfterDropTarget): void` | Emits `columnMovingEnd` and, unless it is canceled, moves `column` before or after `target`, pinning or unpinning it to match `target`. Does not move the column when it is the target, or when the two columns have a different level or a different top-level parent. |

`IgxColumnComponent`:

| Signature | Description |
|---|---|
| `move(index: number): void` | Moves the column to the given visible index, through `moveColumn()`. Does nothing when `index` is the current visible index, is negative or is greater than the last visible index, when no column of the same level (and, for a child column, the same top-level group) is at that index, or when the column there is pinned and the moved column has `disablePinning`. |

### Properties

`IgxColumnComponent`:

| Name | Type | Description |
|---|---|---|
| `visibleIndex` | `number` | The index of the column in the visible order, or `-1` when it is hidden. The index used by `move()`. |

### Types

| Name | Members | Description |
|---|---|---|
| `DropPosition` | `BeforeDropTarget`, `AfterDropTarget` | Whether `moveColumn()` places the column before or after the target. |
| `IColumnMovingStartEventArgs` | `source: ColumnType`, `owner?` | The dragged column. |
| `IColumnMovingEventArgs` | `source: ColumnType`, `cancel: boolean`, `owner?` | The dragged column; `cancel` ends the drag. |
| `IColumnMovingEndEventArgs` | `source: ColumnType`, `target: ColumnType`, `cancel: boolean`, `owner?` | The moved column and the column it is placed next to; `cancel` keeps the current order. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxColumnMovingDrop` (`IgxColumnMovingDropDirective`) | None | The drop target the grid renders on its headers and scroll areas. It is exported, but it is not meant for application templates. |

### Theming

Column moving is styled with `grid-theme()`: `$ghost-header-background`, `$ghost-header-text-color` and `$ghost-header-icon-color` style the ghost, and `$drop-indicator-color` the drop indicator. The ghost has the `igx-grid__drag-ghost-image` class, the drop indicators the `igx-grid-th__drop-indicator-left` and `igx-grid-th__drop-indicator-right` classes, with the `igx-grid-th__drop-indicator--active` class on the visible one.

## Accessibility

### ARIA support

Column moving does not add ARIA attributes. Headers of a grid with `moving` enabled keep their `columnheader` role.

### RTL support

No direction-specific logic. The drop position is decided by the horizontal position of the pointer on the target header: the left half drops before the target and the right half after it in the column order.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Deferred moving only. | The columns do not move while the header is dragged; there is no live preview. |
| Moving is enabled for the whole grid. | There is no per-column setting; the column `movable` input was removed in 18.0.0. |
| Same level and parent only. | A column cannot be moved out of its column group or into another one. |
| Hidden columns cannot be dragged. | They can be moved in code and keep their place when the visible columns are reordered. |
| `columnMovingEnd` is emitted before the move is validated. | `moveColumn()` emits it also when the move is then rejected (same column, different level or different top-level parent). |
| The drag events are also emitted for group by. | A groupable column header can be dragged to the group-by area when `moving` is `false`; `columnMovingStart` and `columnMoving` are emitted for that drag too. |

## References

- [Grid README](../../../grid/README.md)
- [Column moving documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/column-moving)
- [Column pinning specification](../column-actions/column-pinning.specification.md)
- [Multi-column headers specification](../headers/multi-column-headers.specification.md)
- [Excel-style filtering specification](../filtering/excel-style/specification.md)
- [Group by specification](../grouping/specification.md)
- [Drag and drop directives specification](../../../../directives/src/directives/drag-drop/specification.md)
