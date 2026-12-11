# Summaries specification

- [Summaries specification](#summaries-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Summaries-Specification) and updated to the current implementation (22.4.0) |

## Overview

Summaries show aggregated values, such as count, minimum, maximum, sum and average, for the data of a column. They are switched on per column. The grid renders:

- a root summary row (`igx-grid-summary-row`), fixed at the bottom of the grid body, above the horizontal scrollbar and the footer, that summarizes all records of the grid;
- child-level summary rows inside the body, one per group (grid with grouping) or per parent record (tree grid), that summarize the records of that group or the children of that parent.

Each summary cell (`igx-grid-summary-cell`) lists one label and one value per summary result, one result per line.

### Objectives

- Give the end user quick access to aggregated information for a column.
- Provide default summaries that depend on the column data type.
- Let developers replace or extend the summaries with their own summary operands, hide some of the results, and format or template the display.
- Keep the summaries in step with filtering, editing, grouping, paging and the other grid features.

### Acceptance criteria

1. A column shows summaries only when its `hasSummary` is `true`; the root summary row is rendered only when at least one visible column has summaries.
2. The default summaries depend on `dataType`: `count`, `min`, `max`, `sum` and `average` for `number`, `currency` and `percent`; `count`, `earliest` and `latest` for `date`, `dateTime` and `time`; `count` for `string`, `boolean` and the other types.
3. Summaries are calculated over the filtered data, not over the current page.
4. The summary keys in `disabledSummaries` are not displayed.
5. Child-level summaries follow `summaryPosition`, `summaryCalculationMode` and `showSummaryOnCollapse`.
6. Editing, adding and deleting records updates the summaries.
7. Summary results are formatted with the column data type, `pipeArgs` and grid `locale`, unless `defaultFormatting` is `false` or a `summaryFormatter` is set.
8. Summary labels for the default results are localizable.

## User stories

### End-user stories

- As an end user, I want to see summaries that fit the data type of each column.
- As an end user, I want the summaries to reflect all records that match the current filter, even when paging is applied.
- As an end user, I want the summaries to move, resize, hide and pin together with their column.
- As an end user, I want the summaries to update when I edit, add or delete records.
- As an end user, I want each group or parent record to show the summaries of its own records, and to see where one group of summaries ends and the next begins.
- As an end user, I want the summary values to be formatted in the grid locale.

### Developer stories

- As a developer, I want to switch summaries on per column in markup or at run time.
- As a developer, I want default summaries per data type, so that I do not have to write them.
- As a developer, I want to provide custom summary operands, including ones that use other columns of the record.
- As a developer, I want to hide some summary results of a column without writing a custom operand.
- As a developer, I want to place child-level summaries at the top or the bottom of their group and choose which levels are summarized.
- As a developer, I want to format the summary results or replace the summary cell content with a template.

## Functionality

### End-user experience

- The root summary row is fixed at the bottom of the grid body and does not scroll vertically; it scrolls horizontally with the columns. Child-level summary rows scroll with the data rows.
- In a summary cell each result takes one line with a label at the start and the value next to it. The label has a `title` with the result `label`, and the value has a `title` with the formatted value.
- The height of the summary rows is the largest number of displayed results among the summarized columns times the height of one result line (36px, 30px and 24px for the large, medium and small grid size). `summaryRowHeight` overrides this height.
- Columns without summaries render an empty summary cell. Column groups never have summaries.
- The summary cells start after the area of the row features (group indentation, row selectors, row drag indicators), aligned with the data cells.
- Clicking a summary cell makes it the active cell. Summary cells cannot be selected or edited.

### Developer experience

Switch summaries on per column:

```html
<igx-grid [data]="products" [autoGenerate]="false">
    <igx-column field="ProductName" [hasSummary]="true"></igx-column>
    <igx-column field="UnitsInStock" dataType="number" [hasSummary]="true"
        [disabledSummaries]="['min', 'max']"></igx-column>
    <igx-column field="OrderDate" dataType="date" [hasSummary]="true"></igx-column>
</igx-grid>
```

Switch summaries on or off at run time:

```typescript
this.grid.enableSummaries('UnitsInStock');
this.grid.enableSummaries([{ fieldName: 'ProductName' }, { fieldName: 'OrderDate', customSummary: MyDateSummary }]);
this.grid.disableSummaries(['ProductName', 'OrderDate']);
```

Provide a custom summary operand. `operate` receives the column values (`data`), the full records (`allData`), the column field and, for group summaries, the group record:

```typescript
import { IGroupByRecord, IgxNumberSummaryOperand, IgxSummaryResult } from 'igniteui-angular/core';

class StockSummary extends IgxNumberSummaryOperand {
    public override operate(data: any[] = [], allData: any[] = [], fieldName?: string,
        groupRecord?: IGroupByRecord): IgxSummaryResult[] {
        const result = super.operate(data, allData, fieldName, groupRecord);
        result.push({
            key: 'discontinued',
            label: 'Discontinued',
            defaultFormatting: false,
            summaryResult: allData.filter(record => record.Discontinued).length
        });
        return result;
    }
}
```

```html
<igx-column field="UnitsInStock" dataType="number" [hasSummary]="true" [summaries]="stockSummary"></igx-column>
```

where `stockSummary = StockSummary` is the class, not an instance.

Format the results or template the cell:

```html
<igx-column field="OrderDate" dataType="date" [hasSummary]="true" [summaryFormatter]="formatDateSummary">
    <ng-template igxSummary let-summaryResults>
        @for (result of summaryResults; track result.key) {
            <span>{{ result.label }}: {{ result.summaryResult }}</span>
        }
    </ng-template>
</igx-column>
```

Configure the child-level summaries:

```html
<igx-grid [data]="employees" summaryPosition="top" summaryCalculationMode="childLevelsOnly"
    [showSummaryOnCollapse]="true" [summaryRowHeight]="120">
</igx-grid>
```

### Grid types

| Grid type | Support |
|---|---|
| Grid (`igx-grid`) | Root summaries, and group summaries when the grid is grouped. |
| Tree grid (`igx-tree-grid`) | Root summaries over the root records, and child summaries for each parent record over its direct children. |
| Hierarchical grid (`igx-hierarchical-grid`, `igx-row-island`) | Root summaries only, for each grid on its own. Set the inputs on `igx-row-island` for the child grids. With `summaryCalculationMode="childLevelsOnly"` no summaries are rendered. |
| Pivot grid (`igx-pivot-grid`) | Not supported. `summaryPosition`, `summaryCalculationMode` and `showSummaryOnCollapse` are hidden and ignored; the pivot grid aggregates through its value configuration. |

### Integration with other features

- **Filtering**: the summaries are calculated over the filtered data. When no record matches, the summaries are calculated over an empty set.
- **Sorting**: does not change the summary values.
- **Paging**: the root summaries are calculated over all filtered records, not only the current page. Group and child summaries are calculated over all records of the group, also when the group spans several pages. Summary rows do not count toward the page size.
- **Grouping**: see [Group by](../grouping/specification.md). With `summaryPosition="bottom"` the summary row of a group comes after the last record of the group, and the summary rows of nested groups that end on the same record follow each other from the innermost group outwards. With `summaryPosition="top"` it comes right after the group row. Removing a grouping removes its group summaries.
- **Collapsing**: the summary row of a collapsed group or parent record is hidden, unless `showSummaryOnCollapse` is `true`; then it is rendered right after the collapsed row.
- **Editing**: committing a cell edit, a row edit, an add or a delete recalculates the affected summaries. While a row is in edit mode the summaries are not updated; they are updated when the row edit is committed and stay unchanged when it is cancelled.
- **Batch editing**: pending transactions are included; deleted records are excluded from the summaries before the transaction is committed. Undo and redo update the summaries.
- **Column hiding, moving, pinning and resizing**: the summary cell follows its column. Hiding the only summarized column removes the root summary row.
- **Exporting**: the Excel, CSV and PDF exporters export the summaries when `exportSummaries` is `true` (the default). See the exporter specifications.

### Localization

The labels of the default results come from the grid resource strings, looked up by `igx_grid_summary_<key>`. A custom result whose key has no resource string shows its own `label`.

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_summary_count` | Count | Label of the `count` result |
| `igx_grid_summary_min` | Min | Label of the `min` result |
| `igx_grid_summary_max` | Max | Label of the `max` result |
| `igx_grid_summary_sum` | Sum | Label of the `sum` result |
| `igx_grid_summary_average` | Avg | Label of the `average` result |
| `igx_grid_summary_earliest` | Earliest | Label of the `earliest` result |
| `igx_grid_summary_latest` | Latest | Label of the `latest` result |

The results are formatted with the grid `locale` and the column `pipeArgs`:

- `count` is always formatted as a number.
- When `defaultFormatting` is `true`, `number` results use `digitsInfo`; `date`, `dateTime` and `time` results use `format` and `timezone`; `currency` results use the currency code, `display` and `digitsInfo`; `percent` results use `digitsInfo`.
- When `defaultFormatting` is `false` the raw value is shown.
- `summaryFormatter`, when set, replaces all of the above.
- `undefined`, `null` and empty results are shown as an empty value.

### Keyboard navigation

The root summary row is a tab stop of the grid.

| Keys | Description |
|---|---|
| `Tab` | Moves focus to the root summary row and activates the first visible summary cell, or the last active column. |
| `ArrowLeft` / `ArrowRight` | Activates the previous or next summary cell in the row. |
| `Home` / `End` | Activates the first or last summary cell in the row. |
| `Ctrl` + `ArrowLeft` / `Ctrl` + `ArrowRight` | Activates the first or last summary cell in the row. |
| `ArrowUp` / `ArrowDown` | In the root summary row, not handled; the active cell stays. In a child-level summary row, moves to the row above or below, as for data rows. |

Child-level summary rows are part of the grid body and otherwise follow the body keyboard navigation of the grid. The grid `gridKeydown` event is emitted with the `summaryCell` target type for keys pressed on a summary cell in the body, and for the keys in the table above (except `ArrowUp` and `ArrowDown`) pressed in the root summary row when the grid has data rows.

## API

### Inputs

`IgxGridComponent`, `IgxTreeGridComponent`, `IgxHierarchicalGridComponent` and `IgxRowIslandComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `summaryRowHeight` | `number` | `0` | Height in pixels of the summary rows. A falsy value uses the calculated height. The value is truncated to an integer. |
| `summaryPosition` | `GridSummaryPosition` | `'bottom'` | Position of the child-level summary rows: `'top'` or `'bottom'` of their group or parent. The root summary row is always at the bottom. |
| `summaryCalculationMode` | `GridSummaryCalculationMode` | `'rootAndChildLevels'` | Which summaries are calculated: `'rootLevelOnly'`, `'childLevelsOnly'` or `'rootAndChildLevels'`. Changing it at run time ends the current edit without committing it. |
| `showSummaryOnCollapse` | `boolean` | `false` | Whether the summary row of a collapsed group or parent record stays visible. |

`IgxColumnComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `hasSummary` | `boolean` | `false` | Whether the column has summaries. |
| `summaries` | `any` | Depends on `dataType` | The summary operand. Set a class that extends `IgxSummaryOperand`; the column creates an instance. The getter returns the instance. Has no effect on column groups. |
| `disabledSummaries` | `string[]` | `[]` | Keys of the summary results that are not displayed, for example `['min', 'max']`. Also applies to the keys of custom results. |
| `summaryFormatter` | `(summary: IgxSummaryResult, summaryOperand: IgxSummaryOperand) => any` | `undefined` | Formats the displayed value of each result of the column. |
| `summaryTemplate` | `TemplateRef<IgxSummaryTemplateContext>` | `undefined` | Template for the summary cell content. An `igxSummary` template in the column content sets it when the column content is initialized. |

### Outputs

None. The summaries have no events of their own.

### Methods

Grid (`IgxGridComponent`, `IgxTreeGridComponent`, `IgxHierarchicalGridComponent`):

| Signature | Description |
|---|---|
| `enableSummaries(fieldName: string, customSummary?: any): void` | Sets `hasSummary` to `true` for the column and, when given, sets `customSummary` as its summary operand class. |
| `enableSummaries(expression: ISummaryExpression): void` | Same, with a summary expression. |
| `enableSummaries(expressions: ISummaryExpression[]): void` | Same, for several columns. |
| `disableSummaries(fieldName: string): void` | Sets `hasSummary` to `false` for the column. |
| `disableSummaries(expression: ISummaryExpression): void` | Same, with a summary expression. |
| `disableSummaries(columns: Array<string \| ISummaryExpression>): void` | Same, for several columns. |

Summary operands (from `igniteui-angular/core`):

| Signature | Description |
|---|---|
| `IgxSummaryOperand.operate(data?: any[], allData?: any[], fieldName?: string, groupRecord?: IGroupByRecord): IgxSummaryResult[]` | Returns the `count` result. Override it in a subclass to return custom results. |
| `IgxSummaryOperand.count(data: any[]): number` | Static. The number of items in `data`, empty values included. |
| `IgxNumberSummaryOperand.operate(...)` | Returns `count`, `min`, `max`, `sum` and `average`. |
| `IgxNumberSummaryOperand.min(data: any[]): number` | Static. The smallest non-empty value, or `0`. |
| `IgxNumberSummaryOperand.max(data: any[]): number` | Static. The largest non-empty value, or `0`. |
| `IgxNumberSummaryOperand.sum(data: any[]): number` | Static. The sum of the non-empty values, or `0`. |
| `IgxNumberSummaryOperand.average(data: any[]): number` | Static. `sum(data) / count(data)`, or `0`. |
| `IgxDateSummaryOperand.operate(...)` | Returns `count`, `earliest` and `latest`. |
| `IgxDateSummaryOperand.earliest(data: any[]): any` | Static. The earliest non-empty date, or `undefined`. |
| `IgxDateSummaryOperand.latest(data: any[]): any` | Static. The latest non-empty date, or `undefined`. |
| `IgxTimeSummaryOperand.operate(...)` | Returns `count`, `earliest` and `latest`, comparing only the time part. |
| `IgxTimeSummaryOperand.earliestTime(data: any[]): any` | Static. The earliest time of day, or `undefined`. |
| `IgxTimeSummaryOperand.latestTime(data: any[]): any` | Static. The latest time of day, or `undefined`. |

Empty values are the falsy values other than `0`: `null`, `undefined`, `NaN`, `false` and the empty string.

### Properties

None beyond the inputs above.

### Types

| Name | Members | Description |
|---|---|---|
| `IgxSummaryResult` | `key: string`, `label: string`, `summaryResult: any`, `defaultFormatting?: boolean` | One summary result. `key` identifies it in `disabledSummaries` and in the resource strings. `defaultFormatting` applies the column data type formatting. |
| `ISummaryExpression` | `fieldName: string`, `customSummary?: any` | A column and an optional summary operand class, used by `enableSummaries` and `disableSummaries`. |
| `GridSummaryPosition` | `'top' \| 'bottom'` | Values of `summaryPosition`. |
| `GridSummaryCalculationMode` | `'rootLevelOnly' \| 'childLevelsOnly' \| 'rootAndChildLevels'` | Values of `summaryCalculationMode`. |
| `IgxSummaryTemplateContext` | `$implicit: IgxSummaryResult[]` | Context of the summary template. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxSummary` (`IgxSummaryTemplateDirective`) | `IgxSummaryTemplateContext` | Placed on an `ng-template` inside `igx-column`; replaces the content of the column summary cells. `$implicit` is the list of displayed results. |

`igx-grid-summary-row` (`IgxSummaryRowComponent`) and `igx-grid-summary-cell` are rendered by the grid and are not meant to be declared by the application.

### Theming

The summaries are styled with `grid-summary-theme()`. It controls the background, the label, label hover and result colors, and the border and pinned border style and color of the summary cells. The border widths come from the grid: `grid-theme()` `$header-border-width` for the cell separators and `$pinned-border-width` for the pinned border.

## Accessibility

### ARIA support

- The root summary row is in a `role="rowgroup"` container with `tabindex="0"` and `aria-activedescendant` set to the id of the active cell.
- Every summary row has `role="row"` and every summary cell has `role="cell"`.
- Each summary cell has the id `<grid id>_<row index>_<visible column index>`.

### RTL support

The summary rows follow the grid direction. Labels are aligned at the start of the cell.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| `count` includes empty values | `IgxSummaryOperand.count` counts all items, and `average` divides by that count, so empty values lower the average. Override `operate` to change this. |
| Summaries use the data, not the cell templates | A column with a cell template still shows the summaries of its data values. |
| Tree grid child summaries | A parent summary covers only its direct children, not all descendants. |
| Root summaries in the tree grid | The root summary row covers the root records only. |
| Group summaries and paging | A group header row is rendered only on the page where the group starts. |
| Hierarchical grid | Each grid summarizes only its own records; there are no summaries across levels. |
| Pivot grid | Summaries are not supported. |
| `summaryFormatter` and pinned columns | The summary cells of pinned columns do not receive the column `summaryFormatter` and use the default formatting. |

## References

- [Grid summaries topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/summaries)
- [Grid README](../../../grid/README.md)
- [Tree grid README](../../../tree-grid/src/README.md)
- [Hierarchical grid README](../../../hierarchical-grid/src/README.md)
- [Grid specification](../../../grid/specification.md)
- [Tree grid specification](../../../tree-grid/specification.md)
- [Hierarchical grid specification](../../../hierarchical-grid/specification.md)
- [Group by specification](../grouping/specification.md)
- [Paging specification](../paging.specification.md)
- [Columns specification](../columns/specification.md)
- [Excel exporter specification](../services/excel/specification.md)
- [CSV exporter specification](../services/csv/specification.md)
- [PDF exporter specification](../services/pdf/specification.md)
