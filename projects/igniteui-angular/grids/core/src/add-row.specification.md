# Add row specification

- [Add row specification](#add-row-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Objectives](#objectives)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
    - [Primary key of the new record](#primary-key-of-the-new-record)
    - [Events](#events)
    - [Interaction with other features](#interaction-with-other-features)
    - [Grid types](#grid-types)
    - [Developer experience](#developer-experience)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-Add-Row) and updated to the current implementation (22.4.0) |

## Overview

The add row UI lets the end user insert a new record by filling its cells one after another, in the same way a row is edited. The UI is a temporary row that appears below the row it was started from and uses the row editing overlay. When the user confirms it, the record is added to the data and a snackbar confirms the addition and offers to scroll to the new record.

### Objectives

- Insert new records from wherever the user is in the grid, with the action strip, the keyboard or the API.
- Reuse the row editing experience to fill in the new record.
- Confirm the addition and let the user find the new record.
- Add records as siblings or children in hierarchical data.

### Acceptance criteria

1. The add row UI requires `rowEditable` and `primaryKey`.
2. The add row UI can be started from the action strip, with `Alt` + `+`, and with the API.
3. The add row UI appears below the row it was started from, and the first editable cell of the new row enters edit mode.
4. **Done**, `Enter` and `F2` commit the new record; **Cancel** and `Escape` discard it.
5. A committed record is added to the end of the data, or as an `ADD` transaction with batch editing.
6. After a commit a snackbar is shown, with a **SHOW** button when the new record is not in view.
7. The new record gets a generated primary key value.

## User stories

### End-user stories

- As an end user, I want to add a row of data, so that I can create a new record.
- As an end user, I want to start adding a row from wherever I am in the grid, so that I do not have to scroll to a specific place.
- As an end user, I want to fill in the new row cell after cell, the same way I edit a row.
- As an end user, I want to add a row as a sibling or as a child in hierarchical data, so that I control where it is inserted.
- As an end user, I want to cancel the addition, so that my input is discarded.
- As an end user, I want a confirmation when the row is added, and a way to scroll to it, so that I can check it.

### Developer stories

- As a developer, I want to enable adding rows from the action strip.
- As a developer, I want to start the add row UI through the API, so that I can use my own UI.
- As a developer, I want to prevent the add row UI from opening, or the new record from being committed.
- As a developer, I want to set my own primary key value for the new record.
- As a developer, I want to customize the text of the overlay and the content shown in an empty grid.

## Functionality

### End-user experience

The add row UI is a new row that appears below the row it was started from, with an animation, and behaves like a row in edit mode. It scrolls with the grid vertically and horizontally, and respects pinned columns and multi-row layouts. The first editable cell enters edit mode. The row editing overlay is shown with the **Cancel** and **Done** buttons. By default it shows no text; set `rowAddTextTemplate` (or `igxRowAddText`) to show one.

While the record is being filled in, it is not filtered, sorted or grouped. When it is committed, the record is added to the end of the data, the data operations apply to it, and a snackbar with the text "Row added" is shown in the grid for `snackbarDisplayTime` milliseconds. When the new record is not in view, the snackbar shows a **SHOW** button that scrolls to the record (changing the page when paging is enabled).

When the add row UI is started from a pinned row, the new row appears in the pinned area and the new record is pinned. When it is started from the disabled copy of a pinned row in the scrollable area, the new record is not pinned.

When the grid has no records and `rowEditable` is set, the empty grid message is shown with an **ADD ROW** button that starts the add row UI. Set `addRowEmptyTemplate` to replace the button.

When the add row UI is started for a row that is expanded (a master-detail row, a hierarchical grid row or a tree grid row), the row is collapsed first.

### Primary key of the new record

The grid generates a primary key value for the new record. The type is taken from the primary key value of the first record in the data, or from the `dataType` of the primary key column when the grid has no data:

- `string`: a new UUID;
- any other type: a negative number that decreases with each new record (`-1`, `-2`, ...).

The primary key column is not editable while row editing is enabled. To use other key values, change the record in the `rowAdd` handler (`args.rowData`). With remote data, the server often assigns the key when it creates the record. Without transactions, replace the key in the local record after the server responds. With batch editing, clear the `ADD` transactions with `transactions.clear()` after the server responds and add the records from the response to the data.

### Events

The add row UI emits the same events as row editing (see [Grid editing](editing.specification.md)), with `isAddRow` set to `true`, and the add row events:

1. `rowEditEnter` (cancelable), when the add row UI opens. Canceling it does not open the UI.
2. `cellEditEnter`, `cellEdit`, `cellEditDone`, `cellEditExit` for each cell.
3. `rowEdit` (cancelable), when the user commits.
4. `rowAdd` (cancelable, `IRowDataCancelableEventArgs`), before the record is added. Canceling it keeps the add row UI open.
5. `rowEditDone` and `rowEditExit`.
6. `rowAdded` (`IRowDataEventArgs`), after the record is added.

When the user discards the new row, only `cellEditExit` and `rowEditExit` are emitted.

### Interaction with other features

- Sorting, filtering, grouping, changing the page or the page size, and moving, pinning, unpinning or hiding a column close the add row UI and discard the new record.
- Committed records are included in filtering, sorting, grouping and summaries.
- With batch editing, the new record becomes one `ADD` transaction and all changes to it before the commit are merged into it.
- With multi-row layouts, the add row UI uses the layout of the columns.

### Grid types

- **Grid**: supports adding rows. **Add Child** is not available.
- **Tree grid**: supports adding a sibling or a child. A sibling is added under the same parent as the row it was started from, and a child is added to that row; the row is collapsed first. With flat data (`foreignKey`), the foreign key of a child is set to the primary key of the parent. In the action strip, **Add** is shown only for root rows and **Add Child** for all rows. `Alt` + `Shift` + `+` starts adding a child.
- **Hierarchical grid**: the root grid and each child grid support adding rows independently. A newly added record can be expanded after it is committed.
- **Pivot grid**: does not support adding rows. `beginAddRowById` and `beginAddRowByIndex` do nothing.

### Developer experience

Enable the action strip buttons:

```html
<igx-grid [data]="data" primaryKey="ID" [rowEditable]="true">
    <igx-action-strip>
        <igx-grid-editing-actions [addRow]="true"></igx-grid-editing-actions>
    </igx-action-strip>
</igx-grid>
```

```html
<igx-tree-grid [data]="data" primaryKey="ID" foreignKey="ParentID" [rowEditable]="true">
    <igx-action-strip #actionStrip>
        <igx-grid-editing-actions [addRow]="true" [addChild]="actionStrip.context?.level < 3"></igx-grid-editing-actions>
    </igx-action-strip>
</igx-tree-grid>
```

Set `asMenuItems` on `igx-grid-editing-actions` to show the buttons in the drop-down menu of the action strip.

Start the add row UI through the API:

```typescript
this.grid.beginAddRowById('ALFKI');           // under the row with primary key 'ALFKI'
this.grid.beginAddRowById(null);              // as the first record
this.grid.beginAddRowByIndex(10);             // at index 10 of the data view
this.treeGrid.beginAddRowById('ALFKI', true); // as a child of the row with primary key 'ALFKI'
this.treeGrid.beginAddRowByIndex(10, true);   // as a child of the row at index 10
this.grid.rowList.find(r => r.index === 1)?.beginAddRow(); // under the rendered row at index 1
```

Prevent the add row UI from opening:

```typescript
public onRowEditEnter(args: IGridEditEventArgs) {
    if (args.isAddRow) {
        args.cancel = true;
    }
}
```

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_snackbar_addrow_label` | Row added | Text of the snackbar shown after a row is added |
| `igx_grid_snackbar_addrow_actiontext` | SHOW | Button of the snackbar that scrolls to the new record |
| `igx_grid_add_row_label` | ADD ROW | Button shown in an empty grid |
| `igx_grid_row_edit_btn_cancel` | Cancel | **Cancel** button of the overlay |
| `igx_grid_row_edit_btn_done` | Done | **Done** button of the overlay |
| `igx_grid_actions_add_label` | Add | **Add** action of `igx-grid-editing-actions` |
| `igx_grid_actions_add_child_label` | Add Child | **Add Child** action of `igx-grid-editing-actions` |

### Keyboard navigation

The keyboard navigation in the add row UI is the same as in row editing (see [Grid editing](editing.specification.md#keyboard-navigation)). The grid body adds:

| Keys | Description |
|---|---|
| `Alt` + `+` | Starts the add row UI under the active row. `Alt` + `=` and `Alt` with the numpad `+` also work. The handler checks that `Shift` is not pressed. Requires `rowEditable`; otherwise a warning is logged. |
| `Alt` + `Shift` + `+` | Tree grid only: starts adding a child of the active row. In the other grids nothing happens. |
| `Enter`, `F2` | In the add row UI: commits the new record. |
| `Escape` | In the add row UI: discards the new record. |

## API

### Inputs

On `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` and `igx-row-island`:

| Name | Type | Default | Description |
|---|---|---|---|
| `rowEditable` | `boolean` | `false` | Required for the add row UI. |
| `snackbarDisplayTime` | `number` | `6000` | How long, in milliseconds, the snackbar shown after a row is added stays open. |
| `rowAddTextTemplate` | `TemplateRef<IgxGridEmptyTemplateContext>` | `undefined` | Text of the overlay while a row is added. Also set with `igxRowAddText`. |
| `addRowEmptyTemplate` | `TemplateRef<void>` | `undefined` | Replaces the **ADD ROW** button shown when the grid has no records. |

On `igx-grid-editing-actions`:

| Name | Type | Default | Description |
|---|---|---|---|
| `addRow` | `boolean` | `false` | Shows the **Add** action. In the tree grid it is shown only for root rows. |
| `addChild` | `boolean` | `false` | Shows the **Add Child** action for rows whose `hasChildren` is `true`: every tree grid row, and every hierarchical grid row when the grid has row islands. |

See the [Action strip specification](../../../action-strip/specification.md) for the other members of `igx-grid-editing-actions`.

### Outputs

| Name | Type | Description |
|---|---|---|
| `rowAdd` | `IRowDataCancelableEventArgs` | Before the new record is added. Cancelable. |
| `rowAdded` | `IRowDataEventArgs` | After the new record is added. |

The editing events (`rowEditEnter`, `cellEditEnter`, `cellEdit`, `cellEditDone`, `cellEditExit`, `rowEdit`, `rowEditDone`, `rowEditExit`) are also emitted, with `isAddRow` set to `true`.

### Methods

On the grid:

| Signature | Description |
|---|---|
| `beginAddRowById(rowID: any, asChild?: boolean): void` | Starts the add row UI under the row with the specified primary key, or as the first record when `rowID` is `null`. With `asChild` (tree grid), adds a child of that row; `asChild` with a `null` `rowID` logs a warning. Scrolls to the row when it is not in view. |
| `beginAddRowByIndex(index: number): void` | Starts the add row UI at the specified index of the data view (`0` to `dataView.length`). `0` adds the row as the first record. |
| `beginAddRowByIndex(index: number, asChild?: boolean): void` | Tree grid. With `asChild`, adds a child of the row at `index`. A `null` or negative index adds the row as the first record; with `asChild` it logs a warning instead. |
| `addRow(data: any): void` | Adds a record to the end of the data without the add row UI. Does not emit `rowAdd` or `rowAdded`. |

On the rendered row component (`IgxRowDirective`, from `rowList` or `dataRowList`). The row objects returned by `getRowByIndex()` and `getRowByKey()` do not have these methods:

| Signature | Description |
|---|---|
| `beginAddRow(): void` | Starts the add row UI under the row. |
| `beginAddChild(): void` | Tree grid row component (`IgxTreeGridRowComponent`). Starts adding a child of the row. |

### Properties

None.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxRowAddText` | `IgxGridEmptyTemplateContext` | Text of the overlay while a row is added. |
| `igxRowEditActions` | `IgxGridRowEditActionsTemplateContext` | Buttons of the overlay, shared with row editing. |
| `igxRowEdit` | `IgxGridRowEditTemplateContext` | Whole content of the overlay, shared with row editing. With batch editing, `rowChangesCount` is the number of columns with a `field` while a record that is still an uncommitted `ADD` transaction is edited. |

### Theming

The add row UI is styled with `grid-theme()` like a row in edit mode. The empty cells of the new row have the `igx-grid__td--new` class and use `$cell-new-color`. The snackbar is styled with `snackbar-theme()`.

## Accessibility

### ARIA support

The new row and its cells have the same roles and attributes as other rows (`row`, `gridcell`). The overlay buttons are native `<button>` elements. The action strip buttons are described in the [Action strip specification](../../../action-strip/specification.md).

### RTL support

The add row UI follows the direction of the document.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The add row UI requires `rowEditable` and `primaryKey`. | Without `rowEditable`, the action strip and `Alt` + `+` log a warning and the UI is not shown. |
| A committed record is added to the end of the data. | The add row UI only shows where the user started; the data operations decide where the record is displayed. |
| `beginAddRowById` and `beginAddRowByIndex` support only rows in the data view. | A row on another page or in a collapsed group logs a warning. |
| The pivot grid does not support adding rows. | |

## References

- [Grid README](../../grid/README.md), [Tree grid README](../../tree-grid/src/README.md)
- [Row adding documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/row-adding)
- [Grid editing specification](editing.specification.md)
- [Action strip specification](../../../action-strip/specification.md)
- [Row pinning specification](row-pinning.specification.md)
- [Transaction service specification](../../../core/src/services/transaction/specification.md)
