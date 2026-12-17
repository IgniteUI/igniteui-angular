# Visual cell merging specification

- [Visual cell merging specification](#visual-cell-merging-specification)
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
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Templates and directives](#templates-and-directives)
    - [Theming](#theming)
    - [CSS classes](#css-classes)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-04 | Moved from the wiki (Visual-Cell-Merging) and updated to the current implementation (22.4.0) |

## Overview

Visual cell merging is the presentation of merged cells: consecutive cells of a column with matching values are drawn as one cell, without borders between the records it spans. It reduces the visual complexity of the grid when values repeat. Which cells merge, and when, is configured by the [cell merging](cell-merging.specification.md) feature; this specification covers how merged cells look and how they react to hover and selection.

### Objectives

- Draw a group of merged cells as one area with no borders between its records.
- Keep merging within one column, so that only values of the same field are grouped.
- Show hover and selection states on the whole merged cell.
- Let the developer style the merged cells with the grid theme and CSS classes.

### Acceptance criteria

1. A merged cell spans the height of all records it covers, including records of different heights.
2. There is no border between the records inside a merged cell; the other cells of those records keep their borders.
3. Hovering any record of a merged cell shows the whole merged cell in the row hover colors.
4. A merged cell is shown in the row selected colors when any of its records is selected.
5. Merging is limited to one column; cells of different columns are never merged together.

## User stories

### End-user stories

- As an end user, I want to easily see where consecutive values in a column match, so that I can tell which records belong together.

### Developer stories

- As a developer, I want visually merged areas by configuring the grid and its columns, so that I can stress what the data has in common.
- As a developer, I want to style the merged cells, so that I can make them more prominent or more subtle.
- As a developer, I want merging to stay within a column, so that only fields of the same context are grouped.

## Functionality

### End-user experience

- A merged cell is one element that spans the records; the value is rendered once, and the cells of the other records are hidden.
- The height of a merged cell is the sum of the heights of its records, so it stays aligned with them when records have different heights (for example with a custom cell template).
- The records inside a merged cell have no border between them in that column. The cells of the other columns keep their bottom borders.
- Hovering a record highlights the whole merged cell with the row hover background and text color.
- Selecting a record shows the whole merged cell with the row selected background and text color, and with the selected hover colors when it is also hovered.
- When the first record of a merged cell is scrolled out of view, the merged cell stays visible until all its records are out of view.

Design: [Figma - cell merging](https://www.figma.com/design/9GkGSI9lpiHpJKJS0xB8FK/IgxGridCell-merging?m=auto&node-id=2034-34764).

### Developer experience

There is no separate API: enable merging with the column `merge` input and the grid `cellMergeMode` input (see the [cell merging specification](cell-merging.specification.md)).

```html
<igx-grid [data]="data" [cellMergeMode]="'always'">
    <igx-column field="Category" [merge]="true"></igx-column>
    <igx-column field="Product"></igx-column>
</igx-grid>
```

Style the merged cells with the grid theme or with the [CSS classes](#css-classes):

```scss
.igx-grid__td--merged {
    font-weight: 600;
}
```

### Localization

None.

### Keyboard navigation

None. See the [cell merging specification](cell-merging.specification.md#keyboard-navigation).

## API

### Inputs

None. See the [cell merging specification](cell-merging.specification.md#inputs).

### Outputs

None.

### Methods

None.

### Properties

None.

### Templates and directives

None. A merged cell shows the column cell template once; the cells of the other records under it are rendered with `visibility: hidden`.

### Theming

Merged cells are styled with `grid-theme()`. They use the row state colors of the theme:

| State | Theme parameters |
|---|---|
| Hovered | `$row-hover-background`, `$row-hover-text-color` |
| Selected | `$row-selected-background`, `$row-selected-text-color` |
| Selected and hovered | `$row-selected-hover-background`, `$row-selected-hover-text-color` |
| Borders | `$row-border-color` for the cell borders of the rows in a grid with merged columns |

The merged cell follows the component size (`--ig-size`) like the other cells.

### CSS classes

| Class | Element | Description |
|---|---|---|
| `igx-grid__td--merged` | Cell | A cell that spans more than one record. |
| `igx-grid__td--merged-hovered` | Cell | A merged cell while any of its records is hovered. |
| `igx-grid__td--merged-selected` | Cell | A merged cell while any of its records is selected. |
| `igx-grid__tr--merged` | Row | A row of a grid with merged columns; the row has no bottom border, and its cells draw the borders. |
| `igx-grid__tr--merged-top` | Row | An absolutely positioned copy of the first record of a merged cell, rendered to keep a merged cell visible when its first record is scrolled out of view. |

## Accessibility

### ARIA support

None beyond the [cell merging](cell-merging.specification.md#aria-support) feature. The hidden cells of the other records are hidden with `visibility: hidden`.

### RTL support

The merged cell layout is vertical and follows the direction of the grid like the other cells.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Merging is vertical only. | Cells of adjacent columns are never merged. |
| The active row is not merged. | The merged cell is split around the active row and the rows with selected cells, so that the user works with a single cell. |
| Not available with multi-row layouts and in the pivot grid. | See the [cell merging specification](cell-merging.specification.md#assumptions-and-limitations). |

## References

- [Grid README](../../grid/README.md)
- [Cell merging documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/cell-merging)
- [Cell merging specification](cell-merging.specification.md)
- [Grid specification](../../grid/specification.md)
