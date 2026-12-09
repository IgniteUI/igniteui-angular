# Tree grid specification

- [Tree grid specification](#tree-grid-specification)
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
    - [Feature integration](#feature-integration)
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
| 1 | 2026-12-04 | Moved from the wiki (igxTreeGrid-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-tree-grid` (`IgxTreeGridComponent`, entry point `igniteui-angular/grids/tree-grid`) displays hierarchical data that has the same schema on every level in the tabular layout of the grid. Each record is a row; a row with children has an expand indicator in its first visible column, and the rows are indented by their level in the hierarchy.

The tree grid extends `IgxGridBaseDirective`, the base of the flat grid. This specification describes only what the tree grid adds or changes. The shared inputs, outputs, methods, keyboard navigation and ARIA are in the [Grid specification](../grid/specification.md), and each grid feature is specified in its own feature specification (see [Feature integration](#feature-integration)).

### Objectives

- Build the hierarchy from a nested data source (`childDataKey`) or from a flat data source with primary and foreign keys (`primaryKey` and `foreignKey`).
- Support the grid features (sorting, filtering, editing, paging, virtualization, selection, summaries, column pinning, hiding, moving and resizing, multi-column headers, templates and export) with hierarchy-aware behavior where it matters.
- Let the developer control which levels are expanded initially, load child rows on demand, and select records in cascade.

### Acceptance criteria

1. The tree grid builds the hierarchy from `childDataKey`, or from `primaryKey` and `foreignKey`, and renders each record as a row indented by its level.
2. The first visible column is the tree column: it renders the indentation and the expand indicator.
3. Rows can be expanded and collapsed through the UI, the keyboard and the API, and the expansion state is kept in `expansionStates`.
4. `expansionDepth` sets the number of levels expanded initially.
5. Sorting is applied among the siblings on each level; filtering keeps the parents of the matching records.
6. Paging pages the visible (expanded) rows.
7. `rowSelection="multipleCascade"` selects and deselects the descendants of a record and shows the indeterminate state on partially selected parents.
8. Child rows can be loaded on demand when a row is expanded for the first time.

## User stories

### End-user stories

- As an end user, I want to see which rows have children through an expand indicator, and how rows relate to their parent through their indentation.
- As an end user, I want to expand and collapse rows with the mouse and the keyboard.
- As an end user, I want to filter the records and still see the parents of the matching records, displayed in a dimmed style, for context.
- As an end user, I want to sort the records so that the siblings on each level are ordered and the hierarchy is kept.
- As an end user, I want to page through the visible rows, with the indentation kept on every page.
- As an end user, I want to select a record together with all its descendants, and see when only some descendants of a record are selected.
- As an end user, I want to see the aggregated values of a level of the hierarchy in a summary row.
- As an end user, I want to resize, pin, hide and move columns without changing the hierarchy.

### Developer stories

- As a developer, I want to bind nested data or flat self-referencing data, so that I don't have to transform my data.
- As a developer, I want to set how many levels are expanded initially, so that a particular node is visible on load.
- As a developer, I want to keep or reset the expansion state, so that I control what the user sees after the grid is redrawn.
- As a developer, I want to configure whether deleting a parent deletes its children.
- As a developer, I want to choose whether filtering shows the parents of the matching records or only the matching records.
- As a developer, I want to enable cascading row selection.
- As a developer, I want to load child rows from a service only when a row is expanded.

## Functionality

### End-user experience

- The first visible column is the tree column. Its cells are indented by `level * --ig-tree-indent-size` and show the expand indicator before the cell content. When this column is hidden, moved, or another column is pinned before it, the new first visible column becomes the tree column. The tree column does not right-align numeric values.
- The expand indicator is visible for rows that have children, or, when `loadChildrenOnDemand` is set, for rows that may have children (see [Load on demand](#developer-experience)). Clicking it toggles the row.
- While the children of a row are loading on demand, a loading indicator (an indeterminate circular progress bar by default) replaces its expand indicator.
- With the default filtering strategy, the parents of the matching records stay in the view with the `igx-grid__tr--filtered` class, which dims their text, and the rows on all levels that match are shown.
- With `rowSelection="multipleCascade"`, selecting a row selects all its descendants, and a parent whose descendants are only partially selected shows an indeterminate row selector checkbox.
- Summaries can be shown for each level of the hierarchy, in a summary row above or below the children of an expanded parent, and for the root level in the grid footer.

### Developer experience

The tree grid builds the hierarchy in one of two ways. When `childDataKey` is set, it is used, and `primaryKey` and `foreignKey` are ignored for the hierarchy.

Nested data (child collection):

```html
<igx-tree-grid [data]="employees" childDataKey="Employees" [autoGenerate]="false">
    <igx-column field="Name" dataType="string"></igx-column>
    <igx-column field="HireDate" dataType="date"></igx-column>
</igx-tree-grid>
```

Flat self-referencing data (primary and foreign keys). A record whose foreign key does not match the primary key of another record is a root record:

```html
<igx-tree-grid [data]="employees" primaryKey="ID" foreignKey="ParentID" [expansionDepth]="1">
    <igx-column field="Name" dataType="string"></igx-column>
    <igx-column field="JobTitle" dataType="string"></igx-column>
</igx-tree-grid>
```

With `autoGenerate`, the `childDataKey` field does not get a column.

**Expansion.** A row whose key has an entry in `expansionStates` is expanded or collapsed by that value; otherwise it is expanded when it has children and its level is less than `expansionDepth` (default `Infinity`, so all levels are expanded). `expandAll()` sets `expansionDepth` to `Infinity` and clears `expansionStates`; `collapseAll()` sets it to `0` and clears `expansionStates`. `expandRow`, `collapseRow`, `toggleRow`, `expansionStates` (two-way bindable) and the cancelable `rowToggle` event come from the [shared grid API](../grid/specification.md).

**Load on demand.** `loadChildrenOnDemand` is called with the row key and a `done` callback the first time a row without an entry in `expansionStates` is expanded:

```typescript
public loadChildren = (parentID: unknown, done: (children: Employee[]) => void) => {
    this.service.getEmployees(parentID).subscribe(children => done(children));
};
```

```html
<igx-tree-grid [data]="employees" primaryKey="ID" foreignKey="ParentID"
               [loadChildrenOnDemand]="loadChildren" hasChildrenKey="hasEmployees">
    <igx-column field="Name" dataType="string"></igx-column>
    <ng-template igxRowLoadingIndicator>
        <igx-icon>loop</igx-icon>
    </ng-template>
</igx-tree-grid>
```

- With `primaryKey` and `foreignKey`, `done` sets the foreign key of each child to the parent key and appends the children to `data`. With `childDataKey`, it sets the children as the child collection of the parent record.
- `hasChildrenKey` names the data field that tells whether a row has children. It is used only with `loadChildrenOnDemand`: a row whose field is falsy shows no expand indicator and cannot be expanded. Without `hasChildrenKey`, every row shows the indicator until it has been expanded once; after that, the indicator is shown only if the row has children.

**CRUD.** `addRow(data, parentRowID?)` adds a root record, or a child of the row with the given key. It throws `Invalid parent row ID!` when the parent does not exist, and `Cannot add child row to deleted parent row` when the parent is deleted in a pending transaction. `beginAddRowByIndex(index, asChild?)` and `beginAddRowById(rowID, asChild?)` open the add row UI for a sibling or for a child. `deleteRow` deletes the children of the row as well when `cascadeOnDelete` is `true` (the default) and the grid uses `primaryKey` and `foreignKey`; with `childDataKey`, the children are always deleted with their parent. With batch editing, a cascading delete is one transaction step. The tree grid uses hierarchical transactions that record the path to the parent; see the [Transaction service specification](../../core/src/services/transaction/specification.md).

**Grouping.** A tree grid can group a flat data source into a hierarchy with the `treeGridGrouping` pipe and the `igx-tree-grid-group-by-area` component; see the [Group by specification](../core/src/grouping/specification.md).

### Feature integration

The tree grid supports these features; their tree grid behavior is described in the linked specifications.

| Feature | Tree grid behavior | Specification |
|---|---|---|
| Sorting | Sorts the siblings on each level, recursively. | [Sorting](../core/src/sorting.specification.md) |
| Filtering | `TreeGridFilteringStrategy` (default) keeps the parents of matching records as filtered-out parents; `TreeGridMatchingRecordsOnlyFilteringStrategy` shows only the matching records, moved up to the level of their nearest shown ancestor; `TreeGridFormattedValuesFilteringStrategy` filters by formatted values. | [Filtering row](../core/src/filtering/filtering-row.specification.md), [Excel-style filtering](../core/src/filtering/excel-style/specification.md), [Advanced filtering](../core/src/filtering/advanced-filtering/specification.md) |
| Paging | Pages the flattened visible rows, so collapsed children are not counted. | [Paging](../core/src/paging.specification.md) |
| Row selection | Adds the `multipleCascade` mode. The parent states are updated after filtering, adding and deleting rows. | [Row selection](../core/src/selection/row-selection.specification.md) |
| Summaries | Calculates summaries for each level. | [Summaries](../core/src/summaries/specification.md) |
| Editing, row adding | Adds child rows; `cascadeOnDelete`. | [Editing](../core/src/editing.specification.md), [Add row](../core/src/add-row.specification.md) |
| Row pinning | Pins a record by its key. | [Row pinning](../core/src/row-pinning.specification.md) |
| Search | Counts the matches in the children of collapsed rows too; moving to such a match expands its ancestors and changes the page when needed. | [Search](../core/src/search.specification.md) |
| Export | Excel writes the levels as an outline and PDF indents the first column by level; CSV writes the records as flat lines. | [Excel exporter](../core/src/services/excel/specification.md), [CSV exporter](../core/src/services/csv/specification.md), [PDF exporter](../core/src/services/pdf/specification.md) |
| Other features | Column pinning, hiding, moving and resizing, multi-column headers, cell and row selection, row dragging, cell merging, toolbar, state persistence and clipboard work as in the grid. | [Grid](../grid/specification.md) |

### Localization

None. The tree grid adds no resource strings; it uses the shared `igx_grid_*` resource strings described in the [Grid specification](../grid/specification.md).

### Keyboard navigation

The tree grid has the keyboard navigation of the [grid](../grid/specification.md), and adds:

| Keys | Description |
|---|---|
| `Alt` + `ArrowRight`, `Alt` + `ArrowDown` | Expands the row of the active cell, if it can be expanded. The cell stays active. |
| `Alt` + `ArrowLeft`, `Alt` + `ArrowUp` | Collapses the row of the active cell, if it is expanded. The cell stays active. |
| `Alt` + `Shift` + `+` | When `rowEditable` is `true`, opens the add row UI to add a child of the row of the active cell. |

## API

The tree grid inherits the inputs, outputs, methods and properties of `IgxGridBaseDirective`; see the [Grid specification](../grid/specification.md). The tables list the members that the tree grid declares or whose behavior it changes.

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `data` | `any[] \| null` | `undefined` | The data source. Setting `null` stores an empty array. |
| `childDataKey` | `string` | `undefined` | The field that holds the child records of a record. Takes precedence over `primaryKey` and `foreignKey` for the hierarchy. |
| `foreignKey` | `string` | `undefined` | The field that holds the primary key of the parent record. Used with `primaryKey`. |
| `hasChildrenKey` | `string` | `undefined` | The field that tells whether a record has children. Used only with `loadChildrenOnDemand`. |
| `cascadeOnDelete` | `boolean` | `true` | Deletes the children of a record with it. Applies only to `primaryKey` and `foreignKey` data. |
| `expansionDepth` | `number` | `Infinity` | The number of levels, below the root, that are expanded when a row has no entry in `expansionStates`. |
| `loadChildrenOnDemand` | `(parentID: any, done: (children: any[]) => void) => void` | `undefined` | Called when a row is expanded for the first time, to load its children. |
| `rowLoadingIndicatorTemplate` | `TemplateRef<void>` | `undefined` | The template shown in place of the expand indicator while the children of a row are loading. |
| `id` | `string` | `igx-tree-grid-<n>` | The `id` attribute of the grid. |

### Outputs

None specific to the tree grid. `rowToggle`, `expansionStatesChange`, `rowSelectionChanging` and the other outputs come from the [Grid specification](../grid/specification.md).

### Methods

| Signature | Description |
|---|---|
| `expandAll(): void` | Expands all rows: sets `expansionDepth` to `Infinity` and clears `expansionStates`. |
| `collapseAll(): void` | Collapses all rows: sets `expansionDepth` to `0` and clears `expansionStates`. |
| `addRow(data: any, parentRowID?: any): void` | Adds a record at the root level, or as a child of the row with key `parentRowID`. Throws when the parent does not exist or is deleted. |
| `beginAddRowByIndex(index: number, asChild?: boolean): void` | Opens the add row UI at the index in the data view, or, when `asChild` is `true`, for a child of the row at that index. `0`, `null` or a negative index opens it as the first record. |
| `getRowByIndex(index: number): RowType` | Returns the row at the index in the data view (an `IgxTreeGridRow`, or a summary row), or `undefined`. |
| `getRowByKey(key: any): RowType` | Returns the row with the primary key (or the data record when `primaryKey` is not set), or `undefined` when it is not in the data view. |
| `getCellByColumn(rowIndex: number, columnField: string): CellType` | Returns the cell of a data row by row index and column field, or `undefined`. |
| `getCellByKey(rowSelector: any, columnField: string): CellType` | Returns the cell by row key and column field, or `undefined`. |
| `getSelectedData(formatters?: boolean, headers?: boolean): any[]` | Returns the data of the selected cells. A summary row in the selected range is returned as an empty entry. |
| `pinRow(rowID: any, index?: number): boolean` | Pins the row with the key. |
| `unpinRow(rowID: any): boolean` | Unpins the row with the key. |

### Properties

| Name | Type | Description |
|---|---|---|
| `rootRecords` | `ITreeGridRecord[]` | The root records of the hierarchy, before filtering and sorting. |
| `records` | `Map<any, ITreeGridRecord>` | All records, by key. |
| `processedRootRecords` | `ITreeGridRecord[]` | The root records after filtering and sorting. |
| `processedRecords` | `Map<any, ITreeGridRecord>` | All records after filtering and sorting, by key. |
| `selectedCells` | `CellType[]` | The selected cells of the data rows in the view. |

### Types

| Name | Members | Description |
|---|---|---|
| `ITreeGridRecord` | `key`, `data`, `children?`, `parent?`, `level?`, `isFilteredOutParent?`, `expanded?` | A record of the hierarchy: its key, its data, its child and parent records, its level (`0` for the root), whether it is shown only as the parent of matching records, and whether it is expanded. |
| `TreeGridFilteringStrategy` | `constructor(hierarchicalFilterFields?: string[])` | The default filtering strategy. The columns in `hierarchicalFilterFields` show their values as a tree in Excel-style filtering. |
| `TreeGridFormattedValuesFilteringStrategy` | `constructor(fields?: string[])` | Filters by the formatted values of the columns in `fields`, or of all columns with a formatter. |
| `TreeGridMatchingRecordsOnlyFilteringStrategy` | - | Shows only the matching records, without their non-matching parents. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxRowLoadingIndicator` | None | An `ng-template` inside the tree grid that replaces the default loading indicator of a row whose children are loading. On content initialization it replaces a template set through `rowLoadingIndicatorTemplate`. |
| `igxRowExpandedIndicator`, `igxRowCollapsedIndicator` | `$implicit`: the tree cell | The expand indicator of an expanded or collapsed row. Shared grid templates; see the [Grid specification](../grid/specification.md). |

### Theming

The tree grid is styled with `grid-theme()`. The tree column indentation per level is `--ig-tree-indent-size`, and the text of filtered-out parents uses the `tree-filtered-text-color` of the theme. As for `igx-grid`, the structural styles are also adopted by a shadow root that holds the tree grid.

## Accessibility

### ARIA support

- The host element has `role="treegrid"`.
- Each row has `role="row"`, `aria-selected`, and `aria-expanded` with the expansion state of its record.
- The rest of the ARIA (headers, cells, `aria-activedescendant`, `aria-rowcount`, `aria-colcount`) is shared with the [grid](../grid/specification.md).

### RTL support

The indentation and the expand indicator are placed with logical properties (`padding-inline-start`), so they are mirrored in right-to-left layouts. `Alt` + `ArrowRight` expands and `Alt` + `ArrowLeft` collapses in both directions.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Hierarchy keys | Set `childDataKey`, or `primaryKey` and `foreignKey`. Without `childDataKey` and `primaryKey`, the tree grid builds no records and renders no rows. |
| Group by | The grid Group By feature (`groupBy`, `groupingExpressions`) is not available; use the tree grid grouping pipe and area. |
| Multi-row layouts | Column layouts (`igx-column-layout`) and their child columns are ignored. |
| `hasChildrenKey` | Has no effect without `loadChildrenOnDemand`. |

## References

- [Tree grid README](src/README.md)
- [Tree grid documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/treegrid/tree-grid)
- [Grid specification](../grid/specification.md)
- [Hierarchical grid specification](../hierarchical-grid/specification.md)
- [Row selection specification](../core/src/selection/row-selection.specification.md)
- [Public row API specification](../core/src/public-row-api.specification.md)
- [Transaction service specification](../../core/src/services/transaction/specification.md)
