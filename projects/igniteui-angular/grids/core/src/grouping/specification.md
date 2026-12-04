# Group by specification

- [Group by specification](#group-by-specification)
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
    - [Tree grid group by](#tree-grid-group-by)
    - [Integration with other features](#integration-with-other-features)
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
| 1 | 2026-12-04 | Moved from the wiki (Group-By-Specification) and updated to the current implementation (22.4.0) |

## Overview

Group by arranges the records of `igx-grid` into groups of records that have equal values in one or more columns. Each group is shown as a group row (`igx-grid-groupby-row`) followed by its records, and groups can be nested up to ten levels. The group-by area above the headers shows one chip per grouped column; the end user groups a column by dropping its header on the area, and reorders, re-sorts and removes groupings through the chips.

The tree grid has a separate, data-level group by: `igx-tree-grid-group-by-area` together with the `treeGridGrouping` pipe turns grouped records into parent records of the tree. See [Tree grid group by](#tree-grid-group-by).

### Objectives

- Group records by the values of one or more columns, in markup, through the API and through the UI.
- Expand and collapse groups, one at a time or all at once, and keep the expansion state.
- Change the order of the groupings and their sort direction from the UI.
- Let developers template the group rows, the group row selectors, the expand indicators and the drop area.
- Show per-group summaries and select all records of a group.

### Acceptance criteria

1. Setting `groupingExpressions` or calling `groupBy` groups the data; grouping is applied before sorting, and the groups are sorted in the grouping direction.
2. Dropping the header of a `groupable` column on the group-by area groups by that column.
3. Chips of the group-by area can be reordered, clicked to reverse the direction, and removed, for `groupable` columns only.
4. Groups are expanded by default (`groupsExpanded`); changed expansion states are kept in `groupingExpansionState`.
5. `groupingDone` is emitted after grouping or ungrouping, once per call.
6. More than ten grouping expressions throw an error.
7. Group rows take part in keyboard navigation, paging and virtualization.
8. With row selection, the group row selector selects or deselects all records of the group.

## User stories

### End-user stories

- As an end user, I want to group the records by a column, so that I can see similar records together.
- As an end user, I want to group by several columns and change their order.
- As an end user, I want to ungroup a column.
- As an end user, I want to expand and collapse groups, one at a time or all at once.
- As an end user, I want to change the sort direction of a grouped column.
- As an end user, I want to see summaries for each group.
- As an end user, I want to page through grouped data.
- As an end user, I want to edit grouped records and see them move to the right group.
- As an end user, I want to select or deselect all records of a group at once.

### Developer stories

- As a developer, I want to set which columns the end user can group by.
- As a developer, I want to group the grid initially and change the grouping at run time.
- As a developer, I want to set the initial expansion state of the groups and change it at run time.
- As a developer, I want to template the group rows and the group-by area.
- As a developer, I want to provide a custom grouping strategy or a value comparer for a column.
- As a developer, I want the group rows to select and deselect the records in the group when row selection is enabled.

## Functionality

### End-user experience

**Group-by area**

- The area is rendered above the column headers when `showGroupArea` is `true` and the grid has a `groupable` column or a grouping expression.
- With no grouping, the area shows a drop area with an icon and the message "Drag a column header and drop it here to group by that column." The drop area is also shown while a `groupable` column is dragged.
- Each grouped column is a chip with the column header text and a sort direction icon, joined to the next chip by an arrow.
- Clicking a chip reverses the direction of its grouping. The chip remove button ungroups the column.
- Chips can be dragged to reorder the groupings.
- Chips of columns that are not `groupable` (grouped through the API) are disabled: they cannot be clicked, removed, dragged or focused.
- A column header can be dragged when the column is `groupable` (or the grid has `moving` enabled). Dropping it on the area groups by the column, unless it is not `groupable`, is a column group, has no `field` or is already grouped. The direction is the column's current sort direction, or ascending.

**Group rows**

- A group row shows an expand indicator, then a group icon, the column header (or the field name), a colon, the group value formatted like the column cells (by `formatter`, or by data type with the column `pipeArgs` and the grid `locale`), and a badge with the number of records in the group.
- Clicking the expand indicator expands or collapses the group.
- Clicking the toggle in the header indentation area, at the start of the header row, expands or collapses all groups.
- When row selection is `single` or `multiple`, the group row has a checkbox. It is checked when all records of the group are selected and indeterminate when some are. In `multiple` mode clicking it selects or deselects all records of the group; in `single` mode it is disabled.
- Group rows are indented by level, and the data rows are indented by the number of groupings.

### Developer experience

```html
<igx-grid #grid [data]="data" [groupingExpressions]="expressions" [groupsExpanded]="false"
    (groupingDone)="onGroupingDone($event)">
    <igx-column field="ProductName" [groupable]="true"></igx-column>
    <igx-column field="Released" dataType="boolean" [groupable]="true"></igx-column>
    <igx-column field="Downloads" dataType="number"></igx-column>
</igx-grid>
```

```typescript
import { DefaultSortingStrategy, IGroupingExpression, SortingDirection } from 'igniteui-angular/core';

public expressions: IGroupingExpression[] = [
    { fieldName: 'ProductName', dir: SortingDirection.Desc, ignoreCase: true, strategy: DefaultSortingStrategy.instance() }
];

public regroup() {
    this.grid.groupBy({ fieldName: 'Released', dir: SortingDirection.Asc, ignoreCase: false });
    this.grid.clearGrouping('ProductName');
    this.grid.toggleGroup(this.grid.groupsRecords[0]);
    this.grid.toggleAllGroupRows();
}
```

`groupingExpressions` and `groupingExpansionState` support two-way binding. Each `IGroupByRecord` in `groupsRecords` has the `records` of the group and the nested `groups`, so a group can be found and toggled through the API.

Template the group rows:

```html
<igx-grid [data]="data">
    <ng-template igxGroupByRow let-groupRow>
        {{ groupRow.expression.fieldName }}: {{ groupRow.value }} ({{ groupRow.records.length }})
    </ng-template>
</igx-grid>
```

Group by a custom criterion with `groupingComparer`, for example by month:

```html
<igx-column field="OrderDate" dataType="date" [groupable]="true" [groupingComparer]="sameMonth"></igx-column>
```

### Grid types

| Grid type | Support |
|---|---|
| Grid (`igx-grid`) | Supported, as described in this specification. |
| Tree grid (`igx-tree-grid`) | Data-level group by through `igx-tree-grid-group-by-area` and the `treeGridGrouping` pipe; see below. The grid API in this specification is not available on the tree grid. |
| Hierarchical grid (`igx-hierarchical-grid`) | Not supported. |
| Pivot grid (`igx-pivot-grid`) | Not supported; the pivot grid groups through its row and column dimensions. |

### Tree grid group by

The tree grid builds the groups in its data: the `treeGridGrouping` pipe creates a parent record for each group, with the grouped records as its children, and `igx-tree-grid-group-by-area` edits the grouping expressions.

```html
<igx-tree-grid #treeGrid
    [data]="data | treeGridGrouping:groupingExpressions:groupKey:childDataKey:treeGrid:aggregations"
    [childDataKey]="childDataKey" [sortStrategy]="sorting">
    <igx-tree-grid-group-by-area [grid]="treeGrid" [(expressions)]="groupingExpressions" [hideGroupedColumns]="true">
    </igx-tree-grid-group-by-area>
    <igx-column [field]="groupKey" [hidden]="groupingExpressions.length === 0"></igx-column>
    <igx-column field="Country" [groupable]="true"></igx-column>
</igx-tree-grid>
```

```typescript
import { IgxGroupedTreeGridSorting, ITreeGridAggregation } from 'igniteui-angular/grids/tree-grid';

public groupKey = 'Groups';
public childDataKey = 'Children';
public sorting = IgxGroupedTreeGridSorting.instance();
public aggregations: ITreeGridAggregation[] = [
    { field: 'Salary', aggregate: (parent, children) => children.reduce((sum, c) => sum + c.Salary, 0) }
];
```

- `treeGridGrouping` takes the data, the grouping expressions, the field that holds the group text (`groupKey`), the `childDataKey`, the tree grid and optional aggregations. The group text is `<value> (<record count>)`. Date, dateTime and time values are grouped by their formatted text. It throws an error when `groupKey` equals `childDataKey`, ignoring case.
- Each `ITreeGridAggregation` sets a field of the group parent record from its children.
- `IgxGroupedTreeGridSorting` sorts the group parent records by their group value.
- The area works like the grid group-by area: drop a `groupable` column header to group, click a chip to reverse its direction (also when the column is sorted from its header), remove a chip to ungroup (this also removes the sorting of the column), and reorder the chips.
- `hideGroupedColumns` hides the grouped columns.
- The tree grid takes the area height into account and passes the area expressions to its sorting.

### Integration with other features

- **Sorting**: grouping is applied first and sorting then sorts the records inside each group. Grouping by a sorted column removes it from `sortingExpressions`. Sorting a grouped column through the API or its header changes the grouping direction; the header sort of a grouped column toggles between ascending and descending only. Sorting a grouped column with `SortingDirection.None` through the API removes the grouping.
- **Expansion state**: `groupsExpanded` is the default state; only states that differ from it are kept in `groupingExpansionState`. Ungrouping a column removes the states of its level and the deeper levels. Reordering the chips clears all states. `toggleAllGroupRows` clears all states and inverts `groupsExpanded`, so later groupings use the new default.
- **Paging**: group rows count toward the page size; expanding or collapsing groups changes the number of pages. A group that spans pages has its group row on the first page only. See [Paging](../paging.specification.md).
- **Summaries**: each group can have a summary row; see [Summaries](../summaries/specification.md).
- **Filtering**: the groups are built from the filtered records; expansion states are kept.
- **Editing**: committing an edit, an add or a delete regroups the records, so an edited record moves to its new group and a group without records is removed. Grouping ends the current edit without committing it.
- **Row selection**: see [Row selection](../selection/row-selection.specification.md) and [Row selection templating](../selection/row-selection-templating.specification.md).
- **Column hiding**: with `hideGroupedColumns`, grouping hides the column and ungrouping shows it again.
- **Search**: a match in a collapsed group expands the group; see [Search](../search.specification.md).
- **Virtualization**: group rows are virtualized with the data rows and keep their expansion state.

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_groupByArea_message` | Drag a column header and drop it here to group by that column. | Default `dropAreaMessage` |
| `igx_grid_groupByArea_select_message` | Select all rows in the group with field name {0} and value {1}. | `aria-label` of the group row checkbox when not all records are selected |
| `igx_grid_groupByArea_deselect_message` | Deselect all rows in the group with field name {0} and value {1}. | `aria-label` of the group row checkbox when all records are selected |

Group values are formatted with the grid `locale` and the column `pipeArgs`.

### Keyboard navigation

Group rows are part of the grid body navigation. A group row is active as a whole.

| Keys | Description |
|---|---|
| `ArrowUp` / `ArrowDown` | Moves to the row above or below, including group rows. Moving from a group row to a data row keeps the last active column. |
| `Alt` + `ArrowRight` / `Alt` + `ArrowDown` | Expands the active group row. |
| `Alt` + `ArrowLeft` / `Alt` + `ArrowUp` | Collapses the active group row. |
| `Space` | With `rowSelection="multiple"`, selects all records of the active group row, or deselects them when all are selected. |
| `Shift` + `Alt` + `ArrowRight` | On a column header: groups by the column, when it is `groupable`. |
| `Shift` + `Alt` + `ArrowLeft` | On a column header: ungroups the column, when it is `groupable`. `Shift` + `Alt` + `ArrowUp` and `Shift` + `Alt` + `ArrowDown` do the same. |

In the group-by area, enabled chips are tab stops:

| Keys | Description |
|---|---|
| `ArrowLeft` / `ArrowRight` | Moves focus to the previous or next chip. |
| `Shift` + `ArrowLeft` / `Shift` + `ArrowRight` | Moves the focused chip left or right, changing the grouping order. |
| `Enter` / `Space` | Reverses the direction of the focused chip grouping. |
| `Delete` | Ungroups the focused chip column. |

## API

### Inputs

`IgxGridComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `groupingExpressions` | `IGroupingExpression[]` | `[]` | The grouping state. Supports two-way binding. Throws an error for more than ten expressions. |
| `groupingExpansionState` | `IGroupByExpandState[]` | `[]` | The expansion states that differ from `groupsExpanded`. Supports two-way binding. |
| `groupsExpanded` | `boolean` | `true` | Whether new groups are expanded. |
| `hideGroupedColumns` | `boolean` | `false` | Whether grouped columns are hidden. |
| `groupStrategy` | `IGridGroupingStrategy` | `undefined` | The grouping strategy; the built-in `IgxGrouping` is used when not set. |
| `showGroupArea` | `boolean` | `true` | Whether the group-by area can be shown. |
| `dropAreaMessage` | `string` | `igx_grid_groupByArea_message` | The message of the default drop area. |
| `dropAreaTemplate` | `TemplateRef<void>` | `undefined` | Template that replaces the default drop area content. |
| `groupRowTemplate` | `TemplateRef<IgxGroupByRowTemplateContext>` | `undefined` | Template for the group row content. Set from an `igxGroupByRow` template when not set. |
| `groupByRowSelectorTemplate` | `TemplateRef<IgxGroupByRowSelectorTemplateContext>` | `undefined` | Template for the group row selector. Set from an `igxGroupByRowSelector` template when not set. |

`IgxColumnComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `groupable` | `boolean` | `false` | Whether the end user can group, reorder and ungroup by the column. Columns can be grouped through the API either way. |
| `groupingComparer` | `(a: any, b: any, currRec?: any, groupRec?: any) => number` | `undefined` | Compares values when grouping by the column: subsequent sorted values for which it returns `0` are in the same group. The `groupingComparer` of a grouping expression takes precedence. |

### Outputs

`IgxGridComponent`:

| Name | Type | Description |
|---|---|---|
| `groupingExpressionsChange` | `EventEmitter<IGroupingExpression[]>` | Emitted when `groupingExpressions` is set, and when the direction of a grouping is changed from a chip. |
| `groupingExpansionStateChange` | `EventEmitter<IGroupByExpandState[]>` | Emitted when groups are expanded or collapsed. |
| `groupingDone` | `EventEmitter<IGroupingDoneEventArgs>` | Emitted after columns are grouped or ungrouped. Emitted once when several columns are grouped or ungrouped in one call. |

### Methods

`IgxGridComponent`:

| Signature | Description |
|---|---|
| `groupBy(expression: IGroupingExpression \| Array<IGroupingExpression>): void` | Groups by one or more columns, or changes an existing grouping. An expression with `dir` set to `SortingDirection.None` removes the grouping of its column. The call is ignored when an expression has no `fieldName`. Ends the current edit without committing it. |
| `clearGrouping(name?: string \| Array<string>): void` | Ungroups the given columns, or all columns when no name is passed. |
| `isExpandedGroup(group: IGroupByRecord): boolean` | Whether the group is expanded. |
| `toggleGroup(groupRow: IGroupByRecord): void` | Expands or collapses the group. |
| `fullyExpandGroup(groupRow: IGroupByRecord): void` | Expands the group and all of its parent groups. |
| `toggleAllGroupRows(): void` | Clears `groupingExpansionState` and inverts `groupsExpanded`. |
| `selectRowsInGroup(groupRow: IGroupByRecord, clearPrevSelection?: boolean): void` | Selects all records of the group, optionally clearing the previous selection. Does not emit `rowSelectionChanging`. |
| `deselectRowsInGroup(groupRow: IGroupByRecord): void` | Deselects all records of the group. Does not emit `rowSelectionChanging`. |

`IgxGridGroupByRowComponent`:

| Signature | Description |
|---|---|
| `toggle(): void` | Expands or collapses the group of the row. |

### Properties

| Name | Type | Description |
|---|---|---|
| `IgxGridComponent.groupsRecords` | `IGroupByRecord[]` | The top-level groups of the current data, with nested `groups`. Read-only. |
| `IgxGridGroupByRowComponent.groupRow` | `IGroupByRecord` | The group of the row. |
| `IgxGridGroupByRowComponent.expanded` | `boolean` | Whether the group is expanded. Read-only. |

The public row API returns group rows as `IgxGroupByRow` objects with `isGroupByRow`, `groupRow`, `expanded` and `toggle()`; see [Public row API](../public-row-api.specification.md).

### Types

| Name | Members | Description |
|---|---|---|
| `IGroupingExpression` | `fieldName`, `dir`, `ignoreCase?`, `strategy?`, `groupingComparer?` | A sorting expression with an optional value comparer for grouping. |
| `IGroupByRecord` | `expression`, `level`, `records`, `value`, `groupParent`, `groups?`, `height`, `column?` | A group: its expression, nesting level, records, value, parent and child groups. |
| `IGroupByExpandState` | `expanded: boolean`, `hierarchy: IGroupByKey[]` | The expansion state of one group, identified by the field and value of the group and its parents. |
| `IGroupByKey` | `fieldName: string`, `value: any` | One level of a group hierarchy. |
| `IGroupingDoneEventArgs` | `expressions`, `groupedColumns`, `ungroupedColumns` | The grouping expressions and the columns grouped or ungrouped by the last operation. |
| `IGridGroupingStrategy` | `groupBy(data, state, grid?, partialGroupsRecords?, fullResult?): IGroupByResult` | A grouping strategy. Extends `IGridSortingStrategy`. |
| `IgxGroupByRowTemplateContext` | `$implicit: IGroupByRecord` | Context of the group row template. |
| `IgxGroupByRowSelectorTemplateContext` | `$implicit: { selectedCount, totalCount, groupRow }` | Context of the group row selector template. |
| `ITreeGridAggregation` | `field: string`, `aggregate: (parent, children) => any` | Tree grid group by: computes a field of the group parent record. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxGroupByRow` (`IgxGroupByRowTemplateDirective`) | `IgxGroupByRowTemplateContext` | Template for the group row content. |
| `igxGroupByRowSelector` (`IgxGroupByRowSelectorDirective`) | `IgxGroupByRowSelectorTemplateContext` | Template for the group row selector. |
| `igxRowExpandedIndicator` / `igxRowCollapsedIndicator` | `IgxGridRowTemplateContext` | Templates for the expand indicator of the group rows. For a group row `$implicit` is the `IgxGridGroupByRowComponent`. |
| `igxHeaderExpandedIndicator` / `igxHeaderCollapsedIndicator` | `IgxGridTemplateContext` | Templates for the toggle-all indicator in the header. |
| `dropAreaTemplate` | None | Template for the drop area content of the group-by area. |
| `igx-tree-grid-group-by-area` (`IgxTreeGridGroupByAreaComponent`) | - | Tree grid group-by area. Inputs: `grid`, `expressions` (two-way with `expressionsChange`), `hideGroupedColumns` (`false`), `dropAreaMessage`, `dropAreaTemplate`. |
| `treeGridGrouping` (`IgxTreeGridGroupingPipe`) | - | Tree grid grouping pipe; see [Tree grid group by](#tree-grid-group-by). |
| `IgxGroupedTreeGridSorting` | - | Sorting strategy for a grouped tree grid. |

### Theming

The group-by area, the drop area and the group rows are styled with `grid-theme()` (group row, group label, group count, group area, drop area and expand icon colors). The chips use `chip-theme()`.

## Accessibility

### ARIA support

- The group-by area has `role="presentation"`.
- A group row has `role="row"`, the id `<grid id>_<row index>` and `aria-describedby="<grid id>_<field name>"`.
- The expand indicator cell has `role="gridcell"` and `aria-expanded` with the expansion state. The content and selector cells have `role="gridcell"`.
- The group row checkbox has an `aria-label` from the select or deselect resource string, with the field name and the group value.
- The toggle-all area in the header has `role="columnheader"` and its default icon has `role="button"`.

### RTL support

The group-by area, the chips and the group row indentation follow the grid direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Ten grouping levels | Setting more than ten grouping expressions throws an error. |
| Group rows and paging | Group rows count toward the page size, and a group header row is rendered only on the page where the group starts. |
| Toggle all from the keyboard | The toggle-all area in the header is not focusable; use the API or the mouse. |
| `aria-describedby` of group rows | It refers to `<grid id>_<field name>`, which is not the id of a rendered header. |
| Tree grid | The grouping is applied to the data through the pipe; grouped parent records are new records created by the pipe. |
| Hierarchical and pivot grid | Group by is not supported. |

## References

- [Grid group by topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/groupby)
- [Tree grid group by topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/treegrid/groupby)
- [Grid README](../../../grid/README.md)
- [Tree grid README](../../../tree-grid/src/README.md)
- [Grid specification](../../../grid/specification.md)
- [Tree grid specification](../../../tree-grid/specification.md)
- [Sorting specification](../sorting.specification.md)
- [Summaries specification](../summaries/specification.md)
- [Paging specification](../paging.specification.md)
- [Row selection specification](../selection/row-selection.specification.md)
- [Row selection templating specification](../selection/row-selection-templating.specification.md)
- [Column moving specification](../moving/specification.md)
- [Chip specification](../../../../chips/specification.md)
