# Per-column filtering specification

- [Per-column filtering specification](#per-column-filtering-specification)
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
    - [Filtering state](#filtering-state)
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
| 1 | 2026-12-04 | Moved from the wiki (Filtering-per-column) and updated to the current implementation (22.4.0) |

## Overview

Per-column filtering lets the grids show only the records that match one or more conditions on their columns. Each column has its own filter: a tree of conditions joined with And / Or. The filters of the columns are joined with the grid `filteringLogic` (And by default) into the grid `filteringExpressionsTree`.

The filters are set through the API (`filter()`, `clearFilter()`, `filteringExpressionsTree`) or through one of the two filtering UIs, chosen with `filterMode`:

- `'quickFilter'` (default): filter cells under the headers and the filtering row (see the [filtering row specification](filtering-row.specification.md));
- `'excelStyleFilter'`: a filter menu per column (see the [Excel-style filtering specification](excel-style/specification.md)).

Both UIs, and the API, work on the same state. The advanced filtering (a separate tree across columns, see the [advanced filtering dialog specification](advanced-filtering/specification.md)) is applied together with the per-column filters.
### Objectives

- Filter the grid data by conditions on one or more columns.
- Offer conditions that match the data type of each column, and let developers add their own.
- Keep one filtering state that the UIs and the API share.

### Acceptance criteria

1. `filter(field, value, condition)` replaces the filter of the column with the condition and filters the grid.
2. `filter(field, value, tree)` replaces the filter of the column with the tree.
3. `clearFilter(field)` removes the filter of the column; `clearFilter()` removes all column filters.
4. The column filters are joined with `filteringLogic`.
5. `filtering` is emitted before a filter is applied through `filter()`, `clearFilter()` or the UI, and can cancel it; `filteringDone` is emitted after the data is filtered.
6. Setting `filteringExpressionsTree` filters the grid and emits `filteringExpressionsTreeChange`.
7. `filter()` moves the grid to the first page; `filter()` and `clearFilter()` end the current edit.
8. Columns with `filterable` set to `false` have no filtering UI, but can be filtered through the API.

## User stories

### End-user stories

- As an end user, I want to filter the data by the values of a column, so that I see only the records I need.
- As an end user, I want to put several conditions on a column and combine them with And or Or.
- As an end user, I want to filter several columns at once.
- As an end user, I want conditions that match the type of the data in the column.
- As an end user, I want to clear the filter of a column or of all columns.
- As an end user, I want to see a message when no records match the filter.
- As an end user, I want the filter to stay after paging, sorting or grouping.

### Developer stories

- As a developer, I want to enable filtering for the grid and disable it for some columns.
- As a developer, I want to filter a column or clear its filter through the API.
- As a developer, I want to set and read the whole filtering state, and bind it two-way.
- As a developer, I want to be notified before and after filtering, and to cancel a filter.
- As a developer, I want to add custom conditions to a column.
- As a developer, I want to control case sensitivity per column.
- As a developer, I want to provide my own filtering strategy, for example one that filters by the formatted values, or one that does nothing because the data is filtered remotely.

## Functionality

### End-user experience

The end-user experience depends on `filterMode` and is described in the [filtering row specification](filtering-row.specification.md) and the [Excel-style filtering specification](excel-style/specification.md). When the grid is filtered and no record matches, the grid shows `emptyFilteredGridMessage` ("No records found." by default). The filter stays when the user sorts, groups, pages, or edits the data.

### Developer experience

Enable filtering and filter through the API:

```html
<igx-grid #grid [data]="data" [allowFiltering]="true">
    <igx-column field="ProductName"></igx-column>
    <igx-column field="UnitPrice" dataType="number"></igx-column>
    <igx-column field="ID" [filterable]="false"></igx-column>
</igx-grid>
```

```typescript
this.grid.filter('ProductName', 'Chai', IgxStringFilteringOperand.instance().condition('contains'));
this.grid.filter('UnitPrice', 10, IgxNumberFilteringOperand.instance().condition('greaterThan'));
this.grid.clearFilter('ProductName');
this.grid.clearFilter();
```

Filter a column with several conditions:

```typescript
const tree = new FilteringExpressionsTree(FilteringLogic.Or, 'ProductName');
tree.filteringOperands.push({
    fieldName: 'ProductName',
    condition: IgxStringFilteringOperand.instance().condition('startsWith'),
    searchVal: 'Ch',
    ignoreCase: true
}, {
    fieldName: 'ProductName',
    condition: IgxStringFilteringOperand.instance().condition('endsWith'),
    searchVal: 'ix',
    ignoreCase: true
});
this.grid.filter('ProductName', null, tree);
```

Add a custom condition to a column:

```typescript
export class CustomStringFilter extends IgxStringFilteringOperand {
    // Own instance field, so that instance() does not return the inherited IgxStringFilteringOperand instance.
    protected static override _instance: CustomStringFilter = null!;

    protected constructor() {
        super();
        this.append({
            name: 'longerThanFive',
            isUnary: true,
            iconName: 'filter_list',
            logic: (target: string) => !!target && target.length > 5
        });
    }
}
```

```html
<igx-column field="ProductName" [filters]="customFilter"></igx-column>
```

```typescript
public customFilter = CustomStringFilter.instance();
```

Cancel filtering of a column:

```typescript
public onFiltering(args: IFilteringEventArgs) {
    if (args.filteringExpressions?.fieldName === 'ID') {
        args.cancel = true;
    }
}
```

### Filtering state

- The grid `filteringExpressionsTree` is a `FilteringExpressionsTree` with operator `filteringLogic`. Each of its operands is the filter tree of one column (`fieldName` set to the column field). When a tree with plain expressions as operands is set, each expression is wrapped in a column tree with And.
- `column.filteringExpressionsTree` returns the tree of that column, or `null` when the column has no filter.
- A tree set from JSON (for example from the state persistence) is re-created: the conditions are resolved by `conditionName` from the column `filters`.
- `filter()` keeps the position of an existing column tree, or adds a new one at the end. When no condition or tree is passed, the existing tree of the column is used; when there is none, `filter()` throws `Invalid condition or Expression Tree!` after the `filtering` event.
- The `ignoreCase` of a condition created by `filter()` is `true` when the `ignoreCase` argument or the column `filteringIgnoreCase` is `true`.
- The grid data is filtered by the grid `filterStrategy`. The default `FilteringStrategy` compares the raw values (dates and times are parsed), and the column `formatter` only when the strategy formats the values (`FormattedValuesFilteringStrategy`). A record is shown when it matches both the per-column filters and the advanced filter.

### Grid types

| Grid type | Notes |
|---|---|
| Grid | Default `filterStrategy` is `FilteringStrategy`. |
| Tree grid | Default `filterStrategy` is `TreeGridFilteringStrategy`: a parent record stays visible, with a filtered-out style, when one of its descendants matches. `TreeGridMatchingRecordsOnlyFilteringStrategy` shows only the matching records, and `TreeGridFormattedValuesFilteringStrategy` filters by the formatted values. |
| Hierarchical grid | The root grid and every child grid have their own filters. The filtering inputs of a row island apply to its child grids. |
| Pivot grid | `allowFiltering`, `filterMode` and `allowAdvancedFiltering` are not supported. The pivot grid filters its dimensions with `filterDimension()` and its filter area (see the [pivot grid specification](../../../pivot-grid/specification.md)). |

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_emptyFilteredGrid_message` | No records found. | Default `emptyFilteredGridMessage` |
| `igx_grid_filter_<condition>` (for example `igx_grid_filter_contains`) | Contains, ... | Condition names in the filtering UIs |

The resource strings of the filtering UIs are listed in their specifications.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Ctrl` + `Shift` + `L` | On an active, filterable column header: opens the filtering row or the Excel-style filter menu, depending on `filterMode`. |

The keyboard navigation inside the UIs is described in their specifications.

## API

### Inputs

Grid:

| Name | Type | Default | Description |
|---|---|---|---|
| `allowFiltering` | `boolean` | `false` | Enables the filtering UI. |
| `filterMode` | `FilterMode` | `'quickFilter'` | The filtering UI: `'quickFilter'` or `'excelStyleFilter'`. Other values are ignored. |
| `filteringLogic` | `FilteringLogic` | `FilteringLogic.And` | The operator between the column filters. |
| `filteringExpressionsTree` | `IFilteringExpressionsTree` | an empty tree with And | The filtering state. Supports two-way binding. |
| `filterStrategy` | `IFilteringStrategy` | `FilteringStrategy` (`TreeGridFilteringStrategy` in the tree grid) | Filters the data and provides the values of the Excel-style filter list. |
| `emptyFilteredGridMessage` | `string` | `igx_grid_emptyFilteredGrid_message` | The message shown when the grid is filtered and has no records. |

Column:

| Name | Type | Default | Description |
|---|---|---|---|
| `filterable` | `boolean` | `true` | Whether the column can be filtered from the UI. Set to `false` for `image` columns. |
| `filters` | `IgxFilteringOperand` | by `dataType`: `IgxStringFilteringOperand`, `IgxNumberFilteringOperand` (`number`, `currency`, `percent`), `IgxBooleanFilteringOperand`, `IgxDateFilteringOperand`, `IgxDateTimeFilteringOperand`, `IgxTimeFilteringOperand` | The conditions of the column. |
| `filteringIgnoreCase` | `boolean` | `true` | Whether string conditions created for the column ignore case. |
| `filterCellTemplate` | `TemplateRef<IgxColumnTemplateContext>` | `undefined` | Replaces the content of the filter cell (quick filter mode). |

### Outputs

Grid:

| Name | Type | Description |
|---|---|---|
| `filtering` | `EventEmitter<IFilteringEventArgs>` | Emitted before a column filter is applied or cleared through `filter()`, `clearFilter()` or the UI, and before the advanced filter is set. `filteringExpressions` is the new tree of the column (an empty tree when clearing). Cancelable. |
| `filteringDone` | `EventEmitter<IFilteringExpressionsTree>` | Emitted after the data is filtered, with the tree of the column (or the empty tree when clearing, or the advanced tree). |
| `filteringExpressionsTreeChange` | `EventEmitter<IFilteringExpressionsTree>` | Emitted when `filteringExpressionsTree` changes, including through `filter()` and `clearFilter()`. |

### Methods

Grid:

| Signature | Description |
|---|---|
| `filter(name: string, value: any, conditionOrExpressionTree?: IFilteringOperation \| IFilteringExpressionsTree, ignoreCase?: boolean): void` | Filters a column with a condition and a value, or with a tree. Without a condition or tree, re-applies the existing tree of the column. |
| `clearFilter(name?: string): void` | Clears the filter of a column, or of all columns when `name` is not passed. Does nothing for an unknown column. |
| `filterGlobal(value: any, condition: IFilteringOperation, ignoreCase?: boolean): void` | Filters every column with the same condition and value, replacing all column filters. **Deprecated** since 19.0.0. |

Filtering operands (`IgxFilteringOperand` and the classes that extend it):

| Signature | Description |
|---|---|
| `static instance(): IgxFilteringOperand` | Returns the single instance of the operand class. |
| `conditionList(): string[]` | Returns the names of the conditions shown in the filtering UIs. |
| `condition(name: string): IFilteringOperation` | Returns the condition with the given name. |
| `append(operation: IFilteringOperation): void` | Adds a condition. |

### Properties

Grid:

| Name | Type | Description |
|---|---|---|
| `filteredData` | `any` | The filtered data, or `null` when the grid is not filtered. |
| `filteredSortedData` | `any[] \| null` | The filtered and sorted data. |

Column:

| Name | Type | Description |
|---|---|---|
| `filteringExpressionsTree` | `FilteringExpressionsTree` | The filter tree of the column, or `null` when it has no filter. |

### Types

| Name | Members | Description |
|---|---|---|
| `IFilteringOperation` | `name: string`, `isUnary: boolean`, `isNestedQuery?: boolean`, `iconName: string`, `hidden?: boolean`, `logic?: (value, searchVal?, ignoreCase?) => boolean` | A condition. Unary conditions need no value; hidden conditions (such as `in`) are not listed in the UIs. |
| `IFilteringExpression` | `fieldName: string`, `condition?: IFilteringOperation`, `conditionName?: string`, `searchVal?: any`, `searchTree?: IExpressionTree`, `ignoreCase?: boolean` | A condition applied to a field. |
| `IFilteringExpressionsTree` / `FilteringExpressionsTree` | `filteringOperands`, `operator: FilteringLogic`, `fieldName?: string`, `type?: FilteringExpressionsTreeType` | A tree of expressions joined with an operator. |
| `FilteringLogic` | `And`, `Or` | The operator of a tree. |
| `IFilteringEventArgs` | `owner`, `filteringExpressions: IFilteringExpressionsTree`, `cancel: boolean` | The arguments of `filtering`. |
| `IFilteringStrategy` | `filter(data, expressionsTree, advancedExpressionsTree?, grid?)`, `getFilterItems(column, tree)` | A filtering strategy. |

Built-in condition classes: `IgxStringFilteringOperand`, `IgxNumberFilteringOperand`, `IgxBooleanFilteringOperand`, `IgxDateFilteringOperand`, `IgxDateTimeFilteringOperand`, `IgxTimeFilteringOperand`. Their conditions are listed in the [filtering row specification](filtering-row.specification.md#conditions). Each also has the hidden `in` condition (used by the Excel-style filtering) and the `inQuery` / `notInQuery` conditions (used by the advanced filtering of the hierarchical grid).

Built-in strategies: `FilteringStrategy`, `FormattedValuesFilteringStrategy` (takes an optional list of fields to format), `NoopFilteringStrategy` (does not filter, for remote filtering), `TreeGridFilteringStrategy`, `TreeGridFormattedValuesFilteringStrategy`, `TreeGridMatchingRecordsOnlyFilteringStrategy`.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxFilterCellTemplate` | `IgxColumnTemplateContext` | Replaces the content of the filter cell of a column. |

### Theming

Per-column filtering has no styles of its own. The filtering UIs are styled with `grid-theme()` and `excel-filtering-theme()`; see their specifications.

## Accessibility

### ARIA support

The ARIA of the filtering UIs is described in their specifications.

### RTL support

None.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| One filter tree per column | `filter()` replaces the filter of the column. To keep the existing conditions, pass a tree that includes them. |
| Case sensitivity | `filter(name, value, condition, false)` does not make the condition case-sensitive when the column `filteringIgnoreCase` is `true`. |
| Complex column filters | The filtering row cannot show a column filter with more than one And group under an Or. |
| Remote filtering | The grid filters the data it has. For remote filtering, use `NoopFilteringStrategy` and handle `filteringExpressionsTreeChange` or `filteringDone`. |
| Data types | Date, dateTime and time conditions expect `Date` values or values that can be parsed as dates. |

## References

- [Grid README](../../../grid/README.md)
- [Tree grid README](../../../tree-grid/src/README.md)
- [Hierarchical grid README](../../../hierarchical-grid/src/README.md)
- [Filtering topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/filtering)
- [Filtering row specification](filtering-row.specification.md)
- [Excel-style filtering specification](excel-style/specification.md)
- [Advanced filtering dialog specification](advanced-filtering/specification.md)
- [Grid specification](../../../grid/specification.md)
- [Tree grid specification](../../../tree-grid/specification.md)
- [Hierarchical grid specification](../../../hierarchical-grid/specification.md)
- [State persistence specification](../state-persistence.specification.md)
- [Filter directive specification](../../../../directives/src/directives/filter/specification.md)
