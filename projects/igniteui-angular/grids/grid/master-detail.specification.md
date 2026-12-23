# Master-detail specification

- [Master-detail specification](#master-detail-specification)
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
    - [Expansion state](#expansion-state)
    - [Detail rows in the data view](#detail-rows-in-the-data-view)
    - [Feature integration](#feature-integration)
    - [Grid types](#grid-types)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-Master-Detail) and updated to the current implementation (22.4.0) |
| 2 | 2026-12-23 | The detail views of records that leave the data are destroyed (#17808) |

## Overview

Master-detail lets every data row of `igx-grid` act as a master row. When the user or the developer expands a master row, the grid renders a detail row under it with content from a developer-defined template. The template receives the data record of the master row, so it can show any layout related to the record, including another grid.

### Objectives

- Let developers define the detail content with a template that receives the master record.
- Let users expand and collapse master rows with the pointer and the keyboard.
- Keep the expansion state and the state of the rendered detail views when the grid scrolls, pages, sorts or filters.
- Work together with the other `igx-grid` features.

### Acceptance criteria

1. When a detail template is defined, every data row shows an expand indicator in the cell of the first visible column.
2. Expanding a master row renders a detail row directly under it with the detail template; collapsing it removes the detail row.
3. The expansion state is stored in `expansionStates` by row identifier and supports two-way binding.
4. A detail view keeps its state (for example the state of form controls in it) when it is scrolled out of view and back, and when its master row is collapsed and expanded again.
5. `rowToggle` is emitted before every expansion change made through the UI or `expandRow`, `collapseRow` and `toggleRow`, and the change can be canceled.

## User stories

### End-user stories

- As an end user, I want to expand a row to see its details, and collapse it to hide them.
- As an end user, I want to focus and use the elements inside the details, and move between them with the keyboard.
- As an end user, I want the rows I expanded to stay expanded when I scroll, sort, filter or page.

### Developer stories

- As a developer, I want to provide an arbitrary layout for the details of a record.
- As a developer, I want an expand indicator on each row, and to replace its icons with my own.
- As a developer, I want to expand and collapse rows through the API, including rows that are not in view.
- As a developer, I want to read, bind and persist the expansion state.
- As a developer, I want master-detail to work with the other grid features.

## Functionality

### End-user experience

Each data row shows an expand indicator at the start of the cell of the first visible column. Clicking the indicator expands or collapses the row. An expanded row is followed by a detail row that spans the width of the grid and shows the detail template. Clicking in a detail row makes it the active row of the grid. When the grid is grouped, the detail content is indented to the level of the group.

### Developer experience

Define the detail template with the `igxGridDetail` structural directive inside `igx-grid`. The implicit context is the data record of the master row:

```html
<igx-grid [data]="customers" primaryKey="ID" [height]="'600px'">
    <igx-column field="ContactName"></igx-column>
    <igx-column field="CompanyName"></igx-column>
    <ng-template igxGridDetail let-dataItem>
        <div class="contact-details">
            <span>{{ dataItem.Address }}</span>
            <span>{{ dataItem.City }}, {{ dataItem.Country }}</span>
        </div>
    </ng-template>
</igx-grid>
```

The template can also be set through the `detailTemplate` input:

```html
<igx-grid [data]="customers" primaryKey="ID" [detailTemplate]="customerDetails"></igx-grid>

<ng-template #customerDetails igxGridDetail let-dataItem>
    <span>{{ dataItem.Address }}</span>
</ng-template>
```

Replace the indicator icons with `igxRowExpandedIndicator` and `igxRowCollapsedIndicator`:

```html
<igx-grid [data]="customers" primaryKey="ID">
    <ng-template igxRowExpandedIndicator>
        <igx-icon>remove</igx-icon>
    </ng-template>
    <ng-template igxRowCollapsedIndicator>
        <igx-icon>add</igx-icon>
    </ng-template>
    <ng-template igxGridDetail let-dataItem>
        <span>{{ dataItem.Address }}</span>
    </ng-template>
</igx-grid>
```

Bind or set the expansion state, or call the API:

```html
<igx-grid [data]="customers" primaryKey="ID" [(expansionStates)]="expansionStates" (rowToggle)="onRowToggle($event)">
    <ng-template igxGridDetail let-dataItem>
        <span>{{ dataItem.Address }}</span>
    </ng-template>
</igx-grid>
```

```typescript
public expansionStates = new Map<any, boolean>([['ALFKI', true]]);

public onRowToggle(args: IRowToggleEventArgs) {
    if (args.rowKey === 'BERGS') {
        args.cancel = true;
    }
}

this.grid.expandRow('ALFKI');
this.grid.collapseRow('ALFKI');
this.grid.toggleRow('ANATR');
this.grid.expandAll();
this.grid.collapseAll();
```

There is no expand or collapse indicator in the header.

### Expansion state

- `expansionStates` is a `Map` of row identifier to `true` (expanded) or `false` (collapsed). The row identifier is the `primaryKey` value, or the data record when `primaryKey` is not set (see the [primary key specification](../core/src/primary-key.specification.md)).
- Rows that are not in the map use the default state, which is collapsed. `expandAll()` makes the default state expanded and clears the map; `collapseAll()` makes it collapsed and clears the map. Neither emits `rowToggle`.
- `expandRow`, `collapseRow`, `toggleRow`, the indicator click and the keyboard emit `rowToggle` before they change the state, unless the map already holds the requested state for that row. When the event is canceled, the state does not change. Otherwise the row is added to the map and `expansionStatesChange` is emitted.
- Setting `expansionStates` copies the given map, emits `expansionStatesChange` and re-renders the grid.
- The methods work for rows that are not in view, on another page or filtered out.
- The `expansion` feature of the state persistence directive saves and restores `expansionStates`. See the [state persistence specification](../core/src/state-persistence.specification.md).

### Detail rows in the data view

- The detail row is added to the data view after paging, so detail rows do not count as records for paging and do not change the number of records per page.
- `dataView` contains a record `{ detailsData: <master record> }` after each expanded master record. Row indexes (for example in `navigateTo`, `getRowByIndex` and `getCellByColumn`) count these detail rows.
- A detail view keeps the state of its template while its master record is in the data of the grid. The row can be scrolled out of view, on another page with local paging, filtered out, collapsed or in a collapsed group. With batch editing, a row with pending changes, such as an added row or a row with a new key, keeps its detail view too.
- When a record leaves the data, for example because its row is deleted, other data is bound or remote paging loads another page, its detail view is destroyed. A record that comes back gets a new detail view, with the initial state of the template. Records are matched by row identifier, so with `primaryKey` a new object with the same key keeps the detail view, and a record whose key is edited gets a new one.
- With remote virtualization (`totalItemCount`), the data holds only the loaded records, so the detail views of records that leave it are kept.
- All detail views are destroyed when the grid is destroyed.

### Feature integration

| Feature | Behavior |
|---|---|
| Sorting, filtering, grouping | Detail rows follow their master rows. Group rows have no detail rows. |
| Paging | Detail rows are not counted as records (see above). |
| Summaries | Detail rows are not summarized and do not change the position of the summary rows. |
| Column hiding, pinning, moving | The indicator moves to the cell of the new first visible column. |
| Multi-row layout | The indicator is rendered in the cell of the column layout with visible index 0. |
| Cell selection | Range selection and `getSelectedData()` skip detail rows. |
| Row selection | Detail rows have no row selector and are not highlighted when their master row is selected. |
| Search | Detail content is not searched. `findNext` and `findPrev` scroll to the matching master rows. |
| Editing | The indicator is hidden while its cell is in edit mode. When the indicator receives focus, the value of the cell in edit mode is committed. Deleting a master row removes its detail row; added rows can be expanded. |
| Row pinning | Pinned rows have no indicator in the pinned area, and the pinned area shows no detail rows. The indicator is shown on the row's ghost copy in the unpinned area. |
| Column auto-sizing | A column with `width="auto"` that holds the indicator is sized to fit the indicator and the content. |

### Grid types

Master-detail is available only in `igx-grid`. The tree grid and the hierarchical grid do not have `detailTemplate`; they use `expansionStates`, `expandRow`, `collapseRow`, `toggleRow`, `expandAll`, `collapseAll` and `rowToggle` (all declared on `IgxGridBaseDirective`) for their own row expansion. See the [tree grid specification](../tree-grid/specification.md) and the [hierarchical grid specification](../hierarchical-grid/specification.md).

### Localization

None. The detail template content is provided by the developer.

### Keyboard navigation

The other keys work as in the grid body (see the [grid specification](specification.md#keyboard-navigation)).

| Keys | Description |
|---|---|
| `Alt` + `ArrowDown` / `Alt` + `ArrowRight` | Expands the master row of the active cell. The active cell does not change. |
| `Alt` + `ArrowUp` / `Alt` + `ArrowLeft` | Collapses the master row of the active cell. The active cell does not change. |
| `ArrowDown` | From a cell of an expanded master row, activates its detail row and scrolls it fully into view. From an active detail row, activates the cell of the next row in the same column. |
| `ArrowUp` | From a cell of the row after a detail row, activates the detail row and scrolls it fully into view. From an active detail row, activates the cell of its master row in the same column. |
| `Ctrl` + `ArrowDown` / `Ctrl` + `ArrowUp` | From a cell, moves to the last or first data row, skipping detail rows. On an active detail row, the detail row stays active. |
| `Ctrl` + `Home` / `Ctrl` + `End` | Moves to the first or last data cell of the grid, skipping detail rows. |
| `Tab` / `Shift` + `Tab` | The grid does not handle `Tab` in the body. The browser moves the focus through the focusable elements of the detail template in DOM order. |

Key presses on elements inside the detail template are not handled by the grid navigation; for example `ArrowDown` in an input in the template does not move the active row.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `detailTemplate` | `TemplateRef<IgxGridMasterDetailContext>` | `undefined` | The detail template. When set, master-detail is enabled. When the grid contains a template marked with `igxGridDetail`, that template replaces the input value at content initialization. Declared on `IgxGridComponent`. |
| `expansionStates` | `Map<any, boolean>` | `new Map()` | Row identifier to expansion state. Contains only states that differ from the default. Supports two-way binding. Declared on `IgxGridBaseDirective`. |
| `rowExpandedIndicatorTemplate` | `TemplateRef<IgxGridRowTemplateContext>` | `undefined` | The icon of an expanded row. A template marked with `igxRowExpandedIndicator` is used when the input is not set. The group rows use it too. |
| `rowCollapsedIndicatorTemplate` | `TemplateRef<IgxGridRowTemplateContext>` | `undefined` | The icon of a collapsed row. A template marked with `igxRowCollapsedIndicator` is used when the input is not set. The group rows use it too. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `rowToggle` | `IRowToggleEventArgs` | Emitted before the expansion state of a row changes. Cancelable. |
| `expansionStatesChange` | `Map<any, boolean>` | Emitted after `expansionStates` changes. |

### Methods

| Signature | Description |
|---|---|
| `expandRow(rowID: any): void` | Expands the row with that identifier. |
| `collapseRow(rowID: any): void` | Collapses the row with that identifier. |
| `toggleRow(rowID: any): void` | Toggles the row with that identifier. |
| `expandAll(): void` | Expands all rows by making expanded the default state and clearing `expansionStates`. |
| `collapseAll(): void` | Collapses all rows by making collapsed the default state and clearing `expansionStates`. |

### Properties

| Name | Type | Description |
|---|---|---|
| `RowType.expanded` | `boolean` | Gets or sets the expansion state of the row. |

### Event arguments

| Name | Members | Description |
|---|---|---|
| `IRowToggleEventArgs` | `rowKey: any`, `expanded: boolean`, `event?: Event`, `cancel: boolean`, `owner`, `rowID: any` | `rowKey` is the row identifier, `expanded` is the state after the change, and `event` is the browser event when the change comes from the UI. `rowID` is **Deprecated** since 17.1.0; use `rowKey`. |
| `IgxGridMasterDetailContext` | `$implicit: any`, `index: number` | The context of the detail template: the master record and the index of the detail row in the data view. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxGridDetail` (`IgxGridDetailTemplateDirective`) | `IgxGridMasterDetailContext` | Marks the detail template. |
| `igxRowExpandedIndicator` (`IgxRowExpandedIndicatorDirective`) | `IgxGridRowTemplateContext` | The icon of an expanded row. The default icon is `tree_collapse`. |
| `igxRowCollapsedIndicator` (`IgxRowCollapsedIndicatorDirective`) | `IgxGridRowTemplateContext` | The icon of a collapsed row. The default icon is `tree_expand`. |

### Theming

The detail rows are styled with `grid-theme()`. The detail row container uses the row container styles (`igx-grid__tr-container`) and the `igx-grid__tr-container--active` modifier while it is the active row. See the [grid specification](specification.md#theming).

## Accessibility

### ARIA support

- The detail row container has `detail="true"`, an `id` of `<gridId>_<rowIndex>` and `data-rowindex`. It has no ARIA role.
- The expand indicator has no ARIA role, state or `tabindex`; it is operated with the pointer, or with `Alt` + arrow keys on any cell of the master row. A custom indicator template can add `role="button"`.
- Master rows and their cells have the ARIA attributes described in the [grid specification](specification.md#aria-support).

### RTL support

Master-detail has no right-to-left specific logic.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| `igx-grid` only | Not available in the tree grid, hierarchical grid or pivot grid. |
| No header indicator | There is no built-in UI to expand or collapse all rows. Use `expandAll()` and `collapseAll()`. |
| Tab inside details | Focus moves through the template in DOM order, as the browser does. Elements of detail rows that are virtualized out of view are not in the DOM and cannot receive focus. |
| Row indexes | Row indexes in the data view count the detail rows. |
| Remote virtualization | When `totalItemCount` is set, the detail views of removed records are kept until the grid is destroyed. |
| Unique identifiers | With `primaryKey`, the key values must be unique; without it, the states are kept by record reference, so replacing the record objects resets their state. |

## References

- [Grid README](README.md)
- [Master-detail documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/master-detail)
- [Grid specification](specification.md)
- [Primary key specification](../core/src/primary-key.specification.md)
- [State persistence specification](../core/src/state-persistence.specification.md)
- [Tree grid specification](../tree-grid/specification.md)
- [Hierarchical grid specification](../hierarchical-grid/specification.md)
