# Filtering row specification

- [Filtering row specification](#filtering-row-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Objectives](#objectives)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
    - [Conditions](#conditions)
    - [Developer experience](#developer-experience)
    - [Grid types](#grid-types)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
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
| 1 | 2026-12-04 | Moved from the wiki (Filtering-Row) and updated to the current implementation (22.4.0) |

## Overview

The filtering row is the default filtering UI of the grids (`filterMode` `'quickFilter'`). When `allowFiltering` is `true`, the header shows a filter cell under every column. The filter cell shows the filter conditions of the column as chips, or a "Filter" chip when the column is not filtered. Clicking a filter cell opens the filtering row for that column on top of the filter cells. The row has a condition selector, a value editor, the chips of the column conditions with And / Or operators between them, and Reset and Close buttons.

The filtering row reads and changes the column filters in `grid.filteringExpressionsTree` (see the [per-column filtering specification](filtering-per-column.specification.md)) and reflects filters set through the API. Filtering is applied while the user types: there is no confirmation step.

The filter cell and the filtering row (`igx-grid-filtering-cell`, `igx-grid-filtering-row`) are internal components; they are configured through the grid and column API.

### Objectives

- Let end users filter one or more columns quickly, with a default condition for the data type of each column.
- Let end users combine several conditions in one column with And / Or.
- Show the applied conditions of every column in the header.

### Acceptance criteria

1. With `allowFiltering` set to `true` and `filterMode` set to `'quickFilter'`, every visible leaf column has a filter cell. The cell of a column with `filterable` set to `false` is empty.
2. The filter cell shows a "Filter" chip when the column has no filter, one chip per condition joined by And / Or when it has a simple filter, and a single "Complex Filter" chip when its filter cannot be shown as a flat list.
3. Typing a value filters the grid after 350 ms, without closing the row.
4. The default condition of a column is the first condition of its `filters` operand (`contains` for string, `equals` for number and date, `at` for time).
5. Typing a value adds a chip for the condition; committing it starts a new condition, which is joined with And when it gets a value.
6. Removing a chip removes its condition from the filter.
7. Reset clears the filter of the column; Close closes the row and removes the conditions without a value.
8. Filters set through the API are shown in the filter cells and in the row.

## User stories

### End-user stories

- As an end user, I want to filter a column by typing a value, with a default condition.
- As an end user, I want to choose another condition for the type of data in the column.
- As an end user, I want the filter to be applied while I type.
- As an end user, I want to add several conditions to a column and choose And or Or between them.
- As an end user, I want to edit or remove a condition.
- As an end user, I want to clear the filter of a column quickly.
- As an end user, I want to see which columns are filtered and with which conditions.
- As an end user, I want to move to another column without closing the row.
- As an end user, I want to use the row with the keyboard.

### Developer stories

- As a developer, I want to enable filtering for the grid and disable it for some columns.
- As a developer, I want a default condition per data type.
- As a developer, I want to set filters through the API and have the UI reflect them.
- As a developer, I want to provide custom conditions for a column.
- As a developer, I want to replace the content of the filter cell of a column with my own template.

## Functionality

### End-user experience

**Filter cells (idle state).** Under every column header there is a filter cell:

- No filter: a "Filter" chip with a filter icon.
- Simple filter: one chip per condition, with the condition icon and the value (the condition name for unary conditions, and the formatted date for dates), and a remove button. The And / Or operator is shown between the chips. When the chips do not fit in the cell, the chips that do not fit are hidden and a filter icon with a badge shows their number.
- Complex filter (more than one And group under an Or, which needs parentheses, for example `(A and B) or (C and D)`): a single "Complex Filter" chip. Removing it clears the filter of the column. Clicking it does not open the row.
- Column with a `filterCellTemplate`: the template.

Clicking the "Filter" chip, the badge or a condition chip opens the filtering row for the column and scrolls the column into view. Clicking a condition chip selects it for editing. Removing a chip from the cell removes its condition and filters the grid. `Ctrl` + `Shift` + `L` on an active header also opens the row.

**Filtering row (edit state).** The row covers the filter cells of the grid. It has:

- a condition selector (the prefix of the editor) with the icon of the current condition, which opens a drop-down of the conditions of the column;
- a value editor: a text or number input, a date picker for `date`, a time picker for `time`, and a date-time input for `dateTime`; for `percent` columns, the formatted percent is shown as a hint;
- confirm and clear icons in the editor, shown when the editor has a value;
- the chips of the column conditions, with an And / Or drop-down button between them, and scroll buttons when they do not fit;
- Reset and Close buttons. When the row is narrower than 432px, they are icon buttons.

When the row opens, the editor takes the focus and the condition is the default condition of the column. Typing a value adds a new condition (a selected chip) and filters the grid after 350 ms. Changing the condition re-filters the grid when there is a value. Choosing a unary condition (for example Empty, Null, True) adds the condition and filters right away; the editor is read-only and shows the condition name as its placeholder. Clearing the value of the only condition clears the filter of the column.

Confirming (`Enter` in the editor, the confirm icon, or moving the focus out of the editor) deselects the chip, removes the conditions without a value, and starts a new condition with the default condition. The next condition is joined to the previous one with And. The And / Or drop-down between two chips changes the operator and re-filters the grid. Clicking a chip, or pressing `Enter` on it, selects it and loads its condition and value into the editor; changes apply to that condition. Removing a chip removes its condition; removing the last chip clears the filter of the column.

Reset clears the filter of the column and is disabled when the column has no filter. Close removes the conditions without a value, closes the row and moves the focus to the header row. The applied conditions stay.

Clicking another column header while the row is open moves the row to that column, unless the column is not filterable or has a complex filter. When the clicked column has a `filterCellTemplate`, the row closes. Hiding the column of the row closes the row. Setting `filterMode` closes the row.

**Boolean columns.** The editor shows "All" as its placeholder. Clicking it, or pressing `Enter` or `Space` in it, opens the conditions drop-down: all boolean conditions are unary.

### Conditions

The conditions come from the column `filters` operand, which is set from the column `dataType` when not set by the developer. The first condition is the default.

| Data type | Conditions (default first) |
|---|---|
| `string` | Contains, Does Not Contain, Starts With, Ends With, Equals, Does Not Equal, Empty, Not Empty, Null, Not Null |
| `number`, `currency`, `percent` | Equals, Does Not Equal, Greater Than, Less Than, Greater Than Or Equal To, Less Than Or Equal To, Empty, Not Empty, Null, Not Null |
| `boolean` | All, True, False, Empty, Not Empty, Null, Not Null |
| `date`, `dateTime` | Equals, Does Not Equal, Before, After, Today, Yesterday, This Month, Last Month, Next Month, This Year, Last Year, Next Year, Empty, Not Empty, Null, Not Null |
| `time` | At, Not At, Before, After, At or Before, At or After, Empty, Not Empty, Null, Not Null |

Columns with `dataType` `image` are not filterable.

### Developer experience

```html
<igx-grid [data]="data" [allowFiltering]="true">
    <igx-column field="ProductName"></igx-column>
    <igx-column field="UnitPrice" dataType="number"></igx-column>
    <igx-column field="OrderDate" dataType="date"></igx-column>
    <igx-column field="ID" [filterable]="false"></igx-column>
</igx-grid>
```

Replace the content of the filter cell of a column:

```html
<igx-column field="ProductName">
    <ng-template igxFilterCellTemplate let-column="column">
        <input (input)="onInput($event, column)" />
    </ng-template>
</igx-column>
```

```typescript
public onInput(event: Event, column: ColumnType) {
    const input = event.composedPath()[0];
    const value = input instanceof HTMLInputElement ? input.value : '';
    if (value) {
        this.grid.filter(column.field, value, IgxStringFilteringOperand.instance().condition('contains'));
    } else {
        this.grid.clearFilter(column.field);
    }
}
```

### Grid types

- **Grid, tree grid and hierarchical grid** (and row islands): supported with the same API. In the tree grid, the filtered data follows the tree grid filtering strategy (see the [per-column filtering specification](filtering-per-column.specification.md)).
- **Pivot grid**: not supported; `allowFiltering` is always `false`.

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_filter` | Filter | The chip of a column without a filter |
| `igx_grid_complex_filter` | Complex Filter | The chip of a column with a complex filter |
| `igx_grid_filter_row_placeholder` | Add filter value | Editor placeholder |
| `igx_grid_filter_row_boolean_placeholder` | All | Editor placeholder for boolean columns |
| `igx_grid_filter_row_date_placeholder` | Pick up date | Editor placeholder for date columns |
| `igx_grid_filter_row_reset` | Reset | Reset button |
| `igx_grid_filter_row_close` | Close | Close button |
| `igx_grid_filter_operator_and` / `igx_grid_filter_operator_or` | And / Or | Operators between chips |
| `igx_grid_filter_<condition>` (for example `igx_grid_filter_contains`) | Contains, ... | Condition names and unary chip labels |

Number inputs are of type `number`. Dates in the chips and the editors are formatted with the grid `locale` and the column `pipeArgs` (or the column `formatter`). The date picker starts the week on the column `pipeArgs.weekStart`.

### Keyboard navigation

In the grid header:

| Keys | Description |
|---|---|
| `Ctrl` + `Shift` + `L` | Opens the filtering row for the active column, when the column is filterable. |

In the filtering row:

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves the focus between the condition selector, the editor, its icons, the chips, the scroll buttons, Reset (when enabled) and Close. |
| `Enter` / `Space` / `Alt` + `ArrowDown` (condition selector) | Opens the conditions drop-down. |
| `ArrowUp` / `ArrowDown`, `Enter`, `Escape` (conditions drop-down) | Navigate the conditions, choose one, close the drop-down. |
| `Tab` (condition selector) | Closes the conditions drop-down. |
| `Alt` + `ArrowDown` (editor) | Moves the focus to the condition selector and opens the conditions drop-down. In a date or time picker with a non-unary condition, it opens the picker instead. |
| `Enter` (editor) | Commits the value and starts a new condition. Ignored while an IME composition is in progress. |
| `Enter` / `Space` (confirm icon) | Commits the value. |
| `Enter` / `Space` (clear icon) | Clears the value. |
| `Enter` (chip) | Selects or deselects the chip for editing. |
| `Escape` / `Ctrl` + `Shift` + `L` | Closes the filtering row. |

## API

The filter cell and the filtering row have no public API of their own. They are configured with these grid and column members:

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `allowFiltering` (grid) | `boolean` | `false` | Shows the filter cells. |
| `filterMode` (grid) | `FilterMode` | `'quickFilter'` | `'quickFilter'` shows the filter cells and the filtering row. |
| `filterable` (column) | `boolean` | `true` | Whether the column can be filtered from the UI. |
| `filters` (column) | `IgxFilteringOperand` | by `dataType` | The conditions shown for the column. |
| `filteringIgnoreCase` (column) | `boolean` | `true` | The `ignoreCase` of the conditions created by the row. |
| `filterCellTemplate` (column) | `TemplateRef<IgxColumnTemplateContext>` | `undefined` | Replaces the content of the filter cell of the column. |

The other filtering members are described in the [per-column filtering specification](filtering-per-column.specification.md).

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxFilterCellTemplate` (`IgxFilterCellTemplateDirective`) | `IgxColumnTemplateContext` (`$implicit` and `column`: the column) | Declared in a column; replaces the content of its filter cell. |

### Theming

The filter cells and the filtering row are styled with `grid-theme()`, for example `$filtering-row-background`, `$filtering-row-text-color`, `$filtering-header-background` and `$filtering-header-text-color`. The chips, buttons and editors in the row follow the grid size, but the large size is shown as medium.

## Accessibility

### ARIA support

- The filter cells have `role="gridcell"`.
- The chips in the filter cells have `tabindex="-1"` and are not tab stops; they are used with the mouse. From the keyboard, `Ctrl` + `Shift` + `L` on the active header opens the filtering row.
- In narrow rows, the Reset and Close icon buttons have no accessible name.
- The conditions and operators drop-downs use the ARIA of `igx-drop-down` (see the [drop-down specification](../../../../drop-down/specification.md)).
- The Reset and Close buttons have text labels at normal width.

### RTL support

The row has no RTL-specific logic.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Complex filters | A column filter with more than one And group under an Or cannot be shown or edited in the row. Its cell shows a "Complex Filter" chip, which can only be removed. |
| Live filtering | The grid is filtered 350 ms after the user stops typing. |
| Conditions without a value | A condition that needs a value and has none is not applied, and is removed on commit and on close. |
| Narrow rows | When the row is narrower than 432px, Reset and Close are icon buttons without text. |
| One row at a time | The row edits one column at a time. |

## References

- [Grid README](../../../grid/README.md)
- [Filtering topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/filtering)
- [Per-column filtering specification](filtering-per-column.specification.md)
- [Excel-style filtering specification](excel-style/specification.md)
- [Advanced filtering dialog specification](advanced-filtering/specification.md)
- [Chip specification](../../../../chips/specification.md)
