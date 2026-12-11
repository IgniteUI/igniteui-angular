# Conditional styling specification

- [Conditional styling specification](#conditional-styling-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Conditional-Grid-Row-Cell-Styling) and updated to the current implementation (22.4.0) |

## Overview

The grids let the developer add CSS classes and inline styles to data rows, cells and headers, either always or based on a condition: the row, the cell value, the row index or the column. Classes and styles are declared as object literals whose values are either static values or callbacks.

### Objectives

- Style the common cases (highlight a value, color a row) with little code.
- Use the same object-literal model for classes and styles on rows, cells and headers.

### Acceptance criteria

1. `rowClasses` and `rowStyles` on the grid add classes and inline styles to the data rows.
2. `cellClasses` and `cellStyles` on a column add classes and inline styles to the cells of that column.
3. `headerStyles` and `headerGroupStyles` on a column add inline styles to the header and the header group; `headerClasses` and `headerGroupClasses` add static classes.
4. A class is added when its value is `true` or its callback returns a truthy value. A style property gets the static value or the value returned by its callback.
5. The classes and styles are evaluated again when the row data or the grid data operations change, and stay correct after horizontal and vertical scrolling.

## User stories

### End-user stories

- As an end user, I want rows and cells that meet a condition to look different, so that I can spot them quickly.

### Developer stories

- As a developer, I want to add a CSS class to the cells of a column when a callback returns `true` for the cell.
- As a developer, I want to set inline styles on the cells of a column, with static values or values computed by a callback.
- As a developer, I want to add a CSS class to a data row when a callback returns `true` for the row.
- As a developer, I want to set inline styles on the data rows, with static values or values computed by a callback.
- As a developer, I want to style a column header based on the column state, for example when it is pinned.

## Functionality

### End-user experience

Rows and cells show the classes and styles the developer defined. The grid keeps its own state classes (selected, edited, even and odd rows, and so on); the custom classes are added next to them, and custom inline styles override the theme where they set the same property.

### Developer experience

Cell classes and styles are set on the column. The callback gets the row data, the column field, the cell value and the row index:

```typescript
public upFont = (rowData: any, columnKey: string, cellValue: any, rowIndex: number) => cellValue > 95;
public downFont = (rowData: any, columnKey: string, cellValue: any, rowIndex: number) => cellValue <= 95;

public priceClasses = {
    upFont: this.upFont,
    downFont: this.downFont,
    bordered: true
};

public priceStyles: GridStyleCSSProperty = {
    background: (rowData: any, columnKey: string, cellValue: any) => cellValue > 95 ? 'gold' : 'inherit',
    'font-weight': 'bold'
};
```

```html
<igx-grid [data]="data" [rowClasses]="rowClasses" [rowStyles]="rowStyles">
    <igx-column field="Price" dataType="number" [cellClasses]="priceClasses" [cellStyles]="priceStyles"></igx-column>
    <igx-column field="Name" [headerStyles]="headerStyles"></igx-column>
</igx-grid>
```

Row classes and styles are set on the grid. The callback gets the row (`RowType`):

```typescript
public rowClasses = {
    activeRow: (row: RowType) => row.index === 0,
    discontinued: (row: RowType) => row.data.Discontinued
};

public rowStyles: GridStyleCSSProperty = {
    background: (row: RowType) => row.data.Discontinued ? '#f5f5f5' : 'inherit',
    'border-left': (row: RowType) => row.selected ? '4px solid royalblue' : 'none'
};
```

Header styles get the column:

```typescript
public headerStyles: GridStyleCSSProperty = {
    color: (column: ColumnType) => column.pinned ? 'red' : 'inherit'
};
```

The class and style objects are evaluated again when the cell value, the row index or the grid data changes (data, sorting, filtering, editing, paging and similar). Changes inside the same object are not detected. To apply a condition that depends on external state, assign a new object to the input.

The class names are added to the element and styled from global styles, or from component styles that reach the grid elements (for example with `::ng-deep`), because the rows and cells are rendered by the grid components.

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported on data rows and pinned rows. |
| `igx-tree-grid` | Supported. The row callbacks get a row whose `data` is the record, not the tree record. |
| `igx-hierarchical-grid` | Supported on the root grid. Set the inputs on `igx-row-island` and its columns to style the child grids. |
| `igx-pivot-grid` | `rowClasses`, `rowStyles` and `cellStyles` are supported. Cell classes come from the `styles` property of the `IPivotValue` in the pivot configuration instead of `cellClasses`; its callbacks get the pivot record, the pivot column data, the value of the column field in the pivot record and the row index. |

### Localization

None.

### Keyboard navigation

None.

## API

### Inputs

Grid inputs (`IgxGridBaseDirective`, available on all grids and on `igx-row-island`):

| Name | Type | Default | Description |
|---|---|---|---|
| `rowClasses` | `any` | `undefined` | Classes of the data rows: an object whose keys are class names and whose values are booleans or `(row: RowType) => boolean` callbacks. |
| `rowStyles` | `GridStyleCSSProperty \| null` | `null` | Inline styles of the data rows: an object whose keys are CSS properties and whose values are static values or `(row: RowType) => any` callbacks. |

Column inputs (`IgxColumnComponent`):

| Name | Type | Default | Description |
|---|---|---|---|
| `cellClasses` | `any` | `undefined` | Classes of the column cells: an object whose keys are class names and whose values are booleans or `(rowData, columnKey, cellValue, rowIndex) => boolean` callbacks. |
| `cellStyles` | `GridStyleCSSProperty \| null` | `null` | Inline styles of the column cells: an object whose values are static values or `(rowData, columnKey, cellValue, rowIndex) => any` callbacks. |
| `headerClasses` | `string` | `''` | Classes of the column header. |
| `headerStyles` | `GridStyleCSSProperty \| null` | `null` | Inline styles of the column header: static values or `(column: ColumnType) => any` callbacks. |
| `headerGroupClasses` | `string` | `''` | Classes of the header group that wraps the column header. |
| `headerGroupStyles` | `GridStyleCSSProperty \| null` | `null` | Inline styles of the header group: static values or `(column: ColumnType) => any` callbacks. |

### Outputs

None.

### Methods

None.

### Properties

None.

### Types

| Name | Members | Description |
|---|---|---|
| `GridStyleCSSProperty` | `[prop: string]: any` | A map of CSS property names to static values or callbacks. Exported from `igniteui-angular/core`. |

### Templates and directives

None.

### Theming

The custom classes and styles are added on top of the grid theme (`grid-theme()`). The grid state classes, such as `igx-grid__tr--selected`, `igx-grid__tr--edited`, `igx-grid__tr--odd` and `igx-grid__tr--even`, stay on the row.

## Accessibility

### ARIA support

None. Conditional styling does not change ARIA attributes. Do not use color as the only way to convey information.

### RTL support

None beyond the styles the developer sets. Prefer logical CSS properties (for example `border-inline-start`) so that the styles follow the direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Only data rows are styled by `rowClasses` and `rowStyles`. | Group rows, summary rows, master-detail rows and the filtering row are not styled. |
| Callbacks run often. | They run for every rendered row or cell whenever the classes and styles are evaluated again, so keep them fast. |
| Changes to external state are not detected. | Assign a new object to the input to re-evaluate the callbacks. |
| `cellClasses` does not apply to the pivot grid. | Use `IPivotValue.styles`. |
| Header classes are static. | `headerClasses` and `headerGroupClasses` are strings; use `headerStyles` and `headerGroupStyles` for conditions. |

## References

- [Grid README](../../grid/README.md)
- [Conditional cell styling documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/conditional-cell-styling)
- [Row styling documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/row-styling)
- [Column specification](columns/specification.md)
- [Grid specification](../../grid/specification.md)
- [Pivot grid specification](../../pivot-grid/specification.md)
