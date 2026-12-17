# Grid editing specification

- [Grid editing specification](#grid-editing-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Objectives](#objectives)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
    - [Cell editing](#cell-editing)
    - [Row editing](#row-editing)
    - [Batch editing](#batch-editing)
    - [Editing events](#editing-events)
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
    - [Event arguments](#event-arguments)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-Editing) and updated to the current implementation (22.4.0) |

## Overview

The grids let the end user edit data in place. Cell editing edits one cell at a time and commits each value when the cell leaves edit mode. Row editing (`rowEditable`) edits several cells of a row, shows an overlay with the number of changes and **Cancel** and **Done** buttons, and commits all values of the row at once. Batch editing (`batchEditing`) keeps the committed changes in a transaction service instead of writing them to the data, so they can be undone, redone and committed together later.

The grid provides default editors based on the column `dataType` and lets the developer replace them with editor templates.

### Objectives

- Edit cell values with editors that match the column data type.
- Edit a whole row and commit or discard all of its changes at once.
- Accumulate changes in transactions, with undo and redo, and commit them later.
- Let the developer cancel each step of editing through events.

### Acceptance criteria

1. A cell of an editable column enters edit mode on double-click, `Enter` or `F2`, and its editor receives the focus.
2. `Enter` and `F2` commit the value and exit edit mode, `Escape` discards it and exits edit mode.
3. With `rowEditable`, the row edit overlay is shown for the edited row and commits or discards all changes of the row.
4. With `batchEditing`, changes are kept as transactions and do not modify the data until they are committed.
5. The editing events are emitted in a fixed order and the cancelable ones stop the related step.
6. Data operations that rebuild the view (sorting, filtering, grouping, paging, column moving, pinning and hiding) end editing and discard the pending changes.

## User stories

### End-user stories

- As an end user, I want to enter edit mode on double-click, `Enter` or `F2`, so that I can change a value.
- As an end user, I want the editor to be focused when the cell enters edit mode, so that I can type right away.
- As an end user, I want to commit the value with `Enter`, `F2`, `Tab` or by moving to another cell, so that I can keep working.
- As an end user, I want to discard my changes with `Escape`, so that I can undo a mistake.
- As an end user, I want to edit several cells of a row and confirm or cancel all of them at once, so that the record stays consistent.
- As an end user, I want to see how many changes I made and how many columns are hidden while I edit a row, so that I know what I am committing.

### Developer stories

- As a developer, I want to make a column editable, so that its cells can be edited.
- As a developer, I want to provide my own editor template, so that I can use a custom editor.
- As a developer, I want to enable row editing, so that changes are committed per row.
- As a developer, I want to customize the text and the buttons of the row edit overlay.
- As a developer, I want to enable batch editing, so that I can undo, redo and commit the changes later.
- As a developer, I want to be notified, and to cancel, when a cell or a row enters edit mode, is committed or exits edit mode.
- As a developer, I want to add, update and delete rows through the API.

## Functionality

### End-user experience

A cell in edit mode shows the default editor of its column data type, or the column `cellEditorTemplate`. The default editors are:

| Column `dataType` | Editor |
|---|---|
| `string`, `image` | `igxInput` text input |
| `number` | `igxInput` number input |
| `currency` | `igxInput` number input with the currency symbol as prefix or suffix |
| `percent` | `igxInput` number input with the formatted percent value as suffix |
| `boolean` | `igx-checkbox` |
| `date` | `igx-date-picker` in drop-down mode |
| `time` | `igx-time-picker` in drop-down mode |
| `dateTime` | `igxInput` with `igxDateTimeEditor` |

The editor receives the focus, and the text of text and number editors is selected. The editors are bound to a `FormControl` of the row form group, so validation runs while editing (see [Grid validation](validation.specification.md)).

The cell stays in edit mode when the grid is scrolled and when the user clicks outside the grid.

When row editing is enabled, the row edit overlay is shown under the edited row, or above it when there is no room below. The position stays the same while the grid is scrolled. The overlay is hidden while the edited row is scrolled out of view and is shown again when the row is back in view. Scrolling with the mouse wheel over the overlay scrolls the grid. The default overlay shows the text "You have {0} changes in this row and {1} hidden columns" and the **Cancel** and **Done** buttons. The columns that are not editable stay read-only in the edited row.

### Cell editing

A column is editable when its `editable` input is `true`. When `editable` is not set, the column is editable if the grid has `rowEditable` set. The primary key column is never editable when the grid has `rowEditable` or transactions enabled, as changing the key would corrupt the transaction state. Cells of a deleted row (batch editing) and of a pinned row's disabled copy cannot be edited.

A cell enters edit mode:

- on double-click;
- on `Enter` or `F2` when the cell is active;
- when it is activated by a click or by `Tab` while another cell is in edit mode, in which case the other cell is committed first;
- through the `editMode` property of the cell API.

A cell exits edit mode:

- with commit, on `Enter`, `F2`, `Tab` and `Shift` + `Tab`, and when another cell is activated;
- without commit, on `Escape`;
- without commit, when a data operation listed in [Interaction with other features](#interaction-with-other-features) runs.

The value is committed only when it differs from the original value. Otherwise the cell only exits edit mode. While a cell is in edit mode the arrow keys, `Home`, `End` and `Space` are left to the editor and do not move the active cell. `PageUp` and `PageDown` scroll the grid by a page; the cell stays in edit mode.

When row editing is not enabled, `Tab` and `Shift` + `Tab` commit the cell and move to the next or previous editable cell, also on the next or previous row, and put it in edit mode. On the last (first) editable cell they commit the cell and exit edit mode.

### Row editing

Row editing is enabled with `rowEditable` and requires a `primaryKey`. Without a primary key the grid logs the warning "The grid must have a `primaryKey` specified when using `rowEditable`!" and does not enter edit mode.

When a cell of a row enters edit mode, the row enters edit mode too and the row edit overlay opens. The changes of the cells are kept as pending changes until the row is committed or discarded.

The row is committed (`rowEdit`, `rowEditDone`, `rowEditExit`) when:

- the user clicks **Done**;
- the user presses `Enter` or `F2` while a cell of the row is in edit mode;
- the user clicks or moves to a cell of another row;
- `endEdit(true)` is called;
- a row is added with `addRow()` or deleted with `deleteRow()`.

The row is discarded (`rowEditExit` only) when:

- the user clicks **Cancel** or presses `Escape`;
- `endEdit(false)` is called;
- a data operation listed in [Interaction with other features](#interaction-with-other-features) runs.

Clicking a cell that is not editable in the edited row commits the cell in edit mode, if any, and keeps the row in edit mode.

While the row is in edit mode, `Tab` and `Shift` + `Tab` move only between the editable cells of the row and skip the columns that are not editable or hidden. `Tab` on the last editable cell moves the focus to the first focusable element of the overlay (an element with `igxRowEditTabStop`), and `Shift` + `Tab` on the first editable cell moves it to the last one. `Tab` on the last element of the overlay moves the focus back to the first editable cell of the row and puts it in edit mode, and `Shift` + `Tab` on the first element moves it to the last editable cell.

### Batch editing

With `batchEditing` set to `true` the grid uses a transaction service (`IgxTransactionService`; the tree grid uses a hierarchical one). Committed cell and row changes, added rows and deleted rows are kept as `UPDATE`, `ADD` and `DELETE` transactions instead of being written to `data`. The grid shows the pending values and marks changed rows with the `igx-grid__tr--edited` class and deleted rows with the `igx-grid__tr--deleted` class. The developer reads, undoes, redoes and commits the transactions through the `transactions` property. See the [Transaction service specification](../../../core/src/services/transaction/specification.md).

When row editing and batch editing are both enabled, all changes of the edited row become a single transaction when the row is committed.

### Editing events

The events are emitted in this order:

```mermaid
flowchart LR
    A[rowEditEnter] --> B[cellEditEnter] --> C[cellEdit] --> D[cellEditDone] --> E[cellEditExit] --> F[rowEdit] --> G[rowEditDone] --> H[rowEditExit]
```

The row events are emitted only when `rowEditable` is `true`. While a row is in edit mode, several cell sequences (`cellEditEnter` to `cellEditExit`) can run before the row is committed. `cellEdit` and `cellEditDone` are emitted only when the value changed. When the row is discarded, only `cellEditExit` and `rowEditExit` are emitted.

| Event | Emitted | Cancelable | Effect of canceling |
|---|---|---|---|
| `rowEditEnter` | Before a row enters edit mode. | Yes | Neither the row nor the cell enters edit mode. |
| `cellEditEnter` | Before a cell enters edit mode. | Yes | The cell does not enter edit mode. With row editing, the row stays in edit mode. |
| `cellEdit` | Before a changed cell value is committed. | Yes | The value is not committed and the cell and the row stay in edit mode. |
| `cellEditDone` | After a cell value is committed. | No | |
| `cellEditExit` | When a cell exits edit mode, with or without commit. | No | |
| `rowEdit` | Before the changes of a row are committed. | Yes | The changes are not committed and the row stays in edit mode. **Cancel** or `Escape` still discards them. |
| `rowEditDone` | After the changes of a row are committed. | No | |
| `rowEditExit` | When a row exits edit mode, with or without commit. | No | |

The `valid` argument of `cellEdit` and `rowEdit` tells whether the new value passes validation, so the handler can cancel the commit of invalid values.

The CRUD events `rowAdd` (cancelable) and `rowAdded` are emitted when a record is added through the add row UI (see [Add row](add-row.specification.md)); `addRow()` does not emit them. `rowDelete` (cancelable) and `rowDeleted` are emitted when a row is deleted with `deleteRow()` or the row `delete()` method.

### Interaction with other features

| Operation | Edit mode | Pending changes |
|---|---|---|
| Sorting, filtering, advanced filtering | Exits | Discarded |
| Grouping, expanding or collapsing a group | Exits | Discarded |
| Changing the page or the page size | Exits | Discarded |
| Column moving, pinning, unpinning and hiding | Exits | Discarded |
| Row pinning and unpinning | Exits | Discarded |
| Row dragging | Exits | Discarded |
| Search (`findNext`, `findPrev`) | Exits | Discarded |
| Changing the grid size (`--ig-size`) | Exits | Discarded |
| Column resizing | Stays in edit mode | Kept |
| `addRow()`, `deleteRow()` | Exits | Committed |
| Vertical or horizontal scrolling, click outside the grid | Stays in edit mode | Kept |

The summaries are recalculated after a row is committed.

### Grid types

- **Grid**: supports cell, row and batch editing.
- **Tree grid**: supports cell, row and batch editing. Batch editing uses a hierarchical transaction service. Deleting a parent row also deletes its children when `cascadeOnDelete` is `true` (default).
- **Hierarchical grid**: the root grid and each child grid support editing independently. Set the editing inputs on `igx-hierarchical-grid` for the root grid and on each `igx-row-island` for its child grids.
- **Pivot grid**: does not support editing. `rowEditable` always returns `undefined` and `batchEditing` always returns `false`.

### Developer experience

Cell editing:

```html
<igx-grid [data]="data" primaryKey="ProductID">
    <igx-column field="ProductName" [editable]="true"></igx-column>
    <igx-column field="UnitPrice" dataType="number" [editable]="true"></igx-column>
</igx-grid>
```

Row editing with a custom overlay text and buttons:

```html
<igx-grid [data]="data" primaryKey="ProductID" [rowEditable]="true" (rowEdit)="onRowEdit($event)">
    <igx-column field="ProductName"></igx-column>
    <ng-template igxRowEditText let-rowChangesCount>
        Changes: {{ rowChangesCount }}
    </ng-template>
    <ng-template igxRowEditActions let-endRowEdit>
        <button type="button" igxButton igxRowEditTabStop (click)="endRowEdit(false)">Discard</button>
        <button type="button" igxButton igxRowEditTabStop (click)="endRowEdit(true)">Apply</button>
    </ng-template>
</igx-grid>
```

```typescript
public onRowEdit(args: IGridEditEventArgs) {
    if (!args.valid) {
        args.cancel = true;
    }
}
```

A custom cell editor:

```html
<igx-column field="Category" [editable]="true">
    <ng-template igxCellEditor let-cell="cell">
        <igx-select [(ngModel)]="cell.editValue">
            @for (category of categories; track category) {
                <igx-select-item [value]="category">{{ category }}</igx-select-item>
            }
        </igx-select>
    </ng-template>
</igx-column>
```

Batch editing:

```html
<igx-grid #grid [data]="data" primaryKey="ProductID" [batchEditing]="true" [rowEditable]="true"></igx-grid>
<button type="button" igxButton [disabled]="!grid.transactions.canUndo" (click)="grid.transactions.undo()">Undo</button>
<button type="button" igxButton (click)="grid.transactions.commit(grid.data)">Commit</button>
```

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_row_edit_text` | You have {0} changes in this row and {1} hidden columns | Text of the default row edit overlay. `{0}` is the number of changes, `{1}` the number of hidden columns. |
| `igx_grid_row_edit_btn_cancel` | Cancel | **Cancel** button of the row edit overlay |
| `igx_grid_row_edit_btn_done` | Done | **Done** button of the row edit overlay |

The date, time and number editors use the grid `locale`.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Enter`, `F2` | On an active editable cell: enters edit mode. In edit mode: commits the cell, and with row editing also the row, and exits edit mode. |
| `Escape` | Discards the changes of the cell, and with row editing of the row, and exits edit mode. On a button of the row edit overlay: discards the row. |
| `Tab` | In edit mode: commits the cell and edits the next editable cell. With row editing, moves between the editable cells of the row and the elements of the overlay. |
| `Shift` + `Tab` | Same as `Tab`, in the opposite direction. |
| `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `Home`, `End` | In edit mode: handled by the editor; the active cell does not change. |
| `PageUp`, `PageDown` | In edit mode: scroll the grid by a page; the cell stays in edit mode and the active cell does not change. |

## API

### Inputs

On `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` and `igx-row-island`:

| Name | Type | Default | Description |
|---|---|---|---|
| `rowEditable` | `boolean` | `false` | Enables row editing. Requires `primaryKey`. Columns without an `editable` value become editable. |
| `batchEditing` | `boolean` | `false` | Keeps the changes in a transaction service instead of the data. |
| `rowEditTextTemplate` | `TemplateRef<IgxGridRowEditTextTemplateContext>` | `undefined` | Template of the overlay text. Also set with `igxRowEditText`. |
| `rowEditActionsTemplate` | `TemplateRef<IgxGridRowEditActionsTemplateContext>` | `undefined` | Template of the overlay buttons. Also set with `igxRowEditActions`. |
| `dataCloneStrategy` | `IDataCloneStrategy` | `DefaultDataCloneStrategy` | Strategy the grid and its transaction service use to clone records. |

On `igx-column`:

| Name | Type | Default | Description |
|---|---|---|---|
| `editable` | `boolean` | `undefined` | Whether the cells of the column can be edited. When not set, follows the grid `rowEditable`. Always `false` for the primary key column when row editing or transactions are enabled. |
| `cellEditorTemplate` | `TemplateRef<IgxCellTemplateContext>` | `undefined` | Template of the cell editor. Also set with `igxCellEditor`. The property name is `inlineEditorTemplate`. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `cellEditEnter` | `IGridEditEventArgs` | Before a cell enters edit mode. Cancelable. |
| `cellEdit` | `IGridEditEventArgs` | Before a changed cell value is committed. Cancelable. |
| `cellEditDone` | `IGridEditDoneEventArgs` | After a cell value is committed. |
| `cellEditExit` | `IGridEditDoneEventArgs` | When a cell exits edit mode. |
| `rowEditEnter` | `IGridEditEventArgs` | Before a row enters edit mode. Cancelable. |
| `rowEdit` | `IGridEditEventArgs` | Before the changes of a row are committed. Cancelable. |
| `rowEditDone` | `IGridEditDoneEventArgs` | After the changes of a row are committed. |
| `rowEditExit` | `IGridEditDoneEventArgs` | When a row exits edit mode. |
| `rowAdd` | `IRowDataCancelableEventArgs` | Before a record from the add row UI is added. Cancelable. Not emitted by `addRow()`. |
| `rowAdded` | `IRowDataEventArgs` | After a record from the add row UI is added. Not emitted by `addRow()`. |
| `rowDelete` | `IRowDataCancelableEventArgs` | Before a row is deleted with `deleteRow()` or the row `delete()` method. Cancelable. |
| `rowDeleted` | `IRowDataEventArgs` | After a row is deleted. |

### Methods

| Signature | Description |
|---|---|
| `endEdit(commit?: boolean, event?: FocusEvent \| MouseEvent \| KeyboardEvent): boolean` | Ends cell and row editing. With `commit` (default `true`) the changes are committed, otherwise discarded. Returns `true` when ending was canceled by an event handler. |
| `addRow(data: any): void` | Commits the edited row, if any, and adds a record to the end of the data (or an `ADD` transaction). Does not emit `rowAdd` or `rowAdded`. The tree grid has `addRow(data: any, parentRowID?: any)`. |
| `deleteRow(rowSelector: any): any` | Deletes the record with the specified primary key and returns it. Requires `primaryKey`. |
| `updateRow(value: any, rowSelector: any): void` | Updates the record with the specified primary key. Requires `primaryKey`. |
| `updateCell(value: any, rowSelector: any, column: string): void` | Updates a cell of the record with the specified primary key. Requires `primaryKey`. |
| `getRowData(rowSelector: any): any` | Returns the record with the specified primary key, including the records added as `ADD` transactions, or `{}` when there is none. Without `primaryKey` it returns `rowSelector`. |

The row and cell objects returned by the grid API (`getRowByIndex`, `getCellByColumn` and others) have `update()` and `delete()` methods and the `editMode` and `editValue` properties. See the [Public row API](public-row-api.specification.md) and [Public cell API](public-cell-api.specification.md) specifications.

### Properties

| Name | Type | Description |
|---|---|---|
| `transactions` | `TransactionService<Transaction, State>` | Read-only. The transaction service of the grid. With `batchEditing` set to `false` it does not keep transactions (`enabled` is `false`). |

### Event arguments

| Name | Members | Description |
|---|---|---|
| `IGridEditDoneEventArgs` | `rowKey`, `cellID`, `rowData`, `oldValue`, `newValue`, `column`, `owner`, `isAddRow`, `valid`, `event`; `rowID` and `primaryKey` (**Deprecated** since 17.1.0; use `rowKey`) | Arguments of the non-cancelable editing events. `rowData` is the committed record. |
| `IGridEditEventArgs` | `IGridEditDoneEventArgs` members and `cancel` | Arguments of the cancelable editing events. |
| `IRowDataEventArgs` | `rowData`, `rowKey`, `owner`; `data` (**Deprecated** since 17.1.0; use `rowData`); `primaryKey` (**Deprecated** since 17.1.0; use `rowKey`) | Arguments of `rowAdded` and `rowDeleted`. |
| `IRowDataCancelableEventArgs` | `IRowDataEventArgs` and `IGridEditEventArgs` members; `cellID`, `oldValue`, `newValue` and `isAddRow` are **Deprecated** | Arguments of `rowAdd` and `rowDelete`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxCellEditor` | `IgxCellTemplateContext` (`$implicit`: the value, `cell`, `formControl`, `additionalTemplateContext`) | Editor template of a column. |
| `igxRowEdit` | `IgxGridRowEditTemplateContext` (`rowChangesCount`, `endEdit`) | Replaces the whole content of the row edit overlay. |
| `igxRowEditText` | `IgxGridRowEditTextTemplateContext` (`$implicit`: number of changes) | Replaces the text of the overlay. |
| `igxRowEditActions` | `IgxGridRowEditActionsTemplateContext` (`$implicit`: `endEdit(commit, event?)`) | Replaces the buttons of the overlay. |
| `igxRowEditTabStop` | None | Marks an element of a custom overlay as reachable with `Tab` from the edited row. The element still needs to be focusable. `Escape` on it discards the row. |

### Theming

The editing states are styled with `grid-theme()`, for example `$cell-editing-background`, `$cell-editing-foreground`, `$cell-editing-focus-foreground`, `$cell-edited-value-color`, `$edit-mode-color` and `$edited-row-indicator`. The edited row has the `igx-grid__tr--edit` class and the cell in edit mode the `igx-grid__td--editing` class. The row edit overlay uses the `igx-banner` CSS classes.

## Accessibility

### ARIA support

- Each cell has `aria-readonly` set to `true` when it cannot be edited.
- The default editors of an invalid cell have `aria-invalid` and `aria-describedby` (see [Grid validation](validation.specification.md)).
- The row edit overlay buttons are native `<button>` elements.

### RTL support

Editing works in right-to-left layouts. The overlay and the editors follow the direction of the document.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Row editing requires `primaryKey`. | Without it, cells do not enter edit mode and a warning is logged. |
| The primary key column cannot be edited with row editing or transactions. | Changing the key would corrupt the transaction state. |
| Most data operations discard the pending changes. | See [Interaction with other features](#interaction-with-other-features). |
| The keys that enter and exit edit mode cannot be changed. | Handle `gridKeydown` to cancel the default key handling. |
| The pivot grid does not support editing. | |

## References

- [Grid README](../../grid/README.md)
- [Grid editing](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/editing), [Cell editing](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/cell-editing), [Row editing](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/row-editing) and [Batch editing](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/batch-editing) documentation
- [Add row specification](add-row.specification.md)
- [Grid validation specification](validation.specification.md)
- [Transaction service specification](../../../core/src/services/transaction/specification.md)
- [Primary key specification](primary-key.specification.md)
- [Action strip specification](../../../action-strip/specification.md)
