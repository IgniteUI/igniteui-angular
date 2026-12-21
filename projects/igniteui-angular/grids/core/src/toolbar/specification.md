# Grid toolbar specification

- [Grid toolbar specification](#grid-toolbar-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-Toolbar-Specification) and updated to the current implementation (22.4.0) |
| 2 | 2026-12-21 | The column hiding and pinning buttons without `buttonText` are named by their tooltip and column count (#17852) |

## Overview

`igx-grid-toolbar` (`IgxGridToolbarComponent`) is a container at the top of a grid for grid-related UI. It has three areas:

- a title (`igx-grid-toolbar-title`) at the start;
- custom content, any other projected content, in the middle;
- actions (`igx-grid-toolbar-actions`) at the end.

The library provides four pre-configured actions: column hiding (`igx-grid-toolbar-hiding`), column pinning (`igx-grid-toolbar-pinning`), advanced filtering (`igx-grid-toolbar-advanced-filtering`) and exporting (`igx-grid-toolbar-exporter`). The actions work on the grid that hosts the toolbar.

### Objectives

- Give a grid a single place for its title and its feature UI.
- Provide ready-made actions for common grid features.
- Let developers replace or add actions and content through content projection.
- Show a progress indicator while a long operation, such as an export, runs.

### Acceptance criteria

1. Declaring `<igx-grid-toolbar>` inside a grid renders the toolbar above the group-by area and the headers.
2. The title, custom content and actions are projected into their areas.
3. Without `igx-grid-toolbar-actions`, the toolbar shows the advanced filtering action when the grid has `allowAdvancedFiltering` enabled, and no other action.
4. Each pre-configured action opens its UI in an overlay whose settings can be changed.
5. The exporter disables its button and shows the progress bar while an export runs, and an export can be cancelled from `exportStarted` or the grid `toolbarExporting` event.
6. The toolbar does not scroll horizontally with the grid columns.
7. The texts of the actions are localizable.

## User stories

### End-user stories

- As an end user, I want to see the title of the grid.
- As an end user, I want to show and hide columns, pin and unpin columns, open advanced filtering and export the data from one place.
- As an end user, I want to see when an export is in progress, so that I know when it is finished.

### Developer stories

- As a developer, I want to add a toolbar with a title and default actions in a few lines of markup.
- As a developer, I want to choose which actions are shown and in which order.
- As a developer, I want to add my own content and actions to the toolbar.
- As a developer, I want to change the texts, the overlay settings and the export file name of the actions.
- As a developer, I want to show a progress indicator for my own long operations.
- As a developer, I want the toolbar to stay visible when the grid scrolls horizontally.

## Functionality

### End-user experience

- The toolbar spans the full width of the grid and its height follows its content. It is outside the scrollable grid body, so it does not scroll.
- The title is at the start, has a maximum width of 40 characters and is cut with an ellipsis. An empty title takes no space.
- The actions are buttons at the end of the toolbar:
  - **Column hiding**: an outlined button with an icon and the number of hidden columns, and the optional `buttonText`. It opens a column hiding list with a filter input, a checkbox per column, and "Show All" / "Hide All" buttons. The filter input is focused when the list opens.
  - **Column pinning**: the same, with the number of pinned columns, a column pinning list and "Pin All" / "Unpin All" buttons.
  - **Advanced filtering**: an outlined button with a filter icon and the label "Advanced filtering" (or the projected content). When advanced filtering is applied, the button also shows the number of distinct columns in the filter, for example "(2)". It opens the advanced filtering dialog.
  - **Exporter**: an outlined button with a download icon, the label "Export" (or the projected content) and a drop-down arrow. It opens a list of the enabled entries: "Export to Excel", "Export to CSV" and "Export to PDF". Choosing an entry closes the list and exports the grid. While the export runs, the button is disabled and an indeterminate linear progress bar, 2px high, runs along the bottom of the toolbar.
- The column lists open in an overlay below the button and close on `Escape` and on a click outside; their maximum height is `columnListHeight`, or half of the grid height and at least 200px.
- The hiding and pinning buttons are rendered after the grid has rendered.
- The toolbar size follows the grid size (`--ig-size`).

### Developer experience

A toolbar with a title and default actions:

```html
<igx-grid [data]="data" [allowAdvancedFiltering]="true">
    <igx-grid-toolbar>
        <igx-grid-toolbar-title>Products</igx-grid-toolbar-title>
    </igx-grid-toolbar>
</igx-grid>
```

Choose the actions and change their texts:

```html
<igx-grid-toolbar [showProgress]="isLoading">
    <igx-grid-toolbar-title>Products</igx-grid-toolbar-title>
    <button igxButton="flat" type="button" (click)="reload()">Reload</button>
    <igx-grid-toolbar-actions>
        <igx-grid-toolbar-hiding title="Column visibility" buttonText="Columns"></igx-grid-toolbar-hiding>
        <igx-grid-toolbar-pinning [overlaySettings]="pinningOverlaySettings"></igx-grid-toolbar-pinning>
        <igx-grid-toolbar-advanced-filtering>Filter</igx-grid-toolbar-advanced-filtering>
        <igx-grid-toolbar-exporter [exportCSV]="false" filename="Products" (exportStarted)="onExportStarted($event)">
            <span excelText>Download as Excel file</span>
            <span pdfText>Download as PDF file</span>
        </igx-grid-toolbar-exporter>
    </igx-grid-toolbar-actions>
</igx-grid-toolbar>
```

Change the exporter options or cancel the export:

```typescript
public onExportStarted(args: IgxExporterEvent) {
    args.options.fileName = `Products-${Date.now()}`;
    args.cancel = !this.canExport;
}
```

Toolbar for the child grids of a hierarchical grid:

```html
<igx-row-island key="Orders">
    <igx-grid-toolbar *igxGridToolbar="let childGrid">
        <igx-grid-toolbar-title>Orders</igx-grid-toolbar-title>
    </igx-grid-toolbar>
</igx-row-island>
```

### Grid types

| Grid type | Support |
|---|---|
| Grid (`igx-grid`) | Projected toolbar. |
| Tree grid (`igx-tree-grid`) | Projected toolbar. |
| Hierarchical grid (`igx-hierarchical-grid`) | Projected toolbar for the root grid. Child grids use the toolbar template of their `igx-row-island`, set with `igxGridToolbar` or the `toolbarTemplate` input; the template context is the child grid. |
| Pivot grid (`igx-pivot-grid`) | Projected toolbar. The pivot grid reports `0` hidden and `0` pinned columns, so the hiding and pinning actions do not apply. |

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_toolbar_hiding_button_tooltip` | Open column hiding dropdown | `title` of the hiding button, and with the hidden column count its accessible name when `buttonText` is not set |
| `igx_grid_toolbar_hiding_title` | Visible columns | Default `title` of the hiding list |
| `igx_grid_toolbar_pinning_button_tooltip` | Open column pinning dropdown | `title` of the pinning button, and with the pinned column count its accessible name when `buttonText` is not set |
| `igx_grid_toolbar_pinning_title` | Pinned columns | Default `title` of the pinning list |
| `igx_grid_toolbar_actions_filter_prompt` | Filter columns list ... | Default `prompt` of the hiding and pinning lists |
| `igx_grid_hiding_check_all_label` / `igx_grid_hiding_uncheck_all_label` | Show All / Hide All | Default `checkAllText` / `uncheckAllText` of the hiding list |
| `igx_grid_pinning_check_all_label` / `igx_grid_pinning_uncheck_all_label` | Pin All / Unpin All | Default `checkAllText` / `uncheckAllText` of the pinning list |
| `igx_grid_toolbar_advanced_filtering_button_tooltip` | Open advanced filtering dialog | `title` of the advanced filtering button |
| `igx_grid_toolbar_advanced_filtering_button_label` | Advanced filtering | Default label of the advanced filtering button |
| `igx_grid_toolbar_exporter_button_tooltip` | Open exporter dropdown | `title` of the exporter button |
| `igx_grid_toolbar_exporter_button_label` | Export | Default label of the exporter button |
| `igx_grid_toolbar_exporter_excel_entry_text` | Export to Excel | Default Excel entry |
| `igx_grid_toolbar_exporter_csv_entry_text` | Export to CSV | Default CSV entry |
| `igx_grid_toolbar_exporter_pdf_entry_text` | Export to PDF | Default PDF entry |

The strings come from the grid `resourceStrings`. The title, the custom content and projected labels are the developer's own content.

### Keyboard navigation

The toolbar has no keyboard handling of its own; its content follows the document tab order, before the grid headers.

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves through the title content, the custom content and the action buttons. |
| `Enter` / `Space` | Activates the focused action button. |
| `Escape` | Closes an open column hiding, column pinning or exporter list with the default overlay settings. |

The column hiding and pinning lists follow the keyboard navigation of the column actions component.

## API

### Inputs

`IgxGridToolbarComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `showProgress` | `boolean` | `false` | Shows the indeterminate progress bar. The exporter sets it while an export runs. |
| `grid` | `GridType` | The hosting grid | The grid of the toolbar. **Deprecated** since 17.1.0; no longer needed, the toolbar uses the hosting grid. |

`IgxGridToolbarHidingComponent` and `IgxGridToolbarPinningComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | `undefined` | Title of the column list. When not set, the hiding or pinning title resource string is used. |
| `prompt` | `string` | `undefined` | Placeholder of the filter input. When not set, `igx_grid_toolbar_actions_filter_prompt` is used. |
| `buttonText` | `string` | `undefined` | Text shown in the button after the column count. |
| `columnListHeight` | `string` | `undefined` | Maximum height of the column list, applied when the list opens. When not set, half of the grid height and at least 200px. |
| `columnsAreaMaxHeight` | `string` | `'100%'` | Maximum height of the column list; a value other than `'100%'` takes precedence over `columnListHeight`. |
| `hideFilter` | `boolean` | `false` | Hides the filter input. |
| `filterCriteria` | `string` | `''` | Value that filters the column list. |
| `columnDisplayOrder` | `ColumnDisplayOrder` | `'DisplayOrder'` | Order of the columns in the list: `'DisplayOrder'` or `'Alphabetical'`. |
| `checkAllText` | `string` | `undefined` | Text of the button that checks all columns. When not set, the column actions default is used. |
| `uncheckAllText` | `string` | `undefined` | Text of the button that unchecks all columns. When not set, the column actions default is used. |
| `indentetion` | `number` | `30` | Indentation of the columns in the list based on their hierarchy level; passed to the column actions `indentation`. |
| `overlaySettings` | `OverlaySettings` | Auto position below the button, absolute scroll strategy, not modal, close on `Escape` and outside click | Overlay settings of the column list. |

`IgxGridToolbarAdvancedFilteringComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `overlaySettings` | `OverlaySettings` | `undefined` | Overlay settings passed to `openAdvancedFilteringDialog`. When not set, the dialog defaults are used. |

`IgxGridToolbarExporterComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `exportExcel` | `boolean` | `true` | Shows the Excel entry. |
| `exportCSV` | `boolean` | `true` | Shows the CSV entry. |
| `exportPDF` | `boolean` | `true` | Shows the PDF entry. |
| `filename` | `string` | `'ExportedData'` | File name of the export, without extension. |
| `overlaySettings` | `OverlaySettings` | Same as the hiding action | Overlay settings of the entry list. |

### Outputs

`IgxGridToolbarHidingComponent`, `IgxGridToolbarPinningComponent` and `IgxGridToolbarExporterComponent`:

| Name | Type | Description |
|---|---|---|
| `opening` | `EventEmitter<ToggleViewCancelableEventArgs>` | Emitted before the list opens. |
| `opened` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the list opens. |
| `closing` | `EventEmitter<ToggleViewEventArgs>` | Emitted before the list closes. |
| `closed` | `EventEmitter<ToggleViewEventArgs>` | Emitted after the list closes. |
| `columnToggle` | `EventEmitter<IColumnToggledEventArgs>` | Hiding and pinning only: emitted after a column is checked or unchecked in the list. |

`opening` and `opened` are emitted when the action button opens the list. `closing` and `closed` are emitted only when the action button closes it; closing with `Escape`, an outside click or an exporter entry does not emit them.

`IgxGridToolbarExporterComponent`:

| Name | Type | Description |
|---|---|---|
| `exportStarted` | `EventEmitter<IgxExporterEvent>` | Emitted before the export. Set `cancel` to `true` to stop it. The grid then emits `toolbarExporting` with the same arguments. |
| `exportEnded` | `EventEmitter<void>` | Emitted when the export ends. |

Grid (`IgxGridComponent`, `IgxTreeGridComponent`, `IgxHierarchicalGridComponent`; on `IgxPivotGridComponent` it is hidden from the public API):

| Name | Type | Description |
|---|---|---|
| `toolbarExporting` | `EventEmitter<IGridToolbarExportEventArgs>` | Emitted when an export is started from the toolbar exporter, after `exportStarted`. Set `cancel` to `true` to stop it. |

### Methods

| Signature | Description |
|---|---|
| `IgxGridToolbarHidingComponent.checkAll(): void` | Shows all columns in the list. Available after the list has been opened. |
| `IgxGridToolbarHidingComponent.uncheckAll(): void` | Hides all columns in the list. Available after the list has been opened. |
| `IgxGridToolbarPinningComponent.checkAll(): void` | Pins all columns in the list. Available after the list has been opened. |
| `IgxGridToolbarPinningComponent.uncheckAll(): void` | Unpins all columns in the list. Available after the list has been opened. |
| `IgxGridToolbarExporterComponent.export(type: 'excel' \| 'csv' \| 'pdf'): void` | Exports the grid in the format, with `filename`. Emits `exportStarted` and the grid `toolbarExporting`, and stops when one of them sets `cancel`. |

### Properties

| Name | Type | Description |
|---|---|---|
| `IgxGridToolbarComponent.nativeElement` | `HTMLElement` | The toolbar element. Read-only. |

### Types

| Name | Members | Description |
|---|---|---|
| `IgxExporterEvent` | `exporter: IgxBaseExporter`, `options: IgxExporterOptions`, `grid: GridType`, `cancel: boolean` | Arguments of `exportStarted`. `options` is a new `IgxExcelExporterOptions`, `IgxCsvExporterOptions` (CSV file type) or `IgxPdfExporterOptions` with `filename`. |
| `IgxExporterOptions` | `IgxCsvExporterOptions \| IgxExcelExporterOptions \| IgxPdfExporterOptions` | The exporter options types. |
| `IGridToolbarExportEventArgs` | `grid`, `exporter`, `options`, `cancel` | Arguments of the grid `toolbarExporting` event. |
| `IColumnToggledEventArgs` | `column: ColumnType`, `checked: boolean` | Arguments of `columnToggle`. |
| `IgxGridToolbarTemplateContext` | `$implicit: GridType` | Context of the row island toolbar template. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-grid-toolbar-title` (`IgxGridToolbarTitleComponent`) | None | Title area. |
| `igx-grid-toolbar-actions` (`IgxGridToolbarActionsComponent`) | None | Actions area. When declared, it replaces the default actions. |
| `igx-grid-toolbar-hiding` (`IgxGridToolbarHidingComponent`) | None | Column hiding action. |
| `igx-grid-toolbar-pinning` (`IgxGridToolbarPinningComponent`) | None | Column pinning action. |
| `igx-grid-toolbar-advanced-filtering` (`IgxGridToolbarAdvancedFilteringComponent`) | None | Advanced filtering action. Projected content replaces the default label. |
| `igx-grid-toolbar-exporter` (`IgxGridToolbarExporterComponent`) | None | Exporter action. Projected content, other than the entry texts, replaces the default label. |
| `excelText` / `excel-text` (`IgxExcelTextDirective`) | None | Content of the Excel entry of the exporter. |
| `csvText` / `csv-text` (`IgxCSVTextDirective`) | None | Content of the CSV entry of the exporter. |
| `pdfText` / `pdf-text` (`IgxPdfTextDirective`) | None | Content of the PDF entry of the exporter. |
| `igxGridToolbar` (`IgxGridToolbarDirective`) | `IgxGridToolbarTemplateContext` | On `igx-row-island`: the toolbar template of the child grids. The row island `toolbarTemplate` input sets it from code. |

Any other content projected into `igx-grid-toolbar` is rendered in the custom content area.

### Theming

The toolbar is styled with `grid-toolbar-theme()`: background, foreground and accent colors, title text color, bottom border color, and the background, text, hover and focus colors of the exporter drop-down list. The column lists use `column-actions-theme()` and the progress bar uses `progress-linear-theme()`.

## Accessibility

### ARIA support

- The toolbar has `role="presentation"`; it does not use the ARIA `toolbar` pattern, and its content keeps its own roles.
- The action buttons are native `button` elements with `type="button"` and a `title` from the resource strings.
- When `buttonText` is not set, or has only white space, the column hiding and pinning buttons have an `aria-label` made of their tooltip and the number of hidden or pinned columns, for example "Open column hiding dropdown, 0". When `buttonText` is set, they have no `aria-label`, and their visible content, the column count and `buttonText`, is their accessible name.
- The hiding and pinning lists use the ARIA of the column actions component.

### RTL support

The toolbar uses a flex layout with logical properties, so in RTL the title is on the right and the actions are on the left. The progress bar spans the full width.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Exporter entries and the keyboard | The exporter list entries are list items that react to clicks only; they are not focusable. |
| Exporter element ids | The exporter list and its entries have fixed ids (`btnExport`, `btnExportExcel`, `btnExportCsv`, `btnExportPdf`), so several exporters on a page repeat them. |
| No overflow menu | Actions that do not fit are not collected in a menu. |
| Progress of an export | The progress bar and the disabled button are reset only when the exporter emits `exportEnded`. |
| Closing events | `closing` and `closed` are not emitted when a list closes without the action button. |

## References

- [Grid toolbar topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/toolbar)
- [Grid README](../../../grid/README.md)
- [Hierarchical grid README](../../../hierarchical-grid/src/README.md)
- [Grid specification](../../../grid/specification.md)
- [Hierarchical grid specification](../../../hierarchical-grid/specification.md)
- [Column actions specification](../column-actions/column-actions.specification.md)
- [Column hiding specification](../column-actions/column-hiding.specification.md)
- [Column pinning specification](../column-actions/column-pinning.specification.md)
- [Advanced filtering specification](../filtering/advanced-filtering/specification.md)
- [Excel exporter specification](../services/excel/specification.md)
- [CSV exporter specification](../services/csv/specification.md)
- [PDF exporter specification](../services/pdf/specification.md)
- [Overlay specification](../../../../core/src/services/overlay/specification.md)
