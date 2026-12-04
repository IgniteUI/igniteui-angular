# Row pinning specification

- [Row pinning specification](#row-pinning-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Objectives](#objectives)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
    - [Disabled copies of pinned rows](#disabled-copies-of-pinned-rows)
    - [Interaction with other features](#interaction-with-other-features)
    - [Grid types](#grid-types)
    - [Developer experience](#developer-experience)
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
| 1 | 2026-12-04 | Moved from the wiki (Row-Pinning) and updated to the current implementation (22.4.0) |

## Overview

Row pinning keeps one or more rows visible at the top or the bottom of the grid body while the rest of the rows scroll, similar to freezing rows in a spreadsheet. A pinned row is shown in the pinned area and leaves a disabled copy in its original place in the scrollable area. Rows are pinned through the API or with the pinning actions of the action strip.

### Objectives

- Pin rows to the top or the bottom of the grid body through the API and the UI.
- Show pinned rows in a non-scrollable area and keep a disabled copy in the scrollable area.
- Apply filtering, sorting and editing consistently to the pinned rows and their copies.

### Acceptance criteria

1. `pinRow()` and `unpinRow()` pin and unpin a row by its key.
2. The pinned area is shown below the headers with `RowPinningPosition.Top` (default) and above the summaries and the footer with `RowPinningPosition.Bottom`.
3. Pinned rows are shown in the order they were pinned, unless an index is given.
4. A pinned row leaves a disabled copy, marked with a "Pinned" chip, in the scrollable area.
5. `rowPinning` is emitted before a row is pinned or unpinned and can be canceled. `rowPinned` is emitted after the change.
6. `igx-grid-pinning-actions` in an action strip pins and unpins rows and scrolls to the disabled copy of a pinned row.

## User stories

### End-user stories

- As an end user, I want to pin a row to the top or the bottom of the grid, so that it stays visible while I scroll.
- As an end user, I want to unpin a row, so that it returns to the scrollable area.
- As an end user, I want pinned rows to look different from other rows, so that I can tell them apart.
- As an end user, I want to find the original position of a pinned row in the scrollable area.

### Developer stories

- As a developer, I want to pin and unpin rows by their key through the API.
- As a developer, I want to choose whether rows are pinned to the top or the bottom.
- As a developer, I want to control the position of a row in the pinned area.
- As a developer, I want ready-made pinning actions for an action strip.
- As a developer, I want to cancel pinning or unpinning a row.

## Functionality

### End-user experience

The pinned rows are shown in an area that does not scroll vertically. With `RowPinningPosition.Top` the area is below the headers (and the filter row), with `RowPinningPosition.Bottom` it is below the scrollable body and above the summaries and the paginator. The rows in the area scroll horizontally with the rest of the grid. A border separates the pinned area from the scrollable area.

Each new pinned row is added after the other pinned rows, unless an index is passed to `pinRow()` (the row `pin()` method passes the row index) or set in the `rowPinning` event.

With `igx-grid-pinning-actions` in an action strip, hovering a row shows:

- for a row that is not pinned: **Pin**;
- for a row in the pinned area: **Unpin**, and **Jump down** (top pinning) or **Jump up** (bottom pinning), which scrolls to the disabled copy of the row;
- for the disabled copy of a pinned row: **Unpin**.

### Disabled copies of pinned rows

A pinned row stays in its original place in the scrollable area as a disabled copy (a "ghost" row):

- The copy has the `igx-grid__tr--disabled` class and `aria-disabled="true"`.
- The first visible cell of the copy shows a disabled chip with the text "Pinned".
- The cells of the copy cannot be edited; only the pinned row can be edited. Changes to the pinned row are shown in the copy.
- The copy can be selected and its cells take part in cell selection. Row selection is shared by the pinned row and its copy.
- In grids with hierarchy (master-detail, hierarchical grid, tree grid), the copy can be expanded and collapsed.
- The editing actions of the action strip (edit, delete) are not shown for the copy.

### Interaction with other features

- **Filtering**: applies to the pinned rows and to the scrollable rows separately. A pinned row that does not match is not shown in the pinned area. When all pinned rows are filtered out, the pinned area is removed.
- **Sorting**: sorts the pinned rows and the scrollable rows separately, as two collections.
- **Grouping**: the pinned rows are not grouped; their copies stay in their groups. Group summaries are calculated from the scrollable rows.
- **Paging**: applies only to the scrollable rows, which include the copies. The pinned rows are shown on every page in addition to `perPage` rows, and the number of pages does not change.
- **Master-detail**: the details are shown only for the scrollable rows.
- **Editing**: pinning or unpinning a row ends editing and discards the pending changes. Edited, added and deleted rows can be pinned. Updating the primary key of a pinned row keeps it pinned.
- **Adding rows**: a row added from a pinned row is pinned (see [Add row](add-row.specification.md)).
- **Search**: finds matches in the pinned rows and in the scrollable rows.
- **Multi-row layout**: pinned rows use the layout of the columns.

### Grid types

- **Grid**: supports row pinning.
- **Tree grid**: supports row pinning. The disabled copies stay in the tree structure and can be expanded and collapsed.
- **Hierarchical grid**: each grid in the hierarchy pins its own rows. Set `pinning` on `igx-row-island` for the child grids.
- **Pivot grid**: does not support row pinning. `pinRow()` and `unpinRow()` do nothing and return `undefined`.

### Developer experience

```html
<igx-grid #grid [data]="data" primaryKey="ID" [pinning]="pinningConfig">
    <igx-action-strip>
        <igx-grid-pinning-actions></igx-grid-pinning-actions>
    </igx-action-strip>
</igx-grid>
```

```typescript
public pinningConfig: IPinningConfig = { rows: RowPinningPosition.Bottom };

public pinFirst() {
    this.grid.pinRow('ALFKI', 0);
}

public onRowPinning(args: IPinRowEventArgs) {
    if (args.isPinned) {
        args.insertAtIndex = 0;
    }
}
```

The row API has the same operations:

```typescript
const row = this.grid.getRowByKey('ALFKI');
row.pin();
row.pinned = false;
```

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_pinned_row_indicator` | Pinned | Chip in the disabled copy of a pinned row |
| `igx_grid_actions_pin_label` | Pin | **Pin** action of `igx-grid-pinning-actions` |
| `igx_grid_actions_unpin_label` | Unpin | **Unpin** action |
| `igx_grid_actions_jumpDown_label` | Jump down | Action that scrolls to the copy, with top pinning |
| `igx_grid_actions_jumpUp_label` | Jump up | Action that scrolls to the copy, with bottom pinning |

### Keyboard navigation

The pinned rows take part in the grid body navigation in their visual order:

| Keys | Description |
|---|---|
| `ArrowDown`, `ArrowUp` | Move between the pinned area and the scrollable area. Moving from the pinned area to the scrollable area activates its first (top pinning) or last (bottom pinning) row and scrolls to it when needed. |
| `Ctrl` + `ArrowDown`, `Ctrl` + `ArrowUp` | Move to the last or the first row of the grid, which can be in the pinned area. |

There are no key combinations that pin or unpin a row.

## API

### Inputs

On `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` and `igx-row-island`:

| Name | Type | Default | Description |
|---|---|---|---|
| `pinning` | `IPinningConfig` | `{ columns: ColumnPinningPosition.Start }` | Pinning configuration. `rows` sets where rows are pinned; when it is not set, rows are pinned to the top. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `rowPinning` | `IPinRowEventArgs` | Before a row is pinned or unpinned. Cancelable. Set `insertAtIndex` to change the position in the pinned area; an index larger than the number of pinned rows adds the row after them. |
| `rowPinned` | `IPinRowEventArgs` | After a row is pinned or unpinned and the grid is updated. |

### Methods

On the grid:

| Signature | Description |
|---|---|
| `pinRow(rowID: any, index?: number, row?: RowType): boolean` | Pins the row with the specified key (primary key value, or the record when there is no `primaryKey`) at `index` in the pinned area, or after the pinned rows. Returns `true` when the row is pinned, `false` when it is already pinned, and `undefined` when `rowPinning` is canceled. |
| `unpinRow(rowID: any, row?: RowType): boolean` | Unpins the row with the specified key. The row returns to its place in the data. Returns `true` when the row is unpinned, `false` when it is not pinned, and `undefined` when `rowPinning` is canceled. |

On the row (`RowType`):

| Signature | Description |
|---|---|
| `pin(): boolean` | Pins the row. Same as `pinRow(row.key, row.index)`: the row is inserted at its view index in the pinned area, or after the pinned rows when the index is larger than their number. |
| `unpin(): boolean` | Unpins the row. Same as `unpinRow(row.key)`. |

On `igx-grid-pinning-actions`:

| Signature | Description |
|---|---|
| `pin(event?: MouseEvent): void` | Pins the row of the action strip context after the pinned rows. |
| `unpin(event?: MouseEvent): void` | Unpins the row of the action strip context. |
| `scrollToRow(event: MouseEvent): void` | Scrolls to the disabled copy of the pinned row of the action strip context. |

### Properties

On the grid:

| Name | Type | Description |
|---|---|---|
| `pinnedRows` | `IgxRowDirective[]` | Read-only. The rendered rows in the pinned area. |

On the row (`RowType`):

| Name | Type | Description |
|---|---|---|
| `pinned` | `boolean` | Whether the row is pinned. Setting it pins or unpins the row. |
| `disabled` | `boolean` | Read-only. Whether the row is the disabled copy of a pinned row. |

### Types

| Name | Members | Description |
|---|---|---|
| `IPinningConfig` | `columns?: ColumnPinningPosition`, `rows?: RowPinningPosition` | Pinning configuration. |
| `RowPinningPosition` | `Top`, `Bottom` | Where rows are pinned. |
| `IPinRowEventArgs` | `rowKey`, `row`, `insertAtIndex`, `isPinned`, `cancel`; `rowID` (**Deprecated** since 17.1.0; use `rowKey`) | Arguments of `rowPinning` and `rowPinned`. `isPinned` is the new state. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-grid-pinning-actions` | None | Pinning actions for `igx-action-strip`. Set `asMenuItems` to show them in the menu of the action strip. See the [Action strip specification](../../../action-strip/specification.md). |

### Theming

Row pinning is styled with `grid-theme()`: `$pinned-border-width`, `$pinned-border-style` and `$pinned-border-color` style the border of the pinned area. The pinned area has the `igx-grid__tr--pinned` class and the `igx-grid__tr--pinned-top` or `igx-grid__tr--pinned-bottom` class. The chip of the disabled copy is styled with `chip-theme()`.

## Accessibility

### ARIA support

- The disabled copy of a pinned row has `aria-disabled="true"`.
- The pinned rows have `role="row"` and their cells `role="gridcell"`, like the other rows.

### RTL support

The pinned area and the chip of the disabled copy follow the direction of the document.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The order of the pinned rows is the pinning order. | Sorting applies to the pinned rows as a separate collection. |
| Unpinning cannot set the position of the row. | The row returns to its place in the data. |
| Pinned rows are not grouped and have no details. | Their disabled copies are. |
| The pinned area does not scroll vertically. | Many pinned rows reduce the space for the scrollable rows. |
| The pivot grid does not support row pinning. | |

## References

- [Grid README](../../grid/README.md)
- [Row pinning documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/row-pinning)
- [Column pinning specification](column-actions/column-pinning.specification.md)
- [Action strip specification](../../../action-strip/specification.md)
- [Add row specification](add-row.specification.md)
- [Grid editing specification](editing.specification.md)
- [Public row API specification](public-row-api.specification.md)
