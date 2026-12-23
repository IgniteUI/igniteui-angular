# Pivot grid specification

- [Pivot grid specification](#pivot-grid-specification)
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
    - [Pivot configuration](#pivot-configuration)
    - [Predefined date dimension](#predefined-date-dimension)
    - [Auto-generated configuration](#auto-generated-configuration)
    - [Row dimension layout](#row-dimension-layout)
    - [Filtering](#filtering)
    - [Sorting](#sorting)
    - [Grid features](#grid-features)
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
| 1 | 2026-12-04 | Moved from the wiki (igxPivotGrid-Specification) and updated to the current implementation (22.4.0) |
| 2 | 2026-12-23 | Fixed `aria-activedescendant` in the horizontal row layout (#17937) |

## Overview

The pivot grid (`igx-pivot-grid`, `IgxPivotGridComponent`) displays data in a [pivot table](https://en.wikipedia.org/wiki/Pivot_table). It groups a flat array of records by row and column dimensions and shows aggregated values for every combination of the dimension values. The whole state is described by an `IPivotConfiguration` object with four collections: `rows`, `columns`, `values` and `filters`.

The pivot grid extends `IgxGridBaseDirective`, the base of `igx-grid`, and inherits its rendering, virtualization, selection, resizing and theming. The columns are always generated from the configuration, and the grid features that do not apply to aggregated data are turned off (see [Grid features](#grid-features)). The data transformation is described in the [pivot pipes specification](pivot-pipes.specification.md). The [pivot data selector](pivot-data-selector.specification.md) is a separate component that edits the configuration of a pivot grid.

### Objectives

- Transform a flat array of records into grouped, aggregated pivot data based on the `rows`, `columns` and `values` the developer or the user selects.
- Let the developer skip the transformation when the data is already processed (for example on a server).
- Let the user change the configuration at runtime through chips in the header area, and the developer through the API.
- Filter the data by the unique values of a dimension, sort dimension values and aggregated values, and expand or collapse dimension hierarchies.

### Acceptance criteria

1. Binding `data` and a `pivotConfiguration` renders a row dimension area, a column header hierarchy and one aggregated value per row and value column.
2. Setting `rowStrategy` or `columnStrategy` to `NoopPivotDimensionsStrategy.instance()` renders already processed data without grouping or aggregation.
3. The configuration can be changed through the UI chips, the API methods, or by assigning a new `pivotConfiguration`; every change is reflected in the view.
4. A dimension in `rows`, `columns` or `filters` can be filtered by its unique values with an Excel-style filter menu; for a hierarchy the values are shown as a tree.
5. Row and column dimension values can be sorted, and the value columns can be sorted by their aggregated values.
6. When there are no enabled dimensions and no enabled values, the grid shows an empty template.
7. The configuration UI can be hidden with `pivotUI.showConfiguration`, and row dimension headers can be shown with `pivotUI.showRowHeaders`.

## User stories

### End-user stories

- As an end user, I want to filter the pivot data by the values of a dimension, so that I see only the relevant values.
- As an end user, I want to expand and collapse row and column hierarchies, so that I view the data with more or less detail.
- As an end user, I want to remove a dimension or a value from the configuration area, so that I change the pivot view.
- As an end user, I want to drag a dimension chip to another area or another position, so that I change the pivot view.
- As an end user, I want to change the aggregation of a value, so that I see, for example, the average instead of the sum.
- As an end user, I want to sort dimension values and aggregated values, so that I find values faster.
- As an end user, I want headers above the row dimensions, so that I know what each row dimension column shows.

### Developer stories

- As a developer, I want to define the row and column dimensions, including hierarchies, so that I create row and column groups.
- As a developer, I want to define the values and their aggregations, predefined or custom, so that I show the relevant data.
- As a developer, I want to turn the configuration UI off, so that the user cannot change the configuration.
- As a developer, I want to change the configuration through an API and be notified about changes made by the user.
- As a developer, I want to bind data that my server has already aggregated.

## Functionality

### End-user experience

The header area of the grid has four chip areas when `pivotUI.showConfiguration` is `true` (the default):

- The filter area is above the row dimensions. When its chips do not fit, the remaining chips move to a drop-down opened by a filter icon with a badge that shows their count.
- The row area is to the left of the column headers (or above the row dimension headers when `showRowHeaders` is `true`).
- The column area and the value area are above the column headers.

Every dimension chip has a filter icon that opens the Excel-style filter menu of the dimension and a remove icon. Row and column chips show a sort icon when the dimension is sorted; clicking a row or column chip changes its sort direction. A value chip shows the aggregation key and the value name, for example `SUM(UnitsSold)`, and a prefix that opens a drop-down with the aggregations available for the value.

The remove icon disables the dimension or value (`enabled` becomes `false`); it stays in the configuration and can be enabled again, for example from the pivot data selector.

Chips are moved by dragging. While a chip is dragged, the other areas that have chips show a "Drop here to use as ..." chip, and a drop indicator shows whether the chip is dropped before or after the chip under the pointer. Dimension chips move between the filter, row and column areas; value chips can only be reordered within the value area.

Row dimension values are shown in one column per enabled row dimension. A value with child levels has an expand or collapse icon. A column dimension with child levels is rendered as a column group whose header has an expand or collapse icon. Row dimension columns are resizable from their headers or cells.

Design: [Adobe XD prototype](https://xd.adobe.com/view/d1c21056-ac39-41af-9daf-ff46c1896956-8491/).

### Developer experience

```html
<igx-pivot-grid #grid1 [data]="data" [pivotConfiguration]="config" [height]="'600px'"
    (dimensionsChange)="onDimensionsChange($event)">
</igx-pivot-grid>
```

```typescript
public config: IPivotConfiguration = {
    columns: [{ memberName: 'Country', enabled: true }],
    rows: [{
        memberName: 'AllProducts',
        memberFunction: () => 'All Products',
        enabled: true,
        childLevel: { memberName: 'ProductCategory', enabled: true }
    }],
    values: [{
        member: 'UnitsSold',
        aggregate: { key: 'SUM', label: 'Sum', aggregator: IgxPivotNumericAggregate.sum },
        enabled: true
    }],
    filters: [{ memberName: 'SellerName', enabled: true }]
};
```

The grid works on the configuration object it is given: the API methods and the UI change its collections and the `enabled`, `sortDirection`, `filter` and `width` members of its dimensions and values. Assigning a new object re-applies the whole configuration and emits `pivotConfigurationChange`.

When no row or column dimension and no value is enabled, the grid shows `emptyPivotGridTemplate`, or a default template with the text of `igx_grid_pivot_empty_message`. A pivot data selector bound to such a grid lets the user enable dimensions and values.

### Pivot configuration

- **Dimensions** (`IPivotDimension`) extract a group value from each record by `memberName` (the field name) or by `memberFunction`. `childLevel` adds a nested level, which builds a hierarchy from one or more fields. `displayName` is shown instead of `memberName` in chips and headers. `headerFormatter` changes only the displayed header text of the dimension values, not the grouping key.
- **Values** (`IPivotValue`) aggregate the field `member` with `aggregate`. The aggregation is either a function (`aggregator`), which receives the values of `member` and the matching records, or the name of a predefined aggregation (`aggregatorName`: `'SUM'`, `'AVG'`, `'MIN'`, `'MAX'`, `'COUNT'`, `'LATEST'`, `'EARLIEST'`). When both are set, `aggregatorName` is used; when `aggregatorName` matches no predefined aggregation for the value `dataType`, or neither is set, an error is thrown. `aggregateList` sets the aggregations offered in the value chip drop-down; without it the list is chosen by the data type of the value (see [pivot pipes](pivot-pipes.specification.md#measures)). `formatter` formats the cell values, `styles` sets conditional cell classes, and `dataType` sets the data type of the value columns.
- **Strategies**: `rowStrategy` and `columnStrategy` replace the grouping of the rows and the columns. `pivotKeys` names the fields used in the processed records. See [pivot pipes](pivot-pipes.specification.md).

Two values with the same `member` are not supported, because `member` identifies the value column.

### Predefined date dimension

`IgxPivotDateDimension` builds a hierarchy from a date field. Its constructor takes the base dimension and options (`IPivotDateDimensionOptions`):

```typescript
public config: IPivotConfiguration = {
    rows: [new IgxPivotDateDimension({ memberName: 'Date', enabled: true }, { total: false, months: false })],
    columns: [],
    values: [/* ... */]
};
```

| Option | Default | Level |
|---|---|---|
| `total` | `true` | A root level with the single value `igx_grid_pivot_date_dimension_total` ("All Periods"). Its display name is the `displayName` of the base dimension, or the same string. |
| `years` | `true` | The year. |
| `quarters` | `undefined` (off) | The quarter, `Q1` to `Q4`. |
| `months` | `true` | The month name, formatted for the grid `locale`. |
| `fullDate` | `true` | The base dimension. When it has no `headerFormatter` and no `memberFunction`, the date is shown in the short date format of the grid `locale`. |

`baseDimension` and `options` can be set after construction; the levels are rebuilt. Every date dimension of the configuration uses the `resourceStrings` and the `locale` of the grid.

### Auto-generated configuration

When `autoGenerateConfig` is `true`, the grid replaces the configuration with one generated from the fields of the first data record, on initialization and every time `data` changes:

- A number field becomes an enabled value with the `SUM` aggregation.
- A date field becomes an `IgxPivotDateDimension` row dimension; only the first date field is enabled.
- Any other field becomes a disabled column dimension.

### Row dimension layout

`pivotUI.rowLayout` sets how the row dimension hierarchies are rendered:

- `PivotRowLayoutType.Vertical` (default): every enabled row dimension has one column. The levels of a hierarchy are rendered in that column one under the other, indented by level, and every root dimension expands and collapses on its own. Cells of consecutive records with the same value are merged.
- `PivotRowLayoutType.Horizontal`: every level of a hierarchy has its own column, and an expanded value shows its children in the next column of the same multi-row layout. Collapsed values span the columns of their children. When a level has `horizontalSummary: true`, an expanded value of that level also gets a summary row with its aggregations, placed at the top or the bottom of its group by `pivotUI.horizontalSummariesPosition` (`PivotSummaryPosition.Bottom` by default).

```html
<igx-pivot-grid [data]="data" [pivotConfiguration]="config" [pivotUI]="pivotUI"></igx-pivot-grid>
```

```typescript
public pivotUI: IPivotUISettings = { showRowHeaders: true, rowLayout: PivotRowLayoutType.Horizontal };
```

`defaultExpandState` sets whether row values with children are expanded before the user expands or collapses them; the default is `false`.

The width of a row dimension column comes from the `width` of the dimension: pixels, a percentage of the grid width, or `'auto'`, which sizes it to the widest rendered cell. Without `width`, a row dimension column is 200 pixels wide. `autoSizeRowDimension()` sizes a row dimension to the content in view.

When `pivotUI.showRowHeaders` is `true`, a header with the dimension name is rendered above every row dimension column, also when `showConfiguration` is `false`. These headers can be templated with `igxPivotRowDimensionHeader`, resized, and sorted by their sort icon unless the dimension has `sortable: false`. The sort index shown in a header follows the order of the row dimensions, not the order in which they were sorted.

### Filtering

Every enabled dimension in `rows`, `columns` and `filters` can be filtered. The filter icon of a chip (or of a data selector item) opens an Excel-style filter menu with a searchable list of the unique values of the dimension; for a dimension with `childLevel`, the list is a tree with one level per hierarchy level. The filter removes the records whose values are not selected before they are grouped and aggregated, so it also changes the aggregations. A filter applies to the dimension values, never to the aggregated values.

The filter of a dimension is stored as an expression tree in its `filter` member and is applied before the data is grouped (see [filtering](pivot-pipes.specification.md#filtering)). `filterDimension()` filters from code:

```typescript
const set = new Set(['Clothing', 'Bikes']);
this.grid.filterDimension(this.config.rows[0], set, IgxStringFilteringOperand.instance().condition('in'));
```

Disabling a filtered dimension clears its filter. The Excel-style filter menu is described in the [Excel-style filtering specification](../core/src/filtering/excel-style/specification.md).

### Sorting

- **Dimension values**: clicking a row or column chip or the sort icon of a row dimension header cycles the dimension through ascending, descending and no sorting. `Ctrl` + `ArrowUp` / `Ctrl` + `ArrowDown` on a row dimension header toggles ascending / descending sorting. `sortDimension()` sorts from code. In the vertical row layout the direction is also applied to the child levels. A dimension with `sortable: false` cannot be sorted through its chip, and its row dimension header has no sort icon. `dimensionsSortingExpressions` returns the resulting expressions, and `dimensionsSortingExpressionsChange` is emitted on change.
- **Aggregated values**: clicking a value column header sorts the rows by the aggregated values of that column, as in `igx-grid` (see the [sorting specification](../core/src/sorting.specification.md)).

Date dimension values are compared as dates when the dimension `dataType` is `date` or `dateTime`.

### Grid features

The pivot grid supports these `igx-grid` features with the described differences:

| Feature | Pivot grid behavior |
|---|---|
| [Row selection](../core/src/selection/row-selection.specification.md) | When `rowSelection` is not `none`, clicking a row dimension cell selects or deselects all rows with that dimension value; for a parent value all its child rows are selected. A click replaces the previous selection. `selectedRows` returns the selected `IPivotGridRecord` objects. Row selectors are not rendered. |
| [Column selection](../core/src/selection/column-selection.specification.md) | Supported for value columns and column groups. |
| [Cell selection](../core/src/selection/cell-selection.specification.md) and [keyboard navigation](../grid/specification.md) of the body | Supported. |
| [Column resizing](../core/src/resizing/specification.md) | Supported for value columns and for row dimension columns. |
| [Clipboard](../core/src/clipboard.specification.md) | Supported. |
| [Conditional styling](../core/src/conditional-styling.specification.md) | Value cells use `IPivotValue.styles`; `rowClasses` and `rowStyles` apply to rows. |
| [State persistence](../core/src/state-persistence.specification.md) | The `pivotConfiguration` option saves and restores the configuration. Functions (aggregators, member functions, formatters) are not serialized; set them again in `dimensionInit` and `valueInit`. |
| [Excel export](../core/src/services/excel/specification.md), [PDF export](../core/src/services/pdf/specification.md) | Supported. |
| [Toolbar](../core/src/toolbar/specification.md), [footer](../core/src/grid-footer/specification.md) | Projected like in `igx-grid`. |

These features are not supported; the related inputs are ignored and the related methods do nothing:

- User-defined columns: the columns are always generated from the configuration, and declared `igx-column` elements are ignored.
- Editing and CRUD (`rowEditable`, `batchEditing`, `addRow`, `updateRow`, `updateCell`, `deleteRow`, `beginAddRowById`), because the cells show aggregated data.
- Grouping, summaries and paging (`page` and `perPage` always return `0`).
- Row pinning, column pinning, column hiding (`toggleColumnVisibility`), column moving and row dragging.
- The filtering row, the grid-level Excel-style filtering of columns (`allowFiltering` is always `false`) and advanced filtering.
- Search (`findNext` and `findPrev` return `0`).
- The action strip.
- `expandAll`, `collapseAll`, `expandRow` and `collapseRow`.

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_pivot_empty_message` | Pivot grid has no dimensions and values. | The default empty template. |
| `igx_grid_pivot_empty_filter_drop_area` | Drop Filter Fields here. | The empty filter area. |
| `igx_grid_pivot_empty_row_drop_area` | Drop Row Fields here. | The empty row area. |
| `igx_grid_pivot_empty_column_drop_area` | Drop Column Fields here. | The empty column area. |
| `igx_grid_pivot_empty_value_drop_area` | Drop Value Fields here. | The empty value area. |
| `igx_grid_pivot_filter_drop_chip` | Drop here to use as filter | The drop chip of the filter area while a chip is dragged. |
| `igx_grid_pivot_row_drop_chip` | Drop here to use as row | The drop chip of the row area. |
| `igx_grid_pivot_column_drop_chip` | Drop here to use as column | The drop chip of the column area. |
| `igx_grid_pivot_value_drop_chip` | Drop here to use as value | The drop chip of the value area. |
| `igx_grid_pivot_date_dimension_total` | All Periods | The root level of `IgxPivotDateDimension`. |

The Excel-style filter menu uses the `igx_grid_excel_*` strings of the grid. Month names and dates of `IgxPivotDateDimension` are formatted for the grid `locale`. When the global resource strings change, the date dimensions and the column headers show the new strings. The labels of the predefined aggregations (`Sum`, `Average`, and so on) are not localized.

### Keyboard navigation

The body cells and the column headers use the keyboard navigation of `igx-grid` (see the [grid specification](../grid/specification.md)). The row dimension cells and the row dimension headers add the following keys.

Row dimension cells (focus a row dimension column):

| Keys | Description |
|---|---|
| `ArrowUp` / `ArrowDown` | Moves to the previous or next row dimension cell. From the first cell, `ArrowUp` moves to the row dimension headers. |
| `ArrowLeft` / `ArrowRight` | Moves to the row dimension cell to the left or right, keeping the row position. |
| `Ctrl` + `ArrowUp` / `Ctrl` + `ArrowDown` | Moves to the first or last row dimension cell. |
| `Ctrl` + `ArrowLeft` / `Ctrl` + `ArrowRight` | Moves to the first or last row dimension column. |
| `Home` / `End` | Moves to the first or last row dimension column (vertical layout); to the first or last cell (horizontal layout). |
| `Alt` + `ArrowDown` / `Alt` + `ArrowRight` | Expands the active row dimension value. |
| `Alt` + `ArrowUp` / `Alt` + `ArrowLeft` | Collapses the active row dimension value. |

Row dimension headers (when `pivotUI.showRowHeaders` is `true`):

| Keys | Description |
|---|---|
| `ArrowLeft` / `ArrowRight` | Moves to the previous or next row dimension header. From the last one, `ArrowRight` moves to the column headers; from the first column header, `ArrowLeft` moves back to the last row dimension header. |
| `Home` / `End` | Moves to the first or last row dimension header. |
| `ArrowDown` | Moves to the first row dimension cell of the column. |
| `Ctrl` + `ArrowDown` | Toggles the descending sort of the dimension. |
| `Ctrl` + `ArrowUp` | Toggles the ascending sort of the dimension. |

The chips of the configuration areas are operated with the pointer.

## API

### Inputs

Pivot grid inputs. The inputs of `IgxGridBaseDirective` that apply (for example `height`, `width`, `rowSelection`, `columnSelection`, `locale`, `resourceStrings`) are described in the [grid specification](../grid/specification.md).

| Name | Type | Default | Description |
|---|---|---|---|
| `data` | `any[] \| null` | `undefined` | The flat records to pivot, or records already processed by the server. |
| `pivotConfiguration` | `IPivotConfiguration` | `{ rows: null, columns: null, values: null, filters: null }` | The dimensions, values and strategies. |
| `autoGenerateConfig` | `boolean` | `false` | Generates the configuration from the data fields and overrides `pivotConfiguration`. |
| `pivotUI` | `IPivotUISettings` | `{ showConfiguration: true, showRowHeaders: false, rowLayout: PivotRowLayoutType.Vertical, horizontalSummariesPosition: PivotSummaryPosition.Bottom }` | The configuration UI and row dimension layout settings. A new object is merged into the current settings. |
| `defaultExpandState` | `boolean` | `false` | Whether row dimension values with children are expanded by default. |
| `superCompactMode` | `boolean` | `false` | Renders the grid in a super compact size, overriding the grid size; the minimum column width becomes 104 pixels instead of 200. |
| `id` | `string` | `igx-pivot-grid-<n>` | The `id` attribute of the grid. |
| `emptyPivotGridTemplate` | `TemplateRef<void>` | `undefined` | The template shown when no dimension and no value is enabled. |
| `valueChipTemplate` | `TemplateRef<IgxPivotGridValueTemplateContext>` | `undefined` | The content template of the value chips. Set from `igxPivotValueChip` when declared. |
| `rowDimensionHeaderTemplate` | `TemplateRef<IgxColumnTemplateContext>` | `undefined` | The template of the row dimension headers. Set from `igxPivotRowDimensionHeader` when declared. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `dimensionsChange` | `EventEmitter<IDimensionsChange>` | Emitted when a dimension collection changes through the chip areas, the data selector, `insertDimensionAt`, `moveDimension` or `toggleDimension`. |
| `valuesChange` | `EventEmitter<IValuesChange>` | Emitted when the values collection changes through the chip area, the data selector, `insertValueAt`, `moveValue`, `removeValue` or `toggleValue`. |
| `pivotConfigurationChange` | `EventEmitter<IPivotConfigurationChangedEventArgs>` | Emitted when a new `pivotConfiguration` is assigned after initialization, and by `insertDimensionAt`, `moveDimension`, `toggleDimension`, `insertValueAt`, `moveValue`, `removeValue`, `toggleValue` and `sortDimension`, which the chip areas and the data selector also use. Not emitted by `removeDimension`, `filterDimension` or an aggregation change in a value drop-down. |
| `dimensionsSortingExpressionsChange` | `EventEmitter<ISortingExpression[]>` | Emitted when a dimension is sorted, with `dimensionsSortingExpressions`. |
| `dimensionInit` | `EventEmitter<IPivotDimension>` | Emitted for every dimension and child level when a `pivotConfiguration` is set. Use it to restore functions after a state is restored. |
| `valueInit` | `EventEmitter<IPivotValue>` | Emitted for every value when a `pivotConfiguration` is set. |

### Methods

| Signature | Description |
|---|---|
| `insertDimensionAt(dimension: IPivotDimension, targetCollectionType: PivotDimensionType, index?: number): void` | Inserts the dimension in the row, column or filter collection at `index`, or at the end. |
| `moveDimension(dimension: IPivotDimension, targetCollectionType: PivotDimensionType, index?: number): void` | Moves a dimension of the configuration to the target collection at `index`, or at the end. Does nothing when the dimension is not in the configuration. |
| `removeDimension(dimension: IPivotDimension): void` | Removes the dimension from its collection. Unlike `toggleDimension`, the dimension is no longer part of the configuration. |
| `toggleDimension(dimension: IPivotDimension): void` | Toggles `enabled` of the dimension; a disabled dimension loses its filter. |
| `insertValueAt(value: IPivotValue, index?: number): void` | Inserts the value at `index`, or at the end. |
| `moveValue(value: IPivotValue, index?: number): void` | Moves a value of the configuration to `index`, or to the end. |
| `removeValue(value: IPivotValue): void` | Removes the value from the configuration. |
| `toggleValue(value: IPivotValue): void` | Toggles `enabled` of the value. |
| `sortDimension(dimension: IPivotDimension, sortDirection: SortingDirection): void` | Sorts the values of the dimension; in the vertical row layout also its child levels. |
| `filterDimension(dimension: IPivotDimension, value: any, conditionOrExpressionTree?: IFilteringOperation \| IFilteringExpressionsTree): void` | Filters an enabled dimension by a value and condition, or by an expression tree, replacing its previous filter. |
| `autoSizeRowDimension(dimension: IPivotDimension): void` | Sizes a row dimension to the widest cell in view (and its header when `showRowHeaders` is `true`). |
| `notifyDimensionChange(regenerateColumns?: boolean): void` | Processes the data again after the configuration was changed directly; regenerates the columns when `regenerateColumns` is `true`. |
| `toggleColumn(col: IgxColumnComponent): void` | Expands or collapses a column group generated for a column dimension hierarchy. |
| `getColumnGroupExpandState(col: IgxColumnComponent): boolean` | Returns the stored expand state of the column group of a column dimension hierarchy. |
| `toggleRowGroup(col: IgxColumnComponent, newState: boolean): void` | Sets the expand state of a column dimension group. |

### Properties

| Name | Type | Description |
|---|---|---|
| `allDimensions` | `IPivotDimension[]` | All dimensions of `rows`, `columns` and `filters`, enabled or not. Read-only. |
| `dimensionsSortingExpressions` | `ISortingExpression[]` | The sorting expressions of the enabled row and column dimensions and their levels. Read-only. |
| `selectedRows` | `any[]` | The `IPivotGridRecord` records whose row dimension values are selected. Read-only. |

### Types

| Name | Members | Description |
|---|---|---|
| `IPivotConfiguration` | `rows: IPivotDimension[] \| null`, `columns: IPivotDimension[] \| null`, `values: IPivotValue[] \| null`, `filters?: IPivotDimension[] \| null`, `rowStrategy?: IPivotDimensionStrategy \| null`, `columnStrategy?: IPivotDimensionStrategy \| null`, `pivotKeys?: IPivotKeys` | The pivot configuration. |
| `IPivotDimension` | `memberName: string`, `enabled: boolean`, `memberFunction?: (data: any) => any`, `childLevel?: IPivotDimension`, `displayName?: string`, `filter?: IFilteringExpressionsTree \| null`, `sortable?: boolean` (default `true`), `sortDirection?: SortingDirection`, `dataType?: GridColumnDataType`, `width?: string`, `level?: number`, `horizontalSummary?: boolean`, `headerFormatter?: (value, dimension?, rowData?) => string \| null \| undefined` | A row, column or filter dimension. |
| `IPivotValue` | `member: string`, `aggregate: IPivotAggregator`, `enabled: boolean`, `displayName?: string`, `aggregateList?: IPivotAggregator[]`, `styles?: any`, `dataType?: GridColumnDataType`, `formatter?: (value, rowData?: IPivotGridRecord, columnData?: IPivotGridColumn) => any` | An aggregated value. |
| `IPivotAggregator` | `key: string`, `label: string`, `aggregatorName?: PivotAggregationType`, `aggregator?: PivotAggregation` | An aggregation. |
| `IPivotUISettings` | `showConfiguration?: boolean`, `showRowHeaders?: boolean`, `rowLayout?: PivotRowLayoutType`, `horizontalSummariesPosition?: PivotSummaryPosition` | The `pivotUI` settings. |
| `IPivotDateDimensionOptions` | `total?`, `years?`, `quarters?`, `months?`, `fullDate?` (all `boolean`) | The levels of `IgxPivotDateDimension`. |
| `IPivotGridRecord` | `dimensionValues: Map<string, string>`, `aggregationValues: Map<string, any>`, `dimensions: IPivotDimension[]`, `children?`, `records?`, `level?`, `totalRecordDimensionName?`, `dataIndex?` | A record of the pivot view (row data of the rows and of `formatter`). |
| `IPivotGridColumn` | `field: string`, `dimensionValues: Map<string, string>`, `dimensions: IPivotDimension[]`, `value: IPivotValue` | The column data passed to `formatter` and `styles`. |
| `IDimensionsChange` | `dimensions: IPivotDimension[] \| null`, `dimensionCollectionType: PivotDimensionType` | `dimensionsChange` arguments. |
| `IValuesChange` | `values: IPivotValue[]` | `valuesChange` arguments. |
| `IPivotConfigurationChangedEventArgs` | `pivotConfiguration: IPivotConfiguration` | `pivotConfigurationChange` arguments. |
| `PivotDimensionType` | `Row`, `Column`, `Filter` | The dimension collections. |
| `PivotRowLayoutType` | `Vertical = 'vertical'`, `Horizontal = 'horizontal'` | The row dimension layouts. |
| `PivotSummaryPosition` | `Top = 'top'`, `Bottom = 'bottom'` | The position of the horizontal summary rows. |
| `PivotAggregationType` | `'SUM' \| 'AVG' \| 'MIN' \| 'MAX' \| 'COUNT' \| 'LATEST' \| 'EARLIEST'` | The predefined aggregation names. |
| `IgxPivotDateDimension` | `constructor(inBaseDimension?: IPivotDimension, inOptions?: IPivotDateDimensionOptions)`, `baseDimension`, `options`, `resourceStrings`, `enabled`, `dataType`, `displayName` | The predefined date dimension. |

The strategies, `IPivotKeys` and the aggregate classes are described in the [pivot pipes specification](pivot-pipes.specification.md).

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxPivotValueChip` (`IgxPivotValueChipTemplateDirective`) | `IgxPivotGridValueTemplateContext` (`$implicit: IPivotValue`) | The content of the value chips, after the aggregation drop-down prefix. |
| `igxPivotRowDimensionHeader` (`IgxPivotRowDimensionHeaderTemplateDirective`) | `IgxColumnTemplateContext` (`$implicit` and `column`: the column of the row dimension; `field` is the `memberName`, `header` the `displayName` or the `memberName`) | The content of the row dimension headers shown with `pivotUI.showRowHeaders`. |
| `emptyPivotGridTemplate` input | None | The empty template. |

```html
<igx-pivot-grid [data]="data" [pivotConfiguration]="config" [pivotUI]="{ showRowHeaders: true }">
    <ng-template igxPivotValueChip let-value>{{ value.displayName || value.member }}</ng-template>
    <ng-template igxPivotRowDimensionHeader let-col>
        <span>{{ col.header }}</span>
    </ng-template>
</igx-pivot-grid>
```

Both directives are part of `IGX_PIVOT_GRID_DIRECTIVES` and `IgxPivotGridModule`, together with `IgxPivotGridComponent`, `IgxPivotDataSelectorComponent` and the common grid directives.

### Theming

The pivot grid is styled with `grid-theme()`, the theme of `igx-grid`; the chips of the configuration areas use `chip-theme()` and the drop-downs `drop-down-theme()`. The host has the `igx-grid--pivot` class, and `igx-grid__pivot--super-compact` in super compact mode. The grid size (`--ig-size`) sets the row height and the size of the chips.

## Accessibility

### ARIA support

- The host has `role="grid"`.
- The body (`role="rowgroup"`, or `role="row"` when there are no records) and every row dimension column (`role="rowgroup"`) have `aria-activedescendant` pointing at the active cell or row dimension cell. In the horizontal row layout, one `role="rowgroup"` element contains all the row dimension columns, and its `aria-activedescendant` points at the active row dimension cell in any row group.
- Row dimension cells have `role="rowheader"`; column headers and row dimension headers have `role="columnheader"`.
- Rows have `aria-selected` when one of their row dimension values is selected.
- A hidden row of the leaf column headers with `role="columnheader"` is rendered for screen readers; it is hidden with `aria-hidden` while a column header, a row dimension cell or a row dimension header is active.
- The empty template has `role="cell"`.

### RTL support

The pivot grid has no right-to-left specific logic.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Flat data | The default strategies expect flat records. Pre-processed data needs `NoopPivotDimensionsStrategy`. |
| Unique value members | Two values with the same `member` are not supported. Use a different `member` with a custom aggregator that reads the field from the records. |
| Configuration is mutated | The grid changes the configuration object it is given. |
| State persistence | Functions in the configuration are not saved; restore them in `dimensionInit` and `valueInit`. |
| Unsupported grid features | See [Grid features](#grid-features). |
| Configuration chips | Changing the configuration through the chips requires a pointer; there is no keyboard alternative in the grid. Use the pivot data selector or the API. |

## References

- [Pivot grid README](src/README.md)
- [Pivot grid documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/pivotgrid)
- [Pivot pipes specification](pivot-pipes.specification.md)
- [Pivot data selector specification](pivot-data-selector.specification.md)
- [Grid specification](../grid/specification.md)
- [Excel-style filtering specification](../core/src/filtering/excel-style/specification.md)
- [Sorting specification](../core/src/sorting.specification.md)
- [Column resizing specification](../core/src/resizing/specification.md)
- [State persistence specification](../core/src/state-persistence.specification.md)
- [Excel exporter specification](../core/src/services/excel/specification.md)
