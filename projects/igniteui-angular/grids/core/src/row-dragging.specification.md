# Row dragging specification

- [Row dragging specification](#row-dragging-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Objectives](#objectives)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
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
| 1 | 2026-12-04 | Moved from the wiki (Row-Dragging) and updated to the current implementation (22.4.0) |

## Overview

Row dragging lets the end user drag a grid row by its drag handle and drop it on another element, which receives the row and processes its data, for example to move it to another grid or to reorder the rows. The grid shows a drag handle on each row, creates a ghost of the row while it is dragged, and emits events when the drag starts and ends. The drop logic belongs to the application, which uses `igxDrop` on the drop target.

### Objectives

- Drag a grid row by its drag handle and pass its data to a drop target.
- Show a ghost of the dragged row while it is dragged.
- Let the developer react to the start and the end of the drag, and cancel the start.
- Let the developer customize the drag handle icon and the ghost.

### Acceptance criteria

1. With `rowDraggable` set to `true`, each data row shows a drag handle before its cells.
2. A row can be dragged only by its drag handle.
3. While a row is dragged, a ghost of the row follows the pointer, and the dragged row has the `igx-grid__tr--drag` class.
4. `rowDragStart` is emitted when the drag starts and can be canceled. `rowDragEnd` is emitted when the row is released or the drag is canceled.
5. `Escape` cancels the drag.
6. The ghost does not have the selected or active styles of the row and its cells.

## User stories

### End-user stories

- As an end user, I want to drag a grid row and drop it on another part of the UI, so that its data is passed there.
- As an end user, I want to see a ghost of the row while I drag it.
- As an end user, I want a clear indication whether I can drop the row where the pointer is.
- As an end user, I want to cancel the drag with `Escape`.
- As an end user, I do not want the ghost to show the selection or the active cell of the dragged row.

### Developer stories

- As a developer, I want to enable row dragging with one property.
- As a developer, I want to define drop areas and process the data of the dropped row.
- As a developer, I want to be notified when a row drag starts and ends, and to cancel the start.
- As a developer, I want to change the drag handle icon and the ghost for all rows.
- As a developer, I want to cancel a drag in progress.

## Functionality

### End-user experience

When `rowDraggable` is `true`, a drag handle with the `drag_indicator` icon is shown before the cells of each data row, and an empty area of the same width is shown in the header row. Group rows show an invisible placeholder in the same place, so the columns stay aligned.

The user presses the drag handle and moves the pointer to start the drag. Clicking the drag handle does not select the row. When the drag starts:

- editing ends and the pending changes are discarded;
- a ghost of the row is created, as wide as the grid and as high as the row, without the selected and active styles; with `igxRowDragGhost` the ghost shows the custom template instead;
- the dragged row gets the `igx-grid__tr--drag` class, and the drag handles of the other rows are hidden (`igx-grid__drag-indicator--off`).

When the user releases the row over a drop area (`igxDrop`), the drop area handles the drop and the ghost is removed. When the row is released outside a drop area, the ghost is removed. A `dragEnd` handler of the drag directive (`dragDirective` in the event arguments) can call its `transitionToOrigin()` method to animate the ghost back to the row first. Pressing `Escape` during the drag, or calling `cancelDrag()` of the drag directive, cancels the drag as a release outside a drop area. In all cases `rowDragEnd` is emitted once.

The grid does not change its data when a row is dropped. The application adds, removes or moves the records, for example in the `dropped` handler of `igxDrop`. Whether the pointer is over a valid drop area can be shown by changing the ghost or the drop area in the `enter` and `leave` events of `igxDrop`.

### Interaction with other features

- **Editing**: starting a drag ends editing and discards the pending changes.
- **Selection**: the dragged row and its cells keep their selection in the grid; the ghost has no selection styles.
- **Column moving, pinning and hiding**: the dropped row data is not affected; `dragData.data` is the record.
- **Sorting, filtering, grouping**: sorted, filtered and grouped rows can be dragged. Group rows and headers cannot be dragged.
- **Row pinning**: pinned rows have a drag handle like the other rows.

### Grid types

- **Grid**: supports row dragging.
- **Tree grid**: rows on every level can be dragged.
- **Hierarchical grid**: rows on every level can be dragged; set `rowDraggable` on `igx-row-island` for the child grids. The ghost is moved by the width of the expand indicator.
- **Pivot grid**: does not support row dragging. `rowDraggable` always returns `false`.

### Developer experience

```html
<igx-grid #sourceGrid [data]="data" primaryKey="ID" [rowDraggable]="true"
    (rowDragStart)="onRowDragStart($event)">
    <igx-column field="Name"></igx-column>
    <ng-template igxDragIndicatorIcon>
        <igx-icon>drag_handle</igx-icon>
    </ng-template>
    <ng-template igxRowDragGhost let-data>
        <div class="row-ghost">Moving {{ data.Name }}</div>
    </ng-template>
</igx-grid>

<igx-grid #targetGrid [data]="targetData" primaryKey="ID" igxDrop (dropped)="onDropAllowed($event)">
</igx-grid>
```

```typescript
public onRowDragStart(args: IRowDragStartEventArgs) {
    if (args.dragData.data.Locked) {
        args.cancel = true;
    }
}

public onDropAllowed(args: IDropDroppedEventArgs) {
    const row: RowType = args.dragData;
    this.targetGrid.addRow(row.data);
    this.sourceGrid.deleteRow(row.key);
}
```

### Localization

None. The feature has no text.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Escape` | While a row is dragged: cancels the drag and emits `rowDragEnd`. |

Rows cannot be dragged with the keyboard.

## API

### Inputs

On `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` and `igx-row-island`:

| Name | Type | Default | Description |
|---|---|---|---|
| `rowDraggable` | `boolean` | `false` | Shows the drag handles and enables row dragging. Returns `false` while the grid has no visible columns. |
| `dragIndicatorIconTemplate` | `TemplateRef<IgxGridEmptyTemplateContext>` | `undefined` | Template of the drag handle icon. Also set with `igxDragIndicatorIcon`. |
| `dragGhostCustomTemplate` | `TemplateRef<IgxGridRowDragGhostContext>` | `undefined` | Template of the ghost. Also set with `igxRowDragGhost`. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `rowDragStart` | `IRowDragStartEventArgs` | When the drag of a row starts, after the pointer moves past the drag tolerance. Cancelable; canceling it removes the ghost and ends the drag. |
| `rowDragEnd` | `IRowDragEndEventArgs` | When the row is released or the drag is canceled, before the drop area receives the drop. |

### Methods

None.

### Properties

None. The `dragDirective` of the event arguments is the `IgxDragDirective` of the drag handle; its `cancelDrag()` method cancels the drag in progress.

### Event arguments

| Name | Members | Description |
|---|---|---|
| `IRowDragStartEventArgs` | `dragDirective`, `dragData`, `dragElement`, `owner`, `cancel` | `dragData` is the `RowType` of the dragged row, `dragElement` its element, `owner` the grid. |
| `IRowDragEndEventArgs` | `dragDirective`, `dragData`, `dragElement`, `owner`, `animation` | `animation` is always `false`; the grid does not read it. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxDragIndicatorIcon` | `IgxGridEmptyTemplateContext` | Icon of the drag handle of all rows. |
| `igxRowDragGhost` | `IgxGridRowDragGhostContext` (`$implicit` and `data`: the record, `grid`) | Content of the ghost. |
| `igxDrop` | None | Directive of the drop target, from `igniteui-angular/directives`. Its `dropped` event receives the `RowType` of the row as `dragData`. See the [Drag and drop specification](../../../directives/src/directives/drag-drop/specification.md). |

### Theming

Row dragging is styled with `grid-theme()`: `$row-drag-color` for the drag handle, and `$row-ghost-background` and `$row-ghost-border-color` for the ghost. The ghost has the `igx-grid__tr--ghost` class, the dragged row the `igx-grid__tr--drag` class, and the drag handle the `igx-grid__drag-indicator` class.

## Accessibility

### ARIA support

The drag handle of a row has `role="gridcell"` and the area above the drag handles in the header row has `role="columnheader"`. Row dragging has no other ARIA support and cannot be done with the keyboard.

### RTL support

The drag handle is shown at the start of the row and follows the direction of the document.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The grid does not handle the drop. | The application updates the data, for example in the `dropped` event of `igxDrop`. |
| Rows are dragged only with a pointer. | There is no keyboard alternative. |
| Starting a drag discards the pending edit changes. | Commit the changes before dragging, for example with `endEdit(true)`. |
| A row can be dragged only by its drag handle. | |
| The pivot grid does not support row dragging. | |

## References

- [Grid README](../../grid/README.md)
- [Row dragging documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/row-drag)
- [Drag and drop specification](../../../directives/src/directives/drag-drop/specification.md)
- [Grid editing specification](editing.specification.md)
