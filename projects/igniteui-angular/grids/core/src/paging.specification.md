# Grid paging specification

- [Grid paging specification](#grid-paging-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-Paging-Specification) and updated to the current implementation (22.4.0) |

## Overview

A grid pages its records when an `igx-paginator` is declared in it. The paginator (see the [Paginator specification](../../../paginator/specification.md)) holds the paging state and renders the page size selector and the page navigation. The grid reads the current page and the page size from the paginator, shows only the records of the current page, and keeps the paginator `totalRecords` in step with the number of records it pages.

This specification describes the grid side of paging: how the grids use the paginator, the grid inputs for paging, and how paging works with the other grid features. The paginator API, its events, its templates and its keyboard navigation are in the paginator specification.

### Objectives

- Page the grid records by declaring a paginator in the grid.
- Support local paging, done by the grid, and remote paging, done by the application.
- Keep paging consistent with filtering, sorting, grouping, editing and the other features.

### Acceptance criteria

1. Declaring `igx-paginator` inside a grid enables paging; removing it disables paging.
2. In local mode the grid shows `perPage` records of the processed (filtered, sorted, grouped) data for the current page.
3. In local mode the paginator `totalRecords` follows the number of paged records.
4. In remote mode the grid shows its data as is, and the page count comes from `totalRecords`.
5. Changing the page ends the current edit without committing it, clears the cell selection and scrolls to the first row.
6. Changing the page size goes to the first page.

## User stories

### End-user stories

- As an end user, I want to see a limited number of records at a time and move between pages.
- As an end user, I want to choose how many records a page shows.
- As an end user, I want the paging to account for the filtered and grouped records.

### Developer stories

- As a developer, I want to enable paging by declaring a paginator in the grid and set the page size.
- As a developer, I want to page remote data myself and tell the grid the total number of records.
- As a developer, I want each child grid of a hierarchical grid to have its own paginator.
- As a developer, I want to restyle and re-template the paginator.

## Functionality

### End-user experience

- The paginator is rendered in the grid footer, below the root summaries and the horizontal scrollbar, and after a projected `igx-grid-footer`.
- The grid body shows the records of the current page. The grid height does not change with the page; with a fixed height the page is virtualized and scrolls like the rest of the body.
- The number of pages depends on the number of paged records and the page size. In the grid, group rows are paged with the data rows; in the tree grid, the visible (expanded) records are paged.

### Developer experience

Local paging:

```html
<igx-grid [data]="data" height="500px">
    <igx-column field="Name"></igx-column>
    <igx-paginator [perPage]="10" [selectOptions]="[5, 10, 25]"></igx-paginator>
</igx-grid>
```

Remote paging. The application loads the records of the page and sets the total number of records:

```html
<igx-grid [data]="pageData" pagingMode="remote" [totalRecords]="totalCount">
    <igx-paginator [perPage]="perPage" (pageChange)="loadPage($event)" (perPageChange)="loadPage(0)"></igx-paginator>
</igx-grid>
```

Paginator for the child grids of a hierarchical grid:

```html
<igx-hierarchical-grid [data]="customers">
    <igx-paginator></igx-paginator>
    <igx-row-island key="Orders">
        <igx-paginator *igxPaginator [perPage]="5"></igx-paginator>
    </igx-row-island>
</igx-hierarchical-grid>
```

The paginator content can be replaced with `igx-paginator-content`, reusing `igx-page-size` and `igx-page-nav`; see the paginator specification.

### Grid types

| Grid type | Support |
|---|---|
| Grid (`igx-grid`) | Paging after grouping: group rows count toward the page size, and a group that spans pages has its group row on the first page only. Expanding and collapsing groups changes the page count. |
| Tree grid (`igx-tree-grid`) | Paging after the tree is flattened: the visible records of all levels count toward the page size, so expanding and collapsing rows changes the page count. |
| Hierarchical grid (`igx-hierarchical-grid`, `igx-row-island`) | Each grid pages its own records; expanded child grids do not count toward the page size of their parent. The root grid uses a projected paginator; child grids use the paginator template of their row island (`igxPaginator` or `paginatorTemplate`). Each level can be paged or not. |
| Pivot grid (`igx-pivot-grid`) | Not supported. |

### Integration with other features

- **Filtering and sorting**: paging is applied to the filtered and sorted data. In the grid and the tree grid, when the current page no longer exists, the grid moves to the last page.
- **Summaries**: the root summaries are calculated over all filtered records, not over the current page; summary rows do not count toward the page size. See [Summaries](summaries/specification.md).
- **Group by**: see [Group by](grouping/specification.md).
- **Editing**: changing the page or the page size ends the current cell or row edit without committing it.
- **Cell selection**: changing the page or the page size clears the cell selection. Row selection is kept.
- **Search**: `findNext` and `findPrev` move to the page of the active match. See [Search](search.specification.md).
- **State persistence**: the paging state (page, page size) is saved and restored by `igxGridState`; see [State persistence](state-persistence.specification.md).

### Localization

None on the grid side. The paginator texts are described in the paginator specification.

### Keyboard navigation

The grid adds no keys for paging. The paginator buttons and the page size select follow the paginator keyboard navigation. Grid body keys such as `PageDown` and `PageUp` scroll the body of the current page and do not change the page.

## API

### Inputs

`IgxGridComponent`, `IgxTreeGridComponent`, `IgxHierarchicalGridComponent` and `IgxRowIslandComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `pagingMode` | `GridPagingMode` | `'local'` | `'local'`: the grid pages the data. `'remote'`: the grid shows its data as is, and the application provides the data of the current page. |
| `totalRecords` | `number` | `-1` (not set) | Total number of records. Negative values are ignored. When set to a non-negative value, it is passed to the paginator and used instead of the number of processed records; in local mode only the first `totalRecords` records are paged. When not set, the getter returns the number of paged records, or `0`. |

`IgxRowIslandComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `paginatorTemplate` | `TemplateRef<IgxGridPaginatorTemplateContext>` | `undefined` | Paginator template for the child grids of the row island. When not set, the `igxPaginator` template in the row island content is used. |

### Outputs

None on the grid. Use the paginator `paging`, `pagingDone`, `pageChange` and `perPageChange` events.

### Methods

None on the grid. Use the paginator methods, such as `paginate`, `nextPage` and `previousPage`.

### Properties

None. The current page and the page size are the paginator `page` and `perPage`.

### Types

| Name | Members | Description |
|---|---|---|
| `GridPagingMode` | `'local' \| 'remote'` | Values of `pagingMode`. |
| `IgxGridPaginatorTemplateContext` | `$implicit: GridType` | Context of the row island paginator template: the child grid. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-paginator` | None | Projected into a grid, enables paging for that grid. |
| `igxPaginator` (`IgxPaginatorDirective`) | `IgxGridPaginatorTemplateContext` | On an `ng-template` in `igx-row-island`: the paginator of the child grids. |

### Theming

The paginator is styled with `paginator-theme()`. The grid adds no styles for paging; the paginator is placed in the grid footer row.

## Accessibility

### ARIA support

The grid adds no ARIA for paging. The paginator ARIA is described in the paginator specification.

### RTL support

The paginator follows the grid direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| One paginator per grid | The grid uses the first projected paginator. |
| Group rows count toward the page size | A page in a grouped grid can have fewer data rows than `perPage`. |
| Tree grid page count | Depends on the expansion state of the rows. |
| Remote paging | The grid does not slice the data; the application must load the data of the page and set `totalRecords`. |
| Pivot grid | Paging is not supported. |

## References

- [Grid paging topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/paging)
- [Grid remote paging topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/remote-data-operations)
- [Grid README](../../grid/README.md)
- [Tree grid README](../../tree-grid/src/README.md)
- [Hierarchical grid README](../../hierarchical-grid/src/README.md)
- [Paginator specification](../../../paginator/specification.md)
- [Grid specification](../../grid/specification.md)
- [Tree grid specification](../../tree-grid/specification.md)
- [Hierarchical grid specification](../../hierarchical-grid/specification.md)
- [Group by specification](grouping/specification.md)
- [Summaries specification](summaries/specification.md)
- [Grid footer specification](grid-footer/specification.md)
