# Filter specification

- [Filter specification](#filter-specification)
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
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [IgxFilterOptions](#igxfilteroptions)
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
| 1 | 2026-12-03 | Moved from the wiki (Filtering-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igxFilter` filters the data source or the items of list-based widgets, such as a list. It is available as a pipe (`IgxFilterPipe`), which filters an array of data items, and as a directive (`IgxFilterDirective`), which filters the items of a widget whose items are declared in the template. Both are configured with an `IgxFilterOptions` object. They are not coupled to a specific widget; they work with any array of items.

This specification covers the `igxFilter` directive and pipe in `filter/filter.directive.ts`. It does not cover grid filtering.

### Objectives

- Filter a data source as a pipe, or the declared items of a widget as a directive.
- Let the developer customize how the value of an item is read, formatted and matched, so that conditions such as "contains", "starts with" or "ends with" can be implemented.
- Let the developer customize what happens to matched and not matched items.
- Let the developer cancel the filtering before it runs.

### Acceptance criteria

1. The pipe returns the items that match the options.
2. The directive filters `IgxFilterOptions.items` when the `inputValue` of the bound options changes.
3. By default, an item matches when its value contains the input value, case-insensitively.
4. By default, matched items are shown and not matched items are hidden, when they have a `hidden` property, own or inherited (for example an accessor of a component).
5. `get_value`, `formatter`, `matchFn`, `metConditionFn` and `overdueConditionFn` can be overridden.
6. Filtering by several keys matches an item when any of the keys matches.
7. The `filtering` event can cancel the filtering; the `filtered` event returns the matched items.

## User stories

### End-user stories

- As an end user, I want to type in an input and see the items of a list filtered on every change.

### Developer stories

- As a developer, I want to filter with "contains", "starts with", "ends with" or my own condition.
- As a developer, I want to control the input value, the items and the value read from each item.
- As a developer, I want to control what happens to matched and not matched items.
- As a developer, I want to filter by several item properties.
- As a developer, I want to cancel the filtering.

## Functionality

### End-user experience

The end user types in an input that the developer binds to `inputValue`. The list shows only the items that match. Clearing the input shows all items.

### Developer experience

Import `IgxFilterDirective`, `IgxFilterPipe` and `IgxFilterOptions` (or `IgxFilterModule`) from `igniteui-angular/directives`.

As a pipe:

```html
<input [(ngModel)]="search" />
<igx-list>
    @for (item of navItems | igxFilter: filterOptions; track item.id) {
        <igx-list-item>{{ item.text }}</igx-list-item>
    }
</igx-list>
```

```typescript
public get filterOptions() {
    const options = new IgxFilterOptions();
    options.key = 'text'; // or ['id', 'text']
    options.inputValue = this.search;
    return options;
}
```

As a directive:

```html
<input [(ngModel)]="search" />
<igx-list [igxFilter]="filterOptions" (filtering)="onFiltering($event)" (filtered)="onFiltered($event)">
    <igx-list-item>Golden Delicious</igx-list-item>
    <igx-list-item>Cosmic Crisp</igx-list-item>
</igx-list>
```

```typescript
@ViewChild(IgxListComponent, { static: true })
public list: IgxListComponent;

public get filterOptions() {
    const options = new IgxFilterOptions();
    options.items = this.list.items;
    options.inputValue = this.search;
    return options;
}
```

- The pipe is impure (`pure: false`), so it runs on every change detection.
- The pipe filters `options.items` when it is set, and the piped items otherwise.
- The pipe returns the items as they are (including empty, `null` or `undefined`) when there are no items or no options.
- For each item and key, the value is read with `get_value`, formatted with `formatter` and tested with `matchFn` against `inputValue`. `null` and `undefined` `inputValue` are passed as an empty string, which matches all items by default. `formatter` is applied only to the item value.
- With several keys, an item matches when any key matches. `metConditionFn` or `overdueConditionFn` is called once per item.
- The directive filters only when the `igxFilter` input changes from one options object to another with a different `inputValue` (including a change to `null` or `undefined`). It does not filter on the first binding, and it does not filter when `items` is not set. A new options object must be provided for each change, for example with a getter.
- The directive emits `filtering` with `{ cancel: false, items }` synchronously before filtering. When the handler sets `cancel` to `true`, nothing is filtered. Otherwise it filters with the pipe and emits `filtered` with `{ filteredItems }` (an empty array when there are no items).

### Localization

None. The filter has no resource strings. Matching is case-insensitive by default through `toLowerCase()`; culture-specific matching can be implemented with a custom `formatter` and `matchFn`.

### Keyboard navigation

None. The filter does not handle keyboard input.

## API

### Inputs

`IgxFilterDirective`:

| Name | Type | Default | Description |
|---|---|---|---|
| `igxFilter` (`filterOptions`) | `IgxFilterOptions` | `undefined` | The options that the filtering is based on. |

### Outputs

`IgxFilterDirective`:

| Name | Type | Description |
|---|---|---|
| `filtering` | `EventEmitter<{ cancel: boolean; items: any[] }>` | Emitted synchronously before filtering. Set `cancel` to `true` to cancel the filtering. |
| `filtered` | `EventEmitter<{ filteredItems: any[] }>` | Emitted after filtering with the matched items. |

### Methods

`IgxFilterPipe`:

| Signature | Description |
|---|---|
| `transform(items: any[] \| null \| undefined, options: IgxFilterOptions \| null \| undefined): any[] \| null \| undefined` | Returns the items that match the options. Filters `options.items` instead of `items` when it is set. Returns the items as they are when there are no items or no options. |

### Properties

`IgxFilterDirective`:

| Name | Type | Description |
|---|---|---|
| `filterOptions` | `IgxFilterOptions` | The options bound with `[igxFilter]`. |

### IgxFilterOptions

A class that collects the configuration of the directive and the pipe. Its methods can be overridden on the instance.

| Name | Type | Default | Description |
|---|---|---|---|
| `inputValue` | `string \| null \| undefined` | `''` | The filtering pattern. `null` and `undefined` are treated as an empty string. |
| `key` | `string \| string[]` | `undefined` | The item property, or properties, whose value is filtered. |
| `items` | `any[]` | `undefined` | The items to filter. Used by the directive, and by the pipe instead of the piped items. |
| `get_value` | `(item: any, key: string \| undefined) => string` | Built-in | Returns `item[key]` as a string when `key` is set and the value is not `null` or `undefined` (`0` and `false` are returned). Otherwise returns the trimmed text content of `item.element` (an `ElementRef` or an element), or an empty string. |
| `formatter` | `(valueToTest: string) => string` | Built-in | Formats the item value before matching. Returns it in lower case. |
| `matchFn` | `(valueToTest: string, inputValue: string) => boolean` | Built-in | Returns `true` when the value matches. Checks that `valueToTest` contains the lower-case `inputValue`. |
| `metConditionFn` | `(item: any) => void` | Built-in | Called for each matched item. Sets `item.hidden` to `false` when the item has a `hidden` property (`'hidden' in item`, so an inherited accessor counts). |
| `overdueConditionFn` | `(item: any) => void` | Built-in | Called for each item that is not matched. Sets `item.hidden` to `true` when the item has a `hidden` property (`'hidden' in item`, so an inherited accessor counts). |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxFilter]` | None | `IgxFilterDirective`. Filters `IgxFilterOptions.items` when the `inputValue` changes. |
| `igxFilter` pipe | None | `IgxFilterPipe`. `items \| igxFilter: options` returns the matched items. |
| `IgxFilterModule` | None | `NgModule` that exports the directive and the pipe, kept for backwards compatibility. |

### Theming

None. The filter has no styles.

## Accessibility

### ARIA support

None. The filter renders no elements and sets no ARIA attributes. The widget that shows the items is responsible for its own accessibility.

### RTL support

None. The filter has no direction-dependent behavior.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The directive detects only a change of the options object. | Mutating `inputValue` on the same options object does not filter. Provide a new object, for example with a getter. |
| The directive does not filter on the first binding. | It filters only when a previous options object exists. |
| The default show and hide behavior needs a `hidden` property. | Items without a `hidden` property, own or inherited, are not changed by `metConditionFn` and `overdueConditionFn`. A `hidden` property is not added. |
| The pipe is impure. | It runs on every change detection, which can be costly for large data sources. |
| Not for grids. | Grids have their own filtering. |

## References

- [Filter README](README-FILTER.md)
- [List specification](../../../../list/specification.md)
