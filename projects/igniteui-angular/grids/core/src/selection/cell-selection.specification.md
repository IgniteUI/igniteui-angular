# Cell selection specification

- [Cell selection specification](#cell-selection-specification)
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
    - [Integration with other features](#integration-with-other-features)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-Multi-cell-selection-Specification) and updated to the current implementation (22.4.0) |

## Overview

Cell selection lets users select single cells and rectangular ranges of cells with the mouse and the keyboard, for example to highlight data or copy it to the clipboard. The `cellSelection` input sets the mode: `'multiple'` (default) allows ranges, `'single'` allows one cell, and `'none'` turns selection off. Developers can select ranges, read the selection and its data, and clear it through the grid API.

The selection is index based: it is defined by row indexes of the grid's data view and visible column indexes, not by records or fields.

### Objectives

1. Select a range by dragging over cells.
2. Add ranges and single cells with `Ctrl`.
3. Select the range between two cells with `Shift` + click.
4. Select and extend ranges with the keyboard while `Shift` is held.
5. Keep the selection when a non-primary pointer button is used.
6. Select, read and clear the selection through the API.

### Acceptance criteria

1. With `cellSelection="multiple"`, dragging creates a rectangular range and emits `rangeSelected` once, on release.
2. `Ctrl` + drag adds a new range and keeps the existing ones.
3. `Ctrl` + click adds a single cell; `Ctrl` + click on a selected cell deselects it.
4. `Shift` + click selects the range between the last clicked (or the active) cell and the clicked cell.
5. `Shift` + navigation keys extend the range from the cell where the `Shift` navigation started and emit `rangeSelected`.
6. With `cellSelection="multiple"`, a non-primary click does not clear the selection.
7. With `cellSelection="single"`, only one cell is selected and dragging does not create a range.
8. With `cellSelection="none"`, cells are only activated; `selected` and `rangeSelected` are not emitted.
9. The API selects cells in every mode and does not emit events.

## User stories

### End-user stories

- As an end user, I want to select a range of cells by dragging, so that I can highlight and copy a block of data.
- As an end user, I want to add more ranges and single cells while holding `Ctrl`, so that I can select data that is not adjacent.
- As an end user, I want to deselect a cell with `Ctrl` + click, so that I can correct my selection.
- As an end user, I want to select a range with `Shift` + click, so that I do not have to drag over large areas.
- As an end user, I want to select and extend a range with `Shift` and the navigation keys, so that I can select data without a mouse.
- As an end user, I want my selection to stay when I right-click, so that I can open a context menu for it.

### Developer stories

- As a developer, I want multi-cell selection to be on by default, so that I do not have to configure it.
- As a developer, I want to limit or turn off cell selection, so that I match my scenario.
- As a developer, I want to select ranges through the API, so that I can restore or preset a selection.
- As a developer, I want to get the selected ranges, cells and data, so that I can process them.
- As a developer, I want to clear the selection through the API.
- As a developer, I want to be notified when the user selects a cell or a range.

## Functionality

### End-user experience

Selected cells get the `igx-grid__td--selected` class.

**`'multiple'` (default)**

- Click: selects the cell and clears the previous selection.
- Drag with the primary button: selects the rectangular range between the start and the current cell. The grid body scrolls when the pointer is dragged to its edge. The range is final when the button is released, also outside the grid cells.
- `Ctrl` + drag: adds a new range and keeps the existing selection.
- `Ctrl` + click: adds the cell; on a selected cell it removes the cell from the selection.
- `Shift` + click: selects the range between the last clicked cell (or the active cell, when no cell was clicked yet) and the clicked cell.
- A drag starts only when the button was pressed on a cell; pressing it outside the cells and moving into the grid does not select.
- Non-primary button (for example a right click): activates the cell and keeps the selection. When the clicked cell is not selected, a cell in edit mode commits its value and exits edit mode.

**`'single'`**

- Click, `Ctrl` + click and `Shift` + click select only the clicked cell. A non-primary click (for example a right click) also selects the clicked cell.
- `Ctrl` + click on the selected cell deselects it.
- Navigating with the arrow keys, also with `Shift`, moves the selection to the new active cell.
- Dragging does not create a range.

**`'none'`**

- Clicking and navigating only activate the cell. No cell gets the selected state.

### Developer experience

```html
<igx-grid #grid [data]="data" cellSelection="multiple" (rangeSelected)="onRange($event)">
    <igx-column field="ID"></igx-column>
    <igx-column field="Name"></igx-column>
    <igx-column field="City"></igx-column>
</igx-grid>
```

```typescript
// Select two ranges; columns by field or by visible index
this.grid.selectRange([
    { rowStart: 0, rowEnd: 2, columnStart: 'ID', columnEnd: 'Name' },
    { rowStart: 5, rowEnd: 5, columnStart: 2, columnEnd: 2 }
]);

const ranges = this.grid.getSelectedRanges();   // GridSelectionRange[]
const data = this.grid.getSelectedData();       // [{ ID: 1, Name: 'A' }, ...]
const cells = this.grid.selectedCells;          // CellType[]

this.grid.clearCellSelection();
```

`getSelectedData()` returns one object for each row that has selected cells. Each object holds the selected cells of that row, keyed by column field:

```typescript
// One range over two rows and two columns
[{ Name: 'Maria', City: 'Berlin' }, { Name: 'Ana', City: 'Mexico D.F.' }]

// Two single cells in different rows and columns
[{ Name: 'Maria' }, { City: 'London' }]
```

With `formatters` set to `true`, the column formatters are applied to the values. With `headers` set to `true`, the column headers are used as keys instead of the fields.

### Integration with other features

The selection keeps its row and column indexes when the data or the columns change, so after a change it can cover other records or columns.

| Feature | Behavior |
|---|---|
| Sorting | The selection keeps its positions. |
| Filtering | The selection keeps its positions. `getSelectedData()` returns only the records at those positions in the filtered data. |
| Paging | Changing the page or `perPage` clears the selection. |
| Column resizing | The selection does not change. |
| Column hiding | The selection keeps its visible column indexes, so it covers the next visible column. Showing the column restores the previous result. |
| Column pinning and moving | The selection keeps its visible column indexes. A drag can span pinned and unpinned columns. |
| Group by | The selection keeps its positions. Collapsing a group row shifts the rows below it. |
| Summaries | Enabling summaries or changing `summaryPosition` does not change the selection. |
| Editing | Adding, updating and deleting rows do not change the selection. |
| Row selection | Selecting and deselecting rows does not change the cell selection. |
| Search | Searching does not change the selection. |
| Clipboard | Copying copies the selected data. See [clipboard](../clipboard.specification.md). |
| `gridKeydown` | When the event is canceled for a data cell, the cell selection is cleared. |

### Grid types

| Grid | Behavior |
|---|---|
| `igx-grid` | As described. |
| `igx-tree-grid` | As described; ranges can span rows of different levels. Expanding and collapsing rows keeps the selected positions. |
| `igx-hierarchical-grid` | Each grid in the hierarchy has its own selection. Activating a cell in one grid clears the cell selection of the other grids in the hierarchy. A drag selects only in the grid where it started. |
| `igx-pivot-grid` | As described. |

### Localization

None. Cell selection has no user-facing text.

### Keyboard navigation

The keys apply when a data cell is active and `cellSelection` is `'multiple'`. In `'single'` mode the `Shift` combinations move the single selected cell.

| Keys | Description |
|---|---|
| Arrow keys, `Home`, `End`, `Ctrl` + arrow keys, `Ctrl` + `Home`, `Ctrl` + `End` | Move the active cell and select only that cell. |
| `Shift` + `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` | Extends the range by one cell from the cell where the `Shift` selection started. |
| `Shift` + `Ctrl` + `ArrowUp` / `ArrowDown` | Extends the range to the first / last data row in the column. |
| `Shift` + `Ctrl` + `ArrowLeft` / `ArrowRight` | Extends the range to the first / last cell in the row. |
| `Shift` + `Home` / `End` | Extends the range to the first / last cell in the row. |
| `Shift` + `Ctrl` + `Home` / `End` | Extends the range to the first / last cell in the grid. |

## API

### Inputs

Declared on `IgxGridBaseDirective`.

| Name | Type | Default | Description |
|---|---|---|---|
| `cellSelection` | `GridSelectionMode` | `'multiple'` | The cell selection mode: `'none'`, `'single'` or `'multiple'`. Setting it clears the selection. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `selected` | `IGridCellEventArgs` | A cell became the selected (active) cell through the mouse or the keyboard, or was deselected with `Ctrl` + click. Not emitted when the cell was already active, when `cellSelection` is `'none'`, or for API calls. |
| `rangeSelected` | `GridSelectionRange` | A range was selected by dragging, by `Shift` + click, or by `Shift` + navigation keys (once for each step). Not emitted for API calls. Not cancelable. |

### Methods

| Signature | Description |
|---|---|
| `selectRange(arg: GridSelectionRange \| GridSelectionRange[] \| null \| undefined): void` | Adds the range or ranges to the selection. `null` or `undefined` clears the selection. Works in every mode. |
| `getSelectedRanges(): GridSelectionRange[]` | The selected ranges. When there are none and `cellSelection` is not `'none'`, returns the range of the active cell. |
| `getSelectedData(formatters?: boolean, headers?: boolean): any[]` | The data of the selected cells, one object per row. Both parameters default to `false`. When `cellSelection` is `'single'` or `'none'`, includes the active cell. |
| `clearCellSelection(): void` | Clears the selected cells and the active cell selection. |

### Properties

| Name | Type | Description |
|---|---|---|
| `selectedCells` | `CellType[]` | Read-only. The selected cells of the rows in the current data view (the current page). Declared on `igx-grid`, `igx-tree-grid` and `igx-hierarchical-grid`. |

`CellType.selected` gets or sets the selection of a single cell without emitting events. See the [public cell API](../public-cell-api.specification.md).

### Types

| Name | Members | Description |
|---|---|---|
| `GridSelectionRange` | `rowStart: number`, `rowEnd: number`, `columnStart: string \| number`, `columnEnd: string \| number` | A range between two rows and two columns. Rows are indexes in the data view. Columns are fields or visible indexes. |
| `IGridCellEventArgs` | `cell: CellType`, `event: Event`, `owner` | The arguments of `selected`. |

### Templates and directives

None.

### Theming

Cell selection is styled with `grid-theme()`: `$cell-selected-background` and `$cell-selected-text-color` for selected cells, and `$cell-selected-within-background` and `$cell-selected-within-text-color` for selected cells in selected rows.

## Accessibility

### ARIA support

Each data cell has `aria-selected`, which is `true` when the cell is selected, or when its column or its row is selected.

### RTL support

No cell-selection-specific RTL behavior. Ranges use visible column indexes.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Index-based selection | The selection does not follow records or columns when they move. See [integration with other features](#integration-with-other-features). |
| Hidden or unknown column field in `selectRange` | A `columnStart` or `columnEnd` that is the field of a hidden or missing column throws an error, and the range is not added. Out-of-range row and column indexes are accepted. |
| `selectedCells` and virtualization | `selectedCells` covers the rows of the current page only. `getSelectedData()` also includes selected cells that are not rendered. |
| `getSelectedData()` with `cellSelection="none"` | Returns the data of the active cell, although it is not selected. |
| Custom keyboard handling | Canceling `gridKeydown` for a data cell clears the cell selection. |

## References

- [Grid README](../../../grid/README.md)
- [Cell selection documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/cell-selection)
- [Grid selection specification](grid-selection.specification.md)
- [Row selection specification](row-selection.specification.md)
- [Column selection specification](column-selection.specification.md)
- [Clipboard specification](../clipboard.specification.md)
- [Public cell API specification](../public-cell-api.specification.md)
- [State persistence specification](../state-persistence.specification.md)
- [Grid specification](../../../grid/specification.md)
- [Tree grid specification](../../../tree-grid/specification.md)
- [Hierarchical grid specification](../../../hierarchical-grid/specification.md)
- [Pivot grid specification](../../../pivot-grid/specification.md)
