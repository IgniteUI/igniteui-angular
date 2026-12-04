# Collapsible column groups specification

- [Collapsible column groups specification](#collapsible-column-groups-specification)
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
| 1 | 2026-12-04 | Moved from the wiki (igxGrid-Collapsible-Column-Groups) and updated to the current implementation (22.4.0) |

## Overview

A collapsible column group shows a different set of its child columns when it is collapsed than when it is expanded. The end user switches between the two sets with an indicator in the group header. Each child column declares the set it belongs to with `visibleWhenCollapsed`: `true` for the collapsed set, `false` for the expanded set. Children without the setting are shown in both states. The collapsed set usually summarizes the expanded one, for example a single column with a template that combines the values of several expanded columns.

Collapsible column groups build on [multi-column headers](multi-column-headers.specification.md).

### Objectives

- Let the end user collapse a column group to see fewer, summary columns, and expand it to see the details.
- Let the developer choose which child columns are shown in each state, set the initial state, and change the indicator.

### Acceptance criteria

1. A column group with `collapsible` set to `true`, and at least one child with `visibleWhenCollapsed` set to `true` and one with `false`, renders an expand and collapse indicator in its header.
2. When the group is expanded, the children with `visibleWhenCollapsed` set to `false` are shown and those with `true` are hidden; when it is collapsed, the opposite. Children without `visibleWhenCollapsed` are always shown.
3. Clicking the indicator, the keyboard and the `expanded` input toggle the state, and `expandedChange` is emitted.
4. The indicator can be replaced with a template.

## User stories

### End-user stories

- As an end user, I want to collapse and expand a column group through its header, so that I hide less important columns or show more details.
- As an end user, I want a collapsed group to show summary columns, so that the grid is narrower but still informative.
- As an end user, I want to expand and collapse a column group with the keyboard.

### Developer stories

- As a developer, I want to make a column group collapsible.
- As a developer, I want to set whether a group is expanded or collapsed initially.
- As a developer, I want to choose which columns are shown when the group is collapsed and which when it is expanded.
- As a developer, I want to define the collapsed columns with templates that combine or format the data of the expanded columns.
- As a developer, I want to change the expand and collapse indicator.

## Functionality

### End-user experience

- The header of a collapsible group shows an indicator before the header text: by default a collapse icon while the group is expanded and an expand icon while it is collapsed.
- Clicking the indicator collapses or expands the group. Pressing the pointer on the indicator does not start a column drag.
- The children of the group are shown or hidden according to the new state, and the group header width changes to the width of the shown children.
- Expanding or collapsing ends an open cell or row edit without committing it, because the children change their visibility.

### Developer experience

```html
<igx-grid [data]="data">
    <igx-column-group header="Address Information" [collapsible]="true" [(expanded)]="addressExpanded">
        <igx-column field="Address" [visibleWhenCollapsed]="false"></igx-column>
        <igx-column field="City" [visibleWhenCollapsed]="false"></igx-column>
        <igx-column field="Country" [visibleWhenCollapsed]="false"></igx-column>
        <igx-column field="FullAddress" header="Address" [visibleWhenCollapsed]="true">
            <ng-template igxCell let-cell="cell">
                {{ cell.row.data.Address }}, {{ cell.row.data.City }}, {{ cell.row.data.Country }}
            </ng-template>
        </igx-column>
    </igx-column-group>
</igx-grid>
```

```typescript
public addressExpanded = true;
```

Replace the indicator with an `igxCollapsibleIndicator` template in the group, or set `collapsibleIndicatorTemplate`:

```html
<igx-column-group header="General Information" [collapsible]="true">
    <ng-template igxCollapsibleIndicator let-column="column">
        <igx-icon>{{ column.expanded ? 'remove' : 'add' }}</igx-icon>
    </ng-template>
    <igx-column field="CompanyName" [visibleWhenCollapsed]="true"></igx-column>
    <igx-column field="ContactName" [visibleWhenCollapsed]="false"></igx-column>
</igx-column-group>
```

A column group can be a child of a collapsible group and have `visibleWhenCollapsed` itself; it is then shown or hidden as a whole. Adding or removing children at run time, and changing `visibleWhenCollapsed`, applies the current state again.

Setting `collapsible` to `false` shows all children.

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. |
| `igx-tree-grid` | Supported. |
| `igx-hierarchical-grid` | Supported for the root grid and the child grids; declare the groups inside `igx-row-island` for child grids. |
| `igx-pivot-grid` | Not supported. The pivot grid expands and collapses its column dimensions instead; see the [pivot grid specification](../../../pivot-grid/specification.md). |

### Localization

None. The indicator is an icon, and the column texts are set by the developer.

### Keyboard navigation

These keys work on the active header of a collapsible group (see the header navigation in the [multi-column headers specification](multi-column-headers.specification.md#keyboard-navigation)).

| Keys | Description |
|---|---|
| `Alt` + `ArrowRight` / `Alt` + `ArrowDown` | Expands the group. |
| `Alt` + `ArrowLeft` / `Alt` + `ArrowUp` | Collapses the group. |

## API

### Inputs

`IgxColumnGroupComponent` (`igx-column-group`):

| Name | Type | Default | Description |
|---|---|---|---|
| `collapsible` | `boolean` | `false` | Makes the group collapsible. Reading it returns `true` only when it is set and the direct children include at least one with `visibleWhenCollapsed` set to `true` and one with `false`. Setting it to `false` shows all children. |
| `expanded` | `boolean` | `true` | Whether the group is expanded. Applied only while the group is collapsible. Supports two-way binding with `expandedChange`. |
| `collapsibleIndicatorTemplate` | `TemplateRef<IgxColumnTemplateContext>` | `undefined` | A custom template for the indicator. Set from an `igxCollapsibleIndicator` template in the group when one is declared. |

`IgxColumnComponent` (`igx-column`, `igx-column-group`):

| Name | Type | Default | Description |
|---|---|---|---|
| `visibleWhenCollapsed` | `boolean` | `undefined` | `true` to show the column only while its parent group is collapsed, `false` to show it only while the group is expanded. When not set, the column is shown in both states. |

### Outputs

`IgxColumnGroupComponent`:

| Name | Type | Description |
|---|---|---|
| `expandedChange` | `EventEmitter<boolean>` | Emitted when `expanded` is set, by the indicator, the keyboard or code, with the new value. |

### Methods

None.

### Properties

None beyond the inputs.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxCollapsibleIndicator` | `IgxColumnTemplateContext` (`$implicit`: the column group, `column`) | A custom template for the expand and collapse indicator, declared inside `igx-column-group`. Read `column.expanded` to render the state. |

### Theming

The indicator is styled with `grid-theme()`: `$expand-icon-color` and `$expand-icon-hover-color`. The header of a collapsible group has the `igx-grid-th--collapsible` class and the indicator the `igx-grid-th__expander` class.

## Accessibility

### ARIA support

The group header (`role="columnheader"`) has `aria-expanded` set to the `expanded` state of the group; it changes when the group is expanded or collapsed. The indicator is not focusable; the state is changed with the keyboard from the active group header.

### RTL support

The indicator is rendered before the header text and follows the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The state is applied through `hidden`. | Expanding and collapsing set `hidden` on the children that have `visibleWhenCollapsed`. The hidden columns count in `hiddenColumnsCount` and show as unchecked in the column hiding UI, and a `hidden` value set on such a child is replaced when the state is applied. |
| `disableHiding` does not prevent collapsing. | A child with `disableHiding` is hidden when the group state requires it. |
| Both sets are required. | A group whose children all have the same `visibleWhenCollapsed` value, or none, is not collapsible and shows no indicator. |
| Only direct children count. | `visibleWhenCollapsed` is read from the direct children of the group. |
| Hiding the group keeps its state. | Hiding and showing a collapsible group restores the children of its current state. |

## References

- [Grid README](../../../grid/README.md)
- [Collapsible column groups documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/collapsible-column-groups)
- [Multi-column headers specification](multi-column-headers.specification.md)
- [Column hiding specification](../column-actions/column-hiding.specification.md)
- [Columns specification](../columns/specification.md)
