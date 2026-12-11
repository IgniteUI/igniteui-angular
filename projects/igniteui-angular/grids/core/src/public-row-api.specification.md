# Public row API specification

- [Public row API specification](#public-row-api-specification)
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
    - [Theming](#theming)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-04 | Moved from the wiki (Public-Row-API-Specification) and updated to the current implementation (22.4.0) |

## Overview

The grids return rows from their public API as objects that implement the `RowType` interface, instead of the row components in the DOM. A row object refers to the row at its index in the grid view (`dataView`); reading and setting its properties reads and changes the row state in the grid. It works for any row of the current view, whether or not the row is rendered by the virtualization.

The row classes are `IgxGridRow`, `IgxTreeGridRow`, `IgxHierarchicalGridRow`, `IgxGroupByRow` and `IgxSummaryRow` (`grids/core`). The class of the pivot grid rows is not exported; type them as `RowType`. Most `RowType` members are optional, so a developer can type any row returned by the grid as `RowType`, whatever kind of row it is.

### Objectives

- Return a row object for any row of the current view, independent of the virtualization state.
- Expose only the public state and actions of a row: data, key, selection, pinning, expansion, editing and deletion.
- Use the same interface for data rows, group rows and summary rows of all grid types.

### Acceptance criteria

1. `getRowByIndex(index)` returns a row object for any index of the current view, including rows outside the rendered range.
2. `getRowByIndex` returns an `IgxGroupByRow` or an `IgxSummaryRow` when the row at the index is a group row or a summary row.
3. `getRowByKey(key)` returns `undefined` for a record that is not in the current view.
4. Changing `selected`, `pinned` or `expanded` of a row object changes the grid state.
5. `hasChildren` is `false` for a grid row, `true` for a tree grid row with children, and `true` for a hierarchical grid row when the grid has row islands.

## User stories

### End-user stories

None. The row API is used from code; the end user sees its effects in the grid.

### Developer stories

- As a developer, I want to get a row by its index or key, even when it is not rendered, so that I can read and change its state.
- As a developer, I want to select, pin, expand, update and delete a row through the row object.
- As a developer, I want the same row type from the grid methods, the cell API and the grid events.
- As a developer, I want to know whether the row at an index is a data row, a group row or a summary row.

## Functionality

### End-user experience

None. The row API has no UI.

### Developer experience

```typescript
const row: RowType = this.grid.getRowByKey(5);
if (row) {
    row.selected = true;
    row.pinned = true;
    row.update({ ...row.data, ProductName: 'Chai' });
}

const groupRow = this.grid.getRowByIndex(0);
if (groupRow?.isGroupByRow) {
    groupRow.expanded = false;
}

const cellRow: RowType = this.grid.getCellByColumn(2, 'ProductName').row;
```

Row objects are returned by:

| Source | Description |
|---|---|
| `getRowByIndex(index)` | The row at the index of the current view. |
| `getRowByKey(key)` | The row of the record with the given key (`primaryKey` value, or the record itself when there is no primary key). |
| `cell.row` | The row of a `CellType` (see the [public cell API specification](public-cell-api.specification.md)). |
| `IRowDragStartEventArgs.dragData`, `IRowDragEndEventArgs.dragData` | The dragged row, in `rowDragStart` and `rowDragEnd`. |
| `IPinRowEventArgs.row` | The pinned or unpinned row, in `rowPinning` and `rowPinned`. |
| `IGridRowEventArgs.row` | The clicked row, in `rowClick` and `contextMenu`. For a data row this is the rendered row component, which also implements `RowType`; for a group row (`rowClick` only) it is an `IgxGroupByRow`. |

Each call returns a new row object, so two row objects for the same row are not equal by reference; compare them by `key`.

### Grid types

| Grid type | Row classes | Differences |
|---|---|---|
| `igx-grid` | `IgxGridRow`, `IgxGroupByRow`, `IgxSummaryRow` | `parent` returns the group row of a grouped record. `expanded` is the master-detail state. |
| `igx-tree-grid` | `IgxTreeGridRow`, `IgxSummaryRow` | `treeRow`, `children` and `parent` describe the hierarchy. `children` is empty for a collapsed row. |
| `igx-hierarchical-grid` | `IgxHierarchicalGridRow` | `hasChildren` is `true` when the grid has row islands. `expanded` shows or hides the child grids. `getRowByIndex` returns `undefined` for the index of a child grid. |
| `igx-pivot-grid` | `RowType` (the class is not exported) | Only `index`, `grid`, `data`, `viewIndex`, `key` and `selected`. The `key` is built from the row dimension values. The pivot grid has no `getRowByIndex` or `getRowByKey`. |

### Localization

None.

### Keyboard navigation

None. The row API has no UI.

## API

### Methods

Grid methods that return rows, declared on `igx-grid`, `igx-tree-grid` and `igx-hierarchical-grid`:

| Signature | Description |
|---|---|
| `getRowByIndex(index: number): RowType` | Returns the row at the index of the current view (the current page when paging is on), or `undefined` when the index is negative or past the last row. With remote virtualization (`igx-grid`), it returns `undefined` for rows that are not loaded. |
| `getRowByKey(key: any): RowType` | Returns the data row of the record with the key, or `undefined` when the record is not in the current view (filtered out, on another page, or under a collapsed group or tree row). |

Methods of `IgxGridRow`, `IgxTreeGridRow` and `IgxHierarchicalGridRow`:

| Signature | Description |
|---|---|
| `pin(): boolean` | Pins the row and ends the row editing. Emits `rowPinning` (cancelable) and `rowPinned`. Returns `true` when the row is pinned, `false` when it is already pinned, and `undefined` when `rowPinning` is canceled. |
| `unpin(): boolean` | Unpins the row and ends the row editing. Emits `rowPinning` (cancelable) and `rowPinned`. Returns `true` when the row is unpinned, `false` when it is not pinned, and `undefined` when `rowPinning` is canceled. |
| `update(value: any): void` | Updates the record with the passed value, or adds an update transaction when transactions are enabled. |
| `delete(): void` | Deletes the record, or adds a delete transaction when transactions are enabled. Emits `rowDelete` (cancelable) and `rowDeleted`. |

Methods of `IgxGroupByRow`:

| Signature | Description |
|---|---|
| `toggle(): void` | Expands or collapses the group. |
| `isActive(): boolean` | Returns whether the group row is the active node of the keyboard navigation. |

### Properties

`IgxGridRow`, `IgxTreeGridRow` and `IgxHierarchicalGridRow`:

| Name | Type | Description |
|---|---|---|
| `index` | `number` | The index of the row in the current view. |
| `viewIndex` | `number` | The index of the row across all pages, counting group, summary and detail rows of the previous pages. |
| `grid` | `GridType` | The grid that contains the row. |
| `key` | `any` | The `primaryKey` value of the record, or the record when there is no primary key. Read-only. |
| `data` | `any` | The record. While the row is in edit mode it includes the pending changes. Read-only. |
| `cells` | `CellType[]` | One cell object for each column in the grid `columns` collection, including hidden columns. Read-only. |
| `selected` | `boolean` | Whether the row is selected. Setting it selects or deselects the row without emitting `rowSelectionChanging`. |
| `pinned` | `boolean` | Whether the row is pinned. Setting it calls `pin()` or `unpin()`. |
| `expanded` | `boolean` | Whether the row is expanded. Setting it expands or collapses the row. |
| `inEditMode` | `boolean` | Whether the row is in row edit mode. Always `false` when `rowEditable` is `false`. Read-only. |
| `addRowUI` | `boolean` | Whether the row is the row being added through the add row UI. Read-only. |
| `deleted` | `boolean` | Whether the row has a pending delete transaction. Read-only. |
| `disabled` | `boolean` | Whether the row is the disabled copy that row pinning leaves in the unpinned area. Read-only. |
| `hasChildren` | `boolean` | `false` for `IgxGridRow`; whether the record has child records for `IgxTreeGridRow`; whether the grid has row islands for `IgxHierarchicalGridRow`. Read-only. |
| `validation` | `IGridValidationState` | The validation status and errors of the row. Read-only. |
| `parent` | `RowType` | `IgxGridRow`: the group row that contains the record, or `undefined` when the grid is not grouped. `IgxTreeGridRow`: the parent row, or `undefined` for a root record or a parent that is not in the current view. Read-only. |
| `children` | `RowType[]` | `IgxTreeGridRow` only: the child rows when the row is expanded, or an empty array. Read-only. |
| `treeRow` | `ITreeGridRecord` | `IgxTreeGridRow` only: the tree record with the level, parent, children and expansion state. Read-only. |

`IgxGroupByRow`:

| Name | Type | Description |
|---|---|---|
| `index` | `number` | The index of the row in the current view. |
| `viewIndex` | `number` | The index of the row across all pages. |
| `grid` | `GridType` | The grid that contains the row. |
| `isGroupByRow` | `boolean` | Always `true`. |
| `groupRow` | `IGroupByRecord` | The group record. Read-only. |
| `children` | `RowType[]` | One `IgxGridRow` for each record of the group. Read-only. |
| `selected` | `boolean` | `true` when all records of the group are selected. Setting it selects or deselects all of them without emitting `rowSelectionChanging`. |
| `expanded` | `boolean` | Whether the group is expanded. Setting it expands or collapses the group. |

`IgxSummaryRow`:

| Name | Type | Description |
|---|---|---|
| `index` | `number` | The index of the row in the current view. |
| `viewIndex` | `number` | The index of the row across all pages. |
| `grid` | `GridType` | The grid that contains the row. |
| `isSummaryRow` | `boolean` | Always `true`. |
| `summaries` | `Map<string, IgxSummaryResult[]>` | The summary results by column field. Read-only. |

### Types

| Name | Members | Description |
|---|---|---|
| `RowType` | `index`, `viewIndex`, `grid`, and the optional `key`, `data`, `cells`, `selected`, `pinned`, `expanded`, `deleted`, `inEditMode`, `addRowUI`, `disabled`, `focused`, `hasChildren`, `children`, `parent`, `treeRow`, `isGroupByRow`, `groupRow`, `isSummaryRow`, `summaries`, `summaryCells`, `validation`, `nativeElement`, `virtDirRow`, `update()`, `delete()`, `pin()`, `unpin()`, `onClick()`, `onRowSelectorClick()`, `beginAddRow()` | The interface of all rows that the grid API returns. The row classes implement the members that apply to them. |
| `IGridValidationState` | `status: ValidationStatus`, `errors?: ValidationErrors` | The validation state of a row or cell. `status` is `'VALID'` or `'INVALID'`. |

### Theming

None. The row API has no visual parts.

## Accessibility

### ARIA support

None. The row API renders no elements.

### RTL support

None.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Indexes are per view. | `getRowByIndex` and `index` count the rows of the current view, so with paging the first row of every page has index `0`. Use `viewIndex` for the position across pages. |
| Only rows of the current view. | `getRowByKey` returns `undefined` for a record on another page, filtered out, or under a collapsed group or tree row. |
| Rows are created for the current view. | A row object keeps the index and the record it was created with; after sorting, filtering, grouping or paging, get the row again. |
| No toggle on data rows. | Data rows have no `toggle()`; set `expanded` instead. `toggle()` exists only on `IgxGroupByRow`. |
| `selected` emits no event. | Setting `selected` on a row object does not emit `rowSelectionChanging`; use the grid selection methods when the event is needed. |

## References

- [Grid README](../../grid/README.md)
- [Public cell API specification](public-cell-api.specification.md)
- [Grid specification](../../grid/specification.md)
- [Tree grid specification](../../tree-grid/specification.md)
- [Hierarchical grid specification](../../hierarchical-grid/specification.md)
- [Row pinning specification](row-pinning.specification.md)
- [Row selection specification](selection/row-selection.specification.md)
- [Grid editing specification](editing.specification.md)
- [Row dragging specification](row-dragging.specification.md)
