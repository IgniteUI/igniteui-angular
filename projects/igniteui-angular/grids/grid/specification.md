# Grid specification

- [Grid specification](#grid-specification)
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
    - [Features](#features)
    - [Data binding](#data-binding)
    - [Sizing](#sizing)
    - [Virtualization](#virtualization)
    - [Empty and loading states](#empty-and-loading-states)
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
| 1 | 2026-12-04 | Moved from the wiki (igxGrid-Specification) and updated to the current implementation (22.4.0) |

## Overview

The grid (`igx-grid`, `IgxGridComponent`) displays tabular data. It renders the records of its `data` array as rows and the columns declared with `igx-column` (or generated from the data) as cells, and virtualizes both, so only the rows and columns in view are in the DOM.

`IgxGridComponent` extends `IgxGridBaseDirective`. The base directive holds the API that all grid types share: data operations, editing, selection, pinning, summaries, search, navigation and the related events. The tree grid, the hierarchical grid and the pivot grid extend the same base. `IgxGridComponent` adds grouping, master-detail and the remote virtualization inputs.

This specification describes the grid itself: data binding, sizing, virtualization, rendering, keyboard navigation and ARIA, and lists the API of `IgxGridComponent` and `IgxGridBaseDirective`. Each feature has its own specification, linked in [Features](#features).

The grid is exported from `igniteui-angular/grids/grid`. `IGX_GRID_DIRECTIVES` contains the grid, its template directives and the paginator, for import in standalone components.

### Objectives

- Display large data sets with row and column virtualization.
- Bind to local data and to remote data loaded on demand.
- Provide sorting, filtering, grouping, paging, summaries, editing, selection, pinning, hiding, moving, resizing, cell merging, search, export, state persistence and templating as opt-in features.
- Be fully operable with the keyboard and expose the grid ARIA pattern.

### Acceptance criteria

1. Binding `data` with `autoGenerate` renders one column per top-level key of the first record and one row per record.
2. Only the rows and columns in the viewport (plus a buffer) are rendered; scrolling renders the next ones.
3. `height` and `width` set in pixels or percent size the grid; `null` makes the grid grow to show all rows or all columns.
4. The grid shows a message when it has no data or when filtering returns no records, and a loading indicator while `isLoading` is `true`.
5. The header row, the body and the summary row are tab stops, and the keys in [Keyboard navigation](#keyboard-navigation) move the active element inside them.
6. The host has `role="grid"` and the rows, cells and headers have the ARIA roles and states in [ARIA support](#aria-support).

## User stories

### End-user stories

- As an end user, I want to scroll smoothly through large data sets.
- As an end user, I want to sort, filter, group, page and search the data, and see summaries of it.
- As an end user, I want to edit cell values, or the whole row, when the grid allows it.
- As an end user, I want to select cells, rows and columns, and copy the selection.
- As an end user, I want to pin, hide, move and resize columns.
- As an end user, I want to operate the grid with the keyboard only, and with a screen reader.

### Developer stories

- As a developer, I want to bind the grid to local or remote data and generate or declare its columns.
- As a developer, I want to enable each feature with inputs and control it through an API and events.
- As a developer, I want to template cells, headers, rows, the empty and loading states, and the icons of the grid.
- As a developer, I want to control the size of the grid and its rows, and style it with a theme.

## Functionality

### End-user experience

The grid renders, from top to bottom: the toolbar (`igx-grid-toolbar`, when projected), the group-by area (when there are groupable columns or grouping), the header row, the body with the data rows, the summary row (when there are summaries), the horizontal scrollbar, and the footer (projected `igx-grid-footer` and `igx-paginator`). Pinned columns stay at the start or the end of the grid while it scrolls horizontally; pinned rows stay at the top or the bottom while it scrolls vertically.

### Developer experience

```html
<igx-grid [data]="products" primaryKey="ProductID" [height]="'500px'" [allowFiltering]="true" rowSelection="multiple">
    <igx-column field="ProductID" header="ID" dataType="number"></igx-column>
    <igx-column field="ProductName" header="Name" [sortable]="true" [editable]="true"></igx-column>
    <igx-column field="UnitPrice" header="Price" dataType="currency" [hasSummary]="true"></igx-column>
    <igx-column field="Discontinued" dataType="boolean"></igx-column>
    <igx-paginator [perPage]="15"></igx-paginator>
</igx-grid>
```

```typescript
import { Component, viewChild } from '@angular/core';
import { IgxColumnComponent } from 'igniteui-angular/grids/core';
import { IGX_GRID_DIRECTIVES, IgxGridComponent } from 'igniteui-angular/grids/grid';

interface Product {
    ProductID: number;
    ProductName: string;
    UnitPrice: number;
    Discontinued: boolean;
}

@Component({
    selector: 'app-products',
    templateUrl: './products.component.html',
    imports: [IGX_GRID_DIRECTIVES, IgxColumnComponent]
})
export class ProductsComponent {
    public grid = viewChild.required(IgxGridComponent);
    public products: Product[] = [];

    public discontinue(id: number) {
        this.grid().updateCell(true, id, 'Discontinued');
    }
}
```

### Features

The features are described in their own specifications. Each specification lists the grid types that support the feature and how they differ.

| Feature | Specification |
|---|---|
| Columns, data types and templates | [Columns](../core/src/columns/specification.md) |
| Multi-column headers | [Multi-column headers](../core/src/headers/multi-column-headers.specification.md) |
| Collapsible column groups | [Collapsible column groups](../core/src/headers/collapsible-column-groups.specification.md) |
| Multi-row layout | [Multi-row layout](../core/src/multi-row-layout.specification.md) |
| Primary key | [Primary key](../core/src/primary-key.specification.md) |
| Nested data | [Nested data](../core/src/nested-data.specification.md) |
| Sorting | [Sorting](../core/src/sorting.specification.md) |
| Filtering | [Filtering per column](../core/src/filtering/filtering-per-column.specification.md), [filtering row](../core/src/filtering/filtering-row.specification.md), [Excel-style filtering](../core/src/filtering/excel-style/specification.md), [advanced filtering](../core/src/filtering/advanced-filtering/specification.md) |
| Group by | [Group by](../core/src/grouping/specification.md) |
| Paging | [Paging](../core/src/paging.specification.md), [paginator](../../paginator/specification.md) |
| Summaries | [Summaries](../core/src/summaries/specification.md) |
| Editing | [Editing](../core/src/editing.specification.md), [add row](../core/src/add-row.specification.md), [validation](../core/src/validation.specification.md), [batch editing transactions](../../core/src/services/transaction/specification.md) |
| Selection | [Grid selection](../core/src/selection/grid-selection.specification.md), [cell selection](../core/src/selection/cell-selection.specification.md), [row selection](../core/src/selection/row-selection.specification.md), [row selection templating](../core/src/selection/row-selection-templating.specification.md), [column selection](../core/src/selection/column-selection.specification.md) |
| Column pinning, hiding and actions | [Column pinning](../core/src/column-actions/column-pinning.specification.md), [column hiding](../core/src/column-actions/column-hiding.specification.md), [column actions](../core/src/column-actions/column-actions.specification.md) |
| Column moving | [Column moving](../core/src/moving/specification.md) |
| Column resizing | [Column resizing](../core/src/resizing/specification.md) |
| Row pinning | [Row pinning](../core/src/row-pinning.specification.md) |
| Row dragging | [Row dragging](../core/src/row-dragging.specification.md) |
| Master-detail | [Master-detail](master-detail.specification.md) |
| Cell merging | [Cell merging](../core/src/cell-merging.specification.md), [visual cell merging](../core/src/visual-cell-merging.specification.md) |
| Search | [Search](../core/src/search.specification.md) |
| Clipboard | [Clipboard](../core/src/clipboard.specification.md) |
| Conditional styling | [Conditional styling](../core/src/conditional-styling.specification.md) |
| Toolbar | [Toolbar](../core/src/toolbar/specification.md) |
| Footer | [Grid footer](../core/src/grid-footer/specification.md) |
| Action strip | [Action strip](../../action-strip/specification.md) |
| State persistence | [State persistence](../core/src/state-persistence.specification.md) |
| Export | [Excel](../core/src/services/excel/specification.md), [CSV](../core/src/services/csv/specification.md), [PDF](../core/src/services/pdf/specification.md) |
| Row and cell API | [Public row API](../core/src/public-row-api.specification.md), [public cell API](../core/src/public-cell-api.specification.md) |
| Virtualization | [`igxFor` directive](../../directives/src/directives/for-of/specification.md) |

### Data binding

- `data` is an array of records. Setting it to `null` or `undefined` is the same as an empty array. The grid does not copy the array: the CRUD API and editing change it in place (or record transactions when `batchEditing` is `true`).
- Columns are declared with `igx-column` (and `igx-column-group`, `igx-column-layout`) or generated with `autoGenerate`. Generated columns use the top-level keys of the first record, except the keys in `autoGenerateExclude`, and replace the declared columns. When `autoGenerate` is `true` and new data has different keys in its first record, the columns are generated again. `columnInit` is emitted for every column.
- Changing `data` clears the summary cache, updates the validation state, and recalculates the width of `width="auto"` columns when the data is loaded for the first time.
- Values of nested objects are bound with a property path in the column `field` (see [nested data](../core/src/nested-data.specification.md)).
- Data operations (filtering, sorting, grouping, paging, summaries, pinning) run in pure pipes on the client. For remote data operations, handle the `filtering`, `sorting`, `dataPreLoad` and paging events and set the processed data.
- `dataView` returns the records the grid shows after all data operations; `filteredData` and `filteredSortedData` return the intermediate results.

### Sizing

| Input | Value | Behavior |
|---|---|---|
| `width` | `'100%'` (default) or another percent | The grid fills the given part of its parent. |
| `width` | Pixels (`'800px'`) | The grid has a fixed width. |
| `width` | `null` | The grid is as wide as the sum of its column widths; there is no horizontal scrollbar or column virtualization. |
| `height` | `'100%'` (default) or another percent | The grid fills the given part of its parent. When the parent height cannot be resolved (for example the parent has no height), the body shows up to 10 rows, and all rows when there are fewer than 10. |
| `height` | Pixels (`'500px'`) | The grid has a fixed height and the body gets the space left after the header, toolbar, group area, summaries and footer. |
| `height` | `null` | The grid is as tall as all its rows; there is no vertical scrollbar or row virtualization. |
| `rowHeight` | Number | The height of the data rows. When not set, it is the height of the rendered cells, which depends on the component size (`--ig-size`). |
| `columnWidth` | `string` | The default width of the columns that have no `width`. When neither is set, the columns share the available width equally, but are not narrower than 136px. |

The grid observes the size of its body and recalculates its dimensions when it changes. `reflow()` recalculates them on demand.

### Virtualization

The grid virtualizes the rows vertically and the columns horizontally with `igxGridFor` (see the [`igxFor` specification](../../directives/src/directives/for-of/specification.md)). Only the rows and columns in view are rendered; the others are rendered when they are scrolled into view. Virtualization is always on; set `height` or `width` to `null` to render all rows or all columns.

Remote virtualization loads only the rows in view from a service:

- Set `totalItemCount` to the total number of remote records, so that the scrollbar has the right size.
- Handle `dataPreLoad`, which is emitted with the `startIndex` and `chunkSize` of the rows that are about to be shown, load these rows, and set them to `data`.

Columns are not virtualized remotely.

### Empty and loading states

- With no records, the body shows `emptyGridMessage` (default: the `igx_grid_emptyGrid_message` resource string), or the `emptyGridTemplate`.
- When filtering returns no records, the body shows `emptyFilteredGridMessage` (default: `igx_grid_emptyFilteredGrid_message`), or the `emptyGridTemplate`.
- With `isLoading` set to `true` and no records, the body shows `loadingGridTemplate` (default: a circular progress bar) instead of the empty message. With records, a circular progress bar is shown over the rows; `loadingGridTemplate` is not used there. The host gets the `igx-grid--loading` class.
- When row adding is possible, the empty states show the add row button (or `addRowEmptyTemplate`); see the [add row specification](../core/src/add-row.specification.md).

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_emptyGrid_message` | Grid has no data. | The default `emptyGridMessage`. |
| `igx_grid_emptyFilteredGrid_message` | No records found. | The default `emptyFilteredGridMessage`. |

The other `igx_grid_*` resource strings belong to the features and are listed in their specifications. `resourceStrings` overrides resource strings for one grid; the other strings keep their default values.

`locale` sets the locale used to format the `number`, `currency`, `percent`, `date`, `time` and `dateTime` column values, the summaries and the editors. When it is not set, the grid uses the Angular `LOCALE_ID` when it is not the default, and otherwise the locale set globally with the i18n API. Changing it re-renders the grid.

### Keyboard navigation

The grid has these tab stops, in this order: the host element (`tabindex="0"`), the focusable elements of the toolbar and the group-by area, the header row, the body, the summary row, and the focusable elements of the footer (for example the paginator). `Tab` and `Shift` + `Tab` move between them; the arrow keys move the active element inside the header row, the body and the summary row. Tabbing into the header row, the body or the summary row activates an element in the column that was last active, or in the first fully visible column.

Body (data cells, group rows, detail rows):

| Keys | Description |
|---|---|
| `ArrowUp` / `ArrowDown` | Moves to the row above or below, in the same column. Scrolls the row into view. |
| `ArrowLeft` / `ArrowRight` | Moves to the previous or next cell of the row. Does not wrap to another row. |
| `Ctrl` + `ArrowLeft` / `Home` | Moves to the first cell of the row. |
| `Ctrl` + `ArrowRight` / `End` | Moves to the last cell of the row. |
| `Ctrl` + `ArrowUp` / `Ctrl` + `ArrowDown` | Moves to the first or last data row, in the same column. |
| `Ctrl` + `Home` / `Ctrl` + `End` | Moves to the first cell of the first data row, or the last cell of the last data row. |
| `PageUp` / `PageDown` | Scrolls the body one page up or down. |
| `Enter` / `F2` | Enters edit mode on an editable cell. See the [editing specification](../core/src/editing.specification.md). |
| `Escape` | Exits edit mode and discards the changes. |
| `Tab` / `Shift` + `Tab` | In edit mode, moves to the next or previous editable cell (see the [editing specification](../core/src/editing.specification.md)). Otherwise moves the focus to the next or previous tab stop, or to the next focusable element in a cell template. |
| `Space` | Selects or deselects the row when row selection is enabled; on a group row, selects or deselects the rows of the group. See the [row selection specification](../core/src/selection/row-selection.specification.md). |
| `Shift` + arrow keys | Extends the cell selection. See the [cell selection specification](../core/src/selection/cell-selection.specification.md). |
| `Alt` + `ArrowDown` / `Alt` + `ArrowRight` | Expands the row: a master row ([master-detail](master-detail.specification.md)), a group row ([group by](../core/src/grouping/specification.md)), or a tree grid or hierarchical grid row. |
| `Alt` + `ArrowUp` / `Alt` + `ArrowLeft` | Collapses the row. |
| `Alt` + `+` | Adds a row under the active row when `rowEditable` is `true`. See the [add row specification](../core/src/add-row.specification.md). |

Header row:

| Keys | Description |
|---|---|
| `ArrowLeft` / `ArrowRight` | Moves to the previous or next header. |
| `Ctrl` + `ArrowLeft` / `Home` | Moves to the first header. |
| `Ctrl` + `ArrowRight` / `End` | Moves to the last header. |
| `ArrowUp` / `ArrowDown` | With multi-column headers, moves to the parent or child header. See the [multi-column headers specification](../core/src/headers/multi-column-headers.specification.md). |
| `Ctrl` + `ArrowUp` / `Ctrl` + `ArrowDown` | Sorts a sortable column ascending or descending; pressing it again on a column sorted in that direction clears its sorting. See the [sorting specification](../core/src/sorting.specification.md). |
| `Shift` + `Alt` + `ArrowRight` / `Shift` + `Alt` + `ArrowLeft` | Groups or ungroups by the column. See the [group by specification](../core/src/grouping/specification.md). |
| `Alt` + arrow keys | Expands or collapses a collapsible column group. See the [collapsible column groups specification](../core/src/headers/collapsible-column-groups.specification.md). |
| `Space` | Selects or deselects the column when column selection is enabled. See the [column selection specification](../core/src/selection/column-selection.specification.md). |
| `Ctrl` + `Shift` + `L` | Opens the Excel-style filter, or the filtering row, of the column when `allowFiltering` is `true` and the column is filterable. |
| `Alt` + `L` | Opens the advanced filtering dialog when `allowAdvancedFiltering` is `true`. |

Summary row:

| Keys | Description |
|---|---|
| `ArrowLeft` / `ArrowRight` | Moves to the previous or next summary cell. |
| `Ctrl` + `ArrowLeft` / `Home` | Moves to the first summary cell. |
| `Ctrl` + `ArrowRight` / `End` | Moves to the last summary cell. |

A press of a supported key on a body cell, a group row or a summary cell emits `gridKeydown` first. Setting `cancel` to `true` in its arguments on a data cell stops the grid navigation for that key press. `activeNodeChange` is emitted whenever the active element changes.

## API

### Inputs

Inputs declared on `IgxGridComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-grid-<n>` | The `id` attribute of the host. Generated when not set. |
| `data` | `any[] \| null` | `undefined` | The records of the grid. |
| `totalItemCount` | `number` | `undefined` | The total number of remote records, for remote virtualization. |
| `detailTemplate` | `TemplateRef<IgxGridMasterDetailContext>` | `undefined` | The master-detail template. See [master-detail](master-detail.specification.md). |
| `groupingExpressions` | `IGroupingExpression[]` | `[]` | The group-by state. Supports two-way binding. See [group by](../core/src/grouping/specification.md). |
| `groupingExpansionState` | `IGroupByExpandState[]` | `[]` | The expansion states of the group rows that differ from the default. Supports two-way binding. |
| `groupsExpanded` | `boolean` | `true` | Whether new group rows are expanded. |
| `hideGroupedColumns` | `boolean` | `false` | Whether grouped columns are hidden. |
| `groupStrategy` | `IGridGroupingStrategy` | `undefined` | A custom grouping strategy. |
| `showGroupArea` | `boolean` | `true` | Whether the group-by area is shown. |
| `dropAreaMessage` | `string` | `igx_grid_groupByArea_message` | The message of the empty group-by area. |
| `dropAreaTemplate` | `TemplateRef<void>` | `undefined` | A custom template for the group-by drop area. |
| `groupRowTemplate` | `TemplateRef<IgxGroupByRowTemplateContext>` | `undefined` | A custom template for the group rows. |
| `groupByRowSelectorTemplate` | `TemplateRef<IgxGroupByRowSelectorTemplateContext>` | `undefined` | A custom template for the row selector of the group rows. |

Inputs declared on `IgxGridBaseDirective` (shared by all grid types):

| Name | Type | Default | Description |
|---|---|---|---|
| `autoGenerate` | `boolean` | `false` | Generates the columns from the data. Overrides the declared columns. |
| `autoGenerateExclude` | `string[]` | `[]` | Keys that are not generated as columns. Used only when the columns are generated. |
| `primaryKey` | `string` | `undefined` | The field that identifies a record. See [primary key](../core/src/primary-key.specification.md). |
| `height` | `string \| null` | `'100%'` | The height of the grid. See [Sizing](#sizing). |
| `width` | `string \| null` | `'100%'` | The width of the grid. See [Sizing](#sizing). |
| `rowHeight` | `number` | `undefined` | The height of the data rows. When not set, it is derived from the component size. |
| `columnWidth` | `string` | `undefined` | The default width of the columns. |
| `summaryRowHeight` | `number` | `0` | The height of the summary rows. When `0`, it is calculated from the summaries. |
| `locale` | `string` | `undefined` | The locale used for formatting. When not set, the global i18n locale is used. |
| `resourceStrings` | `IGridResourceStrings` | `undefined` | Resource strings that override the default ones for this grid. |
| `isLoading` | `boolean` | `false` | Shows the loading indicator. |
| `emptyGridMessage` | `string` | `igx_grid_emptyGrid_message` | The message shown when there are no records. |
| `emptyFilteredGridMessage` | `string` | `igx_grid_emptyFilteredGrid_message` | The message shown when filtering returns no records. |
| `emptyGridTemplate` | `TemplateRef<IgxGridTemplateContext>` | `undefined` | A custom template for the empty states. Also set by `igxGridEmpty`. |
| `loadingGridTemplate` | `TemplateRef<IgxGridTemplateContext>` | `undefined` | A custom loading indicator. Also set by `igxGridLoading`. |
| `addRowEmptyTemplate` | `TemplateRef<void>` | `undefined` | A custom add row button for the empty states. See [add row](../core/src/add-row.specification.md). |
| `rowClasses` | `any` | `undefined` | Conditional CSS classes for the rows. See [conditional styling](../core/src/conditional-styling.specification.md). |
| `rowStyles` | `GridStyleCSSProperty \| null` | `null` | Conditional styles for the rows. See [conditional styling](../core/src/conditional-styling.specification.md). |
| `moving` | `boolean` | `false` | Enables column moving. See [column moving](../core/src/moving/specification.md). |
| `pinning` | `IPinningConfig` | `{ columns: ColumnPinningPosition.Start }` | The pinning positions of columns and rows. See [column pinning](../core/src/column-actions/column-pinning.specification.md) and [row pinning](../core/src/row-pinning.specification.md). |
| `allowFiltering` | `boolean` | `false` | Enables filtering in the UI. See [filtering per column](../core/src/filtering/filtering-per-column.specification.md). |
| `allowAdvancedFiltering` | `boolean` | `false` | Enables the advanced filtering dialog. See [advanced filtering](../core/src/filtering/advanced-filtering/specification.md). |
| `filterMode` | `FilterMode` | `'quickFilter'` | `'quickFilter'` (filtering row) or `'excelStyleFilter'`. |
| `filteringLogic` | `FilteringLogic` | `FilteringLogic.And` | The logic between the column filters. |
| `filteringExpressionsTree` | `IFilteringExpressionsTree` | Empty tree with `And` | The filtering state. Supports two-way binding. |
| `advancedFilteringExpressionsTree` | `IFilteringExpressionsTree` | `undefined` | The advanced filtering state. Supports two-way binding. |
| `filterStrategy` | `IFilteringStrategy` | `FilteringStrategy` instance | The filtering strategy. |
| `uniqueColumnValuesStrategy` | `(column, filteringExpressionsTree, done) => void` | `undefined` | Provides the values of the Excel-style filter list, for example from a server. See [Excel-style filtering](../core/src/filtering/excel-style/specification.md). |
| `sortingExpressions` | `ISortingExpression[]` | `[]` | The sorting state. Supports two-way binding. See [sorting](../core/src/sorting.specification.md). |
| `sortingOptions` | `ISortingOptions` | `{ mode: 'multiple' }` | Single or multiple column sorting. |
| `sortStrategy` | `IGridSortingStrategy` | `undefined` | A custom sorting strategy; the default grid sorting is used when not set. |
| `pagingMode` | `GridPagingMode` | `'local'` | `'local'` pages the data in the grid; `'remote'` expects the page data from the application. See [paging](../core/src/paging.specification.md). |
| `totalRecords` | `number` | `undefined` | The total number of records for remote paging. When not set, the getter returns the number of records counted by local paging, or `0`. |
| `summaryPosition` | `GridSummaryPosition` | `'bottom'` | The position of the group summaries. See [summaries](../core/src/summaries/specification.md). |
| `summaryCalculationMode` | `GridSummaryCalculationMode` | `'rootAndChildLevels'` | The levels for which summaries are calculated. |
| `showSummaryOnCollapse` | `boolean` | `false` | Whether the summary row of a collapsed group or parent row is shown. |
| `rowEditable` | `boolean` | `false` | Enables row editing. See [editing](../core/src/editing.specification.md). |
| `batchEditing` | `boolean` | `false` | Records the changes as transactions instead of applying them to the data. |
| `dataCloneStrategy` | `IDataCloneStrategy` | `DefaultDataCloneStrategy` instance | The strategy used to clone records while editing. |
| `validationTrigger` | `GridValidationTrigger` | `'change'` | When the validators run: `'change'` or `'blur'`. See [validation](../core/src/validation.specification.md). |
| `validationTooltipTrigger` | `GridValidationTooltipTrigger` | `'active'` | When the validation error tooltip is shown: `'active'` or `'hover'`. |
| `snackbarDisplayTime` | `number` | `6000` | The time in milliseconds the "row added" snackbar is shown. See [add row](../core/src/add-row.specification.md). |
| `cellSelection` | `GridSelectionMode` | `'multiple'` | The cell selection mode. See [cell selection](../core/src/selection/cell-selection.specification.md). |
| `rowSelection` | `GridSelectionMode` | `'none'` | The row selection mode. See [row selection](../core/src/selection/row-selection.specification.md). |
| `columnSelection` | `GridSelectionMode` | `'none'` | The column selection mode. See [column selection](../core/src/selection/column-selection.specification.md). |
| `selectedRows` | `any[]` | `[]` | The identifiers of the selected rows. Supports two-way binding. |
| `selectRowOnClick` | `boolean` | `true` | Whether clicking a row selects it when row selection is enabled. |
| `hideRowSelectors` | `boolean` | `false` | Hides the row selector checkboxes. |
| `rowDraggable` | `boolean` | `false` | Enables row dragging. See [row dragging](../core/src/row-dragging.specification.md). |
| `expansionStates` | `Map<any, boolean>` | `new Map()` | The row expansion states. Supports two-way binding. See [master-detail](master-detail.specification.md). |
| `cellMergeMode` | `GridCellMergeMode` | `'onSort'` | When cells are merged. See [cell merging](../core/src/cell-merging.specification.md). |
| `mergeStrategy` | `IGridMergeStrategy` | `DefaultMergeStrategy` instance | The cell merge strategy. |
| `clipboardOptions` | `IClipboardOptions` | `{ enabled: true, copyHeaders: true, copyFormatters: true, separator: '\t' }` | The copy behavior. See [clipboard](../core/src/clipboard.specification.md). |
| `headSelectorTemplate` | `TemplateRef<IgxHeadSelectorTemplateContext>` | `undefined` | Template of the header row selector. See [row selection templating](../core/src/selection/row-selection-templating.specification.md). |
| `rowSelectorTemplate` | `TemplateRef<IgxRowSelectorTemplateContext>` | `undefined` | Template of the row selectors. |
| `dragGhostCustomTemplate` | `TemplateRef<IgxGridRowDragGhostContext>` | `undefined` | Template of the row drag ghost. |
| `dragIndicatorIconTemplate` | `TemplateRef<IgxGridEmptyTemplateContext>` | `undefined` | Template of the row drag indicator icon. |
| `rowEditTextTemplate` | `TemplateRef<IgxGridRowEditTextTemplateContext>` | `undefined` | Template of the row editing overlay text. |
| `rowAddTextTemplate` | `TemplateRef<IgxGridEmptyTemplateContext>` | `undefined` | Template of the row adding overlay text. |
| `rowEditActionsTemplate` | `TemplateRef<IgxGridRowEditActionsTemplateContext>` | `undefined` | Template of the row editing overlay buttons. |
| `rowExpandedIndicatorTemplate` | `TemplateRef<IgxGridRowTemplateContext>` | `undefined` | Icon of an expanded row. |
| `rowCollapsedIndicatorTemplate` | `TemplateRef<IgxGridRowTemplateContext>` | `undefined` | Icon of a collapsed row. |
| `headerExpandedIndicatorTemplate` | `TemplateRef<IgxGridTemplateContext>` | `undefined` | Icon of the header row toggle in the expanded state. In `igx-grid` the toggle is shown while the grid is grouped and expands or collapses all group rows (`toggleAllGroupRows()`). |
| `headerCollapsedIndicatorTemplate` | `TemplateRef<IgxGridTemplateContext>` | `undefined` | Icon of the header row toggle in the collapsed state. |
| `excelStyleHeaderIconTemplate` | `TemplateRef<IgxGridHeaderTemplateContext>` | `undefined` | Icon of the Excel-style filter button in the headers. |
| `sortHeaderIconTemplate` | `TemplateRef<IgxGridHeaderTemplateContext>` | `undefined` | Sorting indicator of an unsorted column. |
| `sortAscendingHeaderIconTemplate` | `TemplateRef<IgxGridHeaderTemplateContext>` | `undefined` | Sorting indicator of an ascending column. |
| `sortDescendingHeaderIconTemplate` | `TemplateRef<IgxGridHeaderTemplateContext>` | `undefined` | Sorting indicator of a descending column. |
| `outlet` | `IgxOverlayOutletDirective` | `undefined` | The outlet of the grid overlays. **Deprecated** since 21.2.0; overlays use the Popover API and need no outlet. |

### Outputs

Outputs declared on `IgxGridComponent`:

| Name | Type | Description |
|---|---|---|
| `dataPreLoad` | `IForOfState` | Emitted when the body is about to show rows that are not loaded, for remote virtualization. |
| `groupingExpressionsChange` | `IGroupingExpression[]` | Emitted when the grouping changes. |
| `groupingExpansionStateChange` | `IGroupByExpandState[]` | Emitted when group rows are expanded or collapsed. |
| `groupingDone` | `IGroupingDoneEventArgs` | Emitted after columns are grouped or ungrouped. |

Outputs declared on `IgxGridBaseDirective`:

| Name | Type | Description |
|---|---|---|
| `rendered` | `boolean` | Emitted after the grid view is initialized and the grid is in the DOM. |
| `columnInit` | `IgxColumnComponent` | Emitted when a column is initialized. |
| `dataChanging` | `IForOfDataChangeEventArgs` | Emitted before the data view changes because of a data operation or new data. |
| `dataChanged` | `IForOfDataChangeEventArgs` | Emitted after the data view changes. |
| `gridScroll` | `IGridScrollEventArgs` | Emitted when the grid scrolls vertically or horizontally. |
| `activeNodeChange` | `IActiveNodeChangeEventArgs` | Emitted when the active element changes. |
| `gridKeydown` | `IGridKeydownEventArgs` | Emitted when a supported key is pressed on a body cell, a group row or a summary cell. Cancelable. |
| `cellClick` | `IGridCellEventArgs` | Emitted when a cell is clicked. |
| `doubleClick` | `IGridCellEventArgs` | Emitted when a cell is double-clicked. |
| `contextMenu` | `IGridContextMenuEventArgs` | Emitted when a cell or a row is right-clicked. |
| `rowClick` | `IGridRowEventArgs` | Emitted when a row is clicked. |
| `selected` | `IGridCellEventArgs` | Emitted when a cell is selected. |
| `rangeSelected` | `GridSelectionRange` | Emitted when a range of cells is selected. |
| `rowSelectionChanging` | `IRowSelectionEventArgs` | Emitted before the row selection changes. Cancelable. |
| `selectedRowsChange` | `any[]` | Declared for the Angular Elements grids, which emit it with the selected row keys. The Angular grids do not emit it. See the [row selection specification](../core/src/selection/row-selection.specification.md). |
| `columnSelectionChanging` | `IColumnSelectionEventArgs` | Emitted before the column selection changes. Cancelable. |
| `sorting` | `ISortingEventArgs` | Emitted before sorting is applied. Cancelable. |
| `sortingDone` | `ISortingExpression \| ISortingExpression[]` | Emitted after sorting is applied. |
| `sortingExpressionsChange` | `ISortingExpression[]` | Emitted when the sorting state changes. |
| `filtering` | `IFilteringEventArgs` | Emitted before filtering is applied. Cancelable. |
| `filteringDone` | `IFilteringExpressionsTree` | Emitted after filtering is applied. |
| `filteringExpressionsTreeChange` | `IFilteringExpressionsTree` | Emitted when the filtering state changes. |
| `advancedFilteringExpressionsTreeChange` | `IFilteringExpressionsTree` | Emitted when the advanced filtering state changes. |
| `cellEditEnter` | `IGridEditEventArgs` | Emitted when a cell enters edit mode. Cancelable. |
| `cellEdit` | `IGridEditEventArgs` | Emitted before a cell value is committed. Cancelable. |
| `cellEditDone` | `IGridEditDoneEventArgs` | Emitted after a cell value is committed. |
| `cellEditExit` | `IGridEditDoneEventArgs` | Emitted when a cell exits edit mode. |
| `rowEditEnter` | `IGridEditEventArgs` | Emitted when a row enters edit mode. Cancelable. |
| `rowEdit` | `IGridEditEventArgs` | Emitted before the row values are committed. Cancelable. |
| `rowEditDone` | `IGridEditDoneEventArgs` | Emitted after the row values are committed. |
| `rowEditExit` | `IGridEditDoneEventArgs` | Emitted when a row exits edit mode. |
| `formGroupCreated` | `IGridFormGroupCreatedEventArgs` | Emitted when the form group of an edited row or cell is created. |
| `validationStatusChange` | `IGridValidationStatusEventArgs` | Emitted when the validation status of the grid changes. |
| `rowAdd` | `IRowDataCancelableEventArgs` | Emitted before a new row is committed. Cancelable. |
| `rowAdded` | `IRowDataEventArgs` | Emitted after a row is added. |
| `rowDelete` | `IRowDataCancelableEventArgs` | Emitted before a row is deleted. Cancelable. |
| `rowDeleted` | `IRowDataEventArgs` | Emitted after a row is deleted. |
| `columnPin` | `IPinColumnCancellableEventArgs` | Emitted before a column is pinned or unpinned. Cancelable. |
| `columnPinned` | `IPinColumnEventArgs` | Emitted after a column is pinned or unpinned. |
| `rowPinning` | `IPinRowEventArgs` | Emitted before a row is pinned or unpinned. Cancelable. |
| `rowPinned` | `IPinRowEventArgs` | Emitted after a row is pinned or unpinned. |
| `columnVisibilityChanging` | `IColumnVisibilityChangingEventArgs` | Emitted before a column is hidden or shown. Cancelable. |
| `columnVisibilityChanged` | `IColumnVisibilityChangedEventArgs` | Emitted after a column is hidden or shown. |
| `columnMovingStart` | `IColumnMovingStartEventArgs` | Emitted when a column drag starts. |
| `columnMoving` | `IColumnMovingEventArgs` | Emitted while a column is dragged. Cancelable. |
| `columnMovingEnd` | `IColumnMovingEndEventArgs` | Emitted when a column is dropped. Cancelable. |
| `columnResized` | `IColumnResizeEventArgs` | Emitted after a column is resized. |
| `rowDragStart` | `IRowDragStartEventArgs` | Emitted when a row drag starts. Cancelable. |
| `rowDragEnd` | `IRowDragEndEventArgs` | Emitted when a dragged row is dropped. |
| `rowToggle` | `IRowToggleEventArgs` | Emitted before a row is expanded or collapsed. Cancelable. |
| `expansionStatesChange` | `Map<any, boolean>` | Emitted after the row expansion states change. |
| `gridCopy` | `IGridClipboardEvent` | Emitted when cells are copied. Cancelable. |
| `toolbarExporting` | `IGridToolbarExportEventArgs` | Emitted when the user starts an export from the toolbar. Cancelable. |

### Methods

Methods declared on `IgxGridComponent`:

| Signature | Description |
|---|---|
| `getRowByIndex(index: number): RowType` | Returns the row at that index of the data view. |
| `getRowByKey(key: any): RowType` | Returns the row with that identifier, or `undefined` when it is not in the data view. |
| `getCellByColumn(rowIndex: number, columnField: string): CellType` | Returns the cell at that row index and column field. |
| `getCellByKey(rowSelector: any, columnField: string): CellType` | Returns the cell of the row with that identifier. |
| `getSelectedData(formatters = false, headers = false): any[]` | Returns the selected cell values as `[{ field: value }]`. |
| `pinRow(rowID: any, index?: number): boolean` | Pins the row. See [row pinning](../core/src/row-pinning.specification.md). |
| `unpinRow(rowID: any): boolean` | Unpins the row. |
| `groupBy(expression: IGroupingExpression \| IGroupingExpression[]): void` | Groups by one or more columns. See [group by](../core/src/grouping/specification.md). |
| `clearGrouping(name?: string \| string[]): void` | Clears the grouping of one, several or all columns. |
| `isExpandedGroup(group: IGroupByRecord): boolean` | Returns whether the group row is expanded. |
| `toggleGroup(groupRow: IGroupByRecord): void` | Toggles the group row. |
| `fullyExpandGroup(groupRow: IGroupByRecord): void` | Expands the group row and all its parent groups. |
| `toggleAllGroupRows(): void` | Toggles all group rows. |
| `selectRowsInGroup(groupRow: IGroupByRecord, clearPrevSelection?: boolean): void` | Selects the rows of the group. |
| `deselectRowsInGroup(groupRow: IGroupByRecord): void` | Deselects the rows of the group. |

Methods declared on `IgxGridBaseDirective`:

| Signature | Description |
|---|---|
| `addRow(data: any): void` | Adds the record to the end of the data. See [editing](../core/src/editing.specification.md). |
| `deleteRow(rowSelector: any): any` | Deletes the record with that identifier and returns it. Requires `primaryKey`. |
| `updateCell(value: any, rowSelector: any, column: string): void` | Updates a value of the record. Requires `primaryKey`. |
| `updateRow(value: any, rowSelector: any): void` | Updates the record. Requires `primaryKey`. |
| `getRowData(rowSelector: any): any` | Returns the record with that identifier. |
| `endEdit(commit = true, event?): boolean` | Ends the cell or row editing and commits or discards it. Returns whether the editing was canceled. |
| `beginAddRowById(rowID: any, asChild?: boolean): void` | Starts adding a row under the row with that identifier. See [add row](../core/src/add-row.specification.md). |
| `beginAddRowByIndex(index: number): void` | Starts adding a row at that index. |
| `sort(expression: ISortingExpression \| ISortingExpression[]): void` | Sorts by one or more columns. See [sorting](../core/src/sorting.specification.md). |
| `clearSort(name?: string): void` | Clears the sorting of one or all columns. |
| `filter(name: string, value: any, conditionOrExpressionTree?, ignoreCase?: boolean): void` | Filters a column. See [filtering per column](../core/src/filtering/filtering-per-column.specification.md). |
| `filterGlobal(value: any, condition: IFilteringOperation, ignoreCase?: boolean): void` | Filters all columns with the same condition. **Deprecated** since 19.0.0. |
| `clearFilter(name?: string): void` | Clears the filtering of one or all columns. |
| `openAdvancedFilteringDialog(overlaySettings?: OverlaySettings): void` | Opens the advanced filtering dialog. |
| `closeAdvancedFilteringDialog(applyChanges: boolean): void` | Closes the advanced filtering dialog. |
| `enableSummaries(...)` / `disableSummaries(...)` | Enables or disables summaries of columns. See [summaries](../core/src/summaries/specification.md). |
| `pinColumn(columnName: string \| IgxColumnComponent, index?: number, pinningPosition?: ColumnPinningPosition): boolean` | Pins a column. See [column pinning](../core/src/column-actions/column-pinning.specification.md). |
| `unpinColumn(columnName: string \| IgxColumnComponent, index?: number): boolean` | Unpins a column. |
| `moveColumn(column: IgxColumnComponent, target: IgxColumnComponent, pos = DropPosition.AfterDropTarget): void` | Moves a column before or after another column. See [column moving](../core/src/moving/specification.md). |
| `toggleColumnVisibility(args: IColumnVisibilityChangedEventArgs): void` | Hides or shows a column. |
| `getColumnByName(name: string): IgxColumnComponent` | Returns the column with that field. |
| `getColumnByVisibleIndex(index: number): IgxColumnComponent` | Returns the column at that visible index. |
| `getHeaderGroupWidth(column: IgxColumnComponent): string` | Returns the width of the header group of the column. |
| `recalculateAutoSizes(): void` | Recalculates the widths of the `width="auto"` columns. |
| `selectRows(rowIDs: any[], clearCurrentSelection?: boolean): void` | Selects rows. See [row selection](../core/src/selection/row-selection.specification.md). |
| `deselectRows(rowIDs: any[]): void` | Deselects rows. |
| `selectAllRows(onlyFilterData = true): void` | Selects all rows, or only the filtered ones. |
| `deselectAllRows(onlyFilterData = true): void` | Deselects all rows, or only the filtered ones. |
| `selectRange(arg: GridSelectionRange \| GridSelectionRange[] \| null \| undefined): void` | Selects ranges of cells. See [cell selection](../core/src/selection/cell-selection.specification.md). |
| `getSelectedRanges(): GridSelectionRange[]` | Returns the selected ranges. |
| `clearCellSelection(): void` | Clears the cell selection. |
| `selectColumns(columns: string[] \| ColumnType[], clearCurrentSelection?: boolean): void` | Selects columns. See [column selection](../core/src/selection/column-selection.specification.md). |
| `deselectColumns(columns: string[] \| ColumnType[]): void` | Deselects columns. |
| `selectAllColumns(): void` / `deselectAllColumns(): void` | Selects or deselects all columns. |
| `selectedColumns(): ColumnType[]` | Returns the selected columns. |
| `getSelectedColumnsData(formatters = false, headers = false): any[]` | Returns the values of the selected columns. |
| `expandRow(rowID: any)` / `collapseRow(rowID: any)` / `toggleRow(rowID: any)` | Expands, collapses or toggles a row. See [master-detail](master-detail.specification.md). |
| `expandAll(): void` / `collapseAll(): void` | Expands or collapses all rows. |
| `isRecordPinnedByIndex(rowIndex: number): boolean` | Returns whether the record at that index is pinned. |
| `findNext(text: string, caseSensitive?: boolean, exactMatch?: boolean): number` | Highlights the next match and returns the number of matches. See [search](../core/src/search.specification.md). |
| `findPrev(text: string, caseSensitive?: boolean, exactMatch?: boolean): number` | Highlights the previous match and returns the number of matches. |
| `refreshSearch(updateActiveInfo?: boolean, endEdit = true): number` | Applies the last search again. |
| `clearSearch(): void` | Removes the search highlights. |
| `navigateTo(rowIndex: number, visibleColIndex = -1, cb?: (args) => void): void` | Scrolls to the row and column and calls `cb` with the target when it is in view. |
| `getNextCell(currRowIndex: number, curVisibleColIndex: number, callback?: (column: ColumnType) => boolean): ICellPosition` | Returns the position of the next cell that matches the condition. |
| `getPreviousCell(currRowIndex: number, curVisibleColIndex: number, callback?: (column: ColumnType) => boolean): ICellPosition` | Returns the position of the previous cell that matches the condition. |
| `getPinnedStartWidth(takeHidden = false): number` | Returns the width of the columns pinned to the start. |
| `getPinnedEndWidth(takeHidden = false): number` | Returns the width of the columns pinned to the end. |
| `reflow(): void` | Recalculates the grid dimensions. |
| `markForCheck(): void` | Runs change detection and the grid pipes. |

### Properties

Read-only properties (`IgxGridComponent` and `IgxGridBaseDirective`):

| Name | Type | Description |
|---|---|---|
| `columns` | `IgxColumnComponent[]` | All columns, including the column groups. |
| `visibleColumns` | `IgxColumnComponent[]` | The columns that are not hidden. |
| `pinnedColumns` | `IgxColumnComponent[]` | The pinned columns that are not hidden. |
| `pinnedStartColumns` / `pinnedEndColumns` | `IgxColumnComponent[]` | The columns pinned to the start or the end that are not hidden. |
| `unpinnedColumns` | `IgxColumnComponent[]` | The columns that are not pinned and not hidden. |
| `hiddenColumnsCount` / `pinnedColumnsCount` | `number` | The number of hidden or pinned columns. |
| `pinnedRows` | `IgxRowDirective[]` | The pinned rows. |
| `rowList` | `QueryList<IgxRowDirective>` | The rendered rows. |
| `dataRowList` | `QueryList<IgxRowDirective>` | The rendered data rows. |
| `dataView` | `any[]` | The records shown after all data operations. |
| `filteredData` | `any[]` | The records after filtering, or `null` when the grid is not filtered. |
| `filteredSortedData` | `any[] \| null` | The records after filtering and sorting. |
| `virtualizationState` | `IForOfState` | The start index and chunk size of the rendered rows. |
| `groupsRecords` | `IGroupByRecord[]` | The group rows as a hierarchy. |
| `selectedCells` | `CellType[]` | The selected cells. |
| `transactions` | `TransactionService<Transaction, State>` | The transaction service used for batch editing. |
| `lastSearchInfo` | `ISearchInfo` | The state of the last search. |
| `defaultRowHeight` | `number` | The row height derived from the component size. |
| `nativeElement` | `HTMLElement` | The host element. |
| `shouldGenerate` | `boolean` | Gets or sets `autoGenerate`. **Deprecated** since 18.2.0; use `autoGenerate`. |

### Types

| Name | Members | Description |
|---|---|---|
| `IgxGridTemplateContext` | `$implicit: GridType` | Context of the empty, loading and header indicator templates. |
| `IGridKeydownEventArgs` | `targetType`, `target`, `event`, `cancel` | `targetType` is `'dataCell'`, `'summaryCell'`, `'groupRow'`, `'hierarchicalRow'`, `'headerCell'` or `'masterDetailRow'`. |
| `IActiveNodeChangeEventArgs` | `row`, `column`, `level`, `tag` | `row` is `-1` for the header row; `tag` is the type of the active element. |
| `IGridScrollEventArgs` | `direction`, `event`, `scrollPosition` | `direction` is `'vertical'` or `'horizontal'`. |
| `IForOfState` | `startIndex`, `chunkSize` | The rows about to be shown, for remote virtualization. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-column`, `igx-column-group`, `igx-column-layout` | None | Declare the columns. See [columns](../core/src/columns/specification.md). |
| `igxGridEmpty` | `IgxGridTemplateContext` | The template of the empty states. |
| `igxGridLoading` | `IgxGridTemplateContext` | The loading indicator. |
| `igxGridDetail` | `IgxGridMasterDetailContext` | The master-detail template. See [master-detail](master-detail.specification.md). |
| `igxRowExpandedIndicator` / `igxRowCollapsedIndicator` | `IgxGridRowTemplateContext` | The icons of expanded and collapsed rows. |
| `igxHeaderExpandedIndicator` / `igxHeaderCollapsedIndicator` | `IgxGridTemplateContext` | The icons of the header row toggle that expands or collapses all group rows. |
| `igxGroupByRow` | `IgxGroupByRowTemplateContext` | The group row template. See [group by](../core/src/grouping/specification.md). |
| `igxSortHeaderIcon`, `igxSortAscendingHeaderIcon`, `igxSortDescendingHeaderIcon` | `IgxGridHeaderTemplateContext` | The sorting indicators. See [sorting](../core/src/sorting.specification.md). |
| `igxExcelStyleHeaderIcon` | `IgxGridHeaderTemplateContext` | The Excel-style filter icon. See [Excel-style filtering](../core/src/filtering/excel-style/specification.md). |
| `igxHeadSelector`, `igxRowSelector`, `igxGroupByRowSelector` | See the specification | The row selector templates. See [row selection templating](../core/src/selection/row-selection-templating.specification.md). |
| `igxRowDragGhost`, `igxDragIndicatorIcon` | See the specification | The row dragging templates. See [row dragging](../core/src/row-dragging.specification.md). |
| `igxRowEdit`, `igxRowEditText`, `igxRowAddText`, `igxRowEditActions`, `igxRowEditTabStop` | See the specification | The row editing overlay templates. See [editing](../core/src/editing.specification.md). |
| `igx-grid-toolbar` | None | The toolbar. See [toolbar](../core/src/toolbar/specification.md). |
| `igx-paginator` | None | The paginator. See [paging](../core/src/paging.specification.md). |
| `igx-grid-footer` | None | A custom footer. See [grid footer](../core/src/grid-footer/specification.md). |
| `igx-action-strip` | None | Row actions. See [action strip](../../action-strip/specification.md). |

### Theming

The grid is styled with `grid-theme()`. The summaries, the toolbar, the Excel-style filter and the paginator have their own themes (`grid-summary-theme()`, `grid-toolbar-theme()`, `excel-filtering-theme()`, `paginator-theme()`), described in their specifications. The size of the grid (row height, cell padding, header height) follows the `--ig-size` custom property: `1` (small), `2` (medium) or `3` (large, the default). Changing the size at runtime makes the grid recalculate its rows.

The structural styles of the grid are adopted by the document when the grid is initialized. When the grid is in a shadow root, such as the shadow root of a component with `ViewEncapsulation.ShadowDom` or of a custom element, the same stylesheet is also adopted by that shadow root, so the grid has its layout there. Scrolling and the filtering row also work in a shadow root.

## Accessibility

### ARIA support

- The host has `role="grid"`, `tabindex="0"`, `aria-colcount` (the number of visible columns) and, once rendered, `aria-rowcount` (one for the header row plus the number of rows in the data view; with paging, plus the total number of records instead; with remote virtualization, plus `totalItemCount` instead).
- The header row container has `role="rowgroup"` and `aria-activedescendant` with the `id` of the active header (`<gridId>_-1_<level>_<visibleIndex>`). The header row has `role="row"` and `aria-rowindex="1"`. The headers have `role="columnheader"`, `aria-colindex`, `aria-rowindex="1"`, `aria-selected` and `aria-sort` (`ascending` or `descending` when the column is sorted). Column groups also have `aria-expanded` and `aria-colspan`. When there are column groups, a visually hidden row repeats the leaf headers for screen readers.
- The body has `role="rowgroup"` (`role="row"` when there are no records) and `aria-activedescendant` with the `id` of the active cell (`<gridId>_<rowIndex>_<visibleColumnIndex>`).
- Rows have `role="row"`, `aria-selected` and `aria-disabled` (for the ghost copies of pinned rows).
- Cells have `role="gridcell"`, an `id` of `<gridId>_<rowIndex>_<visibleColumnIndex>`, `aria-rowindex` (the row index plus 2), `aria-colindex` (the column index plus 1), `aria-readonly` (`true` when not editable), `aria-selected`, and, when the value is invalid, `aria-invalid` and `aria-describedby` pointing at the error message (`<gridId>_<field>_<rowIndex>_error`).
- The summary row container has `role="rowgroup"` and `aria-activedescendant`; the summary rows have `role="row"`.
- The empty and filtered-empty messages have `role="cell"`.

### RTL support

The grid has no right-to-left specific logic. The keyboard navigation follows the column order: `ArrowLeft` moves to the previous column and `ArrowRight` to the next column, whatever the direction of the document.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Change detection | The grid uses `ChangeDetectionStrategy.OnPush`. Changes to the data records made outside the grid API are not detected; replace the array, or call `markForCheck()`. |
| Grid width | The width of the grid does not depend on the column widths, except when `width` is `null`. |
| Minimum column width | Columns without a width are not narrower than 136px. |
| Remote virtualization | Only rows can be loaded remotely; columns are always local. |
| Parent size | With a percent `height` and a parent without a resolvable height, the body shows at most 10 rows. |
| Server-side rendering | On the server, a grid with a percent height renders without data; the data is rendered in the browser. |

## References

- [Grid README](README.md)
- [Grid documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/grid)
- [Tree grid specification](../tree-grid/specification.md)
- [Hierarchical grid specification](../hierarchical-grid/specification.md)
- [Pivot grid specification](../pivot-grid/specification.md)
- [Grid lite specification](../lite/specification.md)
- [`igxFor` specification](../../directives/src/directives/for-of/specification.md)
- [Overlay service specification](../../core/src/services/overlay/specification.md)
- [WAI-ARIA grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)
