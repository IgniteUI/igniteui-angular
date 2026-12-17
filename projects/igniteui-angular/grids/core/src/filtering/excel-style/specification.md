# Excel-style filtering specification

- [Excel-style filtering specification](#excel-style-filtering-specification)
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
    - [Properties](#properties)
    - [Grid and column API](#grid-and-column-api)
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
| 1 | 2026-12-04 | Moved from the wiki (Excel-Style-Filtering) and updated to the current implementation (22.4.0) |

## Overview

Excel-style filtering (ESF) is a filter mode of the grids that follows the filtering experience of Microsoft Excel. When the grid has `allowFiltering` set to `true` and `filterMode` set to `'excelStyleFilter'`, every filterable column header shows a filter icon. The icon opens a menu (`igx-grid-excel-style-filtering`, `IgxGridExcelStyleFilteringComponent`) that shows, for one column:

- the column name and, depending on the size, icon buttons for column selection, pinning and hiding;
- sorting (ascending and descending), when the column is sortable;
- moving the column left and right, when the grid has `moving` enabled;
- "Clear column filters";
- a cascade menu with the filter conditions for the data type of the column, which opens a custom filter dialog;
- a search box and a list of the unique values of the column, with check boxes;
- Cancel and Apply buttons.

The menu reads and writes the same filtering state as the other filtering UIs (`grid.filteringExpressionsTree`, see the [per-column filtering specification](../filtering-per-column.specification.md)). Changes in the value list and in the custom filter dialog are not live: they are applied when the user confirms with Apply.

The menu can also be declared inside the grid to replace its default content, or hosted outside of the grid for a given column.

### Objectives

- Give end users a familiar Excel-like way to filter a column by its values or by conditions.
- Give access to the column operations (sorting, moving, pinning, hiding, selection) from the same menu.
- Let developers load the unique values on demand, customize the content of the menu, and host it outside of the grid.

### Acceptance criteria

1. The filter icon is shown in the header of every column with `filterable` set to `true` when `allowFiltering` is `true` and `filterMode` is `'excelStyleFilter'`.
2. The list shows the unique values of the column in the data filtered by the other columns, sorted in ascending order and formatted like the cells.
3. Applying a selection of one or two values creates `equals` conditions (`at` for `time`, `true` / `false` for `boolean`, `empty` for blanks) joined with Or; applying three or more values creates one `in` condition (and an `empty` condition for blanks).
4. Applying with every value selected clears the filter of the column.
5. Searching selects only the matching values; "Add current selection to filter" keeps the values that are already filtered.
6. The custom filter dialog creates conditions joined with And / Or and filters the grid only on Apply.
7. The filter icon changes when the column has a filter or is part of the advanced filter.
8. The menu reflects filters set through the API.

## User stories

### End-user stories

- As an end user, I want to filter a column by selecting some of its unique values, as in Excel.
- As an end user, I want to search among the values of a column and select the matches.
- As an end user, I want to add the search matches to the values that are already filtered.
- As an end user, I want to filter a column by one or more conditions that match its data type.
- As an end user, I want to clear the filter of a column.
- As an end user, I want to sort, move, pin, hide and select the column from the same menu.
- As an end user, I want my changes to be applied only when I confirm them.
- As an end user, I want to use the menu with the keyboard.

### Developer stories

- As a developer, I want to load the unique values of a column on demand, for example from a remote service.
- As a developer, I want to show a custom template while the values load.
- As a developer, I want to provide custom column operations and filter operations in the menu, reusing some or all of the built-in parts.
- As a developer, I want to host the menu outside of the grid.
- As a developer, I want to replace the filter icon in the header.

## Functionality

### End-user experience

**Opening.** Clicking the filter icon in a column header, or pressing `Ctrl` + `Shift` + `L` on an active header, opens the menu next to the icon. The icon has a different style (`igx-excel-filter__icon--filtered`) when the column has a filter in `filteringExpressionsTree` or a condition in `advancedFilteringExpressionsTree`. Once the values load, the search box takes the focus.

**Header and column operations.** The header shows the column header text (or the field). At the small and medium sizes, the header also shows icon buttons for column selection (when the grid `columnSelection` is not `'none'` and the column is `selectable`), pinning (unless `disablePinning`) and hiding (unless `disableHiding`). At the large size, these actions are rendered as rows of the menu instead.

- Sorting (shown when the column is `sortable`): Ascending and Descending toggle buttons. Selecting one sorts the column right away; deselecting the selected one clears the sorting of the column. A grouped column cannot be unsorted from here: the button stays selected. The menu stays open.
- Moving (shown when the grid has `moving` set to `true`): Move left and Move right buttons call `moveColumn()`. Moving the first unpinned column left moves it to the end of the start pinned area, and moving the last unpinned column right moves it into the end pinned area. Move left is disabled for the first visible column and for the first unpinned column when it has `disablePinning`; Move right is disabled for the last visible column. Child columns of a column group move only among their siblings. The menu stays open.
- Pin / Unpin and Hide toggle the column and close the menu. Select toggles the column selection; the menu stays open.

At the small size the sort and move buttons use short labels ("asc", "desc", "left", "right").

**Clear column filters.** Clears the filter of the column (`clearFilter(field)`) and selects all values in the list. It is disabled (`aria-disabled="true"`) when the column has no filter.

**Conditions.** The "Text filter" item (the label depends on the data type: Text, Number, Date, Boolean or Currency filter) shows the number of the column conditions in parentheses when the column is filtered, and opens a sub-menu with the conditions of the column `filters` operand. The current condition is selected; when the column has more than one condition, "Custom filter..." is selected. "Custom filter..." is listed only when the column has a filter that is not an `in` filter. Choosing an item closes the menu and opens the custom filter dialog.

When the column is filtered with one or two values from the list, the item shows `(1)` or `(2)`. When it is filtered with three or more values, it shows `(1)`, because the values form a single `in` condition (`(2)` when "(Blanks)" is also selected).

**Custom filter dialog.** The dialog is centered over the grid body. Its header reads "Custom auto-filter on column: " and the column name. When a condition is chosen, it opens with two rows: the first has the chosen condition (or the existing condition, when the column has one condition with the same name), the second is empty, joined with And. When "Custom filter..." is chosen, it opens with the existing conditions of the column. Each row has a condition select and a value editor: a text or number input, a date picker for `date`, a time picker for `time`, and a date-time editor for `dateTime`. The value editor is disabled for unary conditions. Each row except the last has And / Or buttons for the operator to the next row, and each row has a remove button while there is more than one row. "add filter" adds a row joined with And and scrolls to it. "Clear filter" clears the filter of the column and resets the rows; Cancel closes the dialog without changes; Apply drops the rows without a condition or value (except unary conditions), filters the column and closes the dialog. The grid is not filtered before Apply. Clicking outside of the dialog closes it.

**Value list.** The list starts with "Select All" and, when the column has empty values, "(Blanks)". The values are the unique values of the column in the data filtered by the filters of the other columns. They are sorted in ascending order and labeled with the column `formatter`, or with the grid `locale` and the column `pipeArgs` for number, currency, percent, date, dateTime and time columns. Boolean columns list "True" and "False". When the column is not filtered, every value is selected. When it is filtered only with conditions that the list can show (`equals`, `at`, `true`, `false`, `empty` or `in`, joined with Or), those values are selected; otherwise no value is selected. "Select All" is indeterminate when some values are selected.

**Search.** Typing in the search box shows only the values whose label contains the text (case-insensitive; in number, currency and percent columns, the raw number also matches, and non-numeric characters are removed from the search text). "(Blanks)" is not listed while searching. The matches are selected, "Select All" becomes "Select all search results", and "Add current selection to filter" appears under it. A hidden live region announces "{0} matches.". When nothing matches, "No matches" is shown. The clear icon in the search box clears the text.

**Apply and Cancel.** Apply filters the column with the selected values (see the acceptance criteria) and closes the menu. With "Add current selection to filter" checked, the values that were already filtered stay in the filter. Apply is disabled when nothing is selected. Cancel closes the menu without changes. Clicking outside of the menu or pressing `Escape` also closes it. On close, the focus returns to the header row.

**Loading.** While the values load, the list shows a circular progress bar, or the template marked with `igxExcelStyleLoading`.

### Developer experience

Enable the Excel-style filter mode:

```html
<igx-grid [data]="data" [allowFiltering]="true" [filterMode]="'excelStyleFilter'" [moving]="true">
    <igx-column field="ProductName" [sortable]="true"></igx-column>
    <igx-column field="UnitPrice" dataType="number" [sortable]="true"></igx-column>
    <igx-column field="Discontinued" dataType="boolean" [filterable]="false"></igx-column>
</igx-grid>
```

Load the unique values on demand. The callback receives the column, the filtering expressions tree without the conditions of that column, and a `done` callback for the values:

```typescript
public columnValuesStrategy = (column: ColumnType,
    columnExprTree: IFilteringExpressionsTree,
    done: (uniqueValues: any[]) => void) => {
    this.remoteService.getColumnValues(column.field, columnExprTree).subscribe(values => done(values));
};
```

```html
<igx-grid [data]="data" [allowFiltering]="true" [filterMode]="'excelStyleFilter'"
    [uniqueColumnValuesStrategy]="columnValuesStrategy">
    <ng-template igxExcelStyleLoading>Loading...</ng-template>
</igx-grid>
```

Customize the menu by declaring it inside the grid. The content of `igx-excel-style-column-operations` and `igx-excel-style-filter-operations` replaces the default column operations and filter operations:

```html
<igx-grid [data]="data" [allowFiltering]="true" [filterMode]="'excelStyleFilter'">
    <igx-grid-excel-style-filtering [minHeight]="'380px'" [maxHeight]="'500px'">
        <igx-excel-style-column-operations>
            <igx-excel-style-header [showPinning]="true" [showHiding]="true"></igx-excel-style-header>
            <igx-excel-style-sorting></igx-excel-style-sorting>
        </igx-excel-style-column-operations>
        <igx-excel-style-filter-operations>
            <igx-excel-style-search></igx-excel-style-search>
        </igx-excel-style-filter-operations>
    </igx-grid-excel-style-filtering>
</igx-grid>
```

Host the menu outside of the grid and set its column:

```html
<igx-grid-excel-style-filtering [column]="grid.getColumnByName('ProductName')"></igx-grid-excel-style-filtering>
<igx-grid #grid [data]="data" [allowFiltering]="true" [filterMode]="'excelStyleFilter'"></igx-grid>
```

Replace the filter icon in the headers:

```html
<igx-grid [data]="data" [allowFiltering]="true" [filterMode]="'excelStyleFilter'">
    <ng-template igxExcelStyleHeaderIcon>
        <igx-icon>filter_alt</igx-icon>
    </ng-template>
</igx-grid>
```

### Grid types

- **Grid, tree grid and hierarchical grid** (and row islands) support Excel-style filtering with the same API.
- **Tree grid**: the list shows a tree of values when the grid `filterStrategy` is a `TreeGridFilteringStrategy` created with the field in `hierarchicalFilterFields` (for example `new TreeGridFilteringStrategy(['ID'])`). The values of a record are shown under the values of its parent. The tree has cascading selection and "Select All" and "Add current selection to filter" check boxes above it.
- **Hierarchical grid**: the child grids use the `igx-grid-excel-style-filtering` declared in their row island.
- **Pivot grid**: `allowFiltering` and `filterMode` are not supported. The pivot grid uses the menu internally, with the search list only, to filter its dimensions (see the [pivot grid specification](../../../../pivot-grid/specification.md)).

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_excel_filter_sorting_header` | sort | Sorting section header |
| `igx_grid_excel_filter_sorting_asc` / `_asc_short` | ascending / asc | Ascending button |
| `igx_grid_excel_filter_sorting_desc` / `_desc_short` | descending / desc | Descending button |
| `igx_grid_excel_filter_moving_header` | move | Moving section header |
| `igx_grid_excel_filter_moving_left` / `_left_short` | move left / left | Move left button |
| `igx_grid_excel_filter_moving_right` / `_right_short` | move right / right | Move right button |
| `igx_grid_excel_pin` / `igx_grid_excel_unpin` | Pin column / Unpin column | Pin action |
| `igx_grid_excel_hide` / `igx_grid_excel_show` | Hide column / Show column | Hide action |
| `igx_grid_excel_select` / `igx_grid_excel_deselect` | Select column / Deselect column | Select action |
| `igx_grid_excel_filter_clear` | Clear column filters | Clear item |
| `igx_grid_excel_text_filter`, `igx_grid_excel_number_filter`, `igx_grid_excel_date_filter`, `igx_grid_excel_boolean_filter`, `igx_grid_excel_currency_filter` | Text filter, Number filter, Date filter, Boolean filter, Currency filter | Conditions item |
| `igx_grid_excel_custom_filter` | Custom filter... | Conditions sub-menu |
| `igx_grid_excel_custom_dialog_header` | Custom auto-filter on column: | Custom dialog header |
| `igx_grid_excel_custom_dialog_add` | add filter | Custom dialog |
| `igx_grid_excel_custom_dialog_clear` | Clear filter | Custom dialog |
| `igx_grid_filter_condition_placeholder` | Select filter | Condition select placeholder |
| `igx_grid_filter_row_placeholder`, `igx_grid_filter_row_date_placeholder`, `igx_grid_filter_row_time_placeholder` | Add filter value, Pick up date, Pick up time | Value editor placeholders |
| `igx_grid_filter_operator_and` / `igx_grid_filter_operator_or` | And / Or | Operator buttons |
| `igx_grid_filter_<condition>` (for example `igx_grid_filter_contains`) | Contains, ... | Condition names |
| `igx_grid_filter_true` / `igx_grid_filter_false` | True / False | Boolean values |
| `igx_grid_excel_search_placeholder` | Search | Search box |
| `igx_grid_excel_select_all` | Select All | List |
| `igx_grid_excel_select_all_search_results` | Select all search results | List while searching |
| `igx_grid_excel_add_to_filter` | Add current selection to filter | List while searching |
| `igx_grid_excel_blanks` | (Blanks) | List |
| `igx_grid_excel_no_matches` | No matches | Empty search result |
| `igx_grid_excel_matches_count` | {0} matches. | Live region |
| `igx_grid_excel_cancel` / `igx_grid_excel_apply` | Cancel / Apply | Footer buttons |

Values in the list and in the date and time editors are formatted with the grid `locale`. The date picker starts the week on the column `pipeArgs.weekStart` or on the first day of the week of the locale.

### Keyboard navigation

In the grid header:

| Keys | Description |
|---|---|
| `Ctrl` + `Shift` + `L` | Opens the menu for the active column header, when the column is filterable. |

In the menu:

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves the focus between the menu parts. |
| `Escape` | In the search box with a search text: clears the text. Otherwise closes the menu. |
| `Ctrl` + `Shift` + `L` | Closes the menu. |
| `Enter` (search box) | Applies the filter and closes the menu, also when Apply is disabled. |
| `Enter` (Clear column filters) | Clears the filter of the column. |
| `Enter` (conditions item) | Opens the conditions sub-menu. |
| `ArrowUp` / `ArrowDown`, `Home`, `End`, `Enter` (conditions sub-menu) | Navigate and choose a condition. |
| `Tab` (conditions item) | Closes the conditions sub-menu. |

In the value list (it has a single tab stop):

| Keys | Description |
|---|---|
| `ArrowDown` / `ArrowUp` | Moves to the next / previous value. The focus stays on the last / first value. |
| `Home` / `End` | Moves to the first / last value. |
| `Space` | Selects or deselects the focused value. On "Select All", selects or deselects all values. |

In the custom filter dialog:

| Keys | Description |
|---|---|
| `Alt` + `ArrowDown` | Opens the condition select. |
| `Enter` (And / Or) | Selects the operator. |
| `Tab` (Apply) | Is cancelled, so the focus does not leave the dialog. |

## API

### Inputs

`IgxGridExcelStyleFilteringComponent` (`igx-grid-excel-style-filtering`):

| Name | Type | Default | Description |
|---|---|---|---|
| `column` | `ColumnType` | `undefined` | The column the menu filters. Set it when the menu is hosted outside of the grid. |
| `minHeight` | `string` | `undefined` | The minimum height of the menu, for example `'380px'`. |
| `maxHeight` | `string` | `undefined` | The maximum height of the menu. When neither `minHeight` nor `maxHeight` is set, the menu uses the default heights for its size. |

`IgxExcelStyleHeaderComponent` (`igx-excel-style-header`):

| Name | Type | Default | Description |
|---|---|---|---|
| `showSelecting` | `boolean` | `undefined` | Shows the column selection button. |
| `showPinning` | `boolean` | `undefined` | Shows the pin button. |
| `showHiding` | `boolean` | `undefined` | Shows the hide button. |

### Properties

`IgxGridExcelStyleFilteringComponent`:

| Name | Type | Description |
|---|---|---|
| `column` | `ColumnType` | The current column. |
| `mainDropdown` | `ElementRef<HTMLElement>` | The menu element. |

### Grid and column API

The menu is configured through these members of the grids and the columns:

| Member | Type | Default | Description |
|---|---|---|---|
| `allowFiltering` (grid input) | `boolean` | `false` | Enables the filtering UI. |
| `filterMode` (grid input) | `FilterMode` | `'quickFilter'` | `'excelStyleFilter'` enables the Excel-style filtering. |
| `uniqueColumnValuesStrategy` (grid input) | `(column: ColumnType, filteringExpressionsTree: IFilteringExpressionsTree, done: (values: any[]) => void) => void` | `undefined` | Loads the unique values of a column on demand. The values are sorted with the column `sortStrategy`. |
| `excelStyleHeaderIconTemplate` (grid input) | `TemplateRef<IgxGridHeaderTemplateContext>` | `undefined` | The template of the filter icon in the headers. |
| `filterStrategy` (grid input) | `IFilteringStrategy` | `FilteringStrategy` | Its `getFilterItems()` provides the unique values when `uniqueColumnValuesStrategy` is not set. |
| `moving` (grid input) | `boolean` | `false` | Shows the moving section. |
| `filterable` (column input) | `boolean` | `true` | Shows the filter icon in the header of the column. |
| `sortable` (column input) | `boolean` | `false` | Shows the sorting section. |
| `disablePinning` (column input) | `boolean` | `false` | Hides the pin action. |
| `disableHiding` (column input) | `boolean` | `false` | Hides the hide action. |
| `filters` (column input) | `IgxFilteringOperand` | by `dataType` | The conditions of the conditions sub-menu and the custom dialog. |

The other filtering members are described in the [per-column filtering specification](../filtering-per-column.specification.md).

### Types

| Name | Members | Description |
|---|---|---|
| `IgxFilterItem` | `value: any`, `label?: string`, `children?: IgxFilterItem[]` | An item of the value list, returned by `IFilteringStrategy.getFilterItems()`. |
| `FilterMode` | `'quickFilter'`, `'excelStyleFilter'` | The filter modes of the grid. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-excel-style-column-operations`, `[igxExcelStyleColumnOperations]` (`IgxExcelStyleColumnOperationsTemplateDirective`) | None | Replaces the default column operations (header, sorting, moving, pinning, hiding, selecting). |
| `igx-excel-style-filter-operations`, `[igxExcelStyleFilterOperations]` (`IgxExcelStyleFilterOperationsTemplateDirective`) | None | Replaces the default filter operations (clear filters, conditions, search). |
| `igx-excel-style-header` (`IgxExcelStyleHeaderComponent`) | None | The header with the column name and the selection, pin and hide buttons. |
| `igx-excel-style-sorting` (`IgxExcelStyleSortingComponent`) | None | The sorting section. |
| `igx-excel-style-moving` (`IgxExcelStyleMovingComponent`) | None | The moving section. |
| `igx-excel-style-pinning` (`IgxExcelStylePinningComponent`) | None | The pin / unpin item. |
| `igx-excel-style-hiding` (`IgxExcelStyleHidingComponent`) | None | The hide / show item. |
| `igx-excel-style-selecting` (`IgxExcelStyleSelectingComponent`) | None | The column selection item. |
| `igx-excel-style-clear-filters` (`IgxExcelStyleClearFiltersComponent`) | None | The "Clear column filters" item. |
| `igx-excel-style-conditional-filter` (`IgxExcelStyleConditionalFilterComponent`) | None | The conditions item and sub-menu. |
| `igx-excel-style-search` (`IgxExcelStyleSearchComponent`) | None | The search box, value list and Cancel / Apply buttons. |
| `igxExcelStyleLoading` (`IgxExcelStyleLoadingValuesTemplateDirective`) | None | Declared in the grid; shown in the list while the values load. |
| `igxExcelStyleHeaderIcon` | `IgxGridHeaderTemplateContext` | Declared in the grid; the filter icon in the headers. |

### Theming

The menu and the custom filter dialog are styled with `excel-filtering-theme()`:

```scss
$esf-theme: excel-filtering-theme($background: #fff, $accent-color: #0061a8);

igx-grid-excel-style-filtering,
.igx-excel-filter__secondary {
    @include tokens($esf-theme);
}
```

The filter icon in the header is styled with `grid-theme()`. The menu follows `--ig-size`: the large size shows pin, hide and select as menu rows, the small size uses short labels.

## Accessibility

### ARIA support

- The menu element has `role="menu"`. The pin, hide, clear filters and conditions items have `role="menuitem"` and `tabindex="0"`.
- "Clear column filters" has `aria-disabled="true"` when the column has no filter.
- The conditions item has `aria-haspopup="true"`, `aria-controls` set to the id of the sub-menu list, and `aria-activedescendant` set to the focused condition while the sub-menu is open.
- The select item has `role="button"` and `aria-pressed` set to the selection state of the column.
- The header icon buttons have an `aria-label` with the action ("Select column" / "Deselect column", "Pin column" / "Unpin column", "Hide column" / "Show column").
- The value list has `role="listbox"`, `tabindex="0"`, and `aria-activedescendant` set to the id of the focused value while it is rendered. The values have `role="option"` and ids in the format `<search id>-item-<index>`, where the search id is `igx-excel-style-search-<n>`.
- A container with `aria-live="polite"` and `aria-atomic="true"` announces the number of matches.

### RTL support

The menu has no RTL-specific logic. The conditions sub-menu opens to the left when the right edge of the menu is less than 200px from the right edge of the grid, and to the right otherwise.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Changes are deferred | The value list and the custom dialog change the filter only on Apply. Sorting, moving, pinning, hiding and selection apply right away. |
| Selection of values for condition filters | The list shows the filtered values only for `equals`, `at`, `true`, `false`, `empty` and `in` conditions joined with Or. For other filters no value is selected. |
| Hidden columns | A column hidden from the menu can be shown again only through the API or other UI, such as the column hiding of the toolbar. |
| The menu is not draggable | The menu opens next to the filter icon; the custom dialog opens centered over the grid body. |
| Custom dialog and `Escape` | The custom dialog closes with Cancel, Apply or an outside click. |
| Sorting from the menu | The menu sorts with `ignoreCase: true` and the default sorting strategy, not with the column `sortingIgnoreCase` and `sortStrategy`. |
| Remote values | With `uniqueColumnValuesStrategy`, the values are sorted with the column `sortStrategy` and labeled like the cells; the tree list is not available. |

## References

- [Grid README](../../../../grid/README.md)
- [Excel Style Filtering topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/excel-style-filtering)
- [Per-column filtering specification](../filtering-per-column.specification.md)
- [Filtering row specification](../filtering-row.specification.md)
- [Advanced filtering dialog specification](../advanced-filtering/specification.md)
- [Sorting specification](../../sorting.specification.md)
- [Column moving specification](../../moving/specification.md)
- [Column pinning specification](../../column-actions/column-pinning.specification.md)
- [Column hiding specification](../../column-actions/column-hiding.specification.md)
- [Column selection specification](../../selection/column-selection.specification.md)
- [Overlay service specification](../../../../../core/src/services/overlay/specification.md)
