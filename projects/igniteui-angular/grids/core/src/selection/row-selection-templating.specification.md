# Row selection templating specification

- [Row selection templating specification](#row-selection-templating-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (Row-Selection-Templating-(Grid-feature)) and updated to the current implementation (22.4.0) |

## Overview

The default row selectors of the grids are checkboxes: one in each data row, one in the header and, in `igx-grid` with grouping, one in each group row. Row selection templating lets developers replace each of them with any content. The templates receive a context with the selection state, which they use to render the state and to handle clicks. Selection itself is described in the [row selection specification](row-selection.specification.md).

### Objectives

1. Template the row selector with access to the row index, key and selected state.
2. Template the header selector with access to the selected and total row counts.
3. Template the group row selector with access to the selected and total counts of the group and the group record.
4. Set the templates as content children or through inputs.

### Acceptance criteria

1. An `ng-template` marked with `igxRowSelector`, `igxHeadSelector` or `igxGroupByRowSelector` replaces the matching default selector.
2. A template set through `rowSelectorTemplate`, `headSelectorTemplate` or `groupByRowSelectorTemplate` takes precedence over the content child.
3. The context values update when the selection changes.
4. Clicking a custom selector applies the default selection behavior of its container.

## User stories

### End-user stories

- As an end user, I want to see whether a row is selected in the custom row selector.
- As an end user, I want to see the index of the row in the custom row selector, when the developer shows it.
- As an end user, I want to select and deselect a row with the custom row selector.
- As an end user, I want to select and deselect all rows with the custom header selector.
- As an end user, I want to select and deselect the rows of a group with the custom group row selector.

### Developer stories

- As a developer, I want to template the row, header and group row selectors.
- As a developer, I want the templates to receive the selection state, so that I can render checked and indeterminate states.
- As a developer, I want to set the templates through inputs, so that I can switch them at runtime.

## Functionality

### End-user experience

The custom content is rendered in the selector containers instead of the default checkboxes. A click anywhere in a container applies the default behavior:

| Container | Click behavior |
|---|---|
| Row selector | Toggles the selection of the row; `Shift` + click selects a range in `'multiple'` mode. |
| Header selector | In `'multiple'` mode, selects all rows, or deselects them when all are selected. Nothing in `'single'` mode. |
| Group row selector | In `'multiple'` mode, selects all rows of the group, or deselects them when all are selected. Nothing in `'single'` mode. |

The containers are rendered when `rowSelection` is not `'none'` and `hideRowSelectors` is `false`. The header container, with its template, is also rendered in `'single'` mode.

### Developer experience

```html
<igx-grid #grid [data]="data" primaryKey="CompanyID" rowSelection="multiple">
    <igx-column field="CompanyID"></igx-column>
    <igx-column field="Country" [groupable]="true"></igx-column>

    <ng-template igxHeadSelector let-headContext>
        <igx-checkbox
            [readonly]="true"
            [checked]="headContext.selectedCount > 0 && headContext.selectedCount === headContext.totalCount"
            [indeterminate]="headContext.selectedCount > 0 && headContext.selectedCount !== headContext.totalCount">
        </igx-checkbox>
    </ng-template>

    <ng-template igxRowSelector let-rowContext>
        <span>{{ rowContext.index }}</span>
        <igx-switch [checked]="rowContext.selected"></igx-switch>
    </ng-template>

    <ng-template igxGroupByRowSelector let-groupContext>
        <igx-checkbox
            [readonly]="true"
            [checked]="groupContext.selectedCount > 0 && groupContext.selectedCount === groupContext.totalCount"
            [indeterminate]="groupContext.selectedCount > 0 && groupContext.selectedCount !== groupContext.totalCount">
        </igx-checkbox>
    </ng-template>
</igx-grid>
```

The templates can also be set through the inputs, for example to switch them at runtime:

```typescript
@ViewChild('customRowSelector', { read: TemplateRef })
public customRowSelector!: TemplateRef<IgxRowSelectorTemplateContext>;

public useCustomSelector(): void {
    this.grid.rowSelectorTemplate = this.customRowSelector;
}
```

The directives have context type guards, so the context members are type checked with `strictTemplates`.

A click in a custom selector bubbles to its container, which applies the default behavior. A template that changes the selection itself, for example with the hierarchical grid's `select()` or `selectAll()`, should stop the propagation of the click.

### Grid types

| Grid | Behavior |
|---|---|
| `igx-grid` | All three templates. |
| `igx-tree-grid` | `igxRowSelector` and `igxHeadSelector`. The row context has no indeterminate state for `'multipleCascade'`. |
| `igx-hierarchical-grid` | `igxRowSelector` and `igxHeadSelector`. Place the templates in `igx-row-island` for the child grids. The row context also has `select()` and `deselect()`, and the header context has `selectAll()` and `deselectAll()`. |
| `igx-pivot-grid` | Not supported; the pivot grid has no row selectors. |

### Localization

None. The custom content provides its own text.

### Keyboard navigation

None beyond [row selection](row-selection.specification.md#keyboard-navigation). The selector containers are not focusable; focusable content in a template is in the tab sequence of the page.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `rowSelectorTemplate` | `TemplateRef<IgxRowSelectorTemplateContext>` | `undefined` | The template of the row selectors. Falls back to the first `igxRowSelector` content child. Declared on `IgxGridBaseDirective`. |
| `headSelectorTemplate` | `TemplateRef<IgxHeadSelectorTemplateContext>` | `undefined` | The template of the header selector. Falls back to the first `igxHeadSelector` content child. Declared on `IgxGridBaseDirective`. |
| `groupByRowSelectorTemplate` | `TemplateRef<IgxGroupByRowSelectorTemplateContext>` | `undefined` | `igx-grid` only. The template of the group row selectors. Falls back to the first `igxGroupByRowSelector` content child. |

### Outputs

None.

### Methods

None.

### Properties

None.

### Types

| Name | Members | Description |
|---|---|---|
| `IgxRowSelectorTemplateDetails` | `index: number`, `key: any`, `rowID: any`, `selected: boolean`, `select?: () => void`, `deselect?: () => void` | `$implicit` of `IgxRowSelectorTemplateContext`. `index` is the index of the row across pages; in `igx-grid` with grouping, it is the index of the record in the filtered and sorted data. `key` is the row key. `rowID` is the row key; **Deprecated** since 15.1.0; use `key`. `select()` and `deselect()` exist only in the hierarchical grid; they call `selectRows()` / `deselectRows()` for the row and do not emit `rowSelectionChanging`. |
| `IgxHeadSelectorTemplateDetails` | `selectedCount: number`, `totalCount: number`, `selectAll?: () => void`, `deselectAll?: () => void` | `$implicit` of `IgxHeadSelectorTemplateContext`. `selectedCount` is the number of selected rows and `totalCount` the number of rows, both among the filtered rows and without deleted rows. `selectAll()` and `deselectAll()` exist only in the hierarchical grid; they call `selectAllRows()` / `deselectAllRows()` and do not emit `rowSelectionChanging`. |
| `IgxGroupByRowSelectorTemplateDetails` | `selectedCount: number`, `totalCount: number`, `groupRow: IGroupByRecord` | `$implicit` of `IgxGroupByRowSelectorTemplateContext`. `selectedCount` is the number of selected rows of the group, `totalCount` the number of rows of the group, and `groupRow` the group record. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxRowSelector` | `IgxRowSelectorTemplateContext` | Template for the row selectors. |
| `igxHeadSelector` | `IgxHeadSelectorTemplateContext` | Template for the header selector. |
| `igxGroupByRowSelector` | `IgxGroupByRowSelectorTemplateContext` | Template for the group row selectors (`igx-grid`). |

The templates must be direct content children of the grid or the row island.

### Theming

None. The selector containers keep their default size and padding; the custom content is styled by the application.

## Accessibility

### ARIA support

The containers keep `role="gridcell"` (row and group row selectors) and `role="columnheader"` (header selector). The default `aria-label` values of the checkboxes are not applied to custom content; the template provides its own labels and states.

### RTL support

No templating-specific RTL behavior.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Default click handling | A click in a template also toggles the selection through the container. Stop its propagation when the template handles the selection itself. |
| Tree grid indeterminate state | The row context does not expose the indeterminate state of `'multipleCascade'`. |
| `select()`, `deselect()`, `selectAll()`, `deselectAll()` | Available only in the hierarchical grid. They ignore the selection mode. |

## References

- [Grid README](../../../grid/README.md)
- [Hierarchical grid README](../../../hierarchical-grid/src/README.md)
- [Row selection documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/row-selection)
- [Row selection specification](row-selection.specification.md)
- [Grid selection specification](grid-selection.specification.md)
- [Group by specification](../grouping/specification.md)
- [Grid specification](../../../grid/specification.md)
- [Tree grid specification](../../../tree-grid/specification.md)
- [Hierarchical grid specification](../../../hierarchical-grid/specification.md)
