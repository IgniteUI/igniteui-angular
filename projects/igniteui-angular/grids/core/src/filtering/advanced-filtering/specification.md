# Advanced filtering dialog specification

- [Advanced filtering dialog specification](#advanced-filtering-dialog-specification)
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
    - [Properties](#properties)
    - [Grid API](#grid-api)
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
| 1 | 2026-12-04 | Created from the current implementation (22.4.0) |

## Overview

The advanced filtering dialog (`igx-advanced-filtering-dialog`, `IgxAdvancedFilteringDialogComponent`) lets the user build one filter across all columns of a grid: groups of conditions joined with And / Or, nested to any depth. It hosts an `igx-query-builder` (see the [query builder specification](../../../../../query-builder/specification.md)) with the filterable columns of the grid as fields, and adds Clear filter, Cancel and Apply buttons.

The result is stored in the grid `advancedFilteringExpressionsTree`. It is separate from the per-column filters in `filteringExpressionsTree`: a record is shown when it matches both.

The grid opens the dialog in an overlay when `allowAdvancedFiltering` is `true`: from the toolbar button, with `Alt` + `L` on a header, or with `openAdvancedFilteringDialog()`. The dialog can also be placed in a template outside of the grid and bound to it with the `grid` input.

### Objectives

- Let end users filter the grid with conditions on several columns, grouped and nested with And / Or.
- Keep the advanced filter in a property that developers can set, read and bind.
- Let developers open and close the dialog through the API, or host it outside of the grid.

### Acceptance criteria

1. With `allowAdvancedFiltering` set to `true`, the default toolbar shows an "Advanced filtering" button, which opens the dialog.
2. The dialog lists only the filterable columns that are not column groups.
3. The dialog shows the current `advancedFilteringExpressionsTree`.
4. Apply sets `advancedFilteringExpressionsTree` and closes the dialog; Cancel closes it without changes.
5. Clear filter removes the advanced filter.
6. `filtering` is emitted before the advanced filter is set and can cancel it; `filteringDone` and `advancedFilteringExpressionsTreeChange` are emitted after.
7. The dialog does not close on an outside click.

## User stories

### End-user stories

- As an end user, I want to build a filter with conditions on several columns.
- As an end user, I want to group conditions and choose And or Or for each group.
- As an end user, I want to edit the current advanced filter.
- As an end user, I want to apply or discard my changes, or clear the advanced filter.
- As an end user, I want to move the dialog out of the way of the data.
- As an end user, I want to see how many columns the advanced filter uses.

### Developer stories

- As a developer, I want to enable the advanced filtering of a grid.
- As a developer, I want to set and read the advanced filter, and bind it.
- As a developer, I want to open and close the dialog through the API, with my own overlay settings.
- As a developer, I want to host the dialog outside of the grid.
- As a developer, I want to be notified before and after the advanced filter changes, and to cancel it.

## Functionality

### End-user experience

**Opening.** The "Advanced filtering" button of the toolbar shows the number of distinct columns in the advanced filter in parentheses, when there is an advanced filter. The dialog opens centered over the grid (over the root grid for a hierarchical grid), with the query builder header "Advanced Filtering". The focus moves to the first add button of the query builder.

**Building the filter.** The query builder shows the current advanced filter, or a prompt to create the first group. The user adds conditions and groups, picks a column, a condition and a value for each condition, and switches the operator of a group. The available conditions come from the column `filters`. The editing of conditions and groups is described in the query builder specification.

**Buttons.**

- Clear filter ends the editing of the grid, removes the advanced filter from the grid right away, and empties the query builder. The dialog stays open.
- Cancel closes the dialog. The next time it opens, it shows the applied advanced filter.
- Apply ends the editing of the grid, commits the condition that is being edited when it is complete (otherwise discards that edit), sets the query builder tree as the advanced filter, and closes the dialog.

**Moving.** In the overlay, the dialog can be dragged by its header.

**Closing.** The dialog closes with Cancel, Apply, `Escape`, or `closeAdvancedFilteringDialog()`. It does not close on a click outside of it. On close, the active node of the grid is restored, and the focus returns to the header row when the active node was a header.

**Indicators.** In the Excel-style filter mode, the filter icon of a column header has the filtered style when the column is part of the advanced filter.

### Developer experience

Enable the advanced filtering:

```html
<igx-grid [data]="data" [allowAdvancedFiltering]="true">
    <igx-grid-toolbar></igx-grid-toolbar>
    <igx-column field="ProductName"></igx-column>
    <igx-column field="UnitPrice" dataType="number"></igx-column>
</igx-grid>
```

Set the advanced filter in code:

```typescript
const tree = new FilteringExpressionsTree(FilteringLogic.And);
tree.filteringOperands.push({
    fieldName: 'UnitPrice',
    condition: IgxNumberFilteringOperand.instance().condition('greaterThan'),
    conditionName: 'greaterThan',
    searchVal: 10
});
this.grid.advancedFilteringExpressionsTree = tree;
```

Open and close the dialog through the API:

```typescript
this.grid.openAdvancedFilteringDialog();
this.grid.closeAdvancedFilteringDialog(true); // applies the changes
```

Host the dialog outside of the grid:

```html
<igx-grid #grid [data]="data"></igx-grid>
<igx-advanced-filtering-dialog [grid]="grid"></igx-advanced-filtering-dialog>
```

### Grid types

| Grid type | Notes |
|---|---|
| Grid | Supported. |
| Tree grid | Supported; the advanced filter is applied with the tree grid `filterStrategy`. |
| Hierarchical grid | Supported. The fields come from the hierarchical grid schema, which is generated from the columns and row islands. Fields of entities with child entities have the `In` / `Not In` conditions, which create sub-queries on the child data. The `schema` input is **Deprecated** since 22.3.0. The dialog of a child grid filters that child grid and is positioned over the root grid. |
| Pivot grid | Not supported; `allowAdvancedFiltering` is always `false`. |

### Localization

The dialog uses these grid resource strings:

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_advanced_filter_title` | Advanced Filtering | Dialog header |
| `igx_grid_excel_custom_dialog_clear` | Clear filter | Clear button |
| `igx_grid_excel_cancel` | Cancel | Cancel button |
| `igx_grid_excel_apply` | Apply | Apply button |
| `igx_grid_toolbar_advanced_filtering_button_label` | Advanced filtering | Toolbar button |
| `igx_grid_toolbar_advanced_filtering_button_tooltip` | Open advanced filtering dialog | Toolbar button title |

The other texts come from the query builder resource strings (`igx_query_builder_*`). When the grid has custom resource strings, its `igx_grid_advanced_filter_*`, `igx_grid_filter_*` and `igx_grid_filter_row_*` strings are copied to the matching query builder strings. The dialog updates its strings when the resource strings change globally. The query builder formats values with the grid `locale`.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Alt` + `L` | On a grid header: opens the dialog, when `allowAdvancedFiltering` is `true`. |
| `Escape` | Closes the dialog without applying the changes. |

Keydown events in the dialog do not reach the grid. The navigation inside the query builder is described in the query builder specification.

## API

### Inputs

`IgxAdvancedFilteringDialogComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `grid` | `GridType` | `undefined` | The grid that the dialog filters. Set it when the dialog is hosted outside of the grid. |

### Properties

| Name | Type | Description |
|---|---|---|
| `grid` | `GridType` | The grid that the dialog filters. |

### Grid API

| Member | Kind | Type | Description |
|---|---|---|---|
| `allowAdvancedFiltering` | Input | `boolean` | Enables the advanced filtering. Default `false`. |
| `advancedFilteringExpressionsTree` | Input | `IFilteringExpressionsTree` | The advanced filter. Default `undefined`. Setting it emits `filtering` (cancelable), then `advancedFilteringExpressionsTreeChange`, then `filteringDone`. Setting `null` removes it. |
| `advancedFilteringExpressionsTreeChange` | Output | `EventEmitter<IFilteringExpressionsTree>` | Emitted after the advanced filter changes. |
| `filtering` | Output | `EventEmitter<IFilteringEventArgs>` | Emitted before the advanced filter changes; `filteringExpressions` is the new tree. Cancelable. |
| `filteringDone` | Output | `EventEmitter<IFilteringExpressionsTree>` | Emitted after the data is filtered by the new advanced filter. |
| `openAdvancedFilteringDialog(overlaySettings?: OverlaySettings): void` | Method | | Opens the dialog in an overlay, unless it is already open. Without `overlaySettings`, the dialog is non-modal, centered over the grid, and does not close on an outside click. |
| `closeAdvancedFilteringDialog(applyChanges: boolean): void` | Method | | Closes the dialog, and applies the changes when `applyChanges` is `true`. |

The toolbar button is `igx-grid-toolbar-advanced-filtering` (see the [toolbar specification](../../toolbar/specification.md)). Its `overlaySettings` input is passed to `openAdvancedFilteringDialog()`.

### Templates and directives

None.

### Theming

The dialog is styled with `query-builder-theme()`:

```scss
$af-theme: query-builder-theme($background: #fff, $accent-color: #0061a8);

igx-advanced-filtering-dialog {
    @include tokens($af-theme);
}
```

## Accessibility

### ARIA support

The ARIA of the conditions and groups comes from the query builder. The footer buttons are native `button` elements with `type="button"`. The dialog element has no `role`.

### RTL support

The dialog has no RTL-specific logic; the query builder follows the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Separate from the column filters | The advanced filter and the per-column filters are kept in two trees and both are applied. The filtering row and the Excel-style filter do not show the advanced filter. |
| Clear is immediate | Clear filter removes the advanced filter from the grid before Apply. |
| Hosted outside of the grid | The dialog is not draggable, and Cancel and `Escape` do not discard the changes in the query builder. |
| Custom overlay settings | When `overlaySettings` are passed to `openAdvancedFilteringDialog()`, the target and outlet of the grid are not set on them. |
| Column groups | Column groups are not listed; only their filterable child columns are. |

## References

- [Grid README](../../../../grid/README.md)
- [Advanced Filtering topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/advanced-filtering)
- [Query builder specification](../../../../../query-builder/specification.md)
- [Per-column filtering specification](../filtering-per-column.specification.md)
- [Toolbar specification](../../toolbar/specification.md)
- [Hierarchical grid specification](../../../../hierarchical-grid/specification.md)
- [Overlay service specification](../../../../../core/src/services/overlay/specification.md)
