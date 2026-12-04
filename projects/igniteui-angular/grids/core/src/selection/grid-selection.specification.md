# Grid selection specification

- [Grid selection specification](#grid-selection-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-Selection---General) and updated to the current implementation (22.4.0) |

## Overview

The grids support three independent kinds of selection: cell selection, row selection and column selection. Each kind has its own input that sets its mode with the `GridSelectionMode` type (`'none'`, `'single'`, `'multiple'`, and for rows also `'multipleCascade'`). The three kinds work at the same time and do not change each other: selecting rows does not change the selected cells, and selecting cells does not change the selected rows or columns.

This specification describes the shared configuration. The behavior of each kind is in its own specification:

- [Cell selection](cell-selection.specification.md) - `cellSelection`, range selection with the mouse and the keyboard.
- [Row selection](row-selection.specification.md) - `rowSelection`, row selectors (checkboxes), `hideRowSelectors`, `selectRowOnClick`.
- [Row selection templating](row-selection-templating.specification.md) - custom row, header and group row selectors.
- [Column selection](column-selection.specification.md) - `columnSelection`, selection through the column headers.

### Objectives

1. Each kind of selection can be turned off.
2. All kinds of selection can be used at the same time.
3. Each kind of selection can be limited to one item or allow many items.

### Acceptance criteria

1. `cellSelection` defaults to `'multiple'`; `rowSelection` and `columnSelection` default to `'none'`.
2. Setting `cellSelection` clears the selected cells and the active cell selection.
3. Setting `rowSelection` after the grid is initialized clears the selected rows.
4. Setting `columnSelection` clears the selected columns.
5. Selecting rows or columns does not change the cell selection, and the reverse.

## User stories

### End-user stories

- As an end user, I want to select cells, rows and columns, so that I can highlight and copy the data I work with.
- As an end user, I want cell, row and column selection to work together, so that selecting one kind does not clear the other.

### Developer stories

- As a developer, I want to turn each kind of selection on or off, so that I allow only the interactions my application needs.
- As a developer, I want to limit each kind of selection to one item or allow many, so that I match my scenario.
- As a developer, I want to hide the row selectors and still select rows by clicking them, so that I keep the layout compact.

## Functionality

### End-user experience

| Mode | Cells (`cellSelection`) | Rows (`rowSelection`) | Columns (`columnSelection`) |
|---|---|---|---|
| `'none'` | Clicking a cell only activates it. | No row selectors; clicking a row does not select it. | Clicking a header does not select the column. |
| `'single'` | One cell is selected at a time. | One row is selected at a time; the header selector is hidden. | One column is selected at a time. |
| `'multiple'` | Ranges with drag, `Shift` and `Ctrl` (default). | Many rows with `Ctrl`, `Shift`, the checkboxes and the header checkbox. | Many columns with `Ctrl` and `Shift`. |
| `'multipleCascade'` | - | Tree grid: selecting a row selects its children. Other grids: same as `'multiple'`. | - |

When `rowSelection` is not `'none'`, the grid shows a row selector (a checkbox) at the start of each data row and in the header, unless `hideRowSelectors` is `true` or the grid has no visible columns. With `selectRowOnClick` (default `true`), clicking anywhere in a row also changes its selection.

### Developer experience

```html
<igx-grid [data]="data" primaryKey="ID"
    cellSelection="single"
    rowSelection="multiple"
    columnSelection="multiple"
    [hideRowSelectors]="false"
    [selectRowOnClick]="true">
    <igx-column field="ID"></igx-column>
    <igx-column field="Name"></igx-column>
</igx-grid>
```

The modes can also be set with the `GridSelectionMode` constant:

```typescript
import { GridSelectionMode } from 'igniteui-angular/grids/core';

this.grid.cellSelection = GridSelectionMode.none;
this.grid.rowSelection = GridSelectionMode.single;
```

The selection state of all three kinds can be saved and restored with `IgxGridStateDirective` (the `cellSelection`, `rowSelection` and `columnSelection` features). See [state persistence](../state-persistence.specification.md).

### Grid types

| Grid | Cell selection | Row selection | Column selection |
|---|---|---|---|
| `igx-grid` | Yes | Yes, including group rows | Yes |
| `igx-tree-grid` | Yes | Yes, plus `'multipleCascade'` | Yes |
| `igx-hierarchical-grid` / `igx-row-island` | Yes, per grid | Yes, per grid; set the modes on each row island for the child grids | Yes, per grid |
| `igx-pivot-grid` | Yes | Through the row dimension headers; no row selectors | See the [pivot grid specification](../../../pivot-grid/specification.md) |

### Localization

None. The selection modes have no user-facing text. The resource strings of each kind of selection are listed in its specification.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Shift` + arrow keys | Extends the cell range from the active cell (`cellSelection="multiple"`). See [cell selection](cell-selection.specification.md#keyboard-navigation). |
| `Space` on a data cell | Toggles the selection of the row (`rowSelection` is not `'none'`). See [row selection](row-selection.specification.md#keyboard-navigation). |
| `Space` on a column header | Toggles the selection of the column (`columnSelection` is not `'none'`). See [column selection](column-selection.specification.md#keyboard-navigation). |

## API

### Inputs

Declared on `IgxGridBaseDirective`, so they are available on `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid`, `igx-row-island` and `igx-pivot-grid`.

| Name | Type | Default | Description |
|---|---|---|---|
| `cellSelection` | `GridSelectionMode` | `'multiple'` | The cell selection mode. Setting it clears the cell selection. |
| `rowSelection` | `GridSelectionMode` | `'none'` | The row selection mode. `'multipleCascade'` cascades only in the tree grid. Setting it after initialization clears the row selection. |
| `columnSelection` | `GridSelectionMode` | `'none'` | The column selection mode. Setting it clears the column selection. |
| `hideRowSelectors` | `boolean` | `false` | Hides the row selectors and the group row selectors. Rows can still be selected by clicking. Ignored by the pivot grid. |
| `selectRowOnClick` | `boolean` | `true` | Whether clicking a row changes its selection. When `false`, rows are selected only through the row selectors, the keyboard and the API. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `selected` | `IGridCellEventArgs` | A cell was selected through the UI. See [cell selection](cell-selection.specification.md#outputs). |
| `rangeSelected` | `GridSelectionRange` | A range of cells was selected through the UI. See [cell selection](cell-selection.specification.md#outputs). |
| `rowSelectionChanging` | `IRowSelectionEventArgs` | Cancelable. The row selection is about to change through the UI. See [row selection](row-selection.specification.md#outputs). |
| `columnSelectionChanging` | `IColumnSelectionEventArgs` | Cancelable. The column selection is about to change through the UI. See [column selection](column-selection.specification.md#outputs). |

### Methods

None at this level. The methods of each kind of selection are in its specification.

### Properties

None at this level. See the specification of each kind of selection.

### Types

| Name | Members | Description |
|---|---|---|
| `GridSelectionMode` | `'none'`, `'single'`, `'multiple'`, `'multipleCascade'` | Constant object and string union type. `'multipleCascade'` applies to `rowSelection` in the tree grid. |

### Templates and directives

None at this level. See [row selection templating](row-selection-templating.specification.md).

### Theming

Selection is styled with `grid-theme()`. Each kind has its own parameters, for example `$cell-selected-background`, `$row-selected-background` and `$header-selected-background`; they are listed in the specification of each kind.

## Accessibility

### ARIA support

| Element | Attribute | Value |
|---|---|---|
| Data cell | `aria-selected` | `true` when the cell, its column or its row is selected. |
| Data row | `aria-selected` | `true` when the row is selected. |
| Column header | `aria-selected` | `true` when the column (or, for a column group, all of its visible selectable children) is selected. |

### RTL support

No selection-specific RTL behavior. Cell ranges use visible column indexes.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The API ignores the modes | The selection methods (`selectRange`, `selectRows`, `selectColumns`, and others) and the `selected` setters select items in every mode, including `'none'`, and do not limit the count in `'single'` mode. |
| `'multipleCascade'` outside the tree grid | In the grid and the hierarchical grid it behaves like `'multiple'`. |
| Hierarchical grid | Each grid in the hierarchy has its own selection state. |

## References

- [Grid README](../../../grid/README.md)
- [Tree grid README](../../../tree-grid/src/README.md)
- [Hierarchical grid README](../../../hierarchical-grid/src/README.md)
- [Grid selection documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/selection)
- [Cell selection specification](cell-selection.specification.md)
- [Row selection specification](row-selection.specification.md)
- [Row selection templating specification](row-selection-templating.specification.md)
- [Column selection specification](column-selection.specification.md)
- [Clipboard specification](../clipboard.specification.md)
- [State persistence specification](../state-persistence.specification.md)
- [Grid specification](../../../grid/specification.md)
- [Tree grid specification](../../../tree-grid/specification.md)
- [Hierarchical grid specification](../../../hierarchical-grid/specification.md)
- [Pivot grid specification](../../../pivot-grid/specification.md)
