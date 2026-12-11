# Grid search specification

- [Grid search specification](#grid-search-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-Search) and updated to the current implementation (22.4.0) |

## Overview

The grid search API finds a text in the cell values of a grid, highlights every occurrence in the rendered cells, and marks one occurrence as the active one. `findNext` and `findPrev` move the active highlight and scroll the grid to it, also across pages and into collapsed groups and tree rows. The grid has no search UI of its own: the application provides the input and the buttons and calls the API.

The highlighting is done by the `igxTextHighlight` directive in the default cell template, with the grid id as the highlight group; see the [Text highlight specification](../../../directives/src/directives/text-highlight/specification.md).

### Objectives

- Highlight all occurrences of a text in the grid.
- Move an active highlight to the next or previous occurrence and bring it into view.
- Support case-sensitive and exact-match searches.
- Keep the highlights correct through filtering, sorting, paging, grouping, editing and column changes.

### Acceptance criteria

1. `findNext` and `findPrev` highlight all matches in the searchable, visible columns and return the number of matches.
2. Calling them again with the same text and options moves the active highlight forward or backward, wrapping around at the ends.
3. The grid scrolls, changes the page, expands groups or tree rows as needed to show the active match.
4. `clearSearch` removes all highlights.
5. Columns with `searchable` set to `false` and hidden columns are not searched.
6. Filtering, sorting, paging, column hiding, moving and pinning, and editing update the highlights.

## User stories

### End-user stories

- As an end user, I want to see every occurrence of a text in the grid highlighted.
- As an end user, I want to jump to the next and the previous occurrence, and see which one is the current one.
- As an end user, I want to search case-sensitively or for whole values only.
- As an end user, I want the highlights to stay correct when I filter, sort, page or edit the data.

### Developer stories

- As a developer, I want a simple API to search the grid, so that I can build my own search box.
- As a developer, I want to know how many matches there are and which one is active.
- As a developer, I want to exclude columns from the search.
- As a developer, I want to restyle the highlights.

## Functionality

### End-user experience

- Every occurrence of the text in a rendered cell is wrapped in a highlight. The active occurrence has a different highlight color.
- The active occurrence is scrolled into view vertically and horizontally. When it is on another page, the grid changes the page; in a collapsed group (grid) or under a collapsed parent (tree grid) the group or the path is expanded.
- Matches are counted in the cell values, so a value that does not fit in its cell still counts and can be the active match, even when the matching text is cut off.

### Developer experience

```html
<igx-input-group>
    <input igxInput #search (input)="grid.findNext(search.value, caseSensitive, exactMatch)"
        (keydown.enter)="grid.findNext(search.value, caseSensitive, exactMatch)" />
</igx-input-group>
<button igxButton type="button" (click)="grid.findPrev(search.value, caseSensitive, exactMatch)">Previous</button>
<button igxButton type="button" (click)="grid.findNext(search.value, caseSensitive, exactMatch)">Next</button>
<button igxButton type="button" (click)="grid.clearSearch()">Clear</button>
@if (grid.lastSearchInfo.matchCount) {
    <span>{{ grid.lastSearchInfo.activeMatchIndex + 1 }} of {{ grid.lastSearchInfo.matchCount }}</span>
}

<igx-grid #grid [data]="data">
    <igx-column field="Name"></igx-column>
    <igx-column field="Notes" [searchable]="false"></igx-column>
</igx-grid>
```

A new search starts when the text, `caseSensitive` or `exactMatch` changes: all matches are found again and the first match becomes active. With the same text and options, `findNext` and `findPrev` move the active match by one.

### Grid types

| Grid type | Support |
|---|---|
| Grid (`igx-grid`) | Supported. Matches in collapsed groups are counted; making one active expands its group and its parent groups. |
| Tree grid (`igx-tree-grid`) | Supported for the records of all levels. Making a match under a collapsed parent active expands the path to it. |
| Hierarchical grid (`igx-hierarchical-grid`) | Each grid searches only its own records; the search does not reach child grids. `lastSearchInfo` of `igx-row-island` returns `null`. |
| Pivot grid (`igx-pivot-grid`) | Not supported. The search methods do nothing and return `0`. |

### Integration with other features

- **Filtering and sorting**: the matches are found in the filtered and sorted data; the active match is kept when it is still in the data, also when all rows are filtered out and back in.
- **Paging**: the search covers all pages; `findNext` and `findPrev` change the page to show the active match. Changing the page or the page size keeps the active match, which is highlighted when its page is shown.
- **Grouping**: the order of the matches follows the grouped order. Changing the grouping updates the matches.
- **Columns**: only visible columns that are not column groups are searched, in their visible order. Hiding, showing, moving and pinning columns update the matches and keep the active match.
- **Row pinning**: a pinned record has separate matches in the pinned area and in its row in the unpinned area.
- **Editing**: `findNext` and `findPrev` end the current cell or row edit without committing it. Editing a cell value updates its highlights; when the value no longer contains the text, the active highlight moves to the next match.
- **Adding and deleting records**: the matches are updated.
- **Cell merging**: merged cells are matched once, in the first record of the merged range.

### Localization

None. The search compares values as follows:

- `number` columns are compared by their formatted text (grid `locale` and column `digitsInfo`), and `date` columns by their formatted text (column `format` and `timezone`). A column `formatter` takes precedence. Other columns are compared by `String(value)`.
- Without `caseSensitive`, both the value and the text are lower-cased with `toLowerCase()`.

### Keyboard navigation

None. The search API has no keyboard interaction; the application handles the keys of its search UI.

## API

### Inputs

`IgxColumnComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `searchable` | `boolean` | `true` | Whether the column values are included in the search. |

### Outputs

None.

### Methods

`IgxGridComponent`, `IgxTreeGridComponent` and `IgxHierarchicalGridComponent`:

| Signature | Description |
|---|---|
| `findNext(text: string, caseSensitive?: boolean, exactMatch?: boolean): number` | Highlights all matches and makes the next match active, scrolling to it. Returns the number of matches. An empty `text` clears the search and returns `0`. `caseSensitive` and `exactMatch` default to `false`. |
| `findPrev(text: string, caseSensitive?: boolean, exactMatch?: boolean): number` | Same, making the previous match active. |
| `refreshSearch(updateActiveInfo?: boolean, endEdit?: boolean): number` | Finds the matches of the last search again, without scrolling, and returns their number, or `0` when there is no search. With `updateActiveInfo`, the active match is set from the current active highlight. `endEdit` (default `true`) ends the current edit first. |
| `clearSearch(): void` | Clears the search and removes the highlights from the rendered cells. |

`IgxGridCellComponent`:

| Signature | Description |
|---|---|
| `highlightText(text: string, caseSensitive?: boolean, exactMatch?: boolean): number` | Highlights the text in the cell and returns the number of occurrences. Returns `0` for a column that is not `searchable` or a cell without the default template. |
| `clearHighlight(): void` | Removes the highlights from the cell. |

### Properties

| Name | Type | Description |
|---|---|---|
| `lastSearchInfo` | `ISearchInfo` | Information about the last search. Read-only. A new object is assigned when a match becomes active. |

### Types

| Name | Members | Description |
|---|---|---|
| `ISearchInfo` | `searchText: string`, `caseSensitive: boolean`, `exactMatch: boolean`, `matchCount: number`, `activeMatchIndex: number`, `matchInfoCache: any[]`, `content: string` | The last search: its text and options, the number of matches, the zero-based index of the active match, and one entry per match (record, column field, occurrence index in the value, and whether the row is pinned). |

### Templates and directives

None. Highlights are rendered by the `igxTextHighlight` directive of the default cell template. Cells with a custom template are not highlighted unless the template uses the directive.

### Theming

The highlights are styled with `highlight-theme()`: the background and text colors of the highlights and of the active highlight.

## Accessibility

### ARIA support

None. The highlights are `span` elements without ARIA; the application should announce the number of matches and the active match, for example in a live region.

### RTL support

The highlights follow the text direction of the cells.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Custom cell templates | Cells with a custom template are not highlighted, but their values are still matched and counted. Set `searchable` to `false` on such columns. |
| Remote data | Only the data held by the grid is searched; with remote virtualization or remote paging, records that are not loaded are not found. |
| Cut-off text | A match in text cut off by the cell ellipsis is counted and scrolled to, but its highlight is not visible. |
| Formatting | Only `number` and `date` columns, and columns with a `formatter`, are matched by their formatted text. |
| Hierarchical grid | Each grid is searched on its own. |
| Pivot grid | Search is not supported. |

## References

- [Grid search topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/search)
- [Grid README](../../grid/README.md)
- [Tree grid README](../../tree-grid/src/README.md)
- [Hierarchical grid README](../../hierarchical-grid/src/README.md)
- [Text highlight specification](../../../directives/src/directives/text-highlight/specification.md)
- [Grid specification](../../grid/specification.md)
- [Tree grid specification](../../tree-grid/specification.md)
- [Hierarchical grid specification](../../hierarchical-grid/specification.md)
- [Paging specification](paging.specification.md)
- [Group by specification](grouping/specification.md)
