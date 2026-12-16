# Column specification

- [Column specification](#column-specification)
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
    - [Data types](#data-types)
    - [Column templates](#column-templates)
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
| 1 | 2026-12-04 | Moved from the wiki (igxGrid-Column-Data-Types-and-Templates-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-column` (`IgxColumnComponent`) declares a column of a grid: the data field it shows, its header, its data type, its size and position, the grid features it takes part in, and the templates for its cells, header, editor, filter cell and summaries. The data type sets the default display format, alignment, editor, filtering conditions and summaries of the column, so that numbers, strings, dates, times, booleans, currencies, percentages and images are shown and edited in a way that fits them.

### Objectives

- Provide default handling for the `string`, `number`, `boolean`, `date`, `dateTime`, `time`, `currency`, `percent` and `image` data types.
- Format numbers, dates and currencies by the grid `locale` and the column `pipeArgs`.
- Provide a default editor per data type, and let the developer change its input format.
- Let the developer replace the cell, header, editor, error, filter cell and summary content with templates.
- Let the developer enable or disable the grid features per column.

### Acceptance criteria

1. Each data type has a default display format, alignment, editor, set of filtering conditions and summary operand.
2. Sorting, filtering, grouping and editing work with every data type except `image`, which has filtering turned off.
3. `pipeArgs` and the grid `locale` change the display format of number, currency, percent and date columns in cells, summaries and filtering UI.
4. `editorOptions.dateTimeFormat` sets the input format of the date and time editors in cells and in the filtering UI.
5. A `formatter` or a cell template takes precedence over the data type display.
6. Column templates can be declared with directives inside `igx-column` or set as `TemplateRef` inputs.

## User stories

### End-user stories

- As an end user, I want numbers, currencies and percentages aligned to the end of the cell and formatted for my locale.
- As an end user, I want dates and times formatted for my locale, and edited with a date picker, a time picker or a date-time input.
- As an end user, I want boolean values shown as icons and edited with a checkbox.
- As an end user, I want the currency symbol and a percent preview while I edit a currency or percent value.
- As an end user, I want to see images when the data holds image URLs.

### Developer stories

- As a developer, I want to set the data type of a column and get a matching display, editor, filters and summaries.
- As a developer, I want to set the number of fraction digits, the date format, the time zone, the currency code and the first day of the week for a column.
- As a developer, I want to set the input format of the date and time editors without replacing the editor.
- As a developer, I want to format the values with my own function or template.
- As a developer, I want to replace the cell, header, editor, validation error, filter cell and summary content with templates.
- As a developer, I want to pin, hide, move, resize and autosize a column through the API.

## Functionality

### End-user experience

The cells show the formatted value; double-click, `Enter` or `F2` on an editable cell opens the default editor of the data type (see [editing](../editing.specification.md)). Long strings are cut off with an ellipsis. Number, currency and percent cells are aligned to the end; boolean and image cells are centered.

### Developer experience

```html
<igx-grid [data]="data" [locale]="'fr-FR'" [rowEditable]="true" primaryKey="ID">
    <igx-column field="ID" header="ID" dataType="number"></igx-column>
    <igx-column field="Name" [sortable]="true" [filterable]="true"></igx-column>
    <igx-column field="Price" dataType="currency" [pipeArgs]="currencyArgs"></igx-column>
    <igx-column field="Discount" dataType="percent" [pipeArgs]="{ digitsInfo: '1.0-2' }"></igx-column>
    <igx-column field="OrderDate" dataType="date" [pipeArgs]="dateArgs" [editorOptions]="editorOptions"></igx-column>
    <igx-column field="InStock" dataType="boolean"></igx-column>
    <igx-column field="Photo" dataType="image"></igx-column>
</igx-grid>
```

```typescript
public currencyArgs: IColumnPipeArgs = { currencyCode: 'EUR', display: 'symbol-narrow', digitsInfo: '1.2-2' };
public dateArgs: IColumnPipeArgs = { format: 'longDate', timezone: 'UTC', weekStart: WEEKDAYS.MONDAY };
public editorOptions: IColumnEditorOptions = { dateTimeFormat: 'dd/MM/yyyy' };
```

A `formatter` changes the displayed value without changing the data. It is also used in the Excel-style filter list and, when `clipboardOptions.copyFormatters` is set, when copying:

```typescript
public toUpper = (value: string) => value?.toUpperCase();
```

```html
<igx-column field="Name" [formatter]="toUpper"></igx-column>
```

`pipeArgs` is merged into the current pipe arguments of the column, so properties that are not passed keep their values.

When `autoGenerate` is set on the grid, the data type of each generated column is taken from the first record: `number`, `boolean`, `date` (for `Date` values), `image` (for strings that end with `.gif`, `.jpg`, `.jpeg`, `.tif`, `.tiff`, `.png`, `.webp` or `.bmp`) or `string`.

### Data types

| Data type | Display | Default editor | Filtering operand | Summary operand |
|---|---|---|---|---|
| `string` (default) | The value, cut off with an ellipsis. | Text input. | `IgxStringFilteringOperand` | `IgxSummaryOperand` (count) |
| `number` | `DecimalPipe` with `pipeArgs.digitsInfo` (default `'1.0-3'`) and the grid `locale`; aligned to the end. | Number input; the step is `1 / 10^minFractionDigits` of `digitsInfo`. | `IgxNumberFilteringOperand` | `IgxNumberSummaryOperand` |
| `boolean` | The `confirm` icon for `true` and the `close` icon for `false`, centered. With a `formatter`, the formatted text. | Checkbox. | `IgxBooleanFilteringOperand` | `IgxSummaryOperand` (count) |
| `date` | `DatePipe` with `pipeArgs.format` (default `'mediumDate'`), `pipeArgs.timezone` and the grid `locale`. | `igx-date-picker` in drop-down mode, with the grid `locale` and `pipeArgs.weekStart`. | `IgxDateFilteringOperand` (compares the date part) | `IgxDateSummaryOperand` |
| `dateTime` | `DatePipe` with `pipeArgs.format` (default `'medium'`). | Text input with `igxDateTimeEditor`. | `IgxDateTimeFilteringOperand` (compares date and time) | `IgxDateSummaryOperand` |
| `time` | `DatePipe` with `pipeArgs.format` (default `'mediumTime'`). | `igx-time-picker` in drop-down mode. | `IgxTimeFilteringOperand` (compares the time part) | `IgxTimeSummaryOperand` |
| `currency` | `CurrencyPipe` with `pipeArgs.currencyCode` (default: the currency of the grid `locale`), `pipeArgs.display` and `pipeArgs.digitsInfo`; aligned to the end. | Number input with the currency symbol before or after it, depending on the `locale`. | `IgxNumberFilteringOperand` | `IgxNumberSummaryOperand` |
| `percent` | `PercentPipe` with `pipeArgs.digitsInfo`; aligned to the end. | Number input with a preview of the formatted percent after it. The underlying value is edited. | `IgxNumberFilteringOperand` | `IgxNumberSummaryOperand` |
| `image` | An `img` element with the value as `src` and the file name (without extension) as `alt`, centered. The `formatter` is not applied. | Text input. | None; `filterable` is set to `false`. | `IgxSummaryOperand` (count) |

The date and time editors use, as their input format, `editorOptions.dateTimeFormat`; when it is not set, `pipeArgs.format` if it has only numeric date and time parts; otherwise the default format of the grid `locale`. The filtering row, the Excel-style filter and the advanced filtering dialog use `editorOptions` for their date and time inputs too. The display format of the cell (`pipeArgs.format`) is also used by the editors while they are not focused.

The summaries and the Excel-style filter list format their values with the same `pipeArgs` and `locale`. Custom `summaries` and `filters` replace the defaults.

### Column templates

Templates are declared with a directive inside the column, or passed as a `TemplateRef` to the matching input:

```html
<igx-column field="Name" [editable]="true">
    <ng-template igxHeader let-column>
        <span class="title">{{ column.field | uppercase }}</span>
    </ng-template>
    <ng-template igxCell let-value let-cell="cell">
        <a [href]="'/products/' + cell.row.key">{{ value }}</a>
    </ng-template>
    <ng-template igxCellEditor let-cell="cell" let-fc="formControl">
        <input [formControl]="fc!" />
    </ng-template>
    <ng-template igxCellValidationError let-cell="cell" let-defaultErr="defaultErrorTemplate">
        <ng-container *ngTemplateOutlet="defaultErr"></ng-container>
    </ng-template>
    <ng-template igxSummary let-summaryResults>
        {{ summaryResults[0].label }}: {{ summaryResults[0].summaryResult }}
    </ng-template>
</igx-column>
```

- A cell template takes precedence over the data type display and the `formatter`.
- The editor template is used while the cell or row is in edit mode. Bind the editor to `formControl` from the context to keep validation working.
- The header template replaces the header content; the sorting and filtering icons are still rendered by the header.
- The cell context exposes `additionalTemplateContext`, set on the column, to pass extra data to the cell template.

### Grid types

`igx-column` is used by `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` and `igx-row-island` (for the child grids). In `igx-pivot-grid` the columns are generated from the pivot configuration; their data type and format come from the pivot values. `igx-column-group` and `igx-column-layout` extend the column for [multi-column headers](../headers/multi-column-headers.specification.md) and [multi-row layouts](../multi-row-layout.specification.md).

### Localization

The column has no resource strings of its own; the default validation error template uses the `igx_grid_*_validation_error` strings (see the [validation specification](../validation.specification.md)). Number, currency, percent, date and time values are formatted with the grid `locale` (default: the application `LOCALE_ID`). The currency symbol, its position in the editor and the default currency code depend on the `locale`. The date picker and the time picker use the grid `locale`.

### Keyboard navigation

The column has no keyboard handling of its own. The cell navigation and the keys that start and end editing are described in the [grid specification](../../../grid/specification.md) and the [editing specification](../editing.specification.md). In the default editors:

| Keys | Description |
|---|---|
| `ArrowUp` / `ArrowDown` | In number, currency and percent editors, increment or decrement the value by the step. In date, time and date-time editors, increment or decrement the date or time part at the caret. |
| `Space` | In the boolean editor, toggles the checkbox. |
| `Alt` + `ArrowDown` / `Alt` + `ArrowUp` | In the date and time pickers, opens or closes the drop-down. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `field` | `string` | `undefined` | The data field of the column. Supports nested paths such as `'address.city'`. |
| `header` | `string` | `''` | The header text; the `field` is shown when it is empty. |
| `title` | `string` | `''` | The `title` attribute of the default header content; the `header`, then the `field`, is used when it is empty. |
| `dataType` | `GridColumnDataType` | `'string'` | The data type of the values. |
| `width` | `string` | `undefined` | The width in pixels or percent, or `'auto'` / `'fit-content'` to size by content. When not set, the grid `columnWidth` or an even share of the grid width is used. Two-way bindable. |
| `minWidth` | `string` | `''` | The minimum width. Values that do not parse as a number are ignored. When not set, `80px`, `64px` or `56px` for the large, medium and small sizes. |
| `maxWidth` | `string` | `undefined` | The maximum width. |
| `hidden` | `boolean` | `false` | Whether the column is hidden. Two-way bindable. |
| `pinned` | `boolean` | `false` | Whether the column is pinned. Two-way bindable. |
| `pinningPosition` | `ColumnPinningPosition` | The `pinning.columns` of the grid | The side the column is pinned to (`Start` or `End`). |
| `sortable` | `boolean` | `false` | Whether the column can be sorted. |
| `filterable` | `boolean` | `true` (`false` for `image`) | Whether the column can be filtered. |
| `groupable` | `boolean` | `false` | Whether the grid can be grouped by the column (`igx-grid` only). |
| `editable` | `boolean` | The grid `rowEditable` | Whether the cells can be edited. Always `false` for the primary key column when row editing or transactions are enabled. |
| `resizable` | `boolean` | `false` | Whether the user can resize the column. |
| `selectable` | `boolean` | `true` | Whether the column can be selected. |
| `searchable` | `boolean` | `true` | Whether the grid search includes the column. |
| `hasSummary` | `boolean` | `false` | Whether the column shows summaries. |
| `summaries` | `any` | The operand of the data type | The summary operand class. |
| `disabledSummaries` | `string[]` | `[]` | The keys of the summaries to hide, such as `'min'` or `'count'`. |
| `summaryFormatter` | `(summary: IgxSummaryResult, summaryOperand: IgxSummaryOperand) => any` | `undefined` | Formats the summary values. |
| `formatter` | `(value: any, rowData?: any) => any` | `undefined` | Formats the displayed value. `rowData` can be `undefined`, for example in the Excel-style filter list. |
| `filters` | `IgxFilteringOperand` | The operand of the data type | The filtering conditions of the column. |
| `filteringIgnoreCase` | `boolean` | `true` | Whether filtering ignores case. |
| `sortStrategy` | `ISortingStrategy` | `DefaultSortingStrategy` | The sorting strategy of the column. |
| `sortingIgnoreCase` | `boolean` | `true` | Whether sorting ignores case. |
| `groupingComparer` | `(a: any, b: any, currRec?: any, groupRec?: any) => number` | `undefined` | Compares values for grouping; consecutive values for which it returns `0` form a group. |
| `merge` | `boolean` | `false` | Whether the cells of the column are merged. See the [cell merging specification](../cell-merging.specification.md). |
| `mergingComparer` | `(prevRecord: any, record: any, field: string) => boolean` | `undefined` | Compares values for cell merging. |
| `disableHiding` | `boolean` | `false` | Excludes the column from the hiding UI. |
| `disablePinning` | `boolean` | `false` | Excludes the column from the pinning UI. |
| `autosizeHeader` | `boolean` | `true` | Whether the header is measured when the column is autosized. |
| `pipeArgs` | `IColumnPipeArgs` | `{ digitsInfo: '1.0-3' }` and a `format` by data type | The arguments of the display pipes. Merged into the current value. |
| `editorOptions` | `IColumnEditorOptions` | `{}` | Options of the default editors. |
| `additionalTemplateContext` | `any` | `undefined` | Extra data passed to the cell template context. |
| `headerClasses` | `string` | `''` | Classes of the header. See the [conditional styling specification](../conditional-styling.specification.md). |
| `headerStyles` | `GridStyleCSSProperty \| null` | `null` | Styles of the header. |
| `headerGroupClasses` | `string` | `''` | Classes of the header group. |
| `headerGroupStyles` | `GridStyleCSSProperty \| null` | `null` | Styles of the header group. |
| `cellClasses` | `any` | `undefined` | Conditional classes of the cells. |
| `cellStyles` | `GridStyleCSSProperty \| null` | `null` | Conditional styles of the cells. |
| `visibleWhenCollapsed` | `boolean` | `undefined` | Whether the column is shown when its collapsible parent group is collapsed. See the [collapsible column groups specification](../headers/collapsible-column-groups.specification.md). |
| `rowStart`, `rowEnd`, `colStart`, `colEnd` | `number` | `undefined` | The position of the column in a multi-row layout. See the [multi-row layout specification](../multi-row-layout.specification.md). |
| `cellTemplate` | `TemplateRef<IgxCellTemplateContext>` | `undefined` | The cell template (`bodyTemplate` property). |
| `headerTemplate` | `TemplateRef<IgxColumnTemplateContext>` | `undefined` | The header template. |
| `cellEditorTemplate` | `TemplateRef<IgxCellTemplateContext>` | `undefined` | The editor template (`inlineEditorTemplate` property). |
| `errorTemplate` | `TemplateRef<IgxCellTemplateContext>` | `undefined` | The validation error template. |
| `filterCellTemplate` | `TemplateRef<IgxColumnTemplateContext>` | `undefined` | The filter cell template of the filtering row. |
| `summaryTemplate` | `TemplateRef<IgxSummaryTemplateContext>` | `undefined` | The summary template. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `hiddenChange` | `EventEmitter<boolean>` | Emitted when the column is hidden or shown. |
| `pinnedChange` | `EventEmitter<boolean>` | Emitted when the column is pinned or unpinned. |
| `widthChange` | `EventEmitter<string>` | Emitted when the width is set. |
| `expandedChange` | `EventEmitter<boolean>` | Emitted when a column group is expanded or collapsed. |

### Methods

| Signature | Description |
|---|---|
| `pin(index?: number, pinningPosition?: ColumnPinningPosition): boolean` | Pins the column at `index` of the pinned area on the given side. Pins the top-level group of a child column. Returns `false` when the column is already pinned or the index is out of range, and `undefined` when `columnPin` is canceled. |
| `unpin(index?: number): boolean` | Unpins the column and places it at `index` of the unpinned area. Returns `false` when the column is not pinned or the index is out of range, and `undefined` when `columnPin` is canceled. |
| `move(index: number): void` | Moves the column to the visible `index`. Does nothing when the index is invalid, the column would move to another group, or the target is pinned and `disablePinning` is set. |
| `autosize(byHeaderOnly = false): void` | Sets the width to fit the widest visible cell and (when `autosizeHeader` is set) the header, or the header only, within `minWidth` and `maxWidth`. Does nothing on a column group. |

### Properties

| Name | Type | Description |
|---|---|---|
| `grid` | `GridType` | The grid of the column. |
| `index` | `number` | The index of the column in the grid columns. |
| `visibleIndex` | `number` | The index among the visible columns; `-1` when hidden. |
| `selected` | `boolean` | Whether the column is selected. Settable when `selectable` is `true`. |
| `level` | `number` | The nesting level in a column group; `0` for top-level columns. |
| `parent` | `ColumnType \| null` | The parent column group. |
| `topLevelParent` | `ColumnType \| undefined` | The top-level column group. |
| `childColumns` | `ColumnType[]` | The child columns of a group or layout; empty for a column. |
| `children` | `QueryList<IgxColumnComponent>` | **Deprecated** since 18.1.0; use `childColumns`. |
| `columnGroup` | `boolean` | Whether the column is a column group. |
| `columnLayout` | `boolean` | Whether the column is a column layout. |
| `columnLayoutChild` | `boolean` | Whether the column is inside a column layout. |
| `filteringExpressionsTree` | `FilteringExpressionsTree` | The filtering expressions of the column. |
| `bodyTemplate`, `inlineEditorTemplate` | `TemplateRef<IgxCellTemplateContext>` | The cell and editor templates (the `cellTemplate` and `cellEditorTemplate` inputs). |

### Types

| Name | Members | Description |
|---|---|---|
| `GridColumnDataType` | `'string'`, `'number'`, `'boolean'`, `'date'`, `'dateTime'`, `'time'`, `'currency'`, `'percent'`, `'image'` | The data types. Exported from `igniteui-angular/core`. |
| `IColumnPipeArgs` | `format?: string`, `timezone?: string`, `digitsInfo?: string`, `currencyCode?: string`, `display?: string`, `weekStart?: WEEKDAYS \| number` | The arguments of the display pipes and the first day of the week of the date pickers. |
| `IColumnEditorOptions` | `dateTimeFormat?: string` | The input format of the date and time editors. |
| `IgxCellTemplateContext` | `$implicit: any`, `cell: CellType`, `additionalTemplateContext: any`, `formControl?: FormControl`, `defaultErrorTemplate?: TemplateRef<any>` | The context of the cell, editor and error templates. `formControl` is set in edit mode; `defaultErrorTemplate` when the cell is invalid. |
| `IgxColumnTemplateContext` | `$implicit: ColumnType`, `column: ColumnType` | The context of the header, filter cell and collapsible indicator templates. |
| `IgxSummaryTemplateContext` | `$implicit: IgxSummaryResult[]` | The context of the summary template. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-column` | None | The column component (`IgxColumnComponent`). |
| `igxCell` | `IgxCellTemplateContext` | Cell template (`IgxCellTemplateDirective`). |
| `igxHeader` | `IgxColumnTemplateContext` | Header template (`IgxCellHeaderTemplateDirective`). |
| `igxCellEditor` | `IgxCellTemplateContext` | Editor template (`IgxCellEditorTemplateDirective`). |
| `igxCellValidationError` | `IgxCellTemplateContext` | Validation error template (`IgxCellValidationErrorDirective`). |
| `igxFilterCellTemplate` | `IgxColumnTemplateContext` | Filter cell template of the filtering row (`IgxFilterCellTemplateDirective`). |
| `igxSummary` | `IgxSummaryTemplateContext` | Summary template (`IgxSummaryTemplateDirective`). |
| `igxCollapsibleIndicator` | `IgxColumnTemplateContext` | Expand and collapse indicator of a collapsible column group (`IgxCollapsibleIndicatorTemplateDirective`). |
| `igx-column[required]`, `[min]`, `[max]`, `[email]`, `[minlength]`, `[maxlength]`, `[pattern]` | None | Column validators. `IGX_GRID_VALIDATION_DIRECTIVES` holds them. See the [validation specification](../validation.specification.md). |

### Theming

Columns are styled with `grid-theme()`. Number, currency and percent cells get `igx-grid__td--number` (aligned to the end), boolean cells `igx-grid__td--bool` (centered icon, success and error icon colors), and image cells `igx-grid__td--image` (centered). Cells, headers and editors follow the component size (`--ig-size`).

## Accessibility

### ARIA support

- Cells have `role="gridcell"`, `aria-rowindex`, `aria-colindex`, `aria-selected`, and `aria-readonly` when the column is not editable.
- An invalid cell has `aria-invalid="true"`, and its editor input has `aria-describedby` pointing to the error message.
- Headers have `role="columnheader"`.
- Image cells have an `alt` text made from the file name.
- The default editors are native inputs, a checkbox, a date picker and a time picker, with their own ARIA support.

### RTL support

The cells and headers use logical properties, so the end alignment of numbers and the position of the editor prefix and suffix follow the direction. The number, date and currency formats follow the grid `locale`.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| `image` is detected only for auto-generated columns. | Declared columns need `dataType="image"`. |
| `image` columns are not filterable by default. | Set `filterable` and `filters` to enable filtering. |
| A boolean cell shows text only with a `formatter`. | Without one it shows an icon. |
| `pipeArgs` merges into the existing value. | To clear a property, set it explicitly. |
| `formatter` does not change the data. | Sorting, filtering and editing use the raw value. |

## References

- [Grid README](../../../grid/README.md)
- [Column types documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/column-types)
- [Grid specification](../../../grid/specification.md)
- [Editing specification](../editing.specification.md)
- [Validation specification](../validation.specification.md)
- [Summaries specification](../summaries/specification.md)
- [Sorting specification](../sorting.specification.md)
- [Filtering per column specification](../filtering/filtering-per-column.specification.md)
- [Conditional styling specification](../conditional-styling.specification.md)
- [Multi-column headers specification](../headers/multi-column-headers.specification.md)
- [Multi-row layout specification](../multi-row-layout.specification.md)
- [Column pinning specification](../column-actions/column-pinning.specification.md)
- [Column moving specification](../moving/specification.md)
- [Column resizing specification](../resizing/specification.md)
