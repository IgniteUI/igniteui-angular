# Multi-column headers specification

- [Multi-column headers specification](#multi-column-headers-specification)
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
    - [Feature integration](#feature-integration)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-multi-column-headers) and updated to the current implementation (22.4.0) |

## Overview

Multi-column headers group columns under a common header. A column group (`igx-column-group`) contains columns and other column groups, nested as deep as needed. The grid renders the group header above the headers of its children, spanning their width, and grows the header area by one level for each nesting level.

### Objectives

- Show which columns belong together with a common header.
- Let the developer nest column groups to any depth, declaratively or by adding and removing columns at run time.
- Let the end user interact with a column group as a unit: hide, pin, move and select it.

### Acceptance criteria

1. An `igx-column-group` renders a header above its children; the group header is as wide as its visible children.
2. Column groups can contain columns and column groups, at any depth; the header area is as tall as the deepest nesting.
3. Column groups are hidden, pinned and moved as a whole, and moving keeps columns within their group.
4. Data operations (sorting, filtering, summaries, grouping, editing) apply to the leaf columns.
5. Keyboard navigation moves between the header levels.
6. Column group headers support custom templates.

## User stories

### End-user stories

- As an end user, I want a clear visual indication of which columns are grouped together.
- As an end user, I want to hide, pin, move and select a column group the same way as a column.
- As an end user, I want to navigate between the group headers and the column headers with the keyboard.

### Developer stories

- As a developer, I want to put two or more columns in a group, so that they render next to each other under a common header.
- As a developer, I want to nest column groups as deep as I need.
- As a developer, I want the grid to adjust the header height to the nesting depth.
- As a developer, I want to provide a custom header template for a column group.
- As a developer, I want to add and remove columns and column groups at run time.

## Functionality

### End-user experience

- The header of a column group is rendered above the headers of its children and spans their total width. Its text is the `header` of the group and its tooltip is the `title`, or the `header` when there is no `title`.
- The header area has one header row height per nesting level. The header of a column that is at a lower depth than the deepest group fills the remaining height.
- The width of a column group is the sum of the widths of its visible children. A column group without visible children is not rendered.
- Clicking a column group header, when column selection is enabled, selects its visible selectable leaf columns; see the [column selection specification](../selection/column-selection.specification.md).

### Developer experience

Declare column groups in the grid template:

```html
<igx-grid [data]="data" [moving]="true">
    <igx-column field="ID" [pinned]="true"></igx-column>
    <igx-column-group header="General Information">
        <igx-column field="CompanyName"></igx-column>
        <igx-column-group header="Person Details">
            <igx-column field="ContactName"></igx-column>
            <igx-column field="ContactTitle"></igx-column>
        </igx-column-group>
    </igx-column-group>
    <igx-column-group header="Address Information">
        <igx-column field="Country"></igx-column>
        <igx-column field="City"></igx-column>
    </igx-column-group>
</igx-grid>
```

Use a custom group header template:

```html
<igx-column-group header="Address Information">
    <ng-template igxHeader let-column>
        <span class="address-header">{{ column.header }}</span>
    </ng-template>
    <igx-column field="Country"></igx-column>
    <igx-column field="City"></igx-column>
</igx-column-group>
```

Columns and column groups can be added and removed at run time (for example with `@for` or `@if` inside a group); the grid updates the headers and emits `columnInit` again for every column and column group of the grid, the new ones included.

Inspect the hierarchy in code:

```typescript
const group = this.grid.columns.find(c => c.columnGroup && c.header === 'Person Details');
group.childColumns;       // ContactName, ContactTitle
group.level;              // 1
group.topLevelParent;     // General Information
```

### Feature integration

| Feature | Behavior with column groups |
|---|---|
| Hiding | Setting `hidden` on a group hides or shows all its descendants. A group is hidden when all its descendants are hidden. See the [column hiding specification](../column-actions/column-hiding.specification.md). |
| Pinning | Only top-level groups are pinned; pinning a child column pins its top-level group, and a group pins all its children. See the [column pinning specification](../column-actions/column-pinning.specification.md). |
| Moving | A group moves with its children. Columns and groups can be reordered only among siblings with the same level and parent. See the [column moving specification](../moving/specification.md). |
| Resizing | Groups have no resize handle; resizing a child column changes the width of the group. See the [column resizing specification](../resizing/specification.md). |
| Sorting, filtering, summaries, grouping | Apply to the leaf columns only. Setting `summaries` or `filters` on a group has no effect. |
| Collapsing | A group can show a subset of its children when collapsed. See the [collapsible column groups specification](collapsible-column-groups.specification.md). |
| Virtualization | The unpinned top-level columns and groups are virtualized horizontally as units. |
| Exporting | The Excel and PDF exporters export the group headers as header rows, unless `ignoreMultiColumnHeaders` is `true`; the CSV exporter exports only the leaf columns. See the [Excel exporter specification](../services/excel/specification.md) and the [PDF exporter specification](../services/pdf/specification.md). |

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | Supported. |
| `igx-tree-grid` | Supported. |
| `igx-hierarchical-grid` | Supported for the root grid and the child grids; declare column groups inside `igx-row-island` for child grids. |
| `igx-pivot-grid` | The pivot grid creates column groups from its column dimensions; developers do not declare them. See the [pivot grid specification](../../../pivot-grid/specification.md). |

### Localization

None. The group headers are the texts set by the developer.

### Keyboard navigation

When the grid has column groups, the header navigation moves between levels. The active header is tracked by its level and visible index.

| Keys | Description |
|---|---|
| `ArrowLeft` / `ArrowRight` | Moves to the header of the previous or next column, at the level where horizontal navigation started: a nested column is resolved to its ancestor group at that level, and a column at a smaller nesting level is activated itself. |
| `Home` / `Ctrl` + `ArrowLeft` | Moves to the header of the first column, resolved to the level where horizontal navigation started. |
| `End` / `Ctrl` + `ArrowRight` | Moves to the header of the last column, resolved to the level where horizontal navigation started. |
| `ArrowUp` | Moves to the parent group header. Does nothing at level `0`. |
| `ArrowDown` | Moves to the child header at the visible index where navigation started, or to the nearest child before it. Does nothing on a column header. |
| `Space` | Selects or deselects the columns of the active header when column selection is enabled. |
| `Alt` + `ArrowLeft` / `Alt` + `ArrowUp` | Collapses the active collapsible group. |
| `Alt` + `ArrowRight` / `Alt` + `ArrowDown` | Expands the active collapsible group. |

`Ctrl` + `ArrowUp` and `Ctrl` + `ArrowDown` sort the active leaf column; see the [sorting specification](../sorting.specification.md).

## API

### Inputs

`IgxColumnGroupComponent` (`igx-column-group`) extends `IgxColumnComponent` and uses these inputs:

| Name | Type | Default | Description |
|---|---|---|---|
| `header` | `string` | `''` | The text of the group header. |
| `title` | `string` | `''` | The tooltip of the group header. When empty, `header` is used. |
| `headerTemplate` | `TemplateRef<IgxColumnTemplateContext>` | `undefined` | A custom template for the group header. Can also be set with an `igxHeader` template in the group. |
| `headerGroupClasses` | `string` | `''` | CSS classes added to the header group element. |
| `headerGroupStyles` | `GridStyleCSSProperty \| null` | `null` | Conditional styles of the header group element; see the [conditional styling specification](../conditional-styling.specification.md). |
| `hidden` | `boolean` | `false` | Hides or shows all descendants; showing a collapsible group shows only the children that match its expanded state. Reading it returns `true` when all descendants are hidden. |
| `pinned` | `boolean` | `false` | Pins or unpins the group with all its children. |
| `collapsible` | `boolean` | `false` | See the [collapsible column groups specification](collapsible-column-groups.specification.md). |
| `expanded` | `boolean` | `true` | See the [collapsible column groups specification](collapsible-column-groups.specification.md). |

Setting `summaries`, `filters` or `width` on a column group has no effect.

### Outputs

Grid (`IgxGridBaseDirective`):

| Name | Type | Description |
|---|---|---|
| `columnInit` | `EventEmitter<IgxColumnComponent>` | Emitted for each column and column group when the columns are initialized. When columns are added or removed at run time, it is emitted again for every column and column group. |

### Methods

None specific to column groups. The column API (`pin()`, `unpin()`, `move()`) works on column groups.

### Properties

`IgxColumnGroupComponent`:

| Name | Type | Description |
|---|---|---|
| `childColumns` | `ColumnType[]` | The direct children of the group. |
| `children` | `QueryList<IgxColumnComponent>` | The direct children of the group. **Deprecated** since 18.1.0; use `childColumns`. |
| `columnGroup` | `boolean` | Always `true`. |
| `width` | `string` | The sum of the widths of the visible children, in pixels. Read-only. |
| `selectable` | `boolean` | Whether any child is selectable. |
| `selected` | `boolean` | Whether all visible selectable leaf columns are selected. Setting it selects or deselects the children. |

`IgxColumnComponent` (columns and column groups):

| Name | Type | Description |
|---|---|---|
| `parent` | `ColumnType \| null` | The column group that contains the column, or `null`. |
| `topLevelParent` | `ColumnType \| undefined` | The top-level column group that contains the column, or `undefined` when the column is at the top level. |
| `level` | `number` | The nesting level: `0` for top-level columns. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxHeader` | `IgxColumnTemplateContext` (`$implicit`: the column group, `column`) | A custom template for the group header, declared inside `igx-column-group`. |

### Theming

The group headers are styled with `grid-theme()` like the column headers: `$header-background`, `$header-text-color`, `$header-border-width`, `$header-border-style` and `$header-border-color`. The group header title has the `igx-grid-thead__title` class and the children container the `igx-grid-thead__group` class.

## Accessibility

### ARIA support

- A group header has `role="columnheader"`, `aria-label` set to its `header` (or `field`), `aria-expanded`, `aria-selected`, `aria-rowindex="1"`, `aria-colindex` set to the index of the group in the grid column collection plus one, and `aria-colspan` set to the number of its direct children.
- Because the nested header structure is not a flat row, the grid also renders a visually hidden row (`role="row"`) with a `columnheader` per rendered leaf column, labeled with the column `header` (or `field`).
- Unless a header is active (no active element, or the active element is in the body), the group headers and the column headers have `aria-hidden="true"`, and the leaf headers of the hidden row are exposed. While a header is active (header navigation), the leaf headers of the hidden row have `aria-hidden="true"` and the real headers are exposed. Headers of hidden columns always have `aria-hidden="true"`.

### RTL support

The headers follow the document direction; the group header spans its children in both directions.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Data operations apply to leaf columns. | A column group has no data: it cannot be sorted, filtered, summarized or grouped by. |
| Moving within the group only. | A column cannot be moved out of its column group or into another one. |
| Pinning at the top level only. | A nested column or group cannot be pinned without its top-level group. |
| The group width cannot be set. | The width of a group is always the sum of the widths of its visible children. |

## References

- [Grid README](../../../grid/README.md)
- [Multi-column headers documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/multi-column-headers)
- [Collapsible column groups specification](collapsible-column-groups.specification.md)
- [Column hiding specification](../column-actions/column-hiding.specification.md)
- [Column pinning specification](../column-actions/column-pinning.specification.md)
- [Column moving specification](../moving/specification.md)
- [Column resizing specification](../resizing/specification.md)
- [Column selection specification](../selection/column-selection.specification.md)
- [Columns specification](../columns/specification.md)
