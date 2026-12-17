# Grid clipboard specification

- [Grid clipboard specification](#grid-clipboard-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-clipboard-interactions) and updated to the current implementation (22.4.0) |

## Overview

The grids copy the current selection to the system clipboard, so that the user can paste grid data into Excel or another program. The feature handles the native `copy` browser event: the grid writes the selected data as character-separated text (tab-separated by default) to the clipboard. Only copying is supported; the grid does not handle `cut` or `paste`.

### Objectives

- Copy the selected cells and columns with the standard copy shortcuts and the browser menu, without extra setup.
- Let the developer turn copying off, include or exclude the headers, apply or skip the column formatters, and change the separator.
- Let the developer change or cancel the copied data before it is written to the clipboard.

### Acceptance criteria

1. A `copy` event raised in the header row or the body of the grid copies the current cell selection and column selection to the clipboard as `text/plain`.
2. Copying is on by default and is turned off with `clipboardOptions.enabled`.
3. Nothing is copied by the grid while a cell is in edit mode, or when the event comes from the filtering row or a filtering cell; the browser default applies.
4. `gridCopy` is emitted with the data before it is written; when it is canceled, the grid does not call `preventDefault()` on the event, so the browser default applies.

## User stories

### End-user stories

- As an end user, I want to copy the selected cells with `Ctrl` + `C` (`Cmd` + `C` on macOS) or the browser menu, so that I can paste them into Excel or another program.
- As an end user, I want the column headers in the copied data, so that the pasted data is labeled.
- As an end user, I want to copy the text I type in the filtering row like in any other input.

### Developer stories

- As a developer, I want to turn the copy behavior of the grid on and off.
- As a developer, I want to choose whether the headers are copied and whether the column formatters are applied.
- As a developer, I want to set the separator of the copied values.
- As a developer, I want to change the copied data or cancel the copy in an event handler.

## Functionality

### End-user experience

The user selects cells (see [cell selection](selection/cell-selection.specification.md)) or columns (see [column selection](selection/column-selection.specification.md)) and copies them with the copy shortcut of the operating system or the copy command of the browser menu. The copied text has one line per row and the values separated by `clipboardOptions.separator`:

- The first line holds the column headers (`header`, or `field` when there is no header) when `copyHeaders` is `true`.
- Rows end with `\r\n`. When the copied data has a single column, the trailing `\r\n` is removed.
- A value that contains the separator, `\r` or `\n` is wrapped in double quotes. `null` and `undefined` values are copied as empty strings.
- When there is no selection, the active cell is copied if the cell selection mode is `single` or `none`; with the `multiple` mode and no selection, an empty string is copied.
- When columns are selected, all records of the selected columns (filtered and sorted) are copied. When cells are also selected, their values are added to the matching records as extra columns.
- Rows of the current page are copied when local paging is enabled. Master-detail rows are skipped.
- In a multi-row layout grid, selecting a cell of a column layout copies all columns of that layout.

### Developer experience

Copying works without setup. Change the defaults with the `clipboardOptions` input:

```html
<igx-grid [data]="data" [clipboardOptions]="clipboardOptions" (gridCopy)="onCopy($event)">
    <igx-column field="ProductName" header="Product"></igx-column>
    <igx-column field="UnitPrice" dataType="currency"></igx-column>
</igx-grid>
```

```typescript
public clipboardOptions: IClipboardOptions = {
    enabled: true,
    copyHeaders: true,
    copyFormatters: false,
    separator: ';'
};

public onCopy(event: IGridClipboardEvent) {
    // Change the copied records or cancel the grid copy.
    event.data = event.data.filter(record => record.Product !== 'Internal');
}
```

The grid reads `clipboardOptions` when the `copy` event fires, so changes to the bound object take effect on the next copy.

The selected data is also available without the clipboard: `getSelectedData(formatters?, headers?)` returns the cell selection and `getSelectedColumnsData(formatters?, headers?)` returns the column selection, as arrays of `{ [header or field]: value }` records.

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. |
| `igx-tree-grid` | Supported. |
| `igx-hierarchical-grid` | Supported for the root grid and the child grids; each grid copies its own selection. The grid that handles the event stops its propagation, so a parent grid does not overwrite the clipboard. `clipboardOptions` and `gridCopy` are also available on `igx-row-island`. |
| `igx-pivot-grid` | Supported. The copied values are the aggregated values, and the keys are always the column `field`; `copyHeaders` does not switch them to the column headers. |

### Localization

None. The copied values are formatted by the column formatters when `copyFormatters` is `true`; the built-in display formatting of the column data types (number, date, currency) is not applied.

### Keyboard navigation

The grid handles the native `copy` event and has no key handling of its own for it.

| Keys | Description |
|---|---|
| `Ctrl` + `C` / `Ctrl` + `Insert` | Raises the browser `copy` event (Windows and Linux); the grid copies the selection. |
| `Cmd` + `C` | Raises the browser `copy` event (macOS); the grid copies the selection. |

## API

### Inputs

Declared on `IgxGridBaseDirective`, available on all grids and on `igx-row-island`.

| Name | Type | Default | Description |
|---|---|---|---|
| `clipboardOptions` | `IClipboardOptions` | `{ enabled: true, copyHeaders: true, copyFormatters: true, separator: '\t' }` | The copy settings of the grid. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `gridCopy` | `EventEmitter<IGridClipboardEvent>` | Emitted when the grid handles a `copy` event, before the data is written to the clipboard. Not emitted when `clipboardOptions.enabled` is `false`, a cell is in edit mode, or the event comes from the filtering row or a filtering cell. Set `cancel` to `true` to skip the grid copy; change `data` to change the copied records. |

### Methods

| Signature | Description |
|---|---|
| `getSelectedData(formatters = false, headers = false): any[]` | Returns the cell selection as an array of records. `formatters` applies the column formatters; `headers` uses the column `header` (when set) as the key instead of the `field`. |
| `getSelectedColumnsData(formatters = false, headers = false): any[]` | Returns all records of the selected columns, with the same parameters as `getSelectedData`. |

### Properties

None.

### Types

| Name | Members | Description |
|---|---|---|
| `IClipboardOptions` | `enabled: boolean`, `copyHeaders: boolean`, `copyFormatters: boolean`, `separator: string` | Copy settings: whether copying is on, whether the header line is included, whether the column formatters are applied, and the value separator. |
| `IGridClipboardEvent` | `data: any[]`, `cancel: boolean` | The records to copy (keyed by header or field) and whether the grid copy is canceled. |

### Templates and directives

None.

### Theming

None. Copying has no visual parts.

## Accessibility

### ARIA support

None. Copying renders no elements and changes no ARIA attributes.

### RTL support

None. The copied values keep the visible column order regardless of the direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Copy only. | The grid does not handle `cut` or `paste`; pasting into the grid must be implemented by the developer. |
| No copy in edit mode. | While a cell is in edit mode the grid does not handle the event, so the browser copies the selected text of the editor. |
| The filtering row is excluded. | Copy events from the filtering row and filtering cells keep the browser default. |
| Canceling `gridCopy` keeps the browser default. | The grid does not call `preventDefault()`, so the browser copies its own text selection. |
| Embedded double quotes are not escaped. | A value is wrapped in double quotes only when it contains the separator or a line break; double quotes inside a value are copied as they are. |
| Copy needs a focused grid element. | The browser raises `copy` on the focused element; the grid handles it on its header row and body. |

## References

- [Grid README](../../grid/README.md)
- [Grid clipboard interactions documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/clipboard-interactions)
- [Cell selection specification](selection/cell-selection.specification.md)
- [Column selection specification](selection/column-selection.specification.md)
- [Grid selection specification](selection/grid-selection.specification.md)
- [MDN: copy event](https://developer.mozilla.org/en-US/docs/Web/API/Element/copy_event)
