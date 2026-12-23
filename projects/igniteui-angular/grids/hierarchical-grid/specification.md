# Hierarchical grid specification

- [Hierarchical grid specification](#hierarchical-grid-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Hierarchical-Grid-Specification) and updated to the current implementation (22.4.0) |
| 2 | 2026-12-23 | The child grids of records that leave the data are destroyed (#17808) |

## Overview

`igx-hierarchical-grid` (`IgxHierarchicalGridComponent`, entry point `igniteui-angular/grids/hierarchical-grid`) displays hierarchical data in which each level can have a different schema, as a "grid of grids". Each level is configured with an `igx-row-island` (`IgxRowIslandComponent`). When a parent row is expanded, a child grid is created for each row island of that level and rendered below the row.

`IgxHierarchicalGridComponent` and `IgxRowIslandComponent` extend `IgxGridBaseDirective`, the base of the flat grid. This specification describes only what the hierarchical grid and the row island add or change. The shared inputs, outputs, methods, keyboard navigation and ARIA are in the [Grid specification](../grid/specification.md), and each grid feature is specified in its own feature specification (see [Feature integration](#feature-integration)).

### Objectives

- Bind hierarchical data and display it as nested grids, or load the data of each child grid on demand.
- Configure each level once, with a row island, with the same options as a stand-alone grid.
- Support several row islands per level, for different child collections of a record.
- Keep the state of the child grids while scrolling, and navigate across all levels with the keyboard.

### Acceptance criteria

1. `igx-hierarchical-grid` binds to hierarchical data and renders a child grid for each row island below an expanded row.
2. A row island exposes the grid options; the values set on it apply to all child grids created from it, including later changes.
3. Several row islands per level can be declared; the child grids of an expanded row are rendered in the order of the row islands.
4. Child grids keep their state (scroll position, selection, filtering, paging) when they are scrolled out of view and back.
5. Each child grid manages its features independently.
6. Only one cell can be active in the whole hierarchy.

## User stories

### End-user stories

- As an end user, I want to expand a row to see its related records in a child grid, and collapse it again.
- As an end user, I want to collapse all expanded rows of a grid with one click in its header.
- As an end user, I want to focus and select cells in a grid of any level, and see which parent row holds the grid with the active cell.
- As an end user, I want to navigate up and down through the parent and child grids with the arrow keys.
- As an end user, I want to sort, filter, page and summarize each grid independently.
- As an end user, I want to see a loading indicator while the data of a child grid is loading, and an empty message when it has no data.

### Developer stories

- As a developer, I want to apply all grid options to the grids of every level, so that each level is a fully featured grid.
- As a developer, I want to configure the initial expansion state of the rows.
- As a developer, I want to load the data of a child grid when it is created, so that I load only the data that is needed.
- As a developer, I want to hide the expand indicator of rows that have no children.
- As a developer, I want to show an expand all button in the header, when expanding all rows is acceptable for my data.
- As a developer, I want to navigate to a particular child grid through the API.

## Functionality

### End-user experience

- When at least one row island is declared, each data row has an expand indicator in an action cell before its first column. Clicking it toggles the row. A row whose `hasChildrenKey` field is falsy shows an empty spacer instead and cannot be expanded. A row in the pinned area shows an empty spacer; it is toggled through its unpinned copy.
- An expanded row is followed by one child grid for each row island of its level, indented from the parent.
- The header has an expand all / collapse all button in the same action column. When at least one row is expanded, it shows the collapse all icon (`unfold_less`) and collapses all rows of that grid only, not of its child grids. When no row is expanded and `showExpandAll` is `true`, it shows the expand all icon (`unfold_more`) and expands all rows. Otherwise it shows the collapse all icon, inactive.
- Activating a cell in any grid clears the active cell and the cell selection of the other grids in the hierarchy. When the active cell is in a child grid, that child grid and the row that holds it in each ancestor grid are marked with a highlight bar on their inline-start edge.
- A child grid shows the loading indicator of the grid while its `isLoading` is `true`, and the empty grid message when it has no data.

### Developer experience

```html
<igx-hierarchical-grid [data]="customers" primaryKey="ID" [autoGenerate]="false">
    <igx-column field="CompanyName"></igx-column>
    <igx-row-island key="Orders" primaryKey="OrderID" [autoGenerate]="false" [allowFiltering]="true">
        <igx-column field="OrderDate" dataType="date"></igx-column>
        <igx-row-island key="Details" [autoGenerate]="true"></igx-row-island>
        <igx-paginator *igxPaginator></igx-paginator>
    </igx-row-island>
    <igx-row-island key="Contacts" [autoGenerate]="true"></igx-row-island>
</igx-hierarchical-grid>
```

- **Row islands.** A row island has no template of its own; it is the configuration of the child grids of one level. Its `key` is the field of the parent record that holds the child data. The inputs set on a row island, and their later changes, are applied to all its child grids, including the ones not created yet. The columns declared in a row island are the columns of its child grids. A row island declared in another row island configures the next level. Row islands are not generated: each level must be declared.
- **Auto-generated columns.** With `autoGenerate`, the fields that are keys of row islands do not get columns.
- **Child data.** When the parent record has an array in the row island `key` field, it is the data of the child grid. A child grid whose `data` is set by the application, for example in `gridCreated`, keeps that data.
- **Load on demand.** Handle `gridCreated` and set the data of the new grid:

```typescript
public onGridCreated(event: IGridCreatedEventArgs) {
    event.grid.isLoading = true;
    this.service.getOrders(event.parentID).subscribe(orders => {
        event.grid.data = orders;
        event.grid.isLoading = false;
    });
}
```

```html
<igx-row-island key="Orders" [autoGenerate]="true" (gridCreated)="onGridCreated($event)"></igx-row-island>
```

- **Lifetime of the child grids.** A child grid keeps its state while its parent record is in the data of the parent grid. The parent row can be scrolled out of view, on another page with local paging, filtered out or collapsed. With batch editing, a row with pending changes, such as an added row or a row with a new key, keeps its child grids too. When the record leaves the data, for example because its row is deleted, other data is bound or remote paging loads another page, its child grids and the child grids in them are destroyed. A record that comes back gets new child grids with the settings of their row islands, and `gridCreated` is emitted for them. Records are matched by row ID, so with `primaryKey` a new object with the same key keeps its child grids, and a record whose key is edited gets new ones.
- **Expansion.** `expansionStates` holds the rows whose state differs from the default; the default is `expandChildren` (`false`). Setting `expandChildren` clears `expansionStates`. Setting `expandChildren` on a row island sets it on all its child grids. `expandAll()` and `collapseAll()` change the default state and clear `expansionStates`. `expandRow`, `collapseRow`, `toggleRow` and the cancelable `rowToggle` event come from the [shared grid API](../grid/specification.md). The row ID is the primary key value, or the data record when `primaryKey` is not set.
- **Child grid outputs.** A row island emits the outputs of its child grids, except `rendered` and the `<input>Change` outputs of two-way bound inputs, with `owner` set to the child grid. The outputs of the columns of a child grid are emitted by the matching column of the row island as `{ args, owner }`.
- **Toolbar and paginator.** A row island can define a toolbar and a paginator for each of its child grids, with `*igxGridToolbar` and `*igxPaginator` templates inside it or with the `toolbarTemplate` and `paginatorTemplate` inputs. The template context `$implicit` is the child grid.
- **Templates of the root grid.** Child grids use the expand indicator, header expand indicator, sorting icon and Excel-style filtering header icon templates of the root grid, and the row selector, header selector and drag indicator templates of their row island.
- **Shared settings.** `resourceStrings` set on the root grid are applied to all child grids; set on a row island, they apply to its child grids. Child grids use the `batchEditing` value of the root grid. `hasChildrenKey` of a child grid is the one of its row island, or of the root grid when the row island has none. `showExpandAll` of a child grid is the one of its row island.
- **Navigation to a child grid.** `navigation.navigateToChildGrid(path, cb?)` scrolls to each row in the path, expands it, and brings the child grid into view, level by level.

### Feature integration

Each grid of the hierarchy (the root grid and every child grid) manages these features independently: sorting, filtering, paging, summaries, column pinning, hiding, moving and resizing, multi-column headers, row selection, row pinning, editing and row adding, search, cell merging, toolbar and export. They are described in the linked specifications.

| Feature | Hierarchical grid behavior | Specification |
|---|---|---|
| Paging | Pages the data records only; child grids are not counted as rows. The expansion states are kept when the page changes. | [Paging](../core/src/paging.specification.md) |
| Filtering | Each grid filters its own data. The advanced filtering dialog of the root grid builds its entities from the root columns and the row islands. | [Filtering row](../core/src/filtering/filtering-row.specification.md), [Advanced filtering](../core/src/filtering/advanced-filtering/specification.md) |
| Cell selection | Only one grid of the hierarchy can have an active cell and selected cells. | [Cell selection](../core/src/selection/cell-selection.specification.md) |
| Editing | Each grid has its own transaction service; child grids follow the `batchEditing` value of the root grid. | [Editing](../core/src/editing.specification.md) |
| Search | `findNext` and `findPrev` search the grid they are called on. | [Search](../core/src/search.specification.md) |
| Export | The records of the child islands are exported with their parents: Excel writes them as outline levels with their own header rows, CSV as flat lines. | [Excel exporter](../core/src/services/excel/specification.md), [CSV exporter](../core/src/services/csv/specification.md), [PDF exporter](../core/src/services/pdf/specification.md) |
| State persistence | Saves and restores the state of the child grids. | [State persistence](../core/src/state-persistence.specification.md) |
| Other features | Work as in the grid, in each grid. | [Grid](../grid/specification.md) |

### Localization

None. The hierarchical grid adds no resource strings; it uses the shared `igx_grid_*` resource strings described in the [Grid specification](../grid/specification.md).

### Keyboard navigation

Each grid of the hierarchy has the keyboard navigation and the tab stops (header row, body, summary footer) of the [grid](../grid/specification.md). `Tab` and `Shift` + `Tab` move through them in DOM order. A key pressed in a child grid is handled only by that child grid. The hierarchical grid adds:

| Keys | Description |
|---|---|
| `Alt` + `ArrowRight`, `Alt` + `ArrowDown` | Expands the row of the active cell. The cell stays active. |
| `Alt` + `ArrowLeft`, `Alt` + `ArrowUp` | Collapses the row of the active cell. The cell stays active. |
| `ArrowDown` | On an expanded row, moves to the first row of its first child grid. On the last row of a child grid, moves to the first row of the next sibling child grid, or to the next row of the parent grid. |
| `ArrowUp` | On the row after an expanded row, moves to the last row of its last child grid. On the first row of a child grid, moves to the last row of the previous sibling child grid, or to the parent row. |

When the focus moves to another grid, the column index is kept, or limited to the last column of the target grid. Child grids without data rows are skipped. The target row is scrolled into view, in the child grid and in its ancestors.

## API

The hierarchical grid and the row island inherit the inputs, outputs, methods and properties of `IgxGridBaseDirective`; see the [Grid specification](../grid/specification.md). On a row island, they configure its child grids. The tables list the members that the hierarchical grid and the row island add or whose behavior they change.

### Inputs

`igx-hierarchical-grid` and `igx-row-island`:

| Name | Type | Default | Description |
|---|---|---|---|
| `hasChildrenKey` | `string` | `undefined` | The field that tells whether a record has children. A record whose field is falsy shows no expand indicator, is collapsed and cannot be expanded. |
| `showExpandAll` | `boolean` | `false` | Shows the expand all icon in the header when no row is expanded. |

`igx-hierarchical-grid`:

| Name | Type | Default | Description |
|---|---|---|---|
| `data` | `any[] \| null` | `undefined` | The data source of the root grid. Setting `null` stores an empty array. |
| `expandChildren` | `boolean` | `false` | The default expansion state of the rows. Setting it clears `expansionStates`. |
| `id` | `string` | `igx-hierarchical-grid-<n>` | The `id` attribute of the grid. |
| `totalItemCount` | `number` | `null` | The total number of records, for remote virtualization. |
| `resourceStrings` | `IGridResourceStrings` | The EN resource strings | The resource strings. Set on the root grid, they are applied to all child grids. |
| `schema` | `EntityType[]` | `undefined` | The entities of the advanced filtering dialog. When not set, they are generated from the filterable columns and the row islands. **Deprecated** since 22.3.0; define the columns and the row islands instead. |

`igx-row-island`:

| Name | Type | Default | Description |
|---|---|---|---|
| `key` | `string` | `undefined` | The field of the parent record that holds the child data. Identifies the row island. |
| `expandChildren` | `boolean` | `false` | The default expansion state of the rows of all child grids. Child grids out of the DOM are updated when they are rendered again. |
| `toolbarTemplate` | `TemplateRef<IgxGridToolbarTemplateContext>` | `undefined` | The toolbar template of each child grid. Takes precedence over an `*igxGridToolbar` template in the row island. |
| `paginatorTemplate` | `TemplateRef<IgxGridPaginatorTemplateContext>` | `undefined` | The paginator template of each child grid. Takes precedence over an `*igxPaginator` template in the row island. |
| `resourceStrings` | `IGridResourceStrings` | `undefined` | The resource strings of the child grids. Returns the root grid resource strings when not set. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `dataPreLoad` | `EventEmitter<IForOfState>` | Emitted when a new chunk of data is loaded by the vertical virtualization. Declared on both. |
| `gridCreated` | `EventEmitter<IGridCreatedEventArgs>` | Row island. Emitted when a child grid is created for the row island, before its view is initialized. |
| `gridInitialized` | `EventEmitter<IGridCreatedEventArgs>` | Row island. Emitted after the view of a child grid is initialized. |

A row island also emits the outputs of its child grids (see [Developer experience](#developer-experience)).

### Methods

`igx-hierarchical-grid`:

| Signature | Description |
|---|---|
| `expandAll(): void` | Sets the default expansion state to expanded and clears `expansionStates`. |
| `collapseAll(): void` | Sets the default expansion state to collapsed and clears `expansionStates`. |
| `getRowByIndex(index: number): RowType` | Returns the data row at the index in the data view, or `undefined` for a child grid record or an index out of range. |
| `getRowByKey(key: any): RowType` | Returns the row with the primary key (or the data record when `primaryKey` is not set), or `undefined`. |
| `getCellByColumn(rowIndex: number, columnField: string): CellType` | Returns the cell of a data row by row index and column field, or `undefined`. |
| `getCellByKey(rowSelector: any, columnField: string): CellType` | Returns the cell by row key and column field, or `undefined`. |
| `getSelectedData(formatters?: boolean, headers?: boolean): any[]` | Returns the data of the selected cells. A child grid record in the selected range is returned as an empty entry. |
| `pinRow(rowID: any, index?: number): boolean` | Pins the row with the key. |
| `unpinRow(rowID: any): boolean` | Unpins the row with the key. |
| `navigation.navigateToChildGrid(pathToChildGrid: IPathSegment[], cb?: () => void): void` | Scrolls to and expands each row in the path and brings the target child grid into view. Calls `cb` when done, or when a row in the path does not exist. |

### Properties

| Name | Type | Description |
|---|---|---|
| `foreignKey` | `any` | Hierarchical grid, read-only. The row ID of the parent row of a child grid; `null` for the root grid. |
| `expandChildren` | `boolean` | Hierarchical grid and row island. Returns the last set default expansion state. |
| `selectedCells` | `CellType[]` | Hierarchical grid. The selected cells of the data rows in the view. |

### Types

| Name | Members | Description |
|---|---|---|
| `IGridCreatedEventArgs` | `owner: IgxRowIslandComponent`, `parentID: any`, `grid: IgxHierarchicalGridComponent`, `parentRowData?: any` | The arguments of `gridCreated` and `gridInitialized`: the row island, the row ID and the data of the parent row, and the child grid. |
| `IPathSegment` | `rowKey: any`, `rowIslandKey: string`, `rowID: any` | A step in the path to a child grid: the parent row key and the row island key. `rowID` is **Deprecated** since 17.1.0; use `rowKey`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxRowExpandedIndicator`, `igxRowCollapsedIndicator` | `$implicit`: the row | The expand indicator of an expanded or collapsed row. Declared on the root grid, they apply to all levels. |
| `igxHeaderExpandedIndicator` | `$implicit`: the grid | The header button when rows are expanded (collapse all). Declared on the root grid, it applies to all levels. |
| `igxHeaderCollapsedIndicator` | `$implicit`: the grid | The header button when no row is expanded and `showExpandAll` is `true` (expand all). Declared on the root grid, it applies to all levels. |
| `igxGridToolbar` | `$implicit`: the child grid | A structural template inside a row island for the toolbar of its child grids. |
| `igxPaginator` | `$implicit`: the child grid | A structural template inside a row island for the paginator of its child grids. |

The other grid templates are described in the [Grid specification](../grid/specification.md).

### Theming

The hierarchical grid and its child grids are styled with `grid-theme()`. The highlight bar of the row that holds the grid with the active cell uses the `row-highlight` color of the theme. Child grids are indented by a size that depends on the grid size (`--ig-size`).

## Accessibility

### ARIA support

- The root grid and each child grid have `role="grid"`. A row island renders no content: its host element is hidden (`display: none`) and has no role.
- Each child grid is hosted in an `igx-child-grid-row` element with `aria-level` set to the level of its row island (`1` for the row islands of the root grid).
- Rows have `role="row"` and `aria-selected`, as in the grid.
- The header expand all / collapse all area has `role="columnheader"`, and its default icon has `role="button"`.

### RTL support

The expand indicator, the child grid indentation and the highlight bar use logical properties and are mirrored in right-to-left layouts. `Alt` + `ArrowRight` expands and `Alt` + `ArrowLeft` collapses in both directions.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Group by | The grid Group By feature is not available. |
| Multi-row layouts | Column layouts (`igx-column-layout`) and their child columns are ignored. |
| Row island keys | Each row island of a level needs a unique `key`. |
| Remote virtualization | When `totalItemCount` is set, the grid does not add child grid records to its data view, and the child grids of removed records are kept until the grid is destroyed. |
| Child data | For a parent record without data in a row island `key` field, an empty array is set on that field of the record. |
| Mouse-only buttons | The row expand indicator and the header expand all / collapse all button are not focusable; use `Alt` + arrow keys to expand and collapse rows. |
| Search | Search does not cross grid boundaries. |

## References

- [Hierarchical grid README](src/README.md)
- [Hierarchical grid documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/hierarchicalgrid/hierarchical-grid)
- [Grid specification](../grid/specification.md)
- [Tree grid specification](../tree-grid/specification.md)
- [Public row API specification](../core/src/public-row-api.specification.md)
- [Toolbar specification](../core/src/toolbar/specification.md)
- [Paginator specification](../../paginator/specification.md)
