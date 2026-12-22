# Grid footer specification

- [Grid footer specification](#grid-footer-specification)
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
| 1 | 2026-12-04 | Created from the current implementation (22.4.0) |

## Overview

`igx-grid-footer` (`IgxGridFooterComponent`) is a container for custom content at the bottom of a grid. It has no API and no styles of its own: it projects its content, and the grid renders it in its footer area, below the root summaries and the horizontal scrollbar and above the paginator.

### Objectives

- Let developers add custom content, such as totals, status text or actions, below the grid body.
- Keep the content inside the grid layout, so that the grid sizes its body around it.

### Acceptance criteria

1. Content declared in `igx-grid-footer` inside a grid is rendered in the grid footer area.
2. The footer is rendered after the root summaries and the horizontal scrollbar, and before a projected `igx-paginator`.
3. With a fixed grid height, the grid body height is reduced by the footer height.

## User stories

### End-user stories

- As an end user, I want to see additional information or actions for the grid right below its data.

### Developer stories

- As a developer, I want to place my own content at the bottom of the grid, so that it is part of the grid layout and sized with it.

## Functionality

### End-user experience

The footer shows the projected content, full width, at the bottom of the grid. It does not scroll with the grid body.

### Developer experience

```html
<igx-grid [data]="orders" height="500px">
    <igx-column field="OrderID"></igx-column>
    <igx-column field="Total" dataType="currency"></igx-column>
    <igx-grid-footer>
        <span>{{ orders.length }} orders</span>
    </igx-grid-footer>
    <igx-paginator></igx-paginator>
</igx-grid>
```

`IgxGridFooterComponent` is standalone and is part of `IGX_GRID_DIRECTIVES`, `IGX_TREE_GRID_DIRECTIVES`, `IGX_HIERARCHICAL_GRID_DIRECTIVES` and `IGX_PIVOT_GRID_DIRECTIVES`. It is exported from `igniteui-angular/grids/core`.

### Grid types

| Grid type | Support |
|---|---|
| Grid (`igx-grid`) | Supported. |
| Tree grid (`igx-tree-grid`) | Supported. |
| Hierarchical grid (`igx-hierarchical-grid`) | Supported for the root grid. Row islands have no footer template, so child grids have no custom footer. |
| Pivot grid (`igx-pivot-grid`) | Supported. |

The grids also project `igc-grid-footer`, the element name used by Ignite UI for Web Components.

### Localization

None. The content is the developer's own.

### Keyboard navigation

None. Focusable content in the footer follows the document tab order, after the grid body and the root summaries.

## API

### Inputs

None.

### Outputs

None.

### Methods

None.

### Properties

None.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-grid-footer` (`IgxGridFooterComponent`) | None | Container for custom footer content. Its content is projected as is. |

### Theming

The footer has no theme of its own. The grid places its footer area (`igx-grid__footer`) in its own row of the grid layout, after the horizontal scrollbar; the footer content is styled by the application.

## Accessibility

### ARIA support

The grid footer area has `role="presentation"`. `igx-grid-footer` adds no role or ARIA attributes; the projected content keeps its own semantics.

### RTL support

The content follows the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| One footer area | All projected `igx-grid-footer` elements are rendered in the same footer area, in declaration order. |
| Hierarchical child grids | Child grids created from a row island cannot have a custom footer. |

## References

- [Grid README](../../../grid/README.md)
- [Grid specification](../../../grid/specification.md)
- [Tree grid specification](../../../tree-grid/specification.md)
- [Hierarchical grid specification](../../../hierarchical-grid/specification.md)
- [Pivot grid specification](../../../pivot-grid/specification.md)
- [Paging specification](../paging.specification.md)
- [Summaries specification](../summaries/specification.md)
