# Cell merging specification

- [Cell merging specification](#cell-merging-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Cell-Merging-Specification) and updated to the current implementation (22.4.0) |

## Overview

Cell merging combines adjacent cells of a column that have the same value into one cell that spans the rows vertically. Merging is enabled per column and applies always or only while the column is sorted. The developer can change the condition with a comparer on the column or a merge strategy on the grid. The look of the merged cells is described in the [visual cell merging specification](visual-cell-merging.specification.md).

### Objectives

- Show repeating values once, in a single cell that spans the records.
- Let the developer enable merging per column, choose when it applies, and change the merge condition.
- Keep the merged cells interactive: the user can activate, select, edit and navigate the records under them.

### Acceptance criteria

1. Cells of a column with `merge` set to `true` are merged when adjacent records have the same value.
2. With `cellMergeMode` `'onSort'` (default) a column is merged only while it is sorted; with `'always'` it is merged regardless of sorting.
3. `mergingComparer` on a column and `mergeStrategy` on the grid change how values are compared and how records are merged.
4. Group rows, summary rows, master-detail rows and child grid rows break a merge sequence.
5. The active row and the rows with selected cells are not merged, so that the user works with a single cell.
6. Merged cells stay rendered while any part of them is in view during virtual scrolling.

## User stories

### End-user stories

- As an end user, I want to see a repeating value as one cell that spans the records.
- As an end user, I want to select, edit and navigate the records under a merged cell.

### Developer stories

- As a developer, I want to enable or disable merging per column.
- As a developer, I want to merge only sorted columns, or always.
- As a developer, I want to set a custom condition by which cells are merged.
- As a developer, I want the tree grid to merge only records on the same level.

## Functionality

### End-user experience

Adjacent records with the same value in a merged column show one cell that spans them; the value is shown once. Hovering any row of a merged cell highlights the whole merged cell, and it is shown as selected when any of its rows is selected.

Clicking a merged cell activates the cell of the record under the pointer. The active row, and every row with a selected cell, is taken out of the merge, so the merged cell is split around it and the active cell is a normal cell. The merge is restored when the activation or selection moves away.

Design: [Figma - cell merging](https://www.figma.com/design/9GkGSI9lpiHpJKJS0xB8FK/IgxGridCell-merging?m=auto&node-id=2034-34764).

### Developer experience

Enable merging on the columns, and set the mode on the grid:

```html
<igx-grid [data]="data" [cellMergeMode]="'always'">
    <igx-column field="Country" [merge]="true"></igx-column>
    <igx-column field="City" [merge]="true"></igx-column>
    <igx-column field="Name"></igx-column>
</igx-grid>
```

Change the comparison for one column with `mergingComparer`. It gets the previous record, the current record and the field, and returns `true` when the two cells merge:

```typescript
public caseInsensitive = (prevRecord: any, record: any, field: string) =>
    prevRecord[field]?.toLowerCase() === record[field]?.toLowerCase();
```

```html
<igx-column field="Name" [merge]="true" [mergingComparer]="caseInsensitive"></igx-column>
```

Change the merging for all columns with `mergeStrategy`. Extend `DefaultMergeStrategy` to override only part of it:

```typescript
export class PerCustomerMergeStrategy extends DefaultMergeStrategy {
    public override comparer(prevRecord: any, record: any, field: string): boolean {
        return prevRecord.CustomerID === record.CustomerID && super.comparer(prevRecord, record, field);
    }
}
```

```html
<igx-grid [data]="data" [mergeStrategy]="mergeStrategy"></igx-grid>
```

The default comparer treats `null` and `undefined` as equal, compares other values with `===`, and compares `date`, `time` and `dateTime` columns by the date part, the time part or both. A column `mergingComparer` takes precedence over the `comparer` of the strategy.

### Feature integration

| Feature | Behavior |
|---|---|
| Virtualization | A merged cell stays rendered while any of its rows is in view, even when its first row is scrolled out. Horizontal virtualization is not affected. |
| Group by | Cells merge only within their group; group rows break the sequence. |
| Summaries | Summary rows break the sequence. |
| Master-detail | An expanded detail row breaks the sequence. |
| Paging | Only the records of the current page are merged. |
| Filtering and sorting | Merging is applied to the filtered and sorted data. In `'onSort'` mode, changing the sorting changes which columns are merged. |
| Column pinning | Pinned columns are merged too. |
| Row pinning | Pinned rows merge only with adjacent pinned rows, and ghost (disabled) rows in the unpinned area only with adjacent ghost rows; ghost rows and data rows never merge. |
| Activation and cell selection | The active row and the rows with selected cells are taken out of the merge. |
| Editing | Because the active row is not merged, editing changes only the value of the active record. |
| Row selection | A merged cell is shown as selected when any of its rows is selected. |
| Column selection | Merged cells of a selected column are shown as selected. `getSelectedColumnsData()` returns the value for every record. |
| Search | `findNext` and `findPrev` count a merged cell as one match and move through it once. Matches are updated when a cell is split. |
| Multi-row layout | Not supported; setting `merge` in a grid with column layouts logs the warning "Merging is not supported with multi-row layouts." and leaves merging off. |

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. |
| `igx-tree-grid` | Supported. The default strategy is `DefaultTreeGridMergeStrategy`, which merges records with the same value on any level. Set `mergeStrategy` to `ByLevelTreeGridMergeStrategy` to merge only records on the same level. |
| `igx-hierarchical-grid` | Supported on every level. Set `cellMergeMode`, `mergeStrategy` and the column `merge` on `igx-row-island` for the child grids. Cells merge only within their own grid, and an expanded child grid breaks the sequence in the parent. |
| `igx-pivot-grid` | Not supported. |

### Localization

None.

### Keyboard navigation

The active row is never merged, so keyboard navigation works as in a grid without merging (see the [grid specification](../../grid/specification.md)). Moving the active cell with the keyboard splits the merged cell around the new active row and merges the previous one again.

## API

### Inputs

Grid inputs (`IgxGridBaseDirective`, available on `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` and `igx-row-island`):

| Name | Type | Default | Description |
|---|---|---|---|
| `cellMergeMode` | `GridCellMergeMode` | `'onSort'` | When the columns with `merge` are merged: `'onSort'` only while the column is sorted, `'always'` always. |
| `mergeStrategy` | `IGridMergeStrategy` | `DefaultMergeStrategy` (`DefaultTreeGridMergeStrategy` in the tree grid) | The strategy that merges the records and compares the values. |

Column inputs (`IgxColumnComponent`):

| Name | Type | Default | Description |
|---|---|---|---|
| `merge` | `boolean` | `false` | Whether the cells of the column are merged. Ignored, with a console warning, in a grid with column layouts. |
| `mergingComparer` | `(prevRecord: any, record: any, field: string) => boolean` | `undefined` | A custom comparison for the column. Returns `true` when the two cells merge. |

### Outputs

None.

### Methods

None.

### Properties

None.

### Types

| Name | Members | Description |
|---|---|---|
| `GridCellMergeMode` | `'onSort'`, `'always'` | The merge modes. Exported from `igniteui-angular/grids/core`. |
| `IGridMergeStrategy` | `merge(data, field, comparer, result, activeRowIndexes, isDate?, isTime?, grid?): any[]`, `comparer(prevRecord, record, field): boolean` | A merge strategy. `merge` adds the merge metadata of one field to `result`, skipping the records at `activeRowIndexes`; `comparer` returns whether two records merge. |
| `IMergeByResult` | `rowSpan: number`, `root?: any`, `childRecords?: any[]` | The merge metadata of one cell: the number of rows it spans, the first record of the merged cell, and the other records. |
| `DefaultMergeStrategy` | `merge(...)`, `comparer(...)`, `static instance()` | The default strategy. |
| `DefaultTreeGridMergeStrategy` | Extends `DefaultMergeStrategy` | Compares the `data` of tree records, on any level. |
| `ByLevelTreeGridMergeStrategy` | Extends `DefaultMergeStrategy` | Compares the `data` of tree records and merges only records on the same level. |

The strategies and `IGridMergeStrategy` are exported from `igniteui-angular/core`.

### Templates and directives

None. Merged cells use the column cell template. The merged cell shows it once; the cells of the other records under it are still rendered, with `visibility: hidden`.

### Theming

See the [visual cell merging specification](visual-cell-merging.specification.md).

## Accessibility

### ARIA support

The grid sets no `aria-rowspan`. The value of a merged cell is rendered in the first row of the merged cell; the cells of the other rows are hidden with `visibility: hidden`, so assistive technologies read the value once. The active row is never merged, so the active cell is a normal grid cell.

### RTL support

Merging is vertical and does not depend on the direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Not supported with multi-row layouts. | A console warning is logged and the column is not merged. |
| Not supported in the pivot grid. | Pivot columns are generated from the configuration. |
| Merging needs adjacent records. | Only adjacent records merge; sort the column (or use `'onSort'`) to group equal values. |
| Changing `mergingComparer` at runtime does not re-merge by itself. | The new comparer is used the next time the grid processes its data (for example after sorting or a data change). Set it before the grid renders. |
| Excel export does not merge the cells. | The exporters do not read the merge metadata. |

## References

- [Grid README](../../grid/README.md)
- [Cell merging documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/cell-merging)
- [Visual cell merging specification](visual-cell-merging.specification.md)
- [Column specification](columns/specification.md)
- [Sorting specification](sorting.specification.md)
- [Multi-row layout specification](multi-row-layout.specification.md)
- [Tree grid specification](../../tree-grid/specification.md)
- [Hierarchical grid specification](../../hierarchical-grid/specification.md)
