# Public cell API specification

- [Public cell API specification](#public-cell-api-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Public-Cell-API-Specification) and updated to the current implementation (22.4.0) |

## Overview

The grids return cells from their public API as `IgxGridCell` objects, which implement the `CellType` interface, instead of the cell components in the DOM. Reading and setting the properties of a cell object reads and changes the cell state in the grid. It works for any cell of the current view, whether or not the cell is rendered by the virtualization.

### Objectives

- Return a cell object for any data cell of the current view, independent of the virtualization state.
- Expose only the public state and actions of a cell: value, edit value, selection, edit mode, validation and its row and column.
- Use the same cell type in the grid methods, the row API, the cell template and the cell events.

### Acceptance criteria

1. `getCellByColumn(rowIndex, field)` and `getCellByKey(key, field)` return an `IgxGridCell` for a data row of the current view, including rows outside the rendered range.
2. They return `undefined` when the row is not a data row or the column does not exist.
3. `cell.row` returns the row object of the matching grid type.
4. Changing `value`, `selected` or `editMode` of a cell object changes the grid state.

## User stories

### End-user stories

None. The cell API is used from code; the end user sees its effects in the grid.

### Developer stories

- As a developer, I want to get a cell by row index or row key and column field, even when it is not rendered, so that I can read and change it.
- As a developer, I want to update, select and put a cell in edit mode through the cell object.
- As a developer, I want the same cell type from the grid methods, the row API, the cell template and the grid events.

## Functionality

### End-user experience

None. The cell API has no UI.

### Developer experience

```typescript
const cell: CellType = this.grid.getCellByKey(5, 'UnitPrice');
if (cell) {
    cell.update(cell.value * 1.1);
    cell.selected = true;
}

const firstCells: CellType[] = this.grid.getRowByIndex(0).cells;
const selection: CellType[] = this.grid.selectedCells;
```

```html
<igx-column field="UnitPrice" dataType="number" [editable]="true">
    <ng-template igxCell let-cell="cell">
        <span [class.price--edited]="cell.editMode">{{ cell.value }}</span>
    </ng-template>
</igx-column>
```

Cell objects are returned by:

| Source | Description |
|---|---|
| `getCellByColumn(rowIndex, columnField)` | The cell of the column in the row at the index of the current view. |
| `getCellByKey(rowSelector, columnField)` | The cell of the column in the row of the record with the key. |
| `selectedCells` | The selected cells of the data rows of the current view. |
| `row.cells` | One cell for each column of the grid (see the [public row API specification](public-row-api.specification.md)). |
| `IGridCellEventArgs.cell` | The cell in `cellClick`, `doubleClick` and `selected`. In `contextMenu` it is the rendered cell component, which also implements `CellType`. |
| Cell template context `cell` | The cell in `igxCell` and `igxCellEditor` templates. |

Each call returns a new cell object, so two cell objects for the same cell are not equal by reference; compare them by `id`.

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. `getCellByColumn` returns `undefined` for group rows, summary rows and master-detail rows. |
| `igx-tree-grid` | Supported. `getCellByColumn` returns `undefined` for summary rows. `cell.row` is an `IgxTreeGridRow`. |
| `igx-hierarchical-grid` | Supported for the cells of each grid; call the methods on the grid that owns the row. `cell.row` is an `IgxHierarchicalGridRow`. |
| `igx-pivot-grid` | No `getCellByColumn`, `getCellByKey` or `selectedCells`. |

### Localization

None.

### Keyboard navigation

None. The cell API has no UI. `active` reports whether the cell is the active node of the grid keyboard navigation.

## API

### Methods

Grid methods that return cells, declared on `igx-grid`, `igx-tree-grid` and `igx-hierarchical-grid`:

| Signature | Description |
|---|---|
| `getCellByColumn(rowIndex: number, columnField: string): CellType` | Returns the cell of the column with the field in the row at the index of the current view, or `undefined` when the row is not a data row or there is no such column. |
| `getCellByKey(rowSelector: any, columnField: string): CellType` | Returns the cell of the column with the field in the row with the key (`primaryKey` value, or the record when there is no primary key), or `undefined` when the record is not in the current view or there is no such column. |

Methods of `IgxGridCell`:

| Signature | Description |
|---|---|
| `update(val: any): void` | Sets the value of the cell in the record, or adds an update transaction when transactions are enabled. Another cell in edit mode is committed first, and the edit mode of the cell ends. Does nothing when the row is deleted. |

### Properties

Properties of the grid:

| Name | Type | Description |
|---|---|---|
| `selectedCells` | `CellType[]` | The selected cells of the data rows of the current view. Read-only. |

Properties of `IgxGridCell`:

| Name | Type | Description |
|---|---|---|
| `grid` | `GridType` | The grid that contains the cell. |
| `row` | `RowType` | The row of the cell. Read-only. |
| `column` | `ColumnType` | The column of the cell. Read-only. |
| `value` | `any` | The value of the column field in the row data, resolving nested paths. `undefined` for a column without a field. Setting it calls `update()`. |
| `editValue` | `any` | The value in the editor while the cell is in edit mode; `undefined` otherwise. Setting it changes the editor value only while the cell is in edit mode. |
| `editMode` | `boolean` | Whether the cell is in edit mode. Setting `true` commits another edited cell and enters edit mode when the cell is editable; setting `false` exits edit mode. Does nothing for a deleted row. |
| `editable` | `boolean` | `true` when the column is editable and the row is not disabled. Read-only. |
| `selected` | `boolean` | Whether the cell is selected. Setting it adds the cell to or removes it from the cell selection. |
| `active` | `boolean` | Whether the cell is the active node of the keyboard navigation. Read-only. |
| `id` | `{ rowID: any; columnID: number; rowIndex: number }` | The key of the row, the index of the column in the column collection and the row index. Read-only. |
| `width` | `string` | The width of the column. Read-only. |
| `validation` | `IGridValidationState` | The validation status and errors of the cell. Read-only. |

### Types

| Name | Members | Description |
|---|---|---|
| `CellType` | `value`, `editValue`, `selected`, `active`, `editable`, `editMode`, `column`, `row`, `grid`, `width`, `update()`, and the optional `id`, `cellID`, `validation`, `readonly`, `title`, `visibleColumnIndex`, `nativeElement`, `setEditMode()`, `calculateSizeToFit()`, `activate()`, `onClick()`, `onDoubleClick()`, `pointerdown()` | The interface of the cells that the grid API returns. `IgxGridCell` implements the required members and `id` and `validation`; the other optional members are implemented by the rendered cell component. |
| `IGridCellEventArgs` | `cell: CellType`, `event: Event` | The arguments of `cellClick`, `doubleClick` and `selected`. |
| `IgxCellTemplateContext` | `$implicit: any`, `cell: CellType`, `additionalTemplateContext: any`, `formControl?: FormControl`, `defaultErrorTemplate?: TemplateRef<any>` | The context of the `igxCell` and `igxCellEditor` templates. `$implicit` is the cell value. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxCell` | `IgxCellTemplateContext` | The template of the cell content. `cell` is an `IgxGridCell`. |
| `igxCellEditor` | `IgxCellTemplateContext` | The template of the cell editor. `cell` is an `IgxGridCell`; bind to `cell.editValue`. |

### Theming

None. The cell API has no visual parts.

## Accessibility

### ARIA support

None. The cell API renders no elements.

### RTL support

None.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Only data cells. | The cell API returns `undefined` for group, summary and master-detail rows. |
| Indexes are per view. | `rowIndex` counts the rows of the current view, so with paging the first row of every page has index `0`. |
| Only rows of the current view. | `getCellByKey` returns `undefined` for a record on another page, filtered out, or under a collapsed group or tree row. |
| No DOM access. | `IgxGridCell` has no `nativeElement`; use the rendered cell from `contextMenu` or a query of the grid DOM when the element is needed. |

## References

- [Grid README](../../grid/README.md)
- [Public row API specification](public-row-api.specification.md)
- [Grid specification](../../grid/specification.md)
- [Cell selection specification](selection/cell-selection.specification.md)
- [Grid editing specification](editing.specification.md)
- [Validation specification](validation.specification.md)
- [Columns specification](columns/specification.md)
