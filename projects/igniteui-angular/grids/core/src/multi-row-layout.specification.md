# Multi-row layout specification

- [Multi-row layout specification](#multi-row-layout-specification)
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
    - [Column widths](#column-widths)
    - [Feature integration](#feature-integration)
    - [Grid types](#grid-types)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid---Multi-Row-Layout) and updated to the current implementation (22.4.0) |

## Overview

A multi-row layout arranges the cells of one record on several visual rows. The developer groups the columns in column layouts (`igx-column-layout`) and places each column on a CSS grid inside its layout with `rowStart`, `rowEnd`, `colStart` and `colEnd`. The same layout is applied to the header and to every record. Stacking cells reduces the width of the grid, so the grid can avoid horizontal scrolling in narrow views.

### Objectives

- Let the developer define a cell arrangement for a record with row and column spans.
- Apply the arrangement to the headers and the records.
- Keep the grid features working on the individual columns (sorting, filtering, grouping, editing) and on the layouts (pinning, hiding, moving, virtualization).

### Acceptance criteria

1. All columns of a multi-row layout grid are declared inside `igx-column-layout` components; each column is placed with `rowStart`, `colStart` and, optionally, `rowEnd` and `colEnd`.
2. The headers and the cells of every record follow the layout and stay aligned.
3. Horizontal virtualization works on whole layouts; vertical virtualization works on records.
4. Pinning, hiding and moving apply to whole layouts; sorting, filtering, grouping and editing apply to the individual columns.
5. Keyboard navigation moves between the cells according to their position in the layout.

## User stories

### End-user stories

- As an end user, I want to see where a record starts and ends, even when its cells are on several rows.
- As an end user, I want the headers to follow the layout of the cells and show the column features, such as the Excel-style filter icon.
- As an end user, I want to sort, filter and group by an individual column, regardless of the layout.
- As an end user, I want to pin, resize, move and hide a layout.
- As an end user, I want to move between the cells with the arrow keys, `Tab` and `Shift` + `Tab`.

### Developer stories

- As a developer, I want to define the layout of a record with row and column spans.
- As a developer, I want vertical and horizontal virtualization to work with multi-row layouts.
- As a developer, I want to set column widths in pixels or percentages, or leave them out and have the layout fill the grid.

## Functionality

### End-user experience

Each layout is a block that spans the height of the record. Inside it, the cells are placed on a grid of tracks: the number of column tracks is set by the largest `colEnd` in the layout, and the number of row tracks by the largest row end across all layouts. The record is `rowHeight` multiplied by the number of row tracks, and every layout uses the same number of equal row tracks (`1fr` each), so all layouts have the same height; row tracks that no cell of a layout covers stay empty. The header of a layout follows the same grid.

### Developer experience

```html
<igx-grid [data]="data">
    <igx-column-layout>
        <igx-column field="ContactName" [rowStart]="1" [colStart]="1" [colEnd]="3"></igx-column>
        <igx-column field="Phone" [rowStart]="2" [colStart]="1"></igx-column>
        <igx-column field="City" [rowStart]="2" [colStart]="2"></igx-column>
    </igx-column-layout>
    <igx-column-layout>
        <igx-column field="CompanyName" [rowStart]="1" [colStart]="1" [rowEnd]="3" [sortable]="true"></igx-column>
    </igx-column-layout>
</igx-grid>
```

- `rowStart` and `colStart` are 1-based track indexes.
- `rowEnd` and `colEnd` are the track lines where the cell ends (exclusive). The span is `rowEnd - rowStart` and `colEnd - colStart`; without them the cell spans one track.
- Every column of the grid must be inside a column layout. A grid is a multi-row layout grid when it has at least one `igx-column-layout`.
- Define complete layouts (every track covered) for correct rendering; an incomplete layout renders without errors but leaves empty space.
- Split the columns in several layouts: horizontal virtualization renders and scrolls whole layouts.

### Column widths

The width of each column track of a layout is taken from the columns in that layout:

1. For each track, the column that starts on it with the smallest column span is used. A column with a width set by the developer takes precedence over a column without a width, regardless of its span.
2. A column that spans several tracks gives each track its width divided by its span, unless another column with a smaller span defines that track.
3. Columns whose width is not used for any track keep their width ignored.
4. Tracks without a width share the remaining width of the grid equally, with a minimum of `136px`. When the tracks do not fit, the grid shows a horizontal scrollbar.
5. Widths in percentages are relative to the grid width and change when the grid is resized.

When the user resizes a column, the tracks it uses are resized, together with all columns that use the same tracks, and the whole layout grows or shrinks by the same amount. The resize respects the minimum and maximum widths of the columns that define the tracks.

### Feature integration

| Feature | Behavior |
|---|---|
| Virtualization | Horizontal virtualization works on layouts, vertical virtualization on records. |
| Sorting | Works on the individual columns. |
| Filtering | Only the Excel-style filter is available. When `allowFiltering` is `true` at initialization, the grid sets `filterMode` `'excelStyleFilter'`; the filtering row is not shown. |
| Group by | Works on the individual columns. `hideGroupedColumns` is ignored, so grouped columns stay visible. |
| Column pinning | Pinning or unpinning any column pins or unpins its whole layout. The column actions in the toolbar list the layouts. |
| Column hiding | Hiding or showing any column hides or shows its whole layout. The column actions in the toolbar list the layouts. |
| Column moving | Layouts move among layouts; a column moves only inside its own layout. |
| Column resizing | Resizes the tracks the column uses and the whole layout. See [Column widths](#column-widths). |
| Editing | Cell editing and row editing are supported. |
| Selection | Cell selection works on the cells. `getSelectedData()` and copying return the values of all columns in the layout of a selected cell. |
| Paging | Pages hold records, not visual rows. |
| Multi-column headers | Not supported. When a grid has both `igx-column-layout` and `igx-column-group`, the column groups are ignored. |
| Cell merging | Not supported. Setting `merge` on a column logs a warning. See the [cell merging specification](cell-merging.specification.md). |
| State persistence | The layouts and the column positions are saved and restored. See the [state persistence specification](state-persistence.specification.md). |

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. |
| `igx-tree-grid` | Not supported. Column layouts and their columns are excluded from the grid columns. |
| `igx-hierarchical-grid` | Not supported. Column layouts and their columns are excluded from the grid columns. |
| `igx-pivot-grid` | Not supported. |

### Localization

None.

### Keyboard navigation

In a multi-row layout grid, the grid uses a navigation service that follows the layout. The other keys (`Enter`, `F2`, `Escape`, `Space`) work as in the [grid](../../grid/specification.md).

| Keys | Description |
|---|---|
| `ArrowRight` / `ArrowLeft` | Moves to the next or previous cell on the same visual row, across layouts. A cell that spans several rows is reached from any of the rows it covers. Does not wrap to the next or previous record. |
| `ArrowDown` / `ArrowUp` | Moves to the cell below or above, keeping the horizontal position where the navigation started. From the last visual row of a record, moves to the first visual row of the next record (and the other way round). Does not wrap around the grid. |
| `Home` / `End` | Moves to the first or last cell on the same visual row of the record. |
| `Ctrl` + `ArrowLeft` / `Ctrl` + `ArrowRight` | Same as `Home` / `End`. |
| `Ctrl` + `ArrowUp` / `Ctrl` + `ArrowDown` | Moves to the same cell in the first or last record. |
| `Ctrl` + `Home` | Moves to the first cell of the first record. |
| `Ctrl` + `End` | Moves to the last cell of the last layout in the last record. |
| `Tab` / `Shift` + `Tab` | Moves to the next or previous cell, visual row by visual row through all layouts, then to the next or previous record. A cell that spans several rows is visited once, on its first row. |

In the header, `ArrowLeft`, `ArrowRight`, `Home`, `End` and the `Ctrl` combinations move between the headers in the same way, and `ArrowDown` / `ArrowUp` move between the header rows of a layout.

## API

### Inputs

Column inputs (`IgxColumnComponent`):

| Name | Type | Default | Description |
|---|---|---|---|
| `rowStart` | `number` | `undefined` | The row track where the column starts (1-based). |
| `rowEnd` | `number` | `undefined` | The row track line where the column ends. The column spans `rowEnd - rowStart` rows; one row when not set. |
| `colStart` | `number` | `undefined` | The column track where the column starts (1-based). |
| `colEnd` | `number` | `undefined` | The column track line where the column ends. The column spans `colEnd - colStart` tracks; one track when not set. |

Column layout inputs (`IgxColumnLayoutComponent`, which extends `IgxColumnGroupComponent`):

| Name | Type | Default | Description |
|---|---|---|---|
| `hidden` | `boolean` | `false` | Hides the layout and all its columns. The layout is also hidden when any of its columns is declared hidden. |
| `pinned` | `boolean` | `false` | Pins the layout. Inherited from the column group. |

The other column group inputs (for example `header`) are inherited but not rendered in a multi-row layout.

### Outputs

None specific to multi-row layouts. `columnPin`, `columnPinned`, `columnVisibilityChanged`, `columnResized` and `columnMovingEnd` are emitted as in the grid.

### Methods

None specific to multi-row layouts.

### Properties

| Name | Type | Description |
|---|---|---|
| `IgxGridComponent.hasColumnLayouts` | `boolean` | Whether the grid has column layouts. |
| `IgxColumnComponent.columnLayout` | `boolean` | `true` for a column layout. |
| `IgxColumnComponent.columnLayoutChild` | `boolean` | `true` for a column inside a column layout. |
| `IgxColumnLayoutComponent.width` | `number` | The width of the layout in pixels, the sum of its track widths. Setting it has no effect. |
| `IgxColumnLayoutComponent.visibleIndex` | `number` | The index of the layout among the visible layouts; `-1` when hidden. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-column-layout` | None | A column layout (`IgxColumnLayoutComponent`) that holds the columns of one layout block. |

### Theming

Multi-row layouts are styled with `grid-theme()`. The cells of a layout row draw their own borders with the `$row-border-color` of the theme, so the borders stay visible when the row is hovered or selected. The header and the cells follow the component size (`--ig-size`).

## Accessibility

### ARIA support

The cells keep the grid roles: `gridcell` for the cells and `columnheader` for the headers, with `aria-colindex` set from the column index. The layout block adds no role, and there are no `aria-rowspan` or `aria-colspan` attributes for the spans of the cells.

### RTL support

The layout uses CSS grid, so the tracks and the horizontal navigation follow the direction of the document.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| All columns must be in layouts. | Columns outside a layout in a multi-row layout grid are not supported. |
| Multi-column headers are not supported. | Column groups are ignored when the grid has column layouts. |
| Only `igx-grid` supports multi-row layouts. | Tree, hierarchical and pivot grids exclude column layouts. |
| Only the Excel-style filter. | The filtering row is not available. |
| Cell merging is not supported. | A warning is logged and merging stays off. |
| `hideGroupedColumns` is ignored. | Hiding a grouped column would hide its whole layout. |
| Incomplete layouts leave empty space. | Cover all tracks of a layout. |

## References

- [Grid README](../../grid/README.md)
- [Multi-row layout documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/multi-row-layout)
- [Grid specification](../../grid/specification.md)
- [Column specification](columns/specification.md)
- [Multi-column headers specification](headers/multi-column-headers.specification.md)
- [Column pinning specification](column-actions/column-pinning.specification.md)
- [Column hiding specification](column-actions/column-hiding.specification.md)
- [Column moving specification](moving/specification.md)
- [Column resizing specification](resizing/specification.md)
- [Cell merging specification](cell-merging.specification.md)
- [CSS Grid Layout](https://www.w3.org/TR/css-grid-1/)
