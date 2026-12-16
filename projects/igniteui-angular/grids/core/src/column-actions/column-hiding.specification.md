# Column hiding specification

- [Column hiding specification](#column-hiding-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Column-Hiding-Specification) and updated to the current implementation (22.4.0) |

## Overview

Column hiding lets the developer and the end user change which columns of a grid are visible at run time. A hidden column is not rendered: its header, cells, filter cell and summary are removed and the other columns take its place. The column keeps its settings (width, sorting, filtering, pinning), so showing it again restores it in its original position.

The developer hides a column with its `hidden` input or with the grid API. The end user hides columns through the column hiding UI: the `igx-column-actions` component with the `igxColumnHiding` directive, which the grid toolbar provides as `igx-grid-toolbar-hiding`, and the hide item of the Excel-style filtering menu.

### Objectives

- Let the developer hide and show columns declaratively and in code, and exclude columns from the hiding UI.
- Let the end user hide and show columns, search the column list, and see how many columns are hidden.
- Let the developer react to, or cancel, visibility changes made through the UI.

### Acceptance criteria

1. Setting `hidden` on a column removes it from the view; clearing it renders the column again in its original position.
2. The column hiding UI lists the columns without `disableHiding`, with a checkbox that is checked while the column is visible.
3. Toggling a column through the column hiding UI, the hide item of the Excel-style filtering menu or `toggleColumnVisibility` emits `columnVisibilityChanging` (cancelable) and `columnVisibilityChanged`.
4. Hiding a column group hides all its descendants; a column group is hidden when all its descendants are hidden.
5. `hiddenColumnsCount` returns the number of hidden columns, without column groups.

## User stories

### End-user stories

- As an end user, I want to show and hide grid columns through the UI, so that I see only the data I need.
- As an end user, I want to search the list of columns, so that I find a column quickly.
- As an end user, I want to know how many columns are hidden.
- As an end user, I want to show or hide all columns at once.

### Developer stories

- As a developer, I want to hide and show columns declaratively and in code.
- As a developer, I want to prevent the end user from hiding specific columns.
- As a developer, I want to place the column hiding UI in the grid toolbar or anywhere outside the grid.
- As a developer, I want to change the title, the filter prompt and the button texts of the column hiding UI.
- As a developer, I want to be notified before and after the end user changes the visibility of a column, and to cancel the change.

## Functionality

### End-user experience

The column hiding UI is the [column actions](column-actions.specification.md) list with the hiding action:

- A checked checkbox means the column is visible. Clicking it hides or shows the column immediately.
- The uncheck-all button (default label "Hide All") hides all listed columns, and the check-all button (default label "Show All") shows them. When the list is filtered, the buttons change only the listed columns. The buttons emit `columnVisibilityChanging` and `columnVisibilityChanged` for every listed column, including the columns that already have the target visibility.
- "Hide All" is disabled when all listed columns are hidden; "Show All" is disabled when all listed columns are visible.
- Columns with `disableHiding` are not listed, so the end user cannot hide or show them through this UI.
- Column groups are listed with their children indented. Hiding a group hides all its descendants and unchecks them; when all children of a group are hidden, the group is unchecked too.

In the grid toolbar, `igx-grid-toolbar-hiding` renders a button with an icon and the number of hidden columns (`hiddenColumnsCount`); the icon shows whether any column is hidden. The button opens the column hiding UI in a drop-down; see the [grid toolbar specification](../toolbar/specification.md).

The Excel-style filtering menu has a hide item for a column without `disableHiding`; see the [Excel-style filtering specification](../filtering/excel-style/specification.md).

When a column is hidden:

- An open cell or row edit is ended without committing the edit value.
- The filtering row is closed if it is open for that column.
- When all columns are hidden, the grid renders no headers, rows, row selectors or row drag indicators. The column widths are kept, so the columns get their widths back when they are shown.

### Developer experience

Hide a column declaratively, and keep a column out of the hiding UI:

```html
<igx-grid #grid [data]="data" (columnVisibilityChanging)="onVisibilityChanging($event)">
    <igx-column field="ID" [disableHiding]="true"></igx-column>
    <igx-column field="ContactName" [(hidden)]="contactHidden"></igx-column>
    <igx-column field="Phone" [hidden]="true"></igx-column>
</igx-grid>

<igx-column-actions igxColumnHiding [grid]="grid" [title]="'Visible columns'"></igx-column-actions>
```

```typescript
public contactHidden = false;

public onVisibilityChanging(event: IColumnVisibilityChangingEventArgs) {
    if (event.column.field === 'ContactName' && event.newValue) {
        event.cancel = true;
    }
}
```

In code, set `hidden` on the column, or call `toggleColumnVisibility` on the grid to raise the visibility events:

```typescript
const column = this.grid.getColumnByName('Phone');
column.hidden = false;

this.grid.toggleColumnVisibility({ column, newValue: true });
```

Setting `hidden` directly emits the `hiddenChange` output of the column, but not the grid visibility events.

In the grid toolbar:

```html
<igx-grid [data]="data">
    <igx-grid-toolbar>
        <igx-grid-toolbar-actions>
            <igx-grid-toolbar-hiding></igx-grid-toolbar-hiding>
        </igx-grid-toolbar-actions>
    </igx-grid-toolbar>
</igx-grid>
```

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. With grouping, `hideGroupedColumns` also hides the grouped columns; see the [group by specification](../grouping/specification.md). |
| `igx-tree-grid` | Supported. |
| `igx-hierarchical-grid` | Supported for the root grid and the child grids. The columns of a child grid are declared on its `igx-row-island`. |
| `igx-pivot-grid` | Not supported. The pivot grid shows and hides columns through its dimensions and values; see the [pivot grid specification](../../../pivot-grid/specification.md). |

In a multi-row layout grid, hiding a column of a column layout hides the whole layout, and the hiding UI lists only the column layouts; see the [multi-row layout specification](../multi-row-layout.specification.md).

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_hiding_check_all_label` | Show All | Check-all button of the column hiding UI. |
| `igx_grid_hiding_uncheck_all_label` | Hide All | Uncheck-all button of the column hiding UI. |
| `igx_grid_toolbar_hiding_title` | Visible columns | Default title of `igx-grid-toolbar-hiding`. |
| `igx_grid_toolbar_hiding_button_tooltip` | Open column hiding dropdown | Tooltip of the `igx-grid-toolbar-hiding` button. |
| `igx_grid_toolbar_actions_filter_prompt` | Filter columns list ... | Default filter prompt of the toolbar column hiding UI. |
| `igx_grid_excel_hide` | Hide column | Hide item of the Excel-style filtering menu. |
| `igx_grid_excel_show` | Show column | Show item of the Excel-style filtering menu, for a hidden column. |

### Keyboard navigation

Column hiding has no keyboard shortcuts in the grid. Keyboard navigation in the grid skips hidden columns. For the keys of the column hiding UI, see the [column actions specification](column-actions.specification.md#keyboard-navigation).

## API

### Inputs

`IgxColumnComponent` (`igx-column`, `igx-column-group`, `igx-column-layout`):

| Name | Type | Default | Description |
|---|---|---|---|
| `hidden` | `boolean` | `false` | Whether the column is hidden. Supports two-way binding with `hiddenChange`. For a column group, setting it to `true` hides all children; setting it to `false` shows all children, except in a collapsible group, where only the children that match the current expanded state (`visibleWhenCollapsed`) are shown. Reading it on a group returns `true` when all descendants are hidden. |
| `disableHiding` | `boolean` | `false` | Leaves the column out of the column hiding UI and the hide item of the Excel-style filtering menu. The column can still be hidden in code. |

### Outputs

`IgxColumnComponent`:

| Name | Type | Description |
|---|---|---|
| `hiddenChange` | `EventEmitter<boolean>` | Emitted when `hidden` changes, with the new value. |

Grid (`IgxGridBaseDirective`; `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid`, `igx-row-island`):

| Name | Type | Description |
|---|---|---|
| `columnVisibilityChanging` | `EventEmitter<IColumnVisibilityChangingEventArgs>` | Emitted before a column is hidden or shown through the column hiding UI, the Excel-style filtering hide item or `toggleColumnVisibility`. Set `cancel` to `true` to keep the current visibility. |
| `columnVisibilityChanged` | `EventEmitter<IColumnVisibilityChangedEventArgs>` | Emitted after a column is hidden or shown through the column hiding UI, the Excel-style filtering hide item or `toggleColumnVisibility`. |

### Methods

Grid:

| Signature | Description |
|---|---|
| `toggleColumnVisibility(args: IColumnVisibilityChangedEventArgs): void` | Hides (`newValue: true`) or shows (`newValue: false`) the column of the grid passed in `args.column`, and emits `columnVisibilityChanging` and `columnVisibilityChanged`. Does nothing when the column does not belong to the grid. |

### Properties

Grid:

| Name | Type | Description |
|---|---|---|
| `hiddenColumnsCount` | `number` | The number of hidden columns, without column groups. |
| `visibleColumns` | `IgxColumnComponent[]` | The columns that are not hidden, column groups included. |

### Event arguments

| Name | Members | Description |
|---|---|---|
| `IColumnVisibilityChangedEventArgs` | `column: any`, `newValue: boolean`, `owner?` | The column and its new `hidden` value: `true` when hiding, `false` when showing. |
| `IColumnVisibilityChangingEventArgs` | `column: any`, `newValue: boolean`, `cancel: boolean`, `owner?` | The arguments of `columnVisibilityChanging`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxColumnHiding` (`IgxColumnHidingDirective`) | None | Turns `igx-column-actions` into the column hiding UI. See the [column actions specification](column-actions.specification.md). |
| `igx-grid-toolbar-hiding` (`IgxGridToolbarHidingComponent`) | None | The toolbar button and drop-down with the column hiding UI. See the [grid toolbar specification](../toolbar/specification.md). |

### Theming

Column hiding has no styles of its own. The column hiding UI is styled with `column-actions-theme()` and the toolbar button with `grid-toolbar-theme()`.

## Accessibility

### ARIA support

Hidden columns are not rendered, so their headers and cells are not exposed to assistive technology. For the ARIA of the column hiding UI, see the [column actions specification](column-actions.specification.md#aria-support).

### RTL support

None. Hiding does not depend on the direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| `hidden` does not raise the grid events. | `columnVisibilityChanging` and `columnVisibilityChanged` are emitted only by the column hiding UI, the Excel-style filtering hide item and `toggleColumnVisibility`. |
| `disableHiding` affects only the UI. | A column with `disableHiding` can still be hidden by setting `hidden` or calling `toggleColumnVisibility`. |
| Hiding discards an open edit. | An open cell or row edit is ended without committing it. |

## References

- [Grid README](../../../grid/README.md)
- [Column hiding documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/column-hiding)
- [Column actions specification](column-actions.specification.md)
- [Grid toolbar specification](../toolbar/specification.md)
- [Excel-style filtering specification](../filtering/excel-style/specification.md)
- [Multi-column headers specification](../headers/multi-column-headers.specification.md)
- [Collapsible column groups specification](../headers/collapsible-column-groups.specification.md)
