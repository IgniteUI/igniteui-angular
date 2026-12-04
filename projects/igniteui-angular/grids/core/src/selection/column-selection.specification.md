# Column selection specification

- [Column selection specification](#column-selection-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Column-Selection) and updated to the current implementation (22.4.0) |

## Overview

Column selection lets users select one or more columns by clicking their headers, with the keyboard, and from the Excel style filtering menu. The grid's `columnSelection` input sets the mode: `'none'` (default), `'single'` or `'multiple'`. Each column's `selectable` input controls whether users can select it. The selection is stored by column field, so it is kept when the data or the column layout changes.

### Objectives

1. Select and deselect columns by clicking their headers.
2. Select several columns with `Ctrl` + click and ranges with `Shift` + click.
3. Show selectable, hovered and selected columns clearly.
4. Select and deselect a column from the Excel style filtering menu.
5. Let developers choose which columns are selectable, get and set the selection, and cancel or change it before it is applied.

### Acceptance criteria

1. With `columnSelection="none"`, clicking a header does not select the column and hovering it does not change its style.
2. With `columnSelection="single"`, clicking a header selects only that column; clicking the selected column deselects it.
3. With `columnSelection="multiple"`, `Ctrl` + click adds or removes a column and `Shift` + click selects a range of selectable columns.
4. Columns with `selectable` set to `false` cannot be selected through the UI.
5. Clicking a column group header selects its visible selectable child columns.
6. A selected column's header and cells get the selected styles and `aria-selected="true"`.
7. `columnSelectionChanging` is emitted before every change through the UI and can be canceled; the API does not emit it.
8. Changing `columnSelection` clears the selection.

## User stories

### End-user stories

- As an end user, I want to select and deselect columns by clicking their headers.
- As an end user, I want to see which columns I can select when I hover their headers, and which are selected.
- As an end user, I want the selection to stay when I scroll, sort, filter, page, pin, hide or move columns.
- As an end user, I want to select a range of columns by clicking one end and then `Shift` + clicking the other end.
- As an end user, I want to select and deselect a column from its Excel style filtering menu.

### Developer stories

- As a developer, I want to get and set the selected columns by their fields or column objects.
- As a developer, I want to select and deselect columns, and all columns, through the API.
- As a developer, I want to be notified before the selection changes, and to cancel or change it.
- As a developer, I want to choose which columns are selectable.
- As a developer, I want to save and restore the column selection (see [state persistence](../state-persistence.specification.md)).

## Functionality

### End-user experience

When `columnSelection` is not `'none'`, hovering the header of a selectable column that is not selected gives it the `igx-grid-th--selectable` class (selectable background). Hovering a column group header gives the class to the group and its selectable children. Non-selectable columns do not change on hover.

A selected column has the `igx-grid-th--selected` class on its header and `igx-grid__td--column-selected` on its cells.

**Header click**

| Action | `'single'` | `'multiple'` |
|---|---|---|
| Click on an unselected column | Selects only that column. | Selects only that column. |
| Click on the only selected column | Deselects it. | Deselects it. |
| Click on a selected column while others are selected | - | Selects only that column. |
| `Ctrl` + click | As a click. | Adds the column, or removes it when it is selected. |
| `Shift` + click | As a click. | Selects the selectable visible columns between the last clicked column and this one, and keeps the other selected columns. A new `Shift` + click from the same start replaces the previous range. Without a previously clicked column, acts as a click. |

Clicks on non-selectable columns are ignored. Clicking the sort indicator does not change the selection.

**Column groups** (multi-column headers)

- Clicking a group header selects its visible, selectable, non-group descendants, with the same `Ctrl` and `Shift` rules as a column.
- Clicking a selected group deselects its children when they are the whole selection or `Ctrl` is held; otherwise it selects only its children.
- A group is selected when all its visible selectable descendants are selected, and selectable when any child is selectable.

**Excel style filtering**

When `columnSelection` is not `'none'` and the column is selectable, the Excel style filtering menu shows a select button in its header (or a "Select column" item at the large size). It toggles the column; in `'single'` mode selecting it clears the other columns, in `'multiple'` mode it adds the column. See [Excel style filtering](../filtering/excel-style/specification.md).

### Developer experience

```html
<igx-grid #grid [data]="data" columnSelection="multiple"
    (columnSelectionChanging)="onColumnSelectionChanging($event)">
    <igx-column field="ID" [selectable]="false"></igx-column>
    <igx-column field="Name"></igx-column>
    <igx-column-group header="Address">
        <igx-column field="City"></igx-column>
        <igx-column field="Country"></igx-column>
    </igx-column-group>
</igx-grid>
```

```typescript
this.grid.selectColumns(['Name', 'City'], true);       // by fields, replaces the selection
this.grid.selectColumns([this.grid.getColumnByName('Country')]);
this.grid.deselectColumns(['City']);
const columns = this.grid.selectedColumns();           // ColumnType[]
const data = this.grid.getSelectedColumnsData();       // [{ Name: 'A', Country: 'B' }, ...]
this.grid.getColumnByName('Name').selected = false;
```

```typescript
public onColumnSelectionChanging(event: IColumnSelectionEventArgs): void {
    // never allow more than three selected columns
    if (event.newSelection.length > 3) {
        event.cancel = true;
    }
}
```

`getSelectedColumnsData()` returns one object per record of the filtered and sorted data (all pages), with the values of the selected columns keyed by field.

### Integration with other features

| Feature | Behavior |
|---|---|
| Sorting, filtering, paging, scrolling | The selection is kept. |
| Filter row | While the filter row is open, clicking a header changes the filtered column instead of selecting, headers do not get the selectable hover style, and the filtered column's header does not show the selected style. Its cells keep the selected style. |
| Pinning, moving | The selection is kept. |
| Hiding | A hidden selected column stays selected: it is in `selectedColumns()` and `getSelectedColumnsData()`, and is shown selected again when it becomes visible. Clicking a group header does not select its hidden children. |
| Cell selection | Selected column cells also count as selected for `aria-selected`. Copying can combine the selected cells and columns; see [clipboard](../clipboard.specification.md). |

### Grid types

| Grid | Behavior |
|---|---|
| `igx-grid` | As described. |
| `igx-tree-grid` | As described. |
| `igx-hierarchical-grid` | Each grid has its own selection. Set `columnSelection` on `igx-row-island` for the child grids. |
| `igx-pivot-grid` | See the [pivot grid specification](../../../pivot-grid/specification.md). |

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_excel_select` | Select column | `aria-label` of the Excel style filtering select button when the column is not selected, and the text of the "Select column" item. |
| `igx_grid_excel_deselect` | Deselect column | `aria-label` of the Excel style filtering select button when the column is selected. |

### Keyboard navigation

| Keys | Description |
|---|---|
| `Space` on a focused column header | Toggles the selection of the column. On a group header, toggles its visible selectable children. In `'single'` mode, selecting clears the other columns; in `'multiple'` mode, it adds to the selection. Ignored for non-selectable columns and when `columnSelection` is `'none'`. |

## API

### Inputs

**Grid** (`IgxGridBaseDirective`)

| Name | Type | Default | Description |
|---|---|---|---|
| `columnSelection` | `GridSelectionMode` | `'none'` | The column selection mode: `'none'`, `'single'` or `'multiple'`. Setting it clears the selection. |

**Column** (`IgxColumnComponent`)

| Name | Type | Default | Description |
|---|---|---|---|
| `selectable` | `boolean` | `true` | Whether users can select the column. On `IgxColumnGroupComponent` setting it has no effect: it is `true` when any direct child is selectable. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `columnSelectionChanging` | `IColumnSelectionEventArgs` | Emitted before the selection changes through header clicks, `Space` or the Excel style filtering menu. Not emitted when the selection would not change, or for API calls. Cancelable; `newSelection` can be changed. |

### Methods

| Signature | Description |
|---|---|
| `selectColumns(columns: string[] \| ColumnType[], clearCurrentSelection?: boolean): void` | Selects the columns given by field or by column. A column group selects all of its non-group descendants. With `clearCurrentSelection`, replaces the selection. Does not emit events. |
| `deselectColumns(columns: string[] \| ColumnType[]): void` | Deselects the columns given by field or by column; a column group deselects its non-group descendants. Does not emit events. |
| `selectAllColumns(): void` | Selects all non-group columns, including hidden and non-selectable ones. Does not emit events. |
| `deselectAllColumns(): void` | Clears the selection. Does not emit events. |
| `selectedColumns(): ColumnType[]` | The selected columns. |
| `getSelectedColumnsData(formatters?: boolean, headers?: boolean): any[]` | The values of the selected columns for each filtered and sorted record. With `formatters`, applies the column formatters; with `headers`, uses the column headers as keys. Both default to `false`. |

### Properties

**Column** (`IgxColumnComponent`)

| Name | Type | Description |
|---|---|---|
| `selected` | `boolean` | Whether the column is selected. Setting it selects or deselects the column without emitting events; it is ignored when the column is not selectable. On `IgxColumnGroupComponent`, it is `true` when all visible selectable descendants are selected, and setting it sets `selected` on its children. |

### Types

| Name | Members | Description |
|---|---|---|
| `IColumnSelectionEventArgs` | `oldSelection: string[]` (read-only), `newSelection: string[]`, `added: string[]` (read-only), `removed: string[]` (read-only), `event?: Event` (read-only), `cancel: boolean` | The arguments of `columnSelectionChanging`. The arrays hold column fields. |

### Templates and directives

None. Column selection uses the header templates of the columns; the Excel style filtering menu can include `igx-excel-style-selecting` in a custom layout (see [Excel style filtering](../filtering/excel-style/specification.md)).

### Theming

Column selection is styled with `grid-theme()`: `$header-selected-background` and `$header-selected-text-color` for selected and hovered selectable headers, `$row-selected-background` and `$row-selected-text-color` for the cells of selected columns, `$cell-selected-within-background` and `$cell-selected-within-text-color` for selected cells in selected columns, and `$body-column-selected-border-color` and `$body-column-hover-selected-border-color` for the column borders. `$excel-filtering-actions-selected-icon-color` styles the select button of the Excel style filtering menu.

## Accessibility

### ARIA support

| Element | Attribute | Value |
|---|---|---|
| Column header | `aria-selected` | `true` when the column is selected. |
| Column group header | `aria-selected` | `true` when the group is selected. |
| Data cell | `aria-selected` | `true` when its column is selected (also when the cell or its row is selected). |
| Excel style filtering select button | `aria-label` | `igx_grid_excel_select` or `igx_grid_excel_deselect`. |
| Excel style filtering "Select column" item | `role`, `aria-pressed` | `button`; `aria-pressed` is the column's `selected` state. |

### RTL support

No column-selection-specific RTL behavior. `Shift` + click ranges follow the visible column order.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The API ignores the mode and `selectable` | `selectColumns()` and `selectAllColumns()` select columns in every mode, including `'none'`, and also non-selectable columns. `selected` on a column ignores the mode but respects `selectable`. |
| Hidden columns | A hidden selected column stays selected and its data is in `getSelectedColumnsData()`. |

## References

- [Grid README](../../../grid/README.md)
- [Column selection documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/column-selection)
- [Grid selection specification](grid-selection.specification.md)
- [Cell selection specification](cell-selection.specification.md)
- [Excel style filtering specification](../filtering/excel-style/specification.md)
- [Filtering row specification](../filtering/filtering-row.specification.md)
- [Multi-column headers specification](../headers/multi-column-headers.specification.md)
- [Column data types and templates specification](../columns/specification.md)
- [Clipboard specification](../clipboard.specification.md)
- [State persistence specification](../state-persistence.specification.md)
- [Grid specification](../../../grid/specification.md)
- [Tree grid specification](../../../tree-grid/specification.md)
- [Hierarchical grid specification](../../../hierarchical-grid/specification.md)
- [Pivot grid specification](../../../pivot-grid/specification.md)
