# Sorting specification

- [Sorting specification](#sorting-specification)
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
    - [Sorting and grouping](#sorting-and-grouping)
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
| 1 | 2026-12-04 | Moved from the wiki (Sorting-Specification) and updated to the current implementation (22.4.0) |

## Overview

Sorting defines the order of the records in the grids by one or more columns, in ascending or descending order. The end user sorts a column with the sort icon in its header, with the keyboard, or from the Excel-style filter menu. The developer marks the columns that can be sorted, and sorts through the API or by binding the sorting state.

The sorting state is the grid `sortingExpressions`: an ordered list of `ISortingExpression` objects. The first expression is the primary sort, the next ones sort the records that are equal by the previous ones. `sortingOptions` selects single or multiple sorting for the UI. Sorting is separate from grouping: grouped columns are kept in `groupingExpressions` and are applied before the sorting expressions.

### Objectives

- Let end users sort the grid by one or more columns and see the sort direction and order of each column.
- Let developers choose the sortable columns, the sorting mode, the case sensitivity and the sorting strategy.
- Keep the sorting state in a property that developers can set, read and bind two-way.

### Acceptance criteria

1. Only columns with `sortable` set to `true` show the sort icon and can be sorted from the UI.
2. Clicking the sort icon of a column sorts it ascending, then descending, then removes the sorting.
3. In multiple mode, each sorted column header shows its 1-based position in `sortingExpressions`.
4. In single mode, sorting a column from the UI removes the sorting of the other columns, and no position is shown.
5. The header of a sorted column has `aria-sort` set to `ascending` or `descending`.
6. `sort()` emits `sorting` (cancelable) before sorting and `sortingDone` after it.
7. Setting `sortingExpressions` sorts the grid and emits `sortingExpressionsChange`.
8. Sorting a column does not change the grouping of the grid.

## User stories

### End-user stories

- As an end user, I want to see which columns I can sort.
- As an end user, I want to see which columns are sorted and in which direction.
- As an end user, I want to sort a column ascending or descending, and remove its sorting.
- As an end user, I want to sort by several columns and see the order in which they are applied.
- As an end user, I want to sort with the keyboard.
- As an end user, I want sorting and grouping to be independent: sorting a column does not change the grouping.

### Developer stories

- As a developer, I want to mark columns as sortable or not, so that I control what the end users can sort.
- As a developer, I want to sort columns through the API, and set an initial sorting state.
- As a developer, I want to choose between single and multiple sorting with one input.
- As a developer, I want to apply several sorting expressions through the API even in single mode.
- As a developer, I want to control case sensitivity and provide custom sorting strategies per column and for the grid.
- As a developer, I want to be notified before and after sorting, and to cancel it.
- As a developer, I want to replace the sort icons.

## Functionality

### End-user experience

A sortable column shows a sort icon after its header text. The icon shows the sort direction (an unsorted icon, ascending or descending). Hovering a sortable header highlights the icon. When the header text does not fit, it is truncated with an ellipsis, so the icon stays visible.

Clicking the sort icon sorts the column with the column `sortingIgnoreCase` and `sortStrategy`:

- unsorted -> ascending -> descending -> unsorted;
- a grouped column toggles between ascending and descending.

Clicking the header itself does not sort; it selects the column (when column selection is enabled) or moves the filtering row to it. The sort icon works while the filtering row is open.

In multiple mode (default), every new sorted column is added at the end of `sortingExpressions`, and the icon of each sorted column shows its position (1, 2, 3, ...). In single mode, sorting a column from the UI clears the sorting of the other columns; the position is shown only when the API applies more than one expression.

The header of a sorted column has the `igx-grid-th--sorted` class and the `asc` or `desc` class; a sortable header has `igx-grid-th--sortable`. The sort icon is not shown for a column in the group-by area.

The Excel-style filter menu of a sortable column has Ascending and Descending buttons (see the [Excel-style filtering specification](filtering/excel-style/specification.md)).

### Developer experience

```html
<igx-grid [data]="data" [sortingOptions]="sortingOptions" [(sortingExpressions)]="sortingExpressions">
    <igx-column field="ProductName" [sortable]="true"></igx-column>
    <igx-column field="UnitPrice" dataType="number" [sortable]="true"></igx-column>
    <igx-column field="OrderDate" dataType="date" [sortable]="true" [sortingIgnoreCase]="false"></igx-column>
</igx-grid>
```

```typescript
public sortingOptions: ISortingOptions = { mode: 'single' };
public sortingExpressions: ISortingExpression[] = [
    { fieldName: 'ProductName', dir: SortingDirection.Asc, ignoreCase: true }
];
```

Sort through the API:

```typescript
this.grid.sort({ fieldName: 'UnitPrice', dir: SortingDirection.Desc, ignoreCase: false });
this.grid.sort([
    { fieldName: 'ProductName', dir: SortingDirection.Asc, ignoreCase: true },
    { fieldName: 'UnitPrice', dir: SortingDirection.Desc, ignoreCase: false }
]);
this.grid.clearSort('UnitPrice');
this.grid.clearSort();
```

Sort by the formatted values of a column:

```html
<igx-column field="Region" [sortable]="true" [formatter]="formatRegion" [sortStrategy]="formattedValuesStrategy"></igx-column>
```

```typescript
public formattedValuesStrategy = FormattedValuesSortingStrategy.instance();
```

Replace the sort icons:

```html
<igx-grid [data]="data">
    <ng-template igxSortHeaderIcon>
        <igx-icon>unfold_more</igx-icon>
    </ng-template>
    <ng-template igxSortAscendingHeaderIcon>
        <igx-icon>expand_less</igx-icon>
    </ng-template>
    <ng-template igxSortDescendingHeaderIcon>
        <igx-icon>expand_more</igx-icon>
    </ng-template>
</igx-grid>
```

### Sorting and grouping

- Grouping expressions (`groupingExpressions` of the grid, see the [group by specification](grouping/specification.md)) are kept apart from `sortingExpressions`. The data is sorted by the grouping expressions first and then by the sorting expressions.
- Grouping a column does not add it to `sortingExpressions`; it removes the column from `sortingExpressions` if it was sorted. Clearing the sorting does not clear the grouping.
- A column in the group-by area has no sort icon, and the Excel-style filter menu does not unsort it.
- `sortingOptions` affects only the sorting. In single mode, the grid can still be grouped by several columns.

### Grid types

| Grid type | Notes |
|---|---|
| Grid | The default grid sorting strategy is `IgxSorting`. |
| Tree grid | The records are sorted within each level; children stay under their parent. The default grid sorting strategy is `IgxDataRecordSorting`. |
| Hierarchical grid | Each grid sorts its own data. The sorting inputs of a row island apply to its child grids. |
| Pivot grid | The pivot grid sorts its dimensions with `sortDimension()`, and sorts the rows by its value columns through `sortingExpressions` (see the [pivot grid specification](../../pivot-grid/specification.md)). |

### Localization

None. The sort icons have no text. The labels of the sorting section of the Excel-style filter menu are listed in its specification.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Ctrl` + `ArrowUp` | On an active header of a sortable column: sorts it ascending. If it is already sorted ascending, removes its sorting. |
| `Ctrl` + `ArrowDown` | On an active header of a sortable column: sorts it descending. If it is already sorted descending, removes its sorting. |

The keyboard follows the sorting mode: in single mode, the sorting of the other columns is cleared.

## API

### Inputs

Grid:

| Name | Type | Default | Description |
|---|---|---|---|
| `sortingExpressions` | `ISortingExpression[]` | `[]` | The sorting state. Supports two-way binding. The value is copied. |
| `sortingOptions` | `ISortingOptions` | `{ mode: 'multiple' }` | The sorting mode of the UI. Changing it after the grid is initialized clears the sorting. |
| `sortStrategy` | `IGridSortingStrategy` | `undefined` (`IgxSorting` is used; `IgxDataRecordSorting` in the tree grid) | Sorts the data by all expressions. `NoopSortingStrategy.instance()` disables the sorting of the data, for example for remote sorting. |
| `sortHeaderIconTemplate` | `TemplateRef<IgxGridHeaderTemplateContext>` | `undefined` | The icon of an unsorted sortable column. |
| `sortAscendingHeaderIconTemplate` | `TemplateRef<IgxGridHeaderTemplateContext>` | `undefined` | The icon of a column sorted ascending. |
| `sortDescendingHeaderIconTemplate` | `TemplateRef<IgxGridHeaderTemplateContext>` | `undefined` | The icon of a column sorted descending. |

Column:

| Name | Type | Default | Description |
|---|---|---|---|
| `sortable` | `boolean` | `false` | Whether the column can be sorted from the UI. |
| `sortingIgnoreCase` | `boolean` | `true` | Whether sorting from the header ignores case. |
| `sortStrategy` | `ISortingStrategy` | `DefaultSortingStrategy.instance()` | The strategy that sorts the column from the header. |

### Outputs

Grid:

| Name | Type | Description |
|---|---|---|
| `sorting` | `EventEmitter<ISortingEventArgs>` | Emitted by `sort()` (including from the UI) before sorting, with the new sorting expressions. Cancelable. |
| `sortingDone` | `EventEmitter<ISortingExpression \| ISortingExpression[]>` | Emitted by `sort()` after the grid is sorted, with the expression or expressions passed to `sort()`. |
| `sortingExpressionsChange` | `EventEmitter<ISortingExpression[]>` | Emitted when `sortingExpressions` changes, including through `sort()` and `clearSort()`. |

### Methods

Grid:

| Signature | Description |
|---|---|
| `sort(expression: ISortingExpression \| Array<ISortingExpression>): void` | Sorts by one expression or by several. An expression for a sorted column updates it; `SortingDirection.None` removes it. With one expression in single mode, the sorting of the other columns is cleared before `sorting` is emitted, so canceling the event does not restore it; an array is applied as is in both modes. Ends the current edit. |
| `clearSort(name?: string): void` | Removes the sorting of a column, or of all columns when `name` is not passed. Does nothing for an unknown column. Does not emit `sorting` or `sortingDone`. |

### Properties

Grid:

| Name | Type | Description |
|---|---|---|
| `filteredSortedData` | `any[] \| null` | The filtered and sorted data. |

### Types

| Name | Members | Description |
|---|---|---|
| `ISortingExpression` | `fieldName: string`, `dir: SortingDirection`, `ignoreCase?: boolean`, `strategy?: ISortingStrategy` | A sorted column. Without `strategy`, `DefaultSortingStrategy` is used. |
| `SortingDirection` | `None = 0`, `Asc = 1`, `Desc = 2` | The sort direction. |
| `ISortingOptions` | `mode: 'single' \| 'multiple'` | The sorting mode. |
| `ISortingEventArgs` | `owner`, `sortingExpressions?: ISortingExpression \| ISortingExpression[]`, `groupingExpressions?`, `cancel: boolean` | The arguments of `sorting`. |
| `ISortingStrategy` | `sort(data, fieldName, dir, ignoreCase, valueResolver, isDate?, isTime?, grid?)` | Sorts data by one field. Implemented by `DefaultSortingStrategy`, `FormattedValuesSortingStrategy` (sorts by the column `formatter` result) and `GroupMemberCountSortingStrategy` (sorts groups by their size). |
| `IGridSortingStrategy` | `sort(data, expressions, grid?)` | Sorts data by all expressions. Implemented by `IgxSorting`, `IgxDataRecordSorting` and `NoopSortingStrategy`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxSortHeaderIcon` | `IgxGridHeaderTemplateContext` | Declared in the grid; the icon of an unsorted sortable column. |
| `igxSortAscendingHeaderIcon` | `IgxGridHeaderTemplateContext` | Declared in the grid; the icon of a column sorted ascending. |
| `igxSortDescendingHeaderIcon` | `IgxGridHeaderTemplateContext` | Declared in the grid; the icon of a column sorted descending. |

### Theming

The sort icons are styled with `grid-theme()`: `$sorted-header-icon-color` for sorted columns and `$sortable-header-icon-hover-color` for the hover state.

## Accessibility

### ARIA support

- The header of a sorted column (`role="columnheader"`) has `aria-sort="ascending"` or `aria-sort="descending"`. Unsorted headers have no `aria-sort`.
- Every sorted column has `aria-sort`, also when several columns are sorted (see [w3c/aria#283](https://github.com/w3c/aria/issues/283#issuecomment-2922899029)).
- The sort icon is not a tab stop; keyboard users sort with `Ctrl` + `ArrowUp` / `ArrowDown` on the active header.

### RTL support

Sorting has no RTL-specific logic. The sort icon is laid out with the header content.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Sorting from the keyboard and from the Excel-style filter | They do not pass the column `sortStrategy`, so the default strategy is used unless the expression already has one. The keyboard sorts with `ignoreCase: false` and the Excel-style filter menu with `ignoreCase: true`, instead of the column `sortingIgnoreCase`. |
| Single mode and the API | `sort()` with an array and setting `sortingExpressions` apply several expressions in single mode. |
| Sort order announcement | The order of the sorted columns is shown visually but not announced to screen readers. |
| Grouped columns in the grid | `sort()` with `SortingDirection.None` for a grouped column also removes its grouping. |

## References

- [Grid README](../../grid/README.md)
- [Tree grid README](../../tree-grid/src/README.md)
- [Hierarchical grid README](../../hierarchical-grid/src/README.md)
- [Sorting topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/sorting)
- [Group by specification](grouping/specification.md)
- [Excel-style filtering specification](filtering/excel-style/specification.md)
- [Grid specification](../../grid/specification.md)
- [Tree grid specification](../../tree-grid/specification.md)
- [Hierarchical grid specification](../../hierarchical-grid/specification.md)
- [Pivot grid specification](../../pivot-grid/specification.md)
