# Row selection specification

- [Row selection specification](#row-selection-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Row-Selection-(Grid-feature)) and updated to the current implementation (22.4.0) |

## Overview

Row selection lets users select one or more rows with row selectors (checkboxes), by clicking rows and with the keyboard. The `rowSelection` input sets the mode: `'none'` (default), `'single'`, `'multiple'`, and `'multipleCascade'` for the tree grid. The selection is identified by the row keys (the `primaryKey` value, or the record itself when there is no primary key), so it is kept through sorting, filtering, paging and scrolling.

### Objectives

1. Select and deselect rows with a checkbox at the start of each row.
2. Select and deselect all rows with a checkbox in the header.
3. Select rows by clicking them, with `Ctrl` and `Shift` for multiple rows.
4. Toggle the selection of the active row with `Space`.
5. Let developers get, set and clear the selection, and cancel or change it before it is applied.

### Acceptance criteria

1. When `rowSelection` is not `'none'`, each data row shows a row selector, unless `hideRowSelectors` is `true`.
2. The header shows a select-all checkbox only in `'multiple'` and `'multipleCascade'` modes. It is checked when all rows are selected and indeterminate when some are.
3. With filtering applied, the header checkbox selects and deselects only the filtered rows.
4. With paging, the header checkbox selects the rows of all pages.
5. `rowSelectionChanging` is emitted before every selection change made through the UI; canceling it keeps the old selection.
6. The API methods change the selection without emitting `rowSelectionChanging`.
7. Deleted rows (with transactions) cannot be selected through the UI.

## User stories

### End-user stories

- As an end user, I want to select and deselect rows with a checkbox, so that I can mark the rows I work with.
- As an end user, I want a checkbox in the header that selects or deselects all rows, so that I can select everything at once.
- As an end user, I want the header checkbox to be indeterminate when some rows are selected, so that I know the selection is partial.
- As an end user, I want the row selectors to stay visible when I scroll horizontally.
- As an end user, I want the selection to stay when rows scroll out of view, or when I sort, filter or change the page.
- As an end user, I want the header checkbox to act only on the filtered rows when a filter is applied.
- As an end user, I want to select rows by clicking them, adding rows with `Ctrl` and selecting ranges with `Shift`.
- As an end user, I want to toggle the selection of the active row with `Space`.

### Developer stories

- As a developer, I want to choose between single and multiple row selection, so that I match my scenario.
- As a developer, I want to get and set the selected rows by their keys.
- As a developer, I want to select and deselect all rows, optionally only the filtered ones.
- As a developer, I want to be notified before the selection changes, and to cancel or change it.
- As a developer, I want to hide the row selectors, or turn off selection on row click.
- As a developer, I want to select the rows of a group.

## Functionality

### End-user experience

Selected rows get the selected row styles; the row selectors are checkboxes in a column before the first data column. The row selector column does not scroll horizontally.

**Clicking a row** (when `selectRowOnClick` is `true`, the default)

| Action | `'single'` | `'multiple'` / `'multipleCascade'` |
|---|---|---|
| Click | Selects the row only. | Selects the row and deselects all other rows. |
| `Ctrl` (or `Cmd`) + click on an unselected row | Selects the row only. | Adds the row to the selection. |
| `Ctrl` (or `Cmd`) + click on a selected row | Deselects the row. | Deselects the row. |
| `Shift` + click | Selects the row only. | Adds all rows between the last selected row and the clicked row, in the current sort and filter order. |

**Clicking a row selector**

| Action | `'single'` | `'multiple'` / `'multipleCascade'` |
|---|---|---|
| Click on an unselected row selector | Selects the row only. | Adds the row to the selection. |
| Click on a selected row selector | Deselects the row. | Deselects the row. |
| `Shift` + click | As a click. | Adds the range between the last selected row and the row. |
| Click on the header checkbox | Nothing (the checkbox is hidden). | Selects all rows, or deselects them when all are selected. |

**Group rows** (`igx-grid` with grouping)

Each group row shows a selector that is checked when all rows of the group are selected and indeterminate when some are. In `'multiple'` mode, clicking it selects all rows of the group, or deselects them when all are selected. In `'single'` mode it is disabled.

### Developer experience

```html
<igx-grid #grid [data]="data" primaryKey="ID" rowSelection="multiple"
    [selectedRows]="[1, 2]"
    (rowSelectionChanging)="onRowSelectionChanging($event)">
    <igx-column field="ID"></igx-column>
    <igx-column field="Name"></igx-column>
</igx-grid>
```

```typescript
this.grid.selectRows([1, 3, 5], true); // replaces the selection
this.grid.deselectRows([3]);
this.grid.selectAllRows();             // only the filtered rows, when filtering is applied
this.grid.selectAllRows(false);        // all rows except deleted ones
this.grid.deselectAllRows();
const keys = this.grid.selectedRows;   // [1, 5]
```

```typescript
public onRowSelectionChanging(event: IRowSelectionEventArgs): void {
    // keep only the rows with an even ID
    event.newSelection = event.newSelection.filter(r => r.ID % 2 === 0);
}
```

`oldSelection`, `newSelection`, `added` and `removed` hold row data records. Changing `newSelection` changes the selection that is applied; setting `cancel` keeps the old selection.

### Integration with other features

| Feature | Behavior |
|---|---|
| Sorting, scrolling | The selection is kept. |
| Filtering | The selection is kept. The header checkbox and `selectAllRows()` / `deselectAllRows()` act on the filtered rows; the header checkbox state and the header selector context count only the filtered rows. |
| Paging | The selection is kept across pages. The header checkbox selects the rows of all pages. |
| Group by | Group rows have selectors. `Shift` + click selects in the grouped order. |
| Editing with transactions | Deleted rows cannot be selected through the UI and their selector is disabled. `selectAllRows()` skips them; `selectRows()` and `selectedRows` do not. |
| Cell selection | Row and cell selection do not affect each other. |
| Row selectors hidden | With `hideRowSelectors`, rows are selected by clicking and with `Space`. |
| No visible columns | The row selectors are not shown. |

### Grid types

| Grid | Behavior |
|---|---|
| `igx-grid` | As described, including group row selectors and `selectRowsInGroup()` / `deselectRowsInGroup()`. |
| `igx-tree-grid` | Supports `'multipleCascade'`: selecting a row selects all its children, deselecting it deselects them, and a parent becomes selected when all of its visible children are selected, or indeterminate (its row selector shows the indeterminate state) when some are. With filtering, only the visible (filtered) children are considered. In `'multiple'` mode, rows are selected independently. |
| `igx-hierarchical-grid` | Each grid has its own selection. Set `rowSelection` and the related inputs on `igx-row-island` for the child grids. `'multipleCascade'` behaves like `'multiple'`. |
| `igx-pivot-grid` | Rows are selected by clicking a row dimension header, which selects all rows under that header and deselects the other rows; clicking it again deselects them. There are no row selectors and `hideRowSelectors` is ignored. `selectedRows` returns pivot records. See the [pivot grid specification](../../../pivot-grid/specification.md). |

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_groupByArea_select_message` | Select all rows in the group with field name {0} and value {1}. | `aria-label` of the group row selector when not all rows of the group are selected. |
| `igx_grid_groupByArea_deselect_message` | Deselect all rows in the group with field name {0} and value {1}. | `aria-label` of the group row selector when all rows of the group are selected. |

The `aria-label` values of the row and header checkboxes are not localized (see [ARIA support](#aria-support)).

### Keyboard navigation

| Keys | Description |
|---|---|
| `Space` on a data cell | Toggles the selection of the row. In `'single'` mode, selecting replaces the current selection. |
| `Space` on a group row | Toggles the selection of all rows in the group (`'multiple'` mode only). |

The row selectors and the header checkbox are not in the tab sequence (`tabindex="-1"`).

## API

### Inputs

Declared on `IgxGridBaseDirective` unless noted.

| Name | Type | Default | Description |
|---|---|---|---|
| `rowSelection` | `GridSelectionMode` | `'none'` | The row selection mode. Setting it after initialization clears the selection. |
| `selectedRows` | `any[]` | `[]` | The keys of the selected rows. Setting it replaces the selection without emitting `rowSelectionChanging`. |
| `hideRowSelectors` | `boolean` | `false` | Hides the row selectors, the header checkbox and the group row selectors. |
| `selectRowOnClick` | `boolean` | `true` | Whether clicking a row changes its selection. The row selectors, `Space` and the API work either way. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `rowSelectionChanging` | `IRowSelectionEventArgs` | Emitted before the selection changes through the UI (clicks, row selectors, header and group selectors, `Space`). Not emitted when the selection would not change, or for API calls. Cancelable; `newSelection` can be changed. |
| `selectedRowsChange` | `any[]` | Emitted with row keys when the selection changes, by the Angular Elements grids only. It carries all selected keys, except after `selectRows()` without `clearCurrentSelection`, when it carries only the given keys. The Angular grids do not emit it. |

### Methods

| Signature | Description |
|---|---|
| `selectRows(rowIDs: any[], clearCurrentSelection?: boolean): void` | Selects the rows with the given keys. With `clearCurrentSelection`, replaces the selection. Does not emit events. |
| `deselectRows(rowIDs: any[]): void` | Deselects the rows with the given keys. Does not emit events. |
| `selectAllRows(onlyFilterData = true): void` | Selects all rows except deleted ones; only the filtered rows when filtering is applied and `onlyFilterData` is `true`. Keeps the current selection. |
| `deselectAllRows(onlyFilterData = true): void` | Deselects the filtered rows when filtering is applied, the filtered data is not empty and `onlyFilterData` is `true`; otherwise clears the selection. Does not emit events. |
| `selectRowsInGroup(groupRow: IGroupByRecord, clearPrevSelection?: boolean): void` | `igx-grid` only. Selects all rows of the group. Does not emit events. |
| `deselectRowsInGroup(groupRow: IGroupByRecord): void` | `igx-grid` only. Deselects all rows of the group. Does not emit events. |

### Properties

| Name | Type | Description |
|---|---|---|
| `selectedRows` | `any[]` | The keys of the selected rows (see [Inputs](#inputs)). |

`RowType.selected` gets or sets the selection of a single row without emitting events. See the [public row API](../public-row-api.specification.md).

### Types

| Name | Members | Description |
|---|---|---|
| `IRowSelectionEventArgs` | `oldSelection: any[]` (read-only), `newSelection: any[]`, `added: any[]` (read-only), `removed: any[]` (read-only), `event?: Event` (read-only), `allRowsSelected?: boolean` (read-only), `cancel: boolean`, `owner` | The arguments of `rowSelectionChanging`. The arrays hold row data records. `allRowsSelected` is `true` when the new selection contains all rows of the filtered data; the tree grid does not set it in `'multipleCascade'` mode. |

### Templates and directives

The row, header and group row selectors can be replaced with templates (`igxRowSelector`, `igxHeadSelector`, `igxGroupByRowSelector`). See [row selection templating](row-selection-templating.specification.md).

### Theming

Row selection is styled with `grid-theme()`: `$row-selected-background`, `$row-selected-text-color`, `$row-selected-hover-background` and `$row-selected-hover-text-color` for selected rows, and `$cell-selected-within-background` and `$cell-selected-within-text-color` for selected cells in selected rows.

## Accessibility

### ARIA support

| Element | Attribute | Value |
|---|---|---|
| Data row | `aria-selected` | `true` when the row is selected. |
| Data cell | `aria-selected` | `true` when its row is selected (also when the cell or its column is selected). |
| Row selector container | `role` | `gridcell` |
| Header selector container | `role` | `columnheader` |
| Row checkbox | `aria-label` | `Select row` / `Deselect row`; with a `primaryKey`, `Select row with key <key>` / `Deselect row with key <key>`. |
| Header checkbox | `aria-label` | `Select all` / `Deselect all`; with filtering applied, `Select all filtered` / `Deselect all filtered`. |
| Group row checkbox | `aria-label` | The `igx_grid_groupByArea_select_message` / `igx_grid_groupByArea_deselect_message` resource strings. |
| Checkboxes | `aria-checked` | The checked state, from `igx-checkbox`. |

### RTL support

No row-selection-specific RTL behavior.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The API ignores the mode | `selectRows()`, `selectedRows`, `selectAllRows()` and `RowType.selected` select rows in every mode, including `'none'`, and can select many rows in `'single'` mode. |
| Rows without `primaryKey` | The selection holds record references; rows are identified by reference. |
| Not localized ARIA labels | The `aria-label` values of the row and header checkboxes are English only. |
| Header checkbox label with advanced filtering | The `filtered` header labels depend on the column filtering expressions only. |
| `selectedRowsChange` | Not emitted by the Angular grids. |

## References

- [Grid README](../../../grid/README.md)
- [Tree grid README](../../../tree-grid/src/README.md)
- [Hierarchical grid README](../../../hierarchical-grid/src/README.md)
- [Row selection documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/row-selection)
- [Grid selection specification](grid-selection.specification.md)
- [Row selection templating specification](row-selection-templating.specification.md)
- [Cell selection specification](cell-selection.specification.md)
- [Primary key specification](../primary-key.specification.md)
- [Public row API specification](../public-row-api.specification.md)
- [Group by specification](../grouping/specification.md)
- [State persistence specification](../state-persistence.specification.md)
- [Grid specification](../../../grid/specification.md)
- [Tree grid specification](../../../tree-grid/specification.md)
- [Hierarchical grid specification](../../../hierarchical-grid/specification.md)
- [Pivot grid specification](../../../pivot-grid/specification.md)
