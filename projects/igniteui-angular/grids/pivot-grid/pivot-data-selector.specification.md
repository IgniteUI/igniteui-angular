# Pivot data selector specification

- [Pivot data selector specification](#pivot-data-selector-specification)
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
    - [Drag and drop](#drag-and-drop)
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
| 1 | 2026-12-04 | Created from the current implementation (22.4.0) |

## Overview

The pivot data selector (`igx-pivot-data-selector`, `IgxPivotDataSelectorComponent`) is a vertical panel that edits the configuration of a [pivot grid](specification.md). It lists all dimensions and values of the grid configuration with checkboxes, and has four expandable panels, Filters, Columns, Rows and Values, with the enabled items of each collection. The user enables and disables items, moves dimensions between the collections, reorders items, sorts and filters dimensions, and changes the aggregation of values. Enabling, moving and sorting items is done through the pivot grid API and filtering through the grid filtering service; an aggregation change sets the `aggregate` of the value and refreshes the grid. The grid and the selector show the same configuration.

### Objectives

- Show the whole pivot configuration, including disabled dimensions and values, in one place.
- Let the user build the pivot view at runtime, also when the grid configuration UI is hidden or the grid starts empty.
- Keep the selector in sync with changes made in the grid or through its API.

### Acceptance criteria

1. With `grid` set, the selector lists all row, column and filter dimensions and all values of the grid configuration.
2. Typing in the search input filters the list by member name, ignoring case.
3. Clicking the checkbox of an item enables or disables it in the grid.
4. The Filters, Columns, Rows and Values panels list the enabled items of each collection, with their count in the panel header.
5. Clicking an item of the Columns or Rows panel cycles its sorting through ascending, descending and none.
6. Dragging an item reorders it in its panel or moves a dimension to another dimension panel; values stay in the Values panel.
7. The filter icon of a dimension opens its Excel-style filter menu; the aggregation icon of a value opens a drop-down with its aggregations.
8. The expanded state of each panel can be set and two-way bound.

## User stories

### End-user stories

- As an end user, I want to see all available fields and enable or disable them, so that I choose what the pivot grid shows.
- As an end user, I want to search the fields, so that I find a field in a long list.
- As an end user, I want to drag a field between Filters, Columns and Rows and reorder fields, so that I change the pivot layout.
- As an end user, I want to sort and filter a dimension and change the aggregation of a value from the selector.
- As an end user, I want to collapse the panels I do not use, so that the selector takes less space.

### Developer stories

- As a developer, I want to connect a data selector to a pivot grid with one input, so that the user can configure the grid.
- As a developer, I want to set and bind the expanded state of each panel.
- As a developer, I want the selector to follow configuration changes made through the grid API.

## Functionality

### End-user experience

From top to bottom the selector shows:

1. A search input (placeholder "Search") and a list of all dimensions of `rows`, `columns` and `filters` (top levels only) followed by all values. Every item has a checkbox, checked when the item is enabled, and shows `displayName`, or `memberName` / `member` when there is none. The search matches `memberName` and `member`, not `displayName`.
2. An accordion of four expansion panels, all expanded by default:
   - **Filters** (icon `filter_list`), **Columns** (icon `view_column`), **Rows** (icon `table_rows`): the enabled dimensions of the collection. Each item has a filter icon and a drag handle. Items of Columns and Rows are sortable: clicking an item changes its sort direction (none, ascending, descending, none), and a sort icon shows the current direction.
   - **Values** (icon `functions`): the enabled values, shown as `<aggregation key>(<name>)`, for example `SUM(UnitsSold)`. Each item has an aggregation icon and a drag handle. The aggregation icon opens a drop-down with the aggregations of the value (see [measures](pivot-pipes.specification.md#measures)); the current one is selected, and choosing another one applies it to the grid. Only one aggregation drop-down is open at a time.

   A panel header shows the panel name, its icon and a chip with the number of items. An empty panel shows "Drop Items Here".

The filter icon opens the Excel-style filter menu of the dimension; for a hierarchy, it opens the menu of the first level that has a dimension column in the grid. The menu is described in the [Excel-style filtering specification](../core/src/filtering/excel-style/specification.md).

### Developer experience

```html
<igx-pivot-grid #grid1 [data]="data" [pivotConfiguration]="config" [pivotUI]="{ showConfiguration: false }">
</igx-pivot-grid>
<igx-pivot-data-selector [grid]="grid1" [(valuesExpanded)]="valuesExpanded"></igx-pivot-data-selector>
```

The selector reads the configuration from the grid and changes it with the grid methods `toggleDimension`, `toggleValue`, `moveDimension`, `moveValue` and `sortDimension`, so the grid emits `dimensionsChange`, `valuesChange`, `pivotConfigurationChange` and `dimensionsSortingExpressionsChange` as usual; after a drop, the selector also emits the grid `dimensionsChange` (and, for a value, `valuesChange`) once more. An aggregation change sets `aggregate` on the value directly and emits no grid event. It refreshes its lists when the grid emits `pivotConfigurationChange`, also when `grid` is set after the selector is initialized. The selector can be created before the grid is available; it shows empty panels until `grid` is set.

The size of the selector (`--ig-size`) follows the size of the grid.

### Drag and drop

- Dimensions can be dragged between the Filters, Columns and Rows panels; values only within the Values panel. A drag is accepted only by a panel of the selector bound to the same grid.
- Dropping on an item of another panel inserts the dimension before that item. Dropping on a panel header or an empty part of the panel body adds it at the end.
- Dropping within the same panel moves the item by the number of item heights the pointer moved.
- While dragging, a ghost with the item name and an `import_export` icon follows the pointer; it is marked when the drop is not allowed.

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_pivot_selector_filters` | Filters | The Filters panel header. |
| `igx_grid_pivot_selector_columns` | Columns | The Columns panel header. |
| `igx_grid_pivot_selector_rows` | Rows | The Rows panel header. |
| `igx_grid_pivot_selector_values` | Values | The Values panel header. |
| `igx_grid_pivot_selector_panel_empty` | Drop Items Here | An empty panel. |

The strings come from the `resourceStrings` of the bound grid. The search placeholder "Search" and the aggregation labels are not localized.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Tab` | Moves through the search input, the item checkboxes and the panel headers. |
| `Enter` | In the search input, does not submit a surrounding form. On a panel header, see the [expansion panel specification](../../expansion-panel/specification.md). |
| `Space` | On an item checkbox, enables or disables the item. |

Sorting, filtering, changing the aggregation and moving items are pointer-only.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `grid` | `PivotGridType` | `undefined` | The pivot grid whose configuration the selector edits. |
| `filtersExpanded` | `boolean` | `true` | Whether the Filters panel is expanded. Supports two-way binding. |
| `columnsExpanded` | `boolean` | `true` | Whether the Columns panel is expanded. Supports two-way binding. |
| `rowsExpanded` | `boolean` | `true` | Whether the Rows panel is expanded. Supports two-way binding. |
| `valuesExpanded` | `boolean` | `true` | Whether the Values panel is expanded. Supports two-way binding. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `filtersExpandedChange` | `EventEmitter<boolean>` | Emitted with the new state when the user expands or collapses the Filters panel. |
| `columnsExpandedChange` | `EventEmitter<boolean>` | Emitted when the user expands or collapses the Columns panel. |
| `rowsExpandedChange` | `EventEmitter<boolean>` | Emitted when the user expands or collapses the Rows panel. |
| `valuesExpandedChange` | `EventEmitter<boolean>` | Emitted when the user expands or collapses the Values panel. |

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `animationSettings` | `{ openAnimation: AnimationReferenceMetadata, closeAnimation: AnimationReferenceMetadata }` | The animations of the expansion panels; fade in and fade out with a duration of `0ms` by default. |

### Templates and directives

None. The component is part of `IGX_PIVOT_GRID_DIRECTIVES` and `IgxPivotGridModule`.

### Theming

The data selector is styled with `pivot-data-selector-theme()`, which sets its `background`. The search input, list, checkboxes, accordion, chips and drop-down use the themes of those components.

## Accessibility

### ARIA support

- The search input, the lists, the checkboxes and the expansion panels have the ARIA roles and states of `igx-input-group`, `igx-list`, `igx-checkbox` and `igx-expansion-panel`.
- Every checkbox has `aria-labelledby` set to the `memberName` or `member` of its item, which is the `id` of the list item.

### RTL support

The data selector has no right-to-left specific logic.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Top-level dimensions | The search list and the panels show the top-level dimensions only; child levels are part of their dimension. |
| `sortable` | Sorting depends on the panel (Columns and Rows) and does not check `IPivotDimension.sortable`. |
| Pointer-only actions | Sorting, filtering, aggregation changes and drag and drop have no keyboard alternative. |
| Unique names | Items are identified by `memberName` or `member`; they must be unique in the configuration. |

## References

- [Pivot grid specification](specification.md)
- [Pivot pipes specification](pivot-pipes.specification.md)
- [Pivot grid README](src/README.md)
- [Pivot grid documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/pivotgrid)
- [Expansion panel specification](../../expansion-panel/specification.md)
- [Accordion specification](../../accordion/specification.md)
