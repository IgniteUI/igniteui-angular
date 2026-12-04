# Excel exporter specification

- [Excel exporter specification](#excel-exporter-specification)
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
    - [Worksheet layout](#worksheet-layout)
    - [Grid types](#grid-types)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Methods](#methods)
    - [Events](#events)
    - [Properties](#properties)
    - [Types](#types)
    - [Theming](#theming)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-04 | Moved from the wiki (IgxExcelExporterService-Specification) and updated to the current implementation (22.4.0) |

## Overview

`IgxExcelExporterService` exports a grid or an array of data to an Excel workbook (`.xlsx`) with one worksheet. Features that change how the grid looks, such as pinned columns, column groups, grouping, tree levels, child grids and summaries, are reproduced with native Excel features where possible: frozen panes, merged header cells, row outlines and formulas.

The service extends `IgxBaseExporter`, the base class shared with the CSV and PDF exporters (`services/exporter-common`). The base class collects the columns and records of the grid, applies the export options and emits `columnExporting` and `rowExporting`; the Excel exporter builds the workbook parts, packs them with `fflate` and saves the file.

### Objectives

- Export a grid so that the workbook matches what the user sees: the visible columns in their order, the filtered and sorted records, and the pinned columns, groups, hierarchy and summaries.
- Let the developer include hidden columns and filtered-out records, ignore the column order, sorting, grouping, pinning and column groups, and leave out summaries.
- Let the developer skip columns and rows, move columns, change headers and row values, and skip the column formatters.
- Let the developer set the column width, the row height and the worksheet name, freeze the headers and choose whether the data is an Excel table.
- Export an array of objects, strings, numbers or dates without a grid.

### Acceptance criteria

1. `export(grid, options)` saves an `.xlsx` file whose worksheet holds the headers and the exported records of the grid.
2. `exportData(data, options)` saves an `.xlsx` file with the data of the array.
3. Canceling `columnExporting` leaves the column out; canceling `rowExporting` leaves the record out; setting `columnIndex` moves the column.
4. `columnWidth` and `rowHeight` set the size of every column and row.
5. `exportEnded` is emitted with the structure of the workbook after the file is saved.

## User stories

### End-user stories

- As an end user, I want to export the grid I am working on to Excel.
- As an end user, I want the exported workbook to closely match the grid on the screen.

### Developer stories

- As a developer, I want to export a grid to Excel with a few lines of code.
- As a developer, I want to control which columns and rows are exported and change the exported values.
- As a developer, I want pinning, column groups, grouping, tree and child grid levels and summaries to be reflected in the workbook.
- As a developer, I want to set the width of the columns and the height of the rows.
- As a developer, I want to export an array of data without a grid.

## Functionality

### End-user experience

The exporter has no UI. The user exports through a button or another control that the developer provides, or through the export button of the grid toolbar (`igx-grid-toolbar-exporter` with `exportExcel`, see the [grid toolbar specification](../../toolbar/specification.md)). The browser saves the file through a temporary download link.

### Developer experience

The service is provided in the root injector. Create an `IgxExcelExporterOptions` object with the file name and call `export()` for a grid or `exportData()` for an array:

```html
<igx-grid #grid [data]="data" primaryKey="ID">
    <igx-column field="ID" dataType="number"></igx-column>
    <igx-column field="Name" [pinned]="true"></igx-column>
    <igx-column field="HireDate" dataType="date"></igx-column>
</igx-grid>
<button type="button" (click)="exportGrid()">Export to Excel</button>
```

```typescript
import { ViewChild, inject } from '@angular/core';
import { first } from 'rxjs/operators';
import { IgxExcelExporterOptions, IgxExcelExporterService } from 'igniteui-angular/grids/core';
import { IgxGridComponent } from 'igniteui-angular/grids/grid';

export class SampleComponent {
    @ViewChild('grid', { read: IgxGridComponent })
    public grid: IgxGridComponent;

    private excelExporter = inject(IgxExcelExporterService);

    public exportGrid() {
        const options = new IgxExcelExporterOptions('Employees');
        options.worksheetName = 'Employees';
        options.freezeHeaders = true;
        options.rowHeight = 20;
        this.excelExporter.columnExporting.pipe(first()).subscribe(args => {
            if (args.field === 'HireDate') {
                args.columnIndex = 0;
            }
        });
        this.excelExporter.export(this.grid, options);
    }
}
```

`export()` and `exportData()` throw `No options provided!` when the options are `null` or `undefined`. The export runs asynchronously in chunks; subscribe to `exportEnded` to know when the file is saved.

What is exported from a grid:

- Columns: the visible columns in the grid order, pinned columns first. With `ignoreColumnsVisibility` the hidden columns are exported too, at their position in the column collection of the grid. With `ignoreColumnsOrder` the columns follow the order of the column collection and the pinned columns are not moved first. The header of a column is its `header`, or its `field` when there is no header, or `ColumnN` when both are empty.
- Records: the filtered and sorted records of the grid. With `ignoreFiltering` or `ignoreSorting` the exporter applies the other operations to the original data itself.
- Values: the column `formatter` is applied unless `skipFormatter` is set in `columnExporting`. Numbers and dates are written as typed cells, everything else as shared strings.
- Moving: setting `columnIndex` in `columnExporting` moves the column to that index. An index outside the column range moves the column to the end.

What is exported from an array: the columns are the union of the keys of the first, middle and last item. An array of strings, numbers or dates is exported as a single column with the header `Column 1`.

### Worksheet layout

| Feature | In the workbook |
|---|---|
| Headers | The first row (or rows, for column groups) holds the headers. In a hierarchical grid the header cells are bold on a colored fill; otherwise they have no cell style of their own, and an Excel table applies its header style. |
| Excel table | The data is an Excel table with filter buttons when `exportAsTable` is `true`. Hierarchical grids, pivot grids and exports with column groups are never written as a table. |
| Pinned columns | The pinned columns are frozen, unless `ignorePinning` or `ignoreColumnsOrder` is `true`. The columns of a hierarchical grid are never frozen. |
| Frozen headers | With `freezeHeaders` the header rows are frozen. |
| Column groups | Each group header is a merged cell over its columns, on its own row. `ignoreMultiColumnHeaders` exports only the leaf columns. |
| Column width | `columnWidth` when it is greater than 0; otherwise the width of the grid column converted to Excel units, at least 8.43 (`0` and `null` give 8.43). With column groups all columns are 15 wide and `columnWidth` is not used; in a hierarchical grid all columns are `columnWidth` or 20 wide. |
| Row height | `rowHeight` when it is set and greater than 0; otherwise the default Excel row height. |
| Grouping | Each group is a row with `<column header>: <value> (<count>)` in the first column. The records of a group are an outline level below it; the rows of collapsed groups are hidden. |
| Tree grid and hierarchical grid | Each level is an outline level; rows under collapsed parents are hidden. In a hierarchical grid each child island has its own header row, shifted one column right per level. |
| Summaries | With `exportSummaries`, the summary rows are written under their group, level or grid. Summaries labeled `Count`, `Min`, `Max`, `Sum`, `Avg`, `Earliest` or `Latest` (case-insensitive) are Excel formulas over the exported records; other summaries are written as `<label>: <value>` text. A hidden column after the data holds the level of each record for the formulas. |
| Data types | `date` values are date cells, and `dateTime`, `time` and `percent` columns get the matching number format. `currency` columns are formatted as currency for `USD`, `EUR`, `GBP`, `CNY` and `JPY` (the currency code comes from the column `pipeArgs` and the grid `locale`); other currencies are exported as numbers. |
| Empty export | A grid without records exports the header rows when `alwaysExportHeaders` is `true`; otherwise the worksheet is empty. |

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported, including grouping, column groups, pinning and summaries. |
| `igx-tree-grid` | Supported. The levels are written as an outline. |
| `igx-hierarchical-grid` | Supported. The child islands are written under their parent rows with their own headers and as an outline. The filtering and sorting of an expanded child grid, or of its row island, are applied. |
| `igx-pivot-grid` | Supported. The row dimensions are written as merged row header cells next to the aggregated values. |

### Localization

None. The exporter has no resource strings. The default header `ColumnN` and the labels of the summary formulas (`Count: `, `Min: `, `Max: `, `Sum: `, `Avg: `, `Earliest: `, `Latest: `) are not localized. The date values of group rows are formatted with the `mediumDate` format and the grid `locale`, and the `earliest` and `latest` formulas use the `m/d/yyyy` format.

### Keyboard navigation

None. The exporter has no UI.

## API

### Methods

| Signature | Description |
|---|---|
| `export(grid: GridTypeBase, options: IgxExporterOptionsBase): void` | Exports the grid with the given options. Throws when `options` is `null` or `undefined`. |
| `exportData(data: any[], options: IgxExporterOptionsBase): void` | Exports the array with the given options. Throws when `options` is `null` or `undefined`. |

### Events

The events are `EventEmitter` properties of the service.

| Name | Type | Description |
|---|---|---|
| `columnExporting` | `EventEmitter<IColumnExportingEventArgs>` | Emitted for every exported column before the records are written. Set `cancel` to leave the column out, change `header` to change the header, set `columnIndex` to move the column, set `skipFormatter` to write the raw values. |
| `rowExporting` | `EventEmitter<IRowExportingEventArgs>` | Emitted for every exported record, including group, summary and child header records. Set `cancel` to leave the record out; change the properties of `rowData` to change the written values. |
| `exportEnded` | `EventEmitter<IExcelExportEndedEventArgs>` | Emitted after the file is saved, with the structure of the workbook in `xlsx`. |

### Properties

`IgxExcelExporterOptions`, created with `new IgxExcelExporterOptions(fileName: string)`.

| Name | Type | Default | Description |
|---|---|---|---|
| `fileName` | `string` | The constructor argument | The name of the saved file. `.xlsx` is added when it is missing. |
| `worksheetName` | `string` | `'Sheet1'` | The name of the worksheet. |
| `columnWidth` | `number` | `undefined` | The width of every column, in Excel units. `undefined` keeps the widths of the grid columns. Setting a negative value throws `Invalid value for column width!`. |
| `rowHeight` | `number` | `undefined` | The height of every row. `0` and `undefined` keep the default height. Setting a negative value throws `Invalid value for row height!`. |
| `exportAsTable` | `boolean` | `true` | Writes the data as an Excel table. The exporter sets it to `false` for hierarchical grids, pivot grids and exports with column groups. |
| `ignorePinning` | `boolean` | `false` | Does not freeze the pinned columns. The pinned columns are still exported first. |
| `freezeHeaders` | `boolean` | `false` | Freezes the header rows. |
| `ignoreColumnsVisibility` | `boolean` | `false` | Exports the hidden columns too. |
| `ignoreFiltering` | `boolean` | `false` | Exports the records that are filtered out. |
| `ignoreColumnsOrder` | `boolean` | `false` | Exports the columns in the order of the column collection of the grid, without moving the pinned columns first or freezing them. |
| `ignoreSorting` | `boolean` | `false` | Exports the records unsorted. Grouping relies on sorting, so a grouped grid should not be exported with this option. |
| `ignoreGrouping` | `boolean` | `false` | Exports the records without groups. |
| `ignoreMultiColumnHeaders` | `boolean` | `false` | Exports only the leaf columns, without the column group headers. |
| `exportSummaries` | `boolean` | `true` | Exports the summaries of the grid. |
| `alwaysExportHeaders` | `boolean` | `true` | Exports the headers of a grid that has no records. |

### Types

| Name | Members | Description |
|---|---|---|
| `IColumnExportingEventArgs` | `header: string`, `field: string`, `columnIndex: number`, `cancel: boolean`, `skipFormatter: boolean`, `grid?: GridTypeBase` | The arguments of `columnExporting`. `grid` is the grid or row island that owns the column. |
| `IRowExportingEventArgs` | `rowData: any`, `rowIndex: number`, `cancel: boolean` | The arguments of `rowExporting`. `rowIndex` is the index of the record in the exported records. `owner` is the grid or row island that owns the record. |
| `IExcelExportEndedEventArgs` | `xlsx?: Object` | The arguments of `exportEnded`. `xlsx` describes the workbook: each property is a folder (an object) or a file (a `Uint8Array`), the structure that `fflate` zips. |
| `IgxExporterOptionsBase` | See [Properties](#properties) | The abstract base class of the options of all exporters. |
| `IgxBaseExporter` | `export()`, `exportData()`, `columnExporting`, `rowExporting`, `exportEnded` | The abstract base class of all exporters. |

### Theming

None. The exporter has no visual parts, and the workbook styles are fixed.

## Accessibility

### ARIA support

None. The exporter renders no elements.

### RTL support

None. The worksheet is written left to right regardless of the text direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Excel size limits. | The export throws `The Excel file can contain up to 1,048,576 rows and 16,384 columns.` when the data is larger. |
| Up to eight outline levels. | The export throws `Can create an outline of up to eight levels!` when the records are nested more than eight levels deep. |
| One worksheet. | The workbook always has a single worksheet. |
| Limited currency formats. | Only `USD`, `EUR`, `GBP`, `CNY` and `JPY` are formatted as currency. |
| Custom summaries are text. | Summaries other than the built-in operands are written as `<label>: <value>` text, not formulas. |
| `exportAsTable` is changed on the options. | For hierarchical grids, pivot grids and exports with column groups the exporter sets `exportAsTable` to `false` on the options object that is passed in. |

## References

- [Grid README](../../../../grid/README.md)
- [Excel exporter documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/exporter_excel.html)
- [CSV exporter specification](../csv/specification.md)
- [PDF exporter specification](../pdf/specification.md)
- [Grid toolbar specification](../../toolbar/specification.md)
- [Summaries specification](../../summaries/specification.md)
- [Multi-column headers specification](../../headers/multi-column-headers.specification.md)
- [Column pinning specification](../../column-actions/column-pinning.specification.md)
