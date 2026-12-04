# PDF exporter specification

- [PDF exporter specification](#pdf-exporter-specification)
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
    - [Document layout](#document-layout)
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
| 1 | 2026-12-04 | Created from the current implementation (22.4.0) |

## Overview

`IgxPdfExporterService` exports a grid or an array of data to a PDF document that holds the data as a table. The document is drawn with `jsPDF`, which is loaded on demand when the first export runs.

The service extends `IgxBaseExporter`, the base class shared with the CSV and Excel exporters (`services/exporter-common`). The base class collects the columns and records of the grid, applies the export options and emits `columnExporting` and `rowExporting`; the PDF exporter draws the table, breaks it into pages and saves the file.

### Objectives

- Export a grid to a printable table that matches what the user sees: the visible columns in their order, the filtered and sorted records, column groups, groups, tree levels, child grids, summaries and pivot row dimensions.
- Let the developer choose the page size and orientation, the font size and the table borders.
- Let the developer provide a TrueType font for text that the built-in Helvetica font cannot draw.
- Reuse the export options and events of the other exporters.

### Acceptance criteria

1. `export(grid, options)` saves a `.pdf` file with a table of the headers and the exported records of the grid.
2. `exportData(data, options)` saves a `.pdf` file with the data of the array.
3. Canceling `columnExporting` leaves the column out; canceling `rowExporting` leaves the record out.
4. Records that do not fit on a page continue on a new page under redrawn headers.
5. An incomplete or unreadable `customFont` falls back to Helvetica and the export still completes.
6. `exportEnded` is emitted with the `jsPDF` document after the file is saved.

## User stories

### End-user stories

- As an end user, I want to export the grid I am working on to a PDF document, so that I can print or share it.
- As an end user, I want the exported table to match the grid on the screen.

### Developer stories

- As a developer, I want to export a grid to PDF the same way I export to Excel or CSV.
- As a developer, I want to set the page size, the orientation, the font size and whether the table has borders.
- As a developer, I want to provide a font, so that non-Latin text is drawn correctly.
- As a developer, I want to control which columns and rows are exported and change the exported values.

## Functionality

### End-user experience

The exporter has no UI. The user exports through a button or another control that the developer provides, or through the export button of the grid toolbar (`igx-grid-toolbar-exporter` with `exportPDF`, see the [grid toolbar specification](../../toolbar/specification.md)). The browser saves the file through a temporary download link.

### Developer experience

The service is provided in the root injector. Create an `IgxPdfExporterOptions` object with the file name and call `export()` for a grid or `exportData()` for an array:

```html
<igx-grid #grid [data]="data" primaryKey="ID">
    <igx-column field="ID" dataType="number"></igx-column>
    <igx-column field="Name"></igx-column>
</igx-grid>
<button type="button" (click)="exportGrid()">Export to PDF</button>
```

```typescript
import { ViewChild, inject } from '@angular/core';
import { IgxPdfExporterOptions, IgxPdfExporterService } from 'igniteui-angular/grids/core';
import { IgxGridComponent } from 'igniteui-angular/grids/grid';
import { NOTO_SANS_REGULAR, NOTO_SANS_BOLD } from './fonts/noto-sans';

export class SampleComponent {
    @ViewChild('grid', { read: IgxGridComponent })
    public grid: IgxGridComponent;

    private pdfExporter = inject(IgxPdfExporterService);

    public exportGrid() {
        const options = new IgxPdfExporterOptions('Employees');
        options.pageOrientation = 'portrait';
        options.pageSize = 'letter';
        options.fontSize = 9;
        options.customFont = {
            name: 'NotoSans',
            data: NOTO_SANS_REGULAR,
            bold: { name: 'NotoSans-Bold', data: NOTO_SANS_BOLD }
        };
        this.pdfExporter.export(this.grid, options);
    }
}
```

`export()` and `exportData()` throw `No options provided!` when the options are `null` or `undefined`. The export is asynchronous; subscribe to `exportEnded` to know when the file is saved.

The columns, records and values are prepared by the base exporter as for the Excel exporter: the visible columns in the grid order with pinned columns first, the filtered and sorted records, the column `formatter` (unless `skipFormatter` is set in `columnExporting`), and the `ignore*` and `exportSummaries` options. An array is exported with columns from the keys of its items.

### Document layout

| Feature | In the document |
|---|---|
| Page | `pageSize` and `pageOrientation` set the page; the margins are 40 points. |
| Columns | All columns have the same width: the usable page width divided by the number of columns. Text that does not fit is cut and ends with `...`. |
| Headers | The header row is drawn in bold and centered, on a light gray fill when `showTableBorders` is `true`. The header of a column is its `header`, or its `field` when there is no header. |
| Column groups | Each group header is drawn over the columns it spans, one row per level; a leaf header spans the remaining levels. `ignoreMultiColumnHeaders` draws only the leaf columns. |
| Records | One row per record, 20 points high, in the regular font at `fontSize`. `null` and `undefined` are drawn as empty cells; dates are drawn with `toLocaleDateString()`. |
| Pages | A record that does not fit starts a new page, and the headers are drawn again at the top. |
| Borders | With `showTableBorders` every header and data cell has a black border, and the header and summary rows are shaded. Without it, simple header rows and summary rows have no fill. |
| Summaries | With `exportSummaries`, the summary rows are drawn under their records as `<label>: <value>`. |
| Collapsed rows | Records under collapsed groups, tree rows and hierarchical rows are not drawn. |
| Empty export | A grid without records draws only the header row. |

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported, including grouping, column groups and summaries. Group rows show `<column header>: <value> (<count>)` in the first column. |
| `igx-tree-grid` | Supported. The text in the first column is indented by 15 points per level. |
| `igx-hierarchical-grid` | Supported. The records of an expanded row's child island are drawn as a separate, indented table with its own headers under the parent row; deeper levels are indented further. |
| `igx-pivot-grid` | Supported. The row dimension headers and values are drawn as shaded columns before the aggregated values. A row dimension value that repeats in consecutive records under the same parent values is drawn once, in a cell over all of them; at a page break the cell is closed and opened again on the next page. |

### Localization

None. The exporter has no resource strings. Dates are drawn with the browser locale (`toLocaleDateString()`), not with the grid `locale`. The built-in Helvetica font draws only basic Latin characters; text in other scripts needs `customFont`.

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
| `columnExporting` | `EventEmitter<IColumnExportingEventArgs>` | Emitted for every exported column before the records are drawn. Set `cancel` to leave the column out, change `header` to change the header, set `skipFormatter` to draw the raw values. |
| `rowExporting` | `EventEmitter<IRowExportingEventArgs>` | Emitted for every exported record, including group and summary records. Set `cancel` to leave the record out; change the properties of `rowData` to change the drawn values. |
| `exportEnded` | `EventEmitter<IPdfExportEndedEventArgs>` | Emitted after the file is saved, with the `jsPDF` document in `pdf`. |

### Properties

`IgxPdfExporterOptions`, created with `new IgxPdfExporterOptions(fileName: string)`.

| Name | Type | Default | Description |
|---|---|---|---|
| `fileName` | `string` | The constructor argument | The name of the saved file. `.pdf` is added when it is missing. |
| `pageOrientation` | `'portrait' \| 'landscape'` | `'landscape'` | The page orientation. |
| `pageSize` | `string` | `'a4'` | The page format, passed to `jsPDF` (for example `'a3'`, `'a4'`, `'letter'`, `'legal'`). |
| `fontSize` | `number` | `10` | The font size of the headers and the records. |
| `showTableBorders` | `boolean` | `true` | Draws the cell borders and the shading of the header and summary rows. |
| `customFont` | `PdfUnicodeFont` | `undefined` | A TrueType font for the table text. When `name` or `data` is missing or blank, or the font cannot be read, the exporter logs a warning and uses Helvetica. |
| `ignoreColumnsVisibility` | `boolean` | `false` | Exports the hidden columns too. |
| `ignoreFiltering` | `boolean` | `false` | Exports the records that are filtered out. |
| `ignoreColumnsOrder` | `boolean` | `false` | Exports the columns in the order of the column collection of the grid, without moving the pinned columns first. |
| `ignoreSorting` | `boolean` | `false` | Exports the records unsorted. Grouping relies on sorting, so a grouped grid should not be exported with this option. |
| `ignoreGrouping` | `boolean` | `false` | Exports the records without groups. |
| `ignoreMultiColumnHeaders` | `boolean` | `false` | Draws only the leaf columns, without the column group headers. |
| `exportSummaries` | `boolean` | `true` | Draws the summary rows of the grid. |
| `alwaysExportHeaders` | `boolean` | `true` | Inherited from the base options; the PDF exporter always draws the headers. |
| `freezeHeaders` | `boolean` | `false` | Inherited from the base options; it has no effect on a PDF document. |

### Types

| Name | Members | Description |
|---|---|---|
| `PdfUnicodeFont` | `name: string`, `data: string`, `bold?: { name: string; data: string }` | A TrueType font as a Base64 string of the `.ttf` file, registered under `name`. `bold` is used for the headers; without it the regular font is used for them too. |
| `IColumnExportingEventArgs` | `header: string`, `field: string`, `columnIndex: number`, `cancel: boolean`, `skipFormatter: boolean`, `grid?: GridTypeBase` | The arguments of `columnExporting`. `grid` is the grid or row island that owns the column. |
| `IRowExportingEventArgs` | `rowData: any`, `rowIndex: number`, `cancel: boolean` | The arguments of `rowExporting`. `rowIndex` is the index of the record in the exported records. `owner` is the grid or row island that owns the record. |
| `IPdfExportEndedEventArgs` | `pdf?: jsPDF` | The arguments of `exportEnded`. |
| `IgxExporterOptionsBase` | See [Properties](#properties) | The abstract base class of the options of all exporters. |
| `IgxBaseExporter` | `export()`, `exportData()`, `columnExporting`, `rowExporting`, `exportEnded` | The abstract base class of all exporters. |

### Theming

None. The exporter has no visual parts in the application, and the document colors are fixed (black text and borders, light gray header shading).

## Accessibility

### ARIA support

None. The exporter renders no elements. The document is not tagged for screen readers.

### RTL support

None. The table is drawn left to right regardless of the text direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Equal column widths. | The grid column widths are not used; columns that do not fit the page width are narrowed and their text is cut. |
| Fixed row height. | Text is drawn on one line and cut with `...`; it does not wrap. |
| Basic Latin by default. | Helvetica cannot draw other scripts; provide `customFont`. |
| `alwaysExportHeaders` and `freezeHeaders` are ignored. | The headers are always drawn, and PDF has no frozen panes. |
| Headers are XML-escaped. | The column headers of a grid are escaped for XML before they are drawn, so `&`, `<`, `>`, `"` and `'` in a header are drawn as `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&apos;`. |
| Dates use the browser locale. | Date values without a formatter are drawn with `toLocaleDateString()`. |
| Bundle size. | `jsPDF` is imported dynamically, so it is downloaded the first time a PDF export runs. |

## References

- [Grid README](../../../../grid/README.md)
- [PDF exporter documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/exporter_pdf.html)
- [CSV exporter specification](../csv/specification.md)
- [Excel exporter specification](../excel/specification.md)
- [Grid toolbar specification](../../toolbar/specification.md)
- [Summaries specification](../../summaries/specification.md)
- [Pivot grid specification](../../../../pivot-grid/specification.md)
- [jsPDF](https://github.com/parallax/jsPDF)
