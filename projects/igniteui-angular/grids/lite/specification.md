# Grid Lite specification

- [Grid Lite specification](#grid-lite-specification)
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
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Grid inputs](#grid-inputs)
    - [Grid events](#grid-events)
    - [Grid methods](#grid-methods)
    - [Grid properties](#grid-properties)
    - [Column inputs](#column-inputs)
    - [Templates and directives](#templates-and-directives)
    - [Theming](#theming)
  - [Accessibility](#accessibility)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0). The grid behavior is specified in the `igniteui-grid-lite` repository. |

## Overview

`igx-grid-lite` and `igx-grid-lite-column` are Angular wrappers around the Grid Lite web component from [`igniteui-grid-lite`](https://github.com/IgniteUI/igniteui-grid-lite). The grid is in developer preview since 21.1.0.

**The behavior, the end-user experience, the keyboard navigation and the accessibility of the grid are specified in the [`igniteui-grid-lite` repository](https://github.com/IgniteUI/igniteui-grid-lite): its README and the specification files next to its sources (for example [`src/controllers/model.spec.md`](https://github.com/IgniteUI/igniteui-grid-lite/blob/master/src/controllers/model.spec.md)).** Change them there, not here.

This specification covers only what the Angular wrappers add: signal inputs, two-way bindable sort and filter state, and Angular templates for headers and cells.

### Objectives

- Use the Grid Lite in Angular with signal inputs, two-way bindings and `ng-template` customization.
- Keep the behavior identical to the web component.

### Acceptance criteria

1. The wrapper registers the web component under the `igx-grid-lite` tag when it is initialized.
2. Each input is passed to the web component when it changes.
3. `sortingExpressions` and `filteringExpressions` are applied to the grid when they change, and are updated when a sort or filter operation started from the UI completes.
4. Header and cell templates render in place of the web component's default header and cell content.

## User stories

### End-user stories

See the [`igniteui-grid-lite` repository](https://github.com/IgniteUI/igniteui-grid-lite).

### Developer stories

- As a developer, I want to bind the data and the column configuration with Angular inputs, so that the grid follows my component state.
- As a developer, I want to two-way bind the sort and filter state, so that I can keep it in my component.
- As a developer, I want to template headers and cells with `ng-template`, so that I don't write DOM render functions.

## Functionality

### End-user experience

See the [`igniteui-grid-lite` repository](https://github.com/IgniteUI/igniteui-grid-lite).

### Developer experience

```html
<igx-grid-lite [data]="data" [(sortingExpressions)]="sorting" [(filteringExpressions)]="filtering">
    <igx-grid-lite-column field="name" header="Name" sortable filterable></igx-grid-lite-column>
    <igx-grid-lite-column field="price" dataType="number" header="Price">
        <ng-template igxGridLiteCell let-value>{{ value | currency }}</ng-template>
    </igx-grid-lite-column>
</igx-grid-lite>
```

The host element is the web component itself, so its events (`sorting`, `sorted`, `filtering`, `filtered`) can be bound with the event binding syntax.

### Localization

Provided by the web component.

### Keyboard navigation

Provided by the web component. See the [`igniteui-grid-lite` repository](https://github.com/IgniteUI/igniteui-grid-lite).

## API

### Grid inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `data` | `T[]` | `[]` | The data source. |
| `autoGenerate` | `boolean` | `false` | Creates the column configuration from the data. Ignored when columns are already configured. |
| `sortingOptions` | `IgxGridLiteSortingOptions` | `{ mode: 'multiple' }` | The sort configuration of the grid. |
| `dataPipelineConfiguration` | `IgxGridLiteDataPipelineConfiguration` | `undefined` | Controls remote data operations. |
| `sortingExpressions` | `IgxGridLiteSortingExpression<T>[]` | `[]` | The sort state. Two-way bindable (`model`). |
| `filteringExpressions` | `IgxGridLiteFilteringExpression<T>[]` | `[]` | The filter state. Two-way bindable (`model`). |

### Grid events

| Name | Description |
|---|---|
| `sortingExpressionsChange` | The sort state changed after a sort operation from the UI. |
| `filteringExpressionsChange` | The filter state changed after a filter operation from the UI. |
| `sorting`, `sorted`, `filtering`, `filtered` | The web component's DOM events. See the `igniteui-grid-lite` repository. |

### Grid methods

| Signature | Description |
|---|---|
| `filter(config: IgxGridLiteFilteringExpression \| IgxGridLiteFilteringExpression[]): void` | Filters the grid. |
| `sort(expressions: IgxGridLiteSortingExpression<T> \| IgxGridLiteSortingExpression<T>[]): void` | Sorts the grid. |
| `clearSort(key?: Keys<T>): void` | Clears the sort state, of one column or of all. |
| `clearFilter(key?: Keys<T>): void` | Clears the filter state, of one column or of all. |
| `navigateTo(row: number, options?: IgxGridLiteNavigateToOptions<T>): Promise<void>` | Scrolls to a row and, optionally, a column, and can activate the cell. |
| `navigateTo(row: number, column?: Keys<T>, activate?: boolean): Promise<void>` | **Deprecated**; use `navigateTo(row, options)`. |
| `getColumn(id: Keys<T> \| number): IgxGridLiteColumnConfiguration<T> \| undefined` | Returns the configuration of a column, by field or index. |

### Grid properties

| Name | Type | Description |
|---|---|---|
| `columns` | `IgxGridLiteColumnConfiguration<T>[]` | The column configuration. Read-only. |
| `rows` | `IgcGridLite<T>['rows']` | The rendered row elements. Because of virtualization, only the rows in the DOM. Read-only. |
| `dataView` | `ReadonlyArray<T>` | The data after the sort and filter operations. Read-only. |

### Column inputs

`igx-grid-lite-column`:

| Name | Type | Default | Description |
|---|---|---|---|
| `field` | `Keys<T>` | `undefined` | The data field of the column. |
| `dataType` | `DataType` | `'string'` | The data type of the column. |
| `header` | `string` | `undefined` | The header text. |
| `width` | `string` | `undefined` | The column width. |
| `hidden` | `boolean` | `false` | Hides the column. |
| `resizable` | `boolean` | `false` | Allows resizing the column. |
| `sortable` | `boolean` | `false` | Allows sorting by the column. |
| `sortingCaseSensitive` | `boolean` | `false` | Sorts the column case-sensitively. |
| `sortConfiguration` | `IgxGridLiteColumnSortConfiguration<T>` | `undefined` | The sort configuration of the column. |
| `filterable` | `boolean` | `false` | Allows filtering by the column. |
| `filteringCaseSensitive` | `boolean` | `false` | Filters the column case-sensitively. |
| `headerTemplate` | `TemplateRef<IgxGridLiteHeaderTemplateContext<T>>` | `undefined` | The header template. |
| `cellTemplate` | `TemplateRef<IgxGridLiteCellTemplateContext<T>>` | `undefined` | The cell template. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxGridLiteHeader` | `IgxGridLiteHeaderTemplateContext<T>`: the web component header context, with `$implicit` set to the column configuration | An inline header template inside `igx-grid-lite-column`. |
| `igxGridLiteCell` | `IgxGridLiteCellTemplateContext<T>`: the web component cell context, with `$implicit` set to the cell value | An inline cell template inside `igx-grid-lite-column`. |

The `headerTemplate` and `cellTemplate` inputs take precedence over the inline templates. A cell view is reused when the virtualized grid recycles the cell, and its context is refreshed.

### Theming

Provided by the web component. The host has the `adopt-root-styles` attribute, so the grid adopts the document styles.

## Accessibility

Provided by the web component. See the [`igniteui-grid-lite` repository](https://github.com/IgniteUI/igniteui-grid-lite).

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Behavior comes from `igniteui-grid-lite` | The wrappers add no grid behavior. A behavior change belongs in the web component and its repository. |
| Developer preview | The API may change between minor versions. |
| Peer dependency | Requires the `igniteui-grid-lite` version listed in the library `package.json`. |

## References

- [`igniteui-grid-lite` repository](https://github.com/IgniteUI/igniteui-grid-lite)
- [Grid Lite README](README.md)
