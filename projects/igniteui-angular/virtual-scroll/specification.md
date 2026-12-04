# Virtual scroll specification

- [Virtual scroll specification](#virtual-scroll-specification)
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
    - [Item sizes](#item-sizes)
    - [Updating data](#updating-data)
    - [Infinite scrolling](#infinite-scrolling)
    - [Paged data](#paged-data)
    - [Item elements and keys](#item-elements-and-keys)
    - [Hidden and detached hosts](#hidden-and-detached-hosts)
    - [Very large lists](#very-large-lists)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Templates and directives](#templates-and-directives)
    - [Types](#types)
    - [Theming](#theming)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0) |

## Overview

`IgxVirtualScrollComponent` (`igx-virtual-scroll`) renders a large list by creating only the items in the viewport, plus an over-scan buffer on each side. The host is the native scroll container: a track element is sized to the full virtual extent, and the rendered items are translated to their virtual position. It supports vertical and horizontal orientation, RTL, variable item sizes measured in the DOM, lists larger than the browser's maximum scroll size, infinite scrolling through `dataRequest`, and paged data through `dataWindow`.

It is imported from `igniteui-angular/virtual-scroll`. The combo, the simple combo, the drop-down (with a projected `igx-virtual-scroll`) and the Excel-style filtering search list use it.

### Objectives

- Keep the DOM size and the rendering cost of a list independent of the number of items.
- Support items of different sizes without asking the developer for them.
- Keep the scrollbar proportional to the real content.
- Load data on demand, either by appending to `data` or by supplying pages of a larger collection.

### Acceptance criteria

1. Only the items in the viewport and `overScan` items before and after it are rendered.
2. The track is sized to the total size of all items, on the axis set by `orientation`.
3. Items are measured in the DOM by their border box; measured sizes replace the estimate, and unmeasured items take the average measured size.
4. `scrollToIndex` scrolls an item into view with `start`, `center`, `end` or `nearest` alignment, and corrects the offset until it is stable.
5. `stateChange` is emitted when the rendered window changes, and not for an identical window.
6. `dataRequest` is emitted when the rendered window comes within five items of the end of `data`, once per `data` length.
7. With `dataWindow`, the list is as long as `totalCount`, and only indices covered by the page render.
8. Item elements are recycled while the list scrolls; with `keyFunction` an element follows its item when `data` reorders.
9. Horizontal scrolling and the item positions are mirrored in RTL.
10. The host has `role="list"`; the inner elements have `role="presentation"`.

## User stories

### End-user stories

- As an end user, I want to scroll a list of thousands of items without lag, so that I can find what I need.
- As an end user, I want the scrollbar to reflect the length of the list, so that I know where I am.
- As an end user, I want more items to load as I reach the end of the list, so that I do not have to page manually.

### Developer stories

- As a developer, I want to bind an array and an item template, so that a large list is virtualized without extra configuration.
- As a developer, I want items of different sizes to be measured for me, so that I do not have to know their sizes in advance.
- As a developer, I want to scroll to an item by index with a chosen alignment, so that I can bring it into view from code.
- As a developer, I want an event when the list nears the end of its data, so that I can append more items.
- As a developer, I want to bind a page of a larger collection, so that the scrollbar spans the whole collection while only one page is in memory.
- As a developer, I want to key the items, so that their elements and state follow them when the data is sorted.
- As a developer, I want to wait until the layout has settled, so that I can read the rendered DOM in tests or after a data change.

## Functionality

### End-user experience

The list scrolls natively, with the browser's scrollbar on the host. Items enter and leave the DOM as the list scrolls. While the host scrolls, and for 150ms after its last scroll event, it has the `igx-virtual-scroll--scrolling` class; under it, chips and checkboxes in the items do not animate, so a recycled item shows the state of its new record right away.

### Developer experience

```html
<igx-virtual-scroll [data]="items" style="height: 400px">
    <ng-template igxVirtualItem let-item let-i="index">
        <div>{{ i }}: {{ item.name }}</div>
    </ng-template>
</igx-virtual-scroll>
```

A template passed through `itemTemplate` takes precedence over a content `ng-template[igxVirtualItem]`. Nothing renders without a template.

The host must have a fixed height (vertical) or width (horizontal). The default styles set `overflow: auto` on the scroll axis and `hidden` on the other. In horizontal orientation, the items are laid out in a row and need an explicit width.

### Item sizes

- Items start with `estimatedItemSize` and are measured with a `ResizeObserver` on their `igx-virtual-item` wrapper once they render. A wrapper that is reused for another index is measured again.
- After a measurement, the items that have not been measured take the average of the measured sizes. After it is first applied, the average is applied again only while every item before the rendered window has been measured and the list is not compressed (see [Very large lists](#very-large-lists)), so rendered items do not shift.
- Changing `estimatedItemSize` applies it to the items that have not been measured and restarts the average.
- Changing `orientation` discards all measured sizes and reads the scroll offset of the new axis.
- `overScan` is normalized to a non-negative integer; a non-finite value falls back to `2`. A non-positive or non-finite `estimatedItemSize` falls back to `50`.

### Updating data

`data` is compared by reference: mutating the array in place does not update the list. On a new array, the measured sizes of the leading items that are identical (`===`) to the previous array are kept, and the sizes from the first different item on are discarded. Appending keeps every measured size; replacing, filtering or sorting discards the sizes from the first difference.

### Infinite scrolling

`dataRequest` is emitted when the last rendered index is within five items of the end of `data`, including on the first render when the items do not fill the viewport. Its `startIndex` is the length of `data`, and its `count` is the larger of `overScan * 4` and `20`.

Only one request is pending at a time; a new `data` array clears it. A request is not repeated for the same `data` length, so a source that is exhausted is not asked again. An empty `data` emits no request. `dataRequest` is not emitted while `dataWindow` is set.

```ts
loadMore(req: VirtualScrollDataRequest) {
    this.service.fetch(req.startIndex, req.count)
        .subscribe(items => this.items = [...this.items, ...items]);
}
```

### Paged data

`dataWindow` takes the place of `data` while it is set. The list is as long as `totalCount` (at least `startIndex + items.length`), and the item at `index` is `items[index - startIndex]`. Indices the page does not cover render nothing. `stateChange` reports the range the viewport wants, so a consumer can load the page that covers it.

Measured sizes are kept per index across pages while `totalCount` stays the same. A page with another `totalCount` is treated as a different collection, and every size is measured again. Switching between `data` and `dataWindow` discards all sizes.

```html
<igx-virtual-scroll [dataWindow]="page" (stateChange)="load($event)" style="height: 400px">
    <ng-template igxVirtualItem let-item>{{ item?.name }}</ng-template>
</igx-virtual-scroll>
```

### Item elements and keys

Item elements are recycled: an item that stays in the window keeps its element, and the elements of leaving items are given to entering ones, so a scroll step updates only the entering items. The element that holds the focus is not moved while its item stays in the window. Views that are not taken are destroyed.

Without `keyFunction`, items are keyed by index. With it, an element follows its item when the item moves in `data`. Unbound DOM state, such as a checkbox toggled without a `[checked]` binding, stays with the element and shows on another item.

### Hidden and detached hosts

- A host without a box (hidden or detached) is not measured; its last measured size is kept, so it renders its window in the pass that shows it again. The rendered items stay in the DOM while it is hidden.
- A list that is hidden until the pass that shows it, such as a list in a closed popup, has no size in that pass and renders no items until the next frame. `layoutComplete` resolves after the items render.
- Once laid out, `stateChange` is not emitted while the host is detached from the document; on re-attach, the current window is emitted if it differs from the last one.

### Very large lists

When the total size exceeds the browser's maximum scroll size, the component compresses the virtual coordinates into the range the browser supports and scales the scroll positions. Items still render at their real size.

### Localization

None. The component has no resource strings.

### Keyboard navigation

None. The component handles no keyboard events; keyboard navigation between items is up to the item template or the component that hosts the list.

## API

The selector is `igx-virtual-scroll`. The class is generic: `IgxVirtualScrollComponent<T>`.

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `data` | `T[]` | `[]` | The items to virtualize. Compared by reference. |
| `dataWindow` | `VirtualDataWindow<T> \| null` | `null` | A loaded page of a larger collection. Takes the place of `data` while it is set. |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | The scroll axis. |
| `overScan` | `number` | `2` | Items rendered beyond each edge of the viewport. |
| `estimatedItemSize` | `number` | `50` | Size in pixels of an item before it is measured. |
| `itemTemplate` | `TemplateRef<IgxVsItemContext<T>> \| null` | `null` | Item template set from code. Takes precedence over a content `igxVirtualItem` template. |
| `keyFunction` | `VirtualScrollKeyFunction<T> \| null` | `null` | Returns the key of an item from the item and its index in the whole collection. Defaults to the index. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `stateChange` | `VirtualScrollState` | Emitted when the wanted window, the viewport size or the total size changes. Not emitted for an empty or identical window. |
| `dataRequest` | `VirtualScrollDataRequest` | Emitted when the rendered window nears the end of `data`. |

### Methods

| Signature | Description |
|---|---|
| `scrollToIndex(index: number, options?: ScrollIntoViewOptions): Promise<void>` | Scrolls to the item at `index`, clamped to the data. `block` (vertical) or `inline` (horizontal, falls back to `block`) selects `start` (default), `center`, `end` or `nearest`; `behavior` selects `auto` (default) or `smooth`. The first jump is applied before the method returns; the promise resolves after the offset has been corrected, up to five times, until it is stable. A newer call stops the corrections of an earlier one. `nearest` does not scroll when the item is fully in view, or larger than the viewport and covering it. |

### Properties

| Name | Type | Description |
|---|---|---|
| `layoutComplete` | `Promise<void>` | Resolves when the current render, the item measurements it triggers and the renders those schedule are complete. Does not wait longer than 100ms for a frame, so it resolves for a hidden tab or a detached host. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `ng-template[igxVirtualItem]` (`IgxVirtualItemDirective`) | `IgxVsItemContext<T>` | The item template. The context has `$implicit` (the item), `index` (in the whole collection), `count` (the total number of items), and `first`, `last`, `even` and `odd`. |

### Types

| Name | Description |
|---|---|
| `IgxVsItemContext<T>` | The item template context described above. |
| `VirtualScrollKeyFunction<T>` | `(item: T, index: number) => unknown`. |
| `VirtualDataWindow<T>` | `{ items: readonly T[]; startIndex: number; totalCount: number }`, all read-only. |
| `VirtualScrollState` | `{ startIndex, endIndex, viewportSize, totalSize }`: the wanted range (inclusive, over-scan included), the viewport size and the total content size in pixels. |
| `VirtualScrollDataRequest` | `{ startIndex, count }`: the first index without data and the number of items to load. |
| `VisibleRange` | `{ startIndex, endIndex }`, inclusive. |
| `ScrollAlignment` | `'start' \| 'center' \| 'end'`. |

### Theming

The component has no theme function. Its structural styles are in the `base` layer, in `virtual-scroll/src/virtual-scroll/themes/_base.scss`. The DOM structure:

| Class or attribute | Element | Notes |
|---|---|---|
| `igx-virtual-scroll` | Host | Scroll container. |
| `data-orientation` | Host | `vertical` or `horizontal`. |
| `igx-virtual-scroll--scrolling` | Host | While scrolling and for 150ms after. |
| `igx-virtual-scroll__track` | Track | Sized to the total size of the items. |
| `igx-virtual-scroll__content` | Content wrapper | Absolutely positioned and translated to the offset of the first rendered item. |
| `igx-virtual-item` | Item wrapper | One per rendered item, with `data-index`. Measured by the component. |

## Accessibility

### ARIA support

- The host has `role="list"`. The track, the content wrapper and the item wrappers have `role="presentation"`.
- Only the rendered window is in the DOM, so assistive technology cannot infer the position of an item. Item templates that render a role with set semantics (`listitem`, `option`, `row`) should bind `aria-posinset` to `index + 1` and `aria-setsize` to `count`.

```html
<ng-template igxVirtualItem let-item let-i="index" let-count="count">
    <div role="listitem" [attr.aria-posinset]="i + 1" [attr.aria-setsize]="count">{{ item }}</div>
</ng-template>
```

### RTL support

In horizontal orientation, the content wrapper is anchored to the right edge of the track and translated in the negative direction, and the negative `scrollLeft` of RTL is normalized. `scrollToIndex` is mirrored. The direction is read again on each horizontal scroll, so a runtime `dir` change is followed.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Fixed viewport size | The host needs a fixed height (vertical) or width (horizontal). |
| Margins are not measured | Items are measured by their border box, so margins accumulate as drift. Use padding, or a gap on a wrapper. |
| In-place mutations are ignored | Assign a new `data` array. |
| Recycled elements keep unbound state | Bind all item state and write user changes back to the item. |
| Memory grows with `totalCount` | The component keeps one size entry per index, also with `dataWindow`. |
| Sorted pages keep stale sizes | A page that keeps `totalCount` but has different records at the same indices keeps the previous sizes until those rows render. |
| First render of a revealed list | A list that is hidden until the pass that shows it renders no items in that pass. |
| Server-side rendering | Nothing is measured on the server, and `scrollToIndex` and `layoutComplete` resolve without scrolling or waiting. |

## References

- [README](README.md)
- [`igxFor` directive](../directives/src/directives/for-of/README.md)
