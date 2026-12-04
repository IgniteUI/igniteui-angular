# CSV exporter specification

- [CSV exporter specification](#csv-exporter-specification)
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
    - [File format](#file-format)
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
| 1 | 2026-12-04 | Moved from the wiki (CSV-Exporter-Service-Specification) and updated to the current implementation (22.4.0) |

## Overview

`IgxCsvExporterService` exports a grid or an array of data to a character-separated values file (`.csv`, `.tsv` or `.tab`). Each line of the file is a record and each record has fields separated by a delimiter character. Such files are used to move tabular data between programs.

The service extends `IgxBaseExporter`, the base class shared with the Excel and PDF exporters (`services/exporter-common`). The base class collects the columns and records of the grid, applies the export options and emits `columnExporting` and `rowExporting`; the CSV exporter writes the result as text and saves it as a file.

### Objectives

- Export a grid so that the file matches what the user sees: the visible columns in their order and the filtered and sorted records.
- Let the developer include hidden columns and filtered-out records, ignore the column order, sorting and grouping, and leave out summaries.
- Let the developer skip columns and rows, change headers and row values, and skip the column formatters.
- Export an array of objects, strings, numbers or dates without a grid.

### Acceptance criteria

1. `export(grid, options)` saves a file with a header line and one line per exported record of the grid.
2. `exportData(data, options)` saves a file with the data of the array.
3. Canceling `columnExporting` leaves the column out; canceling `rowExporting` leaves the record out.
4. Fields that contain the delimiter or a line break are wrapped in double quotes.
5. `exportEnded` is emitted with the text of the file after the file is saved.

## User stories

### End-user stories

- As an end user, I want to export the grid I am working on to a plain text file, so that I can open it in another program.
- As an end user, I want the exported data to match the grid on the screen.

### Developer stories

- As a developer, I want to export a grid to CSV or TSV with a few lines of code.
- As a developer, I want to use a delimiter other than `,` or a tab.
- As a developer, I want to control which columns and rows are exported and change the exported values.
- As a developer, I want the filtering, sorting, column order and column visibility of the grid to be applied to the export, or ignored when I choose.
- As a developer, I want to export an array of data without a grid.

## Functionality

### End-user experience

The exporter has no UI. The user exports through a button or another control that the developer provides, or through the export button of the grid toolbar (`igx-grid-toolbar-exporter` with `exportCSV`, see the [grid toolbar specification](../../toolbar/specification.md)). The browser saves the file through a temporary download link.

### Developer experience

The service is provided in the root injector. Create an `IgxCsvExporterOptions` object with the file name and the file type, and call `export()` for a grid or `exportData()` for an array:

```html
<igx-grid #grid [data]="data" primaryKey="ID">
    <igx-column field="ID" dataType="number"></igx-column>
    <igx-column field="Name"></igx-column>
</igx-grid>
<button type="button" (click)="exportGrid()">Export to CSV</button>
```

```typescript
import { ViewChild, inject } from '@angular/core';
import { first } from 'rxjs/operators';
import { CsvFileTypes, IgxCsvExporterOptions, IgxCsvExporterService } from 'igniteui-angular/grids/core';
import { IgxGridComponent } from 'igniteui-angular/grids/grid';

export class SampleComponent {
    @ViewChild('grid', { read: IgxGridComponent })
    public grid: IgxGridComponent;

    private csvExporter = inject(IgxCsvExporterService);

    public exportGrid() {
        const options = new IgxCsvExporterOptions('Employees', CsvFileTypes.CSV);
        options.ignoreFiltering = true;
        this.csvExporter.columnExporting.pipe(first()).subscribe(args => {
            if (args.field === 'ID') {
                args.cancel = true;
            }
        });
        this.csvExporter.export(this.grid, options);
    }

    public exportArray() {
        const options = new IgxCsvExporterOptions('Contacts', CsvFileTypes.TSV);
        options.valueDelimiter = '|';
        this.csvExporter.exportData([{ name: 'Terrance Orta', phone: '770-504-2217' }], options);
    }
}
```

`export()` and `exportData()` throw `No options provided!` when the options are `null` or `undefined`. The export runs asynchronously in chunks; subscribe to `exportEnded` to know when the file is saved.

What is exported from a grid:

- Columns: the visible columns in the grid order, pinned columns first. With `ignoreColumnsVisibility` the hidden columns are exported too, at their position in the column collection of the grid. With `ignoreColumnsOrder` the columns follow the order of the column collection and the pinned columns are not moved first. Only leaf columns are exported; the headers of column groups are not written. The header of a column is its `header`, or its `field` when there is no header, or `ColumnN` when both are empty.
- Records: the filtered and sorted records of the grid. With `ignoreFiltering` or `ignoreSorting` the exporter applies the other operations to the original data itself. A grouped grid also writes one line per group with the text `<column header>: <value> (<count>)` in the first exported column.
- Values: the column `formatter` is applied unless `skipFormatter` is set in `columnExporting`. Values of `date`, `dateTime` and `time` columns without a formatter are converted to `Date` objects and written as `Date.prototype.toString()` text.
- Summaries: when `exportSummaries` is `true` and the grid has summaries, one line per summary row is appended after all records, with each value written as `<label>: <value>`.

What is exported from an array: the columns are the union of the keys of the first, middle and last item. An array of strings, numbers or dates is exported as a single column with the header `Column 1`.

### File format

| Rule | Description |
|---|---|
| Line ending | Every line, including the last one, ends with `\r\n`. When there are no records, the header line has no line ending. |
| Header line | The first line holds the column headers, in the same format as the records. |
| Delimiter | Fields are separated by `valueDelimiter`; the last field of a line has no delimiter after it. |
| Quoting | A field that contains `\r`, `\n` or the delimiter is wrapped in double quotes. |
| Empty values | `null` and `undefined` are written as empty fields. |
| Encoding | The file is UTF-8 with a byte order mark (an empty file has no byte order mark). The MIME type is `text/csv` for `CSV` and `text/tab-separated-values` for `TSV` and `TAB`. |
| Empty export | An empty array produces an empty file. A grid without records produces the header line, whatever the value of `alwaysExportHeaders`. |

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported, including grouping and summaries. Records under collapsed groups are exported. |
| `igx-tree-grid` | Supported. All records are exported as flat lines, including the children of collapsed rows; the level is not written. |
| `igx-hierarchical-grid` | Supported. The records of the root grid and of the child islands are exported as flat lines; the columns are the union of the keys of the first, middle and last exported records. |
| `igx-pivot-grid` | Supported. The row dimension values are written as the first columns, followed by the aggregated values. |

### Localization

None. The exporter has no resource strings. The default header `ColumnN` and the summary text `<label>: <value>` are not localized; the summary labels come from the summary operands. The date values of group rows are formatted with the `mediumDate` format and the grid `locale`.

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
| `columnExporting` | `EventEmitter<IColumnExportingEventArgs>` | Emitted for every exported column before the records are written. Set `cancel` to leave the column out, change `header` to change the header, set `skipFormatter` to write the raw values. |
| `rowExporting` | `EventEmitter<IRowExportingEventArgs>` | Emitted for every exported record, including group and summary records. Set `cancel` to leave the record out; change the properties of `rowData` to change the written values. |
| `exportEnded` | `EventEmitter<ICsvExportEndedEventArgs>` | Emitted after the file is saved, with the text of the file in `csvData`. |

### Properties

`IgxCsvExporterOptions`, created with `new IgxCsvExporterOptions(fileName: string, fileType: CsvFileTypes)`. The constructor throws `Unsupported CSV file type!` for an unknown file type.

| Name | Type | Default | Description |
|---|---|---|---|
| `fileName` | `string` | The constructor argument | The name of the saved file. The extension of the file type is added when it is missing. |
| `fileType` | `CsvFileTypes` | The constructor argument | The format of the file. Changing it replaces the extension of `fileName`. |
| `valueDelimiter` | `string` | `','` for `CSV`, `'\t'` for `TSV` and `TAB` | The field separator. It can be longer than one character. Setting `''`, `null` or `undefined` restores the default of the file type. |
| `ignoreColumnsVisibility` | `boolean` | `false` | Exports the hidden columns too, at their position in the column collection of the grid. |
| `ignoreFiltering` | `boolean` | `false` | Exports the records that are filtered out. |
| `ignoreColumnsOrder` | `boolean` | `false` | Exports the columns in the order of the column collection of the grid, without moving the pinned columns first. |
| `ignoreSorting` | `boolean` | `false` | Exports the records unsorted. Grouping relies on sorting, so a grouped grid should not be exported with this option. |
| `ignoreGrouping` | `boolean` | `false` | Exports the records without group lines. |
| `ignoreMultiColumnHeaders` | `boolean` | `false` | Leaves the column groups out of the column list. The CSV file never contains the group headers. |
| `exportSummaries` | `boolean` | `true` | Appends the summary rows of the grid after the records. |
| `alwaysExportHeaders` | `boolean` | `true` | Inherited from the base options; it has no effect on a CSV file. A grid without records always gets the header line. |
| `freezeHeaders` | `boolean` | `false` | Inherited from the base options; it has no effect on a CSV file. |

### Types

| Name | Members | Description |
|---|---|---|
| `CsvFileTypes` | `CSV`, `TSV`, `TAB` | The file format: `.csv` with a `,` delimiter, or `.tsv` and `.tab` with a tab delimiter. |
| `IColumnExportingEventArgs` | `header: string`, `field: string`, `columnIndex: number`, `cancel: boolean`, `skipFormatter: boolean`, `grid?: GridTypeBase` | The arguments of `columnExporting`. `grid` is the grid or row island that owns the column. |
| `IRowExportingEventArgs` | `rowData: any`, `rowIndex: number`, `cancel: boolean` | The arguments of `rowExporting`. `rowIndex` is the index of the record in the exported records. `owner` is the grid or row island that owns the record. |
| `ICsvExportEndedEventArgs` | `csvData?: string` | The arguments of `exportEnded`. |
| `IgxExporterOptionsBase` | See [Properties](#properties) | The abstract base class of the options of all exporters. |
| `IgxBaseExporter` | `export()`, `exportData()`, `columnExporting`, `rowExporting`, `exportEnded` | The abstract base class of all exporters. |

### Theming

None. The exporter has no visual parts.

## Accessibility

### ARIA support

None. The exporter renders no elements.

### RTL support

None. The column order in the file does not depend on the text direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Embedded double quotes are not escaped. | A field is quoted only when it contains the delimiter or a line break; double quotes inside a value are written as they are, so the file does not fully follow RFC 4180. |
| Summaries are written at the end. | Group and child summaries are appended after all records instead of under their group. |
| Collapsed records are exported. | Records under collapsed groups, tree rows and hierarchical rows are exported. |
| No hierarchy in the file. | Tree grid levels and hierarchical grid islands are written as flat lines. |
| Headers are XML-escaped. | The column headers of a grid are escaped for XML, so `&`, `<`, `>`, `"` and `'` in a header are written as `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&apos;`. |
| Dates use the JavaScript text format. | Date values without a formatter are written with `Date.prototype.toString()`; use a column `formatter` for another format. |

## References

- [Grid README](../../../../grid/README.md)
- [CSV exporter documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/exporter-csv)
- [Excel exporter specification](../excel/specification.md)
- [PDF exporter specification](../pdf/specification.md)
- [Grid toolbar specification](../../toolbar/specification.md)
- [Summaries specification](../../summaries/specification.md)
- [RFC 4180](https://tools.ietf.org/html/rfc4180)
