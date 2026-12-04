# Pivot pipes specification

- [Pivot pipes specification](#pivot-pipes-specification)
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
    - [Pipeline](#pipeline)
    - [Filter pipe](#filter-pipe)
    - [Sort pipe](#sort-pipe)
    - [Row pipe](#row-pipe)
    - [Column pipe](#column-pipe)
    - [Auto-transform pipe](#auto-transform-pipe)
    - [Column sort pipe](#column-sort-pipe)
    - [Row expansion pipe](#row-expansion-pipe)
    - [Row dimension rendering pipes](#row-dimension-rendering-pipes)
    - [Column generation](#column-generation)
    - [Measures](#measures)
    - [Example](#example)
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
| 1 | 2026-12-04 | Moved from the wiki (Pivot-Pipes-Specification) and updated to the current implementation (22.4.0) |

## Overview

The pivot pipes transform the flat `data` of the [pivot grid](specification.md) into the records of the pivot view. They filter the data, group it by the row dimensions, aggregate the values for every column dimension value, sort, and flatten the row hierarchy according to the expansion states. The pipes are internal to the pivot grid (`@hidden` and not exported); developers control them through `IPivotConfiguration`, the dimension strategies and the aggregators.

### Objectives

- Transform flat data into pivot records for any combination of row dimensions, column dimensions and values.
- Support hierarchies (`childLevel`) in row and column dimensions, with a record for every level.
- Let the developer replace or skip the grouping of rows and columns, for example for data aggregated on a server.
- Let the developer choose predefined aggregations or write custom ones.

### Acceptance criteria

1. Flat data is filtered by the dimension filters, grouped by the enabled row dimensions and aggregated for every column dimension value and enabled value.
2. Several row dimensions, nested row levels, several column dimensions and several values are supported.
3. Records removed by a filter are not part of any aggregation.
4. `NoopPivotDimensionsStrategy` set as `rowStrategy` or `columnStrategy` leaves the data unchanged, and records that are not pivot records are converted to pivot records.
5. The expansion state of a row decides whether its child records are part of the result.
6. The result is an array of `IPivotGridRecord` that the grid renders with its row and column virtualization.

## User stories

### End-user stories

None. End users interact with the pivot grid UI, described in the [pivot grid specification](specification.md).

### Developer stories

- As a developer, I want to pass rows, columns, values and filters, so that flat data is transformed into pivot data.
- As a developer, I want to declare values with different aggregations, predefined or custom.
- As a developer, I want to declare hierarchies with a total level in rows and columns.
- As a developer, I want to skip the grouping when my data is already processed, or replace it with my own strategy.

## Functionality

### End-user experience

None. The pipes have no UI.

### Developer experience

The pipes run when the pivot grid data, configuration, expansion states or sorting change. Changing the configuration object directly does not re-run them; use the grid API or `notifyDimensionChange()` (see the [pivot grid specification](specification.md#methods)).

A custom strategy implements `IPivotDimensionStrategy`:

```typescript
export class MyRowStrategy implements IPivotDimensionStrategy {
    public process(collection: any[], dimensions: IPivotDimension[], values: IPivotValue[],
        cloneStrategy: IDataCloneStrategy, pivotKeys?: IPivotKeys): IPivotGridRecord[] {
        // build and return the pivot records
        return collection;
    }
}
```

```typescript
public config: IPivotConfiguration = {
    rowStrategy: new MyRowStrategy(),
    columnStrategy: NoopPivotDimensionsStrategy.instance(),
    rows: [{ memberName: 'ProductCategory', enabled: true }],
    columns: [{ memberName: 'Country', enabled: true }],
    values: [{ member: 'UnitsSold', aggregate: { key: 'SUM', label: 'Sum', aggregatorName: 'SUM' }, enabled: true }]
};
```

### Pipeline

The body data of the pivot grid goes through the pipes in this order:

```mermaid
flowchart LR
    A[data] --> B[Filter]
    B --> C[Sort by row dimensions]
    C --> D[Row]
    D --> E[Column]
    E --> F[Auto-transform]
    F --> G[Column sort]
    G --> H[Row expansion]
    H --> I[dataView]
```

The filtering and sorting pipes change only the order or the set of the records; the row and column pipes group and aggregate.

### Filter pipe

`pivotGridFilter` builds one expression tree (`And`) from the `filter` expression trees of all enabled dimensions in `rows`, `columns` and `filters`, including their child levels, and removes the records that do not match. When the tree is empty the data is returned unchanged.

The filter strategy is the grid `filterStrategy`, `DimensionValuesFilteringStrategy` by default. It reads the value of a record for a dimension with `memberFunction` or `memberName`; for a dimension with `childLevel`, the value is the path of the level values, for example `[2021].[January]`. The same strategy provides the tree of unique values listed in the Excel-style filter menu of a dimension. With a `NoopPivotDimensionsStrategy` as `rowStrategy` or `columnStrategy`, the menu lists only one empty value.

### Sort pipe

`pivotGridSort` sorts the records by the `sortDirection` of the enabled row dimensions and their levels, using `DefaultPivotSortingStrategy`. That strategy reads the value of the dimension and compares dates when the dimension `dataType` is `date` or `dateTime`.

### Row pipe

`pivotGridRow` groups the records by the enabled row dimensions with `rowStrategy`, `PivotRowDimensionsStrategy` by default:

- The first row dimension creates a record for each unique value, and a record for each value of every child level, stored in `children` under the dimension `memberName`.
- Every next row dimension groups the records of the previous one.
- Without enabled row dimensions, all records are grouped in a single record.
- When no row dimension, no column dimension and no value is enabled, the result is empty.

Every record (`IPivotGridRecord`) keeps its dimension values in `dimensionValues`, its dimensions in `dimensions`, its level and the source records in `records`.

### Column pipe

`pivotGridColumn` aggregates every row record with `columnStrategy`, `PivotColumnDimensionsStrategy` by default. For each record and child record it groups the source records by the enabled column dimensions and their levels, and calls the aggregator of every enabled value for every group. The results are stored in `aggregationValues`:

- The key of a column group is the path of its values joined with `pivotKeys.columnDimensionSeparator`, for example `Bulgaria` or `2021-January`.
- With more than one enabled value, the value `member` is appended: `Bulgaria-UnitsSold`.
- Without column dimensions, the key is the value `member`.

### Auto-transform pipe

`pivotGridAutoTransform` converts the records to `IPivotGridRecord` when the first record has no `aggregationValues`, which is the case when a `NoopPivotDimensionsStrategy` passes server data through. For every field of a record:

- A field named after an enabled row dimension (or one of its levels) becomes a dimension value.
- A field whose name contains `pivotKeys.rowDimensionSeparator` + `pivotKeys.records` (`_records` by default) holds child records; the part before it is the dimension `memberName`.
- Any other field becomes an aggregation value.

### Column sort pipe

`pivotGridColumnSort` sorts the records, and their children, by the grid `sortingExpressions`, which are set when the user sorts a value column. It compares the `aggregationValues` with `DefaultPivotGridRecordSortingStrategy`.

### Row expansion pipe

`pivotGridRowExpansion` flattens the row hierarchy into the rendered rows. A record with children is expanded when its key is `true` in the grid `expansionStates`, or, when the key is not there, when `defaultExpandState` is `true`. The key of a record is the path of its dimension values joined with `-`.

- Vertical row layout: the children of an expanded record follow it; records that do not have a value for every enabled row dimension are removed.
- Horizontal row layout: the children are placed in the next columns, and a summary record is added for levels with `horizontalSummary: true`, at the top or the bottom of the group (`pivotUI.horizontalSummariesPosition`). The pipe also sets the visible row dimension levels.

The result is the grid `dataView`.

### Row dimension rendering pipes

- `pivotGridCellMerging` (vertical layout) merges the consecutive records with the same value of a row dimension into one row dimension cell that spans them.
- `pivotGridHorizontalRowGrouping` and `pivotGridHorizontalRowCellMerging` (horizontal layout) group the records by the value of the first row dimension and compute the row and column spans of the row dimension cells in each group.

### Column generation

The columns are generated outside the pipes, when the configuration changes. The grid filters the data with the dimension filters, sorts it by the `sortDirection` of the column dimensions, and builds the column hierarchy from the unique values of the enabled column dimensions. A column dimension with `childLevel` creates a column group with a total column; with several values, every leaf column has one child column per value.

With a `NoopPivotDimensionsStrategy` as `columnStrategy`, the columns are built from the field names of the data instead: the row dimension fields, the `pivotKeys` fields and fields that contain `_level` or `_records` are skipped, and the other names are split by `columnDimensionSeparator` into the column hierarchy.

### Measures

A value (`IPivotValue`) aggregates the `member` field. The aggregator receives the `member` values of the records of a group and the records themselves, and returns the aggregated value. When no record field matches `member`, the first array contains `undefined` values, so the aggregator must read the records.

The aggregator is `aggregate.aggregator`, or the predefined aggregator named by `aggregate.aggregatorName`; `aggregatorName` wins when both are set. The name is looked up (ignoring case) in the numeric aggregators and, depending on the value `dataType`, in the date aggregators (no type, `date`, `dateTime`) or the time aggregators (`time`). When no aggregator is found (including an `aggregatorName` that is not found, even if `aggregator` is set), an error is thrown.

Predefined aggregations:

| Class | `aggregators()` keys | Static methods | For |
|---|---|---|---|
| `IgxPivotAggregate` | `COUNT` | `count` | Any type. |
| `IgxPivotNumericAggregate` | `COUNT`, `MIN`, `MAX`, `SUM`, `AVG` | `min`, `max`, `sum`, `average` | `number`, `currency`. |
| `IgxPivotDateAggregate` | `COUNT`, `LATEST`, `EARLIEST` | `latest`, `earliest` | `date`, `dateTime`. |
| `IgxPivotTimeAggregate` | `COUNT`, `LATEST`, `EARLIEST` | `latestTime`, `earliestTime` | `time`. |

The aggregation drop-down of a value lists `aggregateList`. When it is not set, the grid fills it with the list for the value `dataType` (or the type of the field in the first record). A custom aggregation of a field that exists in the data is added at the top of that list; for a field that does not exist, the list holds only the custom aggregation.

The data type of the value columns comes from the value `dataType`, or from the first record. `COUNT` of a `currency` or `percent` value is shown as `number`.

### Example

The flat data:

| ProductCategory | UnitPrice | SellerName | Country | Date | UnitsSold |
|---|---|---|---|---|---|
| Clothing | 12.81 | Stanley | Bulgaria | 01/01/2021 | 282 |
| Clothing | 49.57 | Elisa | USA | 01/05/2019 | 296 |
| Bikes | 3.56 | Lydia | Uruguay | 01/06/2020 | 68 |
| Accessories | 85.58 | David | USA | 04/07/2021 | 293 |
| Components | 18.13 | John | USA | 12/08/2021 | 240 |
| Clothing | 68.33 | Larry | Uruguay | 05/12/2020 | 456 |
| Clothing | 16.05 | Walter | Bulgaria | 02/19/2020 | 492 |

With `ProductCategory` as the row dimension, `Country` as the column dimension and the sum of `UnitsSold` as the value, the pivot view is:

| ProductCategory | Bulgaria | USA | Uruguay |
|---|---|---|---|
| Clothing | 774 | 296 | 456 |
| Bikes | | | 68 |
| Accessories | | 293 | |
| Components | | 240 | |

The `Country` values of the data became columns.

### Localization

None. The labels of the predefined aggregations (`Count`, `Minimum`, `Maximum`, `Sum`, `Average`, `Latest Date`, `Earliest Date`, `Latest Time`, `Earliest Time`) are English strings in the `aggregators()` lists.

### Keyboard navigation

None.

## API

### Inputs

None. The pipes take the pivot grid `pivotConfiguration`, `filterStrategy`, `sortStrategy`, `sortingExpressions`, `expansionStates`, `defaultExpandState` and `pivotUI` (see the [pivot grid specification](specification.md#inputs)).

### Outputs

None.

### Methods

| Signature | Description |
|---|---|
| `IPivotDimensionStrategy.process(collection: any, dimensions: IPivotDimension[], values: IPivotValue[], cloneStrategy: IDataCloneStrategy, pivotKeys?: IPivotKeys): any[]` | Groups (row strategy) or aggregates (column strategy) the records. |
| `NoopPivotDimensionsStrategy.instance(): NoopPivotDimensionsStrategy` | Returns the shared strategy that returns the collection unchanged. |
| `PivotRowDimensionsStrategy.instance()` | Returns the shared default row strategy. |
| `PivotColumnDimensionsStrategy.instance()` | Returns the shared default column strategy. |
| `IgxPivotAggregate.aggregators(): IPivotAggregator[]` and the overrides of the derived classes | Return the predefined aggregations of the class. |
| `IgxPivotAggregate.count(members: number[]): number` | Returns the number of members. |
| `IgxPivotNumericAggregate.min / max / sum / average(members: number[]): number` | Numeric aggregations. |
| `IgxPivotDateAggregate.latest / earliest(members: any[])` | Return the latest or earliest date. |
| `IgxPivotTimeAggregate.latestTime / earliestTime(members: any[])` | Return the latest or earliest time, comparing only the time part. |

### Properties

| Name | Type | Description |
|---|---|---|
| `DEFAULT_PIVOT_KEYS` | `IPivotKeys` | `{ aggregations: 'aggregations', records: 'records', children: 'children', level: 'level', rowDimensionSeparator: '_', columnDimensionSeparator: '-' }`, used when `pivotConfiguration.pivotKeys` is not set. |

### Types

| Name | Members | Description |
|---|---|---|
| `IPivotDimensionStrategy` | `process(...)` | A row or column grouping strategy. |
| `NoopPivotDimensionsStrategy` | `instance()`, `process()` | Skips grouping or aggregation. |
| `PivotRowDimensionsStrategy`, `PivotColumnDimensionsStrategy` | `instance()`, `process()` | The default strategies. |
| `IPivotKeys` | `children`, `records`, `aggregations`, `level`, `columnDimensionSeparator`, `rowDimensionSeparator` (all `string`) | The field names and separators used in the processed records. Set them for pre-processed data that uses other names. Avoid data fields with the same names. |
| `PivotAggregation` | `(members: any[], data?: any[]) => any` | An aggregator function. |
| `IPivotAggregator` | `key: string`, `label: string`, `aggregatorName?: PivotAggregationType`, `aggregator?: PivotAggregation` | An aggregation. |
| `DimensionValuesFilteringStrategy` | `constructor(fields?: string[])` | The default filter strategy of the pivot grid. |
| `DefaultPivotSortingStrategy` | `instance()` | Sorts records by dimension values. |
| `DefaultPivotGridRecordSortingStrategy` | `instance()` | Sorts pivot records by aggregation values. |
| `IPivotGridRecord` | See the [pivot grid specification](specification.md#types) | A record of the pivot view. |

### Templates and directives

None.

### Theming

None.

## Accessibility

### ARIA support

None.

### RTL support

None.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Flat data | The default strategies expect flat records. Use `NoopPivotDimensionsStrategy` or a custom strategy for processed data. |
| Unique value members | Every value needs a unique `member`, because it is the key of the aggregation results. |
| Pre-processed data | With a `NoopPivotDimensionsStrategy`, the data must use the `pivotKeys` field names and separators, and the Excel-style filter menu lists only one empty value. |
| Internal pipes | The pipes are not public API and cannot be used outside the pivot grid. |

## References

- [Pivot grid specification](specification.md)
- [Pivot grid README](src/README.md)
- [Pivot grid documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/pivotgrid)
- [Pivot table (Wikipedia)](https://en.wikipedia.org/wiki/Pivot_table)
