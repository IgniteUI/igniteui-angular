# Grid state persistence specification

- [Grid state persistence specification](#grid-state-persistence-specification)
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
    - [Features](#features)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-State-Persistence) and updated to the current implementation (22.4.0) |

## Overview

The `igxGridState` directive saves and restores the state of `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` and `igx-pivot-grid`. Applied to a grid, it returns the state of all or some grid features as a JSON string or an object (`getState`) and applies such a state back to the grid (`setState`). The developer stores the state wherever needed (for example in `localStorage` or a database).

### Objectives

- Save and restore the grid state with one directive and two methods.
- Let the developer choose which features are saved and restored.
- Support all grid types, including the child grids of a hierarchical grid and the pivot configuration.

### Acceptance criteria

1. `getState()` returns the state of every enabled feature as a JSON string; `getState(false)` returns an `IGridState` object.
2. `getState(serialize, features)` returns only the given feature or features.
3. `setState(state)` restores the state from a string or an `IGridState` object; `setState(state, features)` restores only the given features.
4. The `options` input turns features off; a feature turned off is neither saved nor restored.
5. `getState` does not change the live grid state (sorting, grouping and filtering expressions keep their `strategy` and `owner`).
6. `stateParsed` is emitted with the parsed object when `setState` gets a string, before the state is applied.

## User stories

### End-user stories

- As an end user, I want to see the grid as I left it on my last visit: the same sorting, filtering, grouping, columns, paging and selection.

### Developer stories

- As a developer, I want to get the whole grid state with one call.
- As a developer, I want to exclude features from the saved state.
- As a developer, I want to get or restore only the columns or another single feature.
- As a developer, I want to restore the state from the object or the string returned by `getState`.
- As a developer, I want to set back functions and strategies (formatters, custom sorting strategies) on the parsed state before it is applied.

## Functionality

### End-user experience

There is no UI. After a restore, the grid looks and behaves as if the user had applied the sorting, filtering, grouping and other changes through the UI.

### Developer experience

Import `IgxGridStateDirective` from `igniteui-angular/grids/core` (it is also part of the `IGX_GRID_DIRECTIVES` and the other grid directive sets) and apply it to the grid:

```html
<igx-grid #grid [data]="data" [igxGridState]="options" (stateParsed)="onStateParsed($event)">
    <igx-column field="ProductName" [sortable]="true"></igx-column>
</igx-grid>
```

```typescript
@ViewChild(IgxGridStateDirective, { static: true })
public state!: IgxGridStateDirective;

public options: IGridStateOptions = {
    cellSelection: false,
    advancedFiltering: false
};

public saveState() {
    localStorage.setItem('grid-state', this.state.getState() as string);
}

public restoreState() {
    const state = localStorage.getItem('grid-state');
    if (state) {
        this.state.setState(state);
    }
}

public onStateParsed(state: IGridState) {
    state.sorting?.forEach(expr => expr.strategy = NoopSortingStrategy.instance());
}
```

Save or restore one feature or several:

```typescript
const columns = this.state.getState(false, 'columns') as IGridState;
const sortingAndFiltering = this.state.getState(true, ['sorting', 'filtering']);
this.state.setState(savedState, ['sorting', 'filtering']);
```

The directive can be applied without a value (`<igx-grid igxGridState>`); then all features of the grid type are enabled.

### Features

| Feature (`IGridStateOptions` key) | Saved state | Notes |
|---|---|---|
| `columns` | `columns: IColumnState[]` | Column properties, including column groups, collapsible groups and multi-row layouts. The width is saved only when it was set on the column (by the developer or the user) or the grid `columnWidth` is set. The saved objects also hold `selectable`, which is not declared in `IColumnState`. On restore, a column is reused when one with the same `field` (or column group with the same children) exists; otherwise a new column is created. `columnInit` is emitted for every restored column. |
| `filtering` | `filtering: IFilteringExpressionsTree` | Restored with the filtering operands of the column data types, including custom operands. |
| `advancedFiltering` | `advancedFiltering: IFilteringExpressionsTree` | An empty object when there is no advanced filter. |
| `sorting` | `sorting: ISortingExpression[]` | The `strategy` is not saved. |
| `groupBy` | `groupBy: IGroupingState` | `igx-grid` only. The grouping expressions, the expansion states of the group rows and the default expansion. |
| `paging` | `paging: IPagingState` | Restored only when the grid has a paginator: the page size and the page index. |
| `cellSelection` | `cellSelection: GridSelectionRange[]` | The selected ranges. |
| `rowSelection` | `rowSelection: any[]` | The IDs of the selected rows. |
| `columnSelection` | `columnSelection: string[]` | The fields of the selected columns. |
| `rowPinning` | `rowPinning: any[]` | The IDs of the pinned rows. Restoring unpins the current pinned rows first. |
| `pinningConfig` | `pinningConfig: IPinningConfig` | The `pinning` input of the grid. Off by default; enable it with `pinningConfig: true` in the options. |
| `expansion` | `expansion: any[]` | The expansion states (`[rowID, expanded]` pairs) of tree rows, hierarchical rows and master-detail rows. |
| `moving` | `moving: boolean` | The `moving` input of the grid. |
| `rowIslands` | `rowIslands: IGridStateCollection[]` | Hierarchical grid only. The state of every rendered child grid, with the same features, keyed by the row island `id` and the ID of the parent row. |
| `pivotConfiguration` | `pivotConfiguration: IPivotConfiguration` | Pivot grid only. The rows, columns, filters and values. The default aggregators and the `IgxPivotDateDimension` functions are restored; other functions are not. |

### Grid types

| Grid type | Support |
|---|---|
| `igx-grid` | All features except `rowIslands` and `pivotConfiguration`. |
| `igx-tree-grid` | All features except `groupBy`, `rowIslands` and `pivotConfiguration`. `expansion` holds the expanded tree rows. |
| `igx-hierarchical-grid` | All features except `groupBy` and `pivotConfiguration`. `rowIslands` saves and restores the child grids that exist when the method is called; expand the rows first (restore `expansion`) to restore the child grid states. |
| `igx-pivot-grid` | `pivotConfiguration` holds the configuration. Filtering is restored with the dimension data types. |

### Localization

None. The resource strings of pivot date dimensions are not saved; they are set again on restore.

### Keyboard navigation

None.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxGridState` (`options`) | `IGridStateOptions` | All features `true`, except `pinningConfig` | The features to save and restore. The value is merged into the current options. `groupBy` is removed for grids other than `igx-grid`, and `rowIslands` is removed for `igx-grid`. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `stateParsed` | `EventEmitter<IGridState>` | Emitted by `setState` when it gets a string, with the parsed state, before the state is applied. Change the object to set back functions and strategies. |

### Methods

| Signature | Description |
|---|---|
| `getState(serialize = true, features?: GridFeatures \| GridFeatures[]): IGridState \| string` | Returns the state of the given features, or of all enabled features. Returns a JSON string when `serialize` is `true`, otherwise an `IGridState` object. A feature turned off in `options` is left out even when it is named. |
| `setState(state: IGridState \| string, features?: GridFeatures \| GridFeatures[]): void` | Restores the given features, or all enabled features, from a state object or string. A feature turned off in `options`, or missing from the state, is not restored. |

### Properties

| Name | Type | Description |
|---|---|---|
| `options` | `IGridStateOptions` | The current options (the input value merged with the defaults). |
| `grid` | `GridType` | The grid the directive is applied to. |

### Types

| Name | Members | Description |
|---|---|---|
| `IGridState` | `columns?`, `filtering?`, `advancedFiltering?`, `paging?`, `moving?`, `sorting?`, `groupBy?`, `cellSelection?`, `rowSelection?`, `columnSelection?`, `rowPinning?`, `pinningConfig?`, `expansion?`, `rowIslands?`, `id?`, `pivotConfiguration?` | The state object. Each member holds the state of one feature (see [Features](#features)). |
| `IGridStateOptions` | `columns?`, `filtering?`, `advancedFiltering?`, `sorting?`, `groupBy?`, `paging?`, `cellSelection?`, `rowSelection?`, `columnSelection?`, `rowPinning?`, `pinningConfig?`, `expansion?`, `rowIslands?`, `moving?`, `pivotConfiguration?` (all `boolean`) | Turns the features on or off. |
| `IColumnState` | `field`, `header`, `width`, `maxWidth`, `dataType`, `pinned`, `hidden`, `sortable`, `filterable`, `editable`, `groupable`, `resizable`, `searchable`, `hasSummary`, `sortingIgnoreCase`, `filteringIgnoreCase`, `headerClasses`, `headerGroupClasses`, `disableHiding`, `disablePinning`, `columnGroup`, `key`, `parentKey`, `collapsible?`, `expanded?`, `visibleWhenCollapsed?`, `columnLayout?`, `rowStart?`, `rowEnd?`, `colStart?`, `colEnd?`, `parent?` | The saved properties of a column. `key` identifies the column (the `field`, or a key built from the children of a column group) and `parentKey` its parent group. `parent` is **Deprecated**; use `parentKey`. |
| `IGridStateCollection` | `id: string`, `parentRowID: any`, `state: IGridState` | The state of a child grid of a hierarchical grid. |
| `GridFeatures` | `keyof IGridStateOptions` | The feature names accepted by `getState` and `setState`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxGridState]` | None | The state directive (`IgxGridStateDirective`), applied to `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` or `igx-pivot-grid`. |

### Theming

None.

## Accessibility

### ARIA support

None. The directive renders nothing; the restored features render their own ARIA attributes.

### RTL support

None.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Functions and templates are not saved. | Column `formatter`, `filters`, `summaries`, `sortStrategy`, templates, and pivot `memberFunction`, `formatter`, `styles` and custom aggregators are not saved. Set them back in `columnInit`, `dimensionInit`, `valueInit` or `stateParsed`. Columns reused on restore keep their functions; columns created on restore do not. |
| Columns without a `field` are not matched reliably. | Columns are matched by `field`, so every saved column without a `field` is restored onto the first grid column without a `field`. |
| Filtering needs the column data types. | Restore `columns` together with `filtering`, or have the columns defined, so that the filtering operands match the data types. |
| Child grid states need rendered child grids. | `rowIslands` covers only the child grids that exist when `getState` or `setState` is called. |
| `pinningConfig` is off by default. | Add `pinningConfig: true` to the options to save it. |
| Restored columns are owned by the directive. | Columns created by `setState` are destroyed when a later restore replaces them or when the grid is destroyed. |

## References

- [Grid README](../../grid/README.md)
- [State persistence documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/state-persistence)
- [Grid specification](../../grid/specification.md)
- [Tree grid specification](../../tree-grid/specification.md)
- [Hierarchical grid specification](../../hierarchical-grid/specification.md)
- [Pivot grid specification](../../pivot-grid/specification.md)
- [Column specification](columns/specification.md)
