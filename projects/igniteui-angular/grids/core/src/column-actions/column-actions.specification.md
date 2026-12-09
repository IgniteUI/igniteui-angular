# Column actions specification

- [Column actions specification](#column-actions-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Column-Actions) and updated to the current implementation (22.4.0) |

## Overview

`igx-column-actions` (`IgxColumnActionsComponent`) is a list of the columns of a grid, each with a checkbox that controls one boolean state of the column. The action is chosen by a directive applied to the component: `igxColumnHiding` makes the checkboxes show and hide columns, and `igxColumnPinning` makes them pin and unpin columns. The component has a title, a filter input that narrows the list, and two buttons that check or uncheck every listed column.

The grid toolbar uses this component in `igx-grid-toolbar-hiding` and `igx-grid-toolbar-pinning`; it can also be placed anywhere in the page and bound to a grid.

### Objectives

- Give the end user one UI for changing a boolean column state, such as visibility or pinning, for many columns at once.
- Share the list, filter and bulk buttons between the hiding and the pinning UI, with the action supplied by a directive.

### Acceptance criteria

1. The component lists the columns of the bound `grid` that the applied action allows, with a checkbox per column that shows the state of the column.
2. A filter input above the list hides the columns whose header (or field) does not contain the typed text; it can be hidden with `hideFilter`.
3. Two buttons below the list check or uncheck all listed columns; each button is disabled when it has nothing to change.
4. `igxColumnHiding` and `igxColumnPinning` provide the action, the check state and the default button labels.

## User stories

### End-user stories

- As an end user, I want to see the grid columns in a list with a checkbox each, so that I can change the state of a column with one click.
- As an end user, I want to filter the list by typing part of a column header, so that I find a column quickly in a wide grid.
- As an end user, I want to check or uncheck all listed columns at once, so that I do not have to click each checkbox.
- As an end user, I want nested columns to be indented under their column group, so that I see the header structure.

### Developer stories

- As a developer, I want to show a list of columns that lets the end user hide and show them.
- As a developer, I want to show a list of columns that lets the end user pin and unpin them.
- As a developer, I want to place the column list outside the grid and bind it to a grid.
- As a developer, I want to set the title, the filter prompt, the button texts, the order and the height of the list.
- As a developer, I want to be notified when the end user toggles a column in the list.

## Functionality

### End-user experience

The component has three areas:

1. The header: the `title` (rendered only when it is not empty) and the filter input with `filterColumnsPrompt` as its placeholder (rendered unless `hideFilter` is `true`).
2. The column list: one checkbox per listed column, labeled with the column `header`, or the `field` when there is no header. A column of a column group is indented by `level * indentation` pixels. The list scrolls vertically when it is taller than `columnsAreaMaxHeight`.
3. The buttons: the uncheck-all button followed by the check-all button.

Which columns are listed:

- All columns of the grid, including column groups, in the order of the grid column collection, or sorted by header (or field) when `columnDisplayOrder` is `Alphabetical`.
- In a multi-row layout grid, only the column layouts are listed.
- Columns the action does not allow are not listed: `igxColumnHiding` leaves out columns with `disableHiding`, and `igxColumnPinning` leaves out columns with `disablePinning` and every column that is not at the top level (`level > 0`).
- Typing in the filter input sets `filterCriteria`. A column stays in the list when its header (or field) contains the text, case-insensitive, or when one of its descendants matches. The list updates on every keystroke; clearing the input restores the full list.

Clicking a checkbox performs the action on its column and emits `columnToggled`. The check-all and uncheck-all buttons perform the action on every column of the filtered list only. The uncheck-all button is disabled when all listed columns are unchecked, and the check-all button is disabled when all listed columns are checked; both are disabled when the list is empty.

The list follows changes made to the columns elsewhere (in code or by another UI): columns that are added, removed or reordered, and state changes such as hiding or pinning, are reflected in the list.

The action-specific behavior (what checked means, the button labels, and what happens to column groups) is described in the [column hiding](column-hiding.specification.md) and [column pinning](column-pinning.specification.md) specifications.

### Developer experience

Bind the component to a grid and apply one of the action directives:

```html
<igx-grid #grid [data]="data" [autoGenerate]="true"></igx-grid>

<igx-column-actions igxColumnHiding [grid]="grid" [title]="'Visible columns'"
    [filterColumnsPrompt]="'Filter columns'" (columnToggled)="onColumnToggled($event)">
</igx-column-actions>

<igx-column-actions igxColumnPinning [grid]="grid" [title]="'Pinned columns'"
    [columnDisplayOrder]="'Alphabetical'" [hideFilter]="true">
</igx-column-actions>
```

```typescript
public onColumnToggled(event: IColumnToggledEventArgs) {
    console.log(`${event.column.field} is now ${event.checked ? 'checked' : 'unchecked'}`);
}
```

The bulk actions are also available in code:

```typescript
@ViewChild(IgxColumnActionsComponent)
public columnActions: IgxColumnActionsComponent;

public showAll() {
    // With igxColumnHiding, "check" shows the columns.
    this.columnActions.checkAllColumns();
}
```

`uncheckAllText` and `checkAllText` override the button labels; when they are not set, the labels come from the applied directive and the grid resource strings.

Inside the grid toolbar, use `igx-grid-toolbar-hiding` and `igx-grid-toolbar-pinning`, which render a button that opens this component in a drop-down; see the [grid toolbar specification](../toolbar/specification.md).

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. |
| `igx-tree-grid` | Supported. |
| `igx-hierarchical-grid` | Supported. Bind the component to the root grid or to a child grid instance; each grid has its own columns. |
| `igx-pivot-grid` | Not supported. The pivot grid configures its columns through its dimensions; see the [pivot grid specification](../../../pivot-grid/specification.md). |

### Localization

The default button labels come from the grid resource strings of the bound grid. The filter prompt and the title have no default in the component; the toolbar components set them from resource strings (see the [grid toolbar specification](../toolbar/specification.md)).

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_hiding_check_all_label` | Show All | Check-all button label with `igxColumnHiding`. |
| `igx_grid_hiding_uncheck_all_label` | Hide All | Uncheck-all button label with `igxColumnHiding`. |
| `igx_grid_pinning_check_all_label` | Pin All | Check-all button label with `igxColumnPinning`. |
| `igx_grid_pinning_uncheck_all_label` | Unpin All | Uncheck-all button label with `igxColumnPinning`. |

The column labels are the column headers as set by the developer. The `Alphabetical` order uses `localeCompare` with the default locale of the browser.

### Keyboard navigation

The component uses native focus order; it has no key handling of its own except in the filter input.

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves focus through the filter input, the scrollable column list, each column checkbox, the uncheck-all button and the check-all button. |
| `Space` | On a focused checkbox, toggles the column, as a click does. |
| `Enter` | On a focused button, performs its action. In the filter input it does not submit a surrounding form. |

## API

### Inputs

`IgxColumnActionsComponent` (`igx-column-actions`):

| Name | Type | Default | Description |
|---|---|---|---|
| `grid` | `GridType` | `undefined` | The grid whose columns are listed. |
| `title` | `string` | `''` | The title above the filter input. Not rendered when empty. |
| `filterColumnsPrompt` | `string` | `''` | The placeholder of the filter input. |
| `filterCriteria` | `string` | `''` | The text that filters the column list. Bound two-way to the filter input. |
| `hideFilter` | `boolean` | `false` | Hides the filter input. |
| `columnDisplayOrder` | `ColumnDisplayOrder` | `'DisplayOrder'` | The order of the listed columns: `'DisplayOrder'` (the order of the grid column collection) or `'Alphabetical'` (by header, or field). |
| `columnsAreaMaxHeight` | `string` | `'100%'` | The maximum height of the column list. |
| `indentation` | `number` | `30` | The indentation, in pixels, per hierarchy level of a column in a column group. |
| `uncheckAllText` | `string` | `undefined` | The label of the uncheck-all button. When not set, the label of the applied directive is used. |
| `checkAllText` | `string` | `undefined` | The label of the check-all button. When not set, the label of the applied directive is used. |
| `id` | `string` | `'igx-column-actions-<n>'` | The `id` of the host element. Generated when not set. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `columnToggled` | `EventEmitter<IColumnToggledEventArgs>` | Emitted after the end user toggles the checkbox of a column, with the column and its new checked state. Not emitted by the check-all and uncheck-all buttons or by changes made in code. |

### Methods

| Signature | Description |
|---|---|
| `checkAllColumns(): void` | Checks all columns of the filtered list and performs the action of the applied directive on them. |
| `uncheckAllColumns(): void` | Unchecks all columns of the filtered list and performs the action of the applied directive on them. |

### Properties

| Name | Type | Description |
|---|---|---|
| `columnItems` | `QueryList<IgxCheckboxComponent>` | The checkboxes of the columns currently in the list. |

### Types

| Name | Members | Description |
|---|---|---|
| `IColumnToggledEventArgs` | `column: ColumnType`, `checked: boolean`, `owner?` | The arguments of `columnToggled`: the toggled column and its checked state after the action. |
| `ColumnDisplayOrder` | `'Alphabetical'`, `'DisplayOrder'` | The order of the column list. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxColumnHiding` (`IgxColumnHidingDirective`) | None | Applied to `igx-column-actions`. A checked column is visible; checking shows and unchecking hides the column. See the [column hiding specification](column-hiding.specification.md). |
| `igxColumnPinning` (`IgxColumnPinningDirective`) | None | Applied to `igx-column-actions`. A checked column is pinned; checking pins and unchecking unpins the column. Lists only top-level columns. See the [column pinning specification](column-pinning.specification.md). |
| `IgxColumnActionsBaseDirective` | None | The abstract base class of the action directives. It is exported, but its members are internal. |

### Theming

The component is styled with `column-actions-theme()` (background, foreground, accent color and title color). The component derives the themes of the checkboxes, the filter input, the buttons and the scrollbar it renders from those colors. Inside the grid toolbar the toolbar theme sets the column actions colors; see the [grid toolbar specification](../toolbar/specification.md).

## Accessibility

### ARIA support

- The filter input has `aria-describedby` set to the `id` of the title element (`<id>_title`).
- Each column checkbox is an `igx-checkbox`: a native `checkbox` input with `aria-checked` that follows the state of the column and `aria-labelledby` that points to the label with the column header.
- The buttons are native `button` elements with the button labels as their text, and are `disabled` when they have nothing to change.

### RTL support

The component follows the document direction for its layout. The indentation of nested columns is applied as `margin-left`, so in a right-to-left document nested columns are offset from the left edge.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| An action directive is required. | The component reads the check state, the action and the button labels from the applied directive; without `igxColumnHiding`, `igxColumnPinning` or another `IgxColumnActionsBaseDirective` it does not work. |
| No public API for custom actions. | `IgxColumnActionsBaseDirective` is exported, but its members are internal, so a custom action directive depends on internal API. |
| The bulk buttons act on the filtered list. | Columns hidden by the filter are not changed by the check-all and uncheck-all buttons. |
| A filtered list shows matching groups without their children. | A column group stays in the list when a descendant matches, but its non-matching children are not listed. |

## References

- [Grid README](../../../grid/README.md)
- [Column hiding documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/column-hiding)
- [Column pinning documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/column-pinning)
- [Column hiding specification](column-hiding.specification.md)
- [Column pinning specification](column-pinning.specification.md)
- [Grid toolbar specification](../toolbar/specification.md)
- [Multi-column headers specification](../headers/multi-column-headers.specification.md)
