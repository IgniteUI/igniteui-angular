# For of directive specification

- [For of directive specification](#for-of-directive-specification)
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
    - [Rendered DOM](#rendered-dom)
    - [Item sizes](#item-sizes)
    - [Data changes](#data-changes)
    - [Remote data](#remote-data)
    - [Grid virtualization](#grid-virtualization)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Templates and directives](#templates-and-directives)
    - [Services](#services)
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
| 1 | 2026-12-03 | Moved from the wiki (IgxForOfDirective-specification) and updated to the current implementation (22.4.0) |
| 2 | 2026-12-21 | Documented the scroll position on vertical size changes after `scrollTo()` and at the end of the items (#17805) |

## Overview

`igxFor` (`IgxForOfDirective`) is a structural directive like `ngFor` that virtualizes its items: it renders only the items that fit in a container of a given size and reuses their views while the user scrolls a virtual scrollbar. Large data sets scroll smoothly because the number of DOM elements stays small. It virtualizes vertically or horizontally, and two directives can be nested to virtualize in both directions.

`igxGridFor` (`IgxGridForOfDirective`) extends it for the grids: the horizontal directives of all rows share their item sizes and chunk size.

The directives are in the `igniteui-angular/directives` entry point, with `IgxForOfSyncService`, `IgxForOfScrollSyncService` and `IgxForOfModule` (which exports only `IgxForOfDirective`).

### Objectives

- Render only the visible chunk of a large data set and keep scrolling smooth.
- Work like `ngFor` with any template, vertically or horizontally, and nested for both directions.
- Support items of different sizes and data loaded on demand from a remote service.
- Serve as the virtualization engine of the grids.

### Acceptance criteria

1. With `igxForContainerSize` set, only the items that fit in the container, plus the partially visible ones, are rendered.
2. Scrolling the virtual scrollbar, the mouse wheel or a touch pan updates the rendered items to the scroll position.
3. Vertical item sizes are measured after rendering, so items of different heights scroll correctly.
4. Horizontal item sizes are read from the data items.
5. Changing the data, the container size or the item size updates the rendered items and the scrollbar.
6. `chunkPreload` reports the new state before a chunk is rendered, so data can be loaded on demand.
7. A total size larger than the maximum element size of the browser can still be scrolled to the end.

## User stories

### End-user stories

- As an end user, I want to scroll with the mouse wheel through a component that uses `igxFor`, so that I can see all items.
- As an end user, I want to drag the scrollbar thumb, so that I can move quickly through the items.
- As an end user, I want to scroll with touch, so that I can see all items on a touch device.
- As an end user, I want scrolling to be smooth with a very large number of items.

### Developer stories

- As a developer, I want to render any template vertically with virtualization, so that large lists scroll smoothly.
- As a developer, I want to render any template horizontally with virtualization.
- As a developer, I want to nest two `igxFor` directives, so that I can virtualize in both directions.
- As a developer, I want to use `igxFor` in components such as the list and the drop-down, so that they stay usable with many items.
- As a developer, I want to load the data in chunks from a remote service while the user scrolls.
- As a developer, I want to scroll to an item, by an item or by a page from code.

## Functionality

### End-user experience

The items are rendered in a container of `igxForContainerSize` with a virtual scrollbar next to it (vertical) or below it (horizontal). Dragging the scrollbar, the mouse wheel and touch pans scroll the items; touch scrolling continues with inertia. The content moves by pixel offsets, so the first and last items can be partially visible.

### Developer experience

```html
<div style="height: 500px; overflow: hidden; position: relative;">
    <div *igxFor="let item of data; index as i; scrollOrientation: 'vertical';
        containerSize: '500px'; itemSize: '50px'">
        {{ i }}: {{ item.text }}
    </div>
</div>
```

Horizontal, with item widths from the data:

```html
<span *igxFor="let column of columns; scrollOrientation: 'horizontal'; containerSize: '500px'"
    [style.width.px]="column.width">
    {{ column.field }}
</span>
```

Both directions. `parentVirtDir` is the parent `IgxForOfDirective`, for example from `@ViewChild` (the directive has no `exportAs`):

```html
<ng-template igxFor let-row [igxForOf]="data" igxForScrollOrientation="vertical"
    igxForContainerSize="500px" igxForItemSize="50px">
    <div style="display: flex; height: 50px;">
        <ng-template igxFor let-cell [igxForOf]="row.cells" igxForScrollOrientation="horizontal"
            [igxForScrollContainer]="parentVirtDir" igxForContainerSize="500px">
            <div [style.width.px]="cell.width">{{ cell.text }}</div>
        </ng-template>
    </div>
</ng-template>
```

The parent of the directive should have the container size, `overflow: hidden` and `position: relative`.

### Rendered DOM

- The items are rendered in an `igx-display-container` element. It is offset by `transform: translateY()` (vertical) or `left` (horizontal) to show partially scrolled items.
- The virtual scrollbar is rendered after it: `igx-virtual-helper` (vertical) or `igx-horizontal-virtual-helper` (horizontal), in the view container of the directive, or of `igxForScrollContainer` when set. Its content has the total size of the items.
- The chunk size is the largest number of consecutive items that cover the container. Without `igxForContainerSize`, all items are rendered.
- On scroll with local data, the rendered views are reused: they get the contexts of the items that come into view, so the template content is not created again. Focus inside a reused view is removed.
- While the items scroll, and briefly after the scrolling stops, the display container has the `igx-display-container--scrolling` class, under which chips and checkboxes do not animate.
- When the total size exceeds the maximum element size of the browser, the scrollbar is shortened to that size and the scroll position is scaled to the full size.

### Item sizes

- **Vertical**: `igxForItemSize` is the initial size of each item. After the items render, their height plus vertical borders and margins is measured, and the item sizes, the scrollbar and the scroll position are updated. When the rendered items change size, they are measured again.
- **Scroll position on vertical size changes**: the current scroll position is used, also right after a call to `scrollTo()` or another scroll method, before the browser reports the scroll. When `scrollTo()` scrolled an item to the end of the view, the scroll position is adjusted so that the item stays at the end of the view. Otherwise, when the changed sizes put the scroll position at the end of the items, the view is kept at the end. A scroll that the user starts, with the scrollbar, the mouse wheel or a touch pan, cancels the adjustment for the item of `scrollTo()`.
- **Horizontal**: the size of each item is the numeric value of its `igxForSizePropName` property (`width` by default), or `igxForItemSize` when the item has no numeric value. Rendered items are measured too, with horizontal borders and margins.

### Data changes

Data changes are detected by item identity, or by `igxForTrackBy` when it is set, as in `ngFor`. When the data changes, the item sizes are recalculated, views are added or removed to match the new chunk size (`beforeViewDestroyed` is emitted for each removed view), the contexts are updated, for vertical virtualization the scroll position is kept on the same start index when the sizes change, and `dataChanged` is emitted. Changing `igxForItemSize` recalculates the item sizes; changing `igxForContainerSize` recalculates the chunk size and the scrollbar.

### Remote data

Setting `igxForTotalItemCount` (or `totalItemCount`) to a number other than `null` makes the directive remote. The scrollbar is sized for the total count, `igxForOf` holds only the loaded chunk, and the rendered items are the whole `igxForOf`. When the scroll changes the start index, `chunkPreload` is emitted with the new `state`; load the items from `state.startIndex` for `state.chunkSize` items and set them to `igxForOf`. The `index` of the context is `state.startIndex` plus the index in the chunk.

```html
<ng-template igxFor let-item [igxForOf]="data | async" [igxForTotalItemCount]="count | async"
    igxForContainerSize="500px" igxForItemSize="50px" (chunkPreload)="loadChunk($event)">
</ng-template>
```

### Grid virtualization

`igxGridFor` is used by the grids:

- Unless `igxGridForOfUniqueSizeCache` is `true`, the horizontal directives of all rows share the item sizes and the chunk size, so the cells of all rows stay aligned.
- The vertical sizes are measured on each rendered row, and again when a row changes size. When `igxGridForOfVariableSizes` is `false`, they are not measured and the initial sizes are used.
- Group rows and summary rows take their size from their data item (`height` and `max`).
- On a data change, a vertical directive keeps the measured size of the items that are still in the data.

### Localization

None. The directive has no resource strings.

### Keyboard navigation

None. The directive handles no keys. Components that use it, such as the grids, the list and the drop-down, provide the keyboard navigation and scroll with `scrollTo()`, `scrollNext()` and the other methods.

## API

### Inputs

`IgxForOfDirective` (`[igxFor][igxForOf]`). In the `*igxFor` microsyntax the `igxFor` prefix is dropped, for example `scrollOrientation: 'horizontal'`.

| Name | Type | Default | Description |
|---|---|---|---|
| `igxForOf` | `U & T[] \| null` | `null` | The items to render. |
| `igxForScrollOrientation` | `string` | `'vertical'` | `'vertical'` or `'horizontal'`. |
| `igxForContainerSize` | `any` | `undefined` | Size of the container along the scroll axis, in pixels (a number or a string such as `'500px'`). Without it, all items are rendered. |
| `igxForItemSize` | `any` | `undefined` | Default size of an item along the scroll axis, in pixels. |
| `igxForSizePropName` | `any` | `'width'` | Name of the item property with the item size, for horizontal virtualization. |
| `igxForScrollContainer` | `any` | `undefined` | The parent `igxFor` instance, to render the scrollbar in its view container when nesting. |
| `igxForTotalItemCount` | `number` | `null` | Total item count for remote data. See [Remote data](#remote-data). |
| `igxForTrackBy` | `TrackByFunction<T>` | `undefined` | Function that identifies the items when the data changes, as `ngForTrackBy`. |

`IgxGridForOfDirective` (`[igxGridFor][igxGridForOf]`) has the inputs above and:

| Name | Type | Default | Description |
|---|---|---|---|
| `igxGridForOf` | `U & T[] \| null` | `null` | The items to render. |
| `igxGridForOfUniqueSizeCache` | `boolean` | `false` | Whether the directive keeps its own horizontal item sizes instead of sharing them with the other rows. |
| `igxGridForOfVariableSizes` | `boolean` | `true` | Whether vertical item sizes are measured after rendering. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `chunkLoad` | `IForOfState` | Emitted after a scroll changes the start index, and after the chunk size changes. |
| `chunkPreload` | `IForOfState` | Emitted when the start index changes, before the items are updated. Use it to load remote data. |
| `dataChanged` | `IForOfDataChangeEventArgs` | Emitted after a data change is applied. |
| `contentSizeChange` | `any` | Emitted after the rendered content is resized and the sizes are updated, when the scrollbar visibility did not change. |
| `beforeViewDestroyed` | `EmbeddedViewRef<any>` | Emitted before a view is destroyed because the chunk size decreased. |

### Methods

| Signature | Description |
|---|---|
| `scrollTo(index: number): void` | Scrolls the item at the index into view, at the start when it is before the view and at the end when it is after it. Out-of-range indexes are ignored. |
| `scrollNext(): void` | Scrolls by one item in the next direction (down or toward the end). |
| `scrollPrev(): void` | Scrolls by one item in the previous direction. |
| `scrollNextPage(): void` | Scrolls by one container size in the next direction. |
| `scrollPrevPage(): void` | Scrolls by one container size in the previous direction. |
| `addScroll(add: number): boolean` | Scrolls by `add` pixels of the full (unscaled) size; negative values scroll back. Returns whether the position changed. |
| `addScrollTop(add: number): boolean` | Same as `addScroll()`. |
| `getScroll(): HTMLElement \| undefined` | Returns the scrollbar element. |
| `getScrollForIndex(index: number, bottom?: boolean): number` | Returns the scroll offset that shows the item at the start of the view, or at its end when `bottom` is `true`. |
| `getIndexAtScroll(scrollOffset: number): number` | Returns the index of the item at the scroll offset. |
| `getSizeAt(index: number): number` | Returns the cached size of the item at the index. |
| `getItemCountInView(): number` | Returns the number of fully visible items. |
| `isIndexOutsideView(index: number): boolean` | Returns whether the item at the index is not rendered or not fully visible. |
| `isScrollable(): boolean` | Returns whether the total size exceeds the container size. |
| `verticalScrollHandler(event: any): void` | Handles a `scroll` event of the vertical scrollbar. |

### Properties

| Name | Type | Description |
|---|---|---|
| `state` | `IForOfState` | `startIndex`: index of the first rendered item; `chunkSize`: number of rendered items. |
| `totalItemCount` | `number` | Gets or sets the total item count for remote data. |
| `scrollPosition` | `number` | Gets or sets the scroll position of the scrollbar. |
| `displayContainer` | `HTMLElement \| undefined` | The `igx-display-container` element. |
| `virtualHelper` | `HTMLElement` | The scrollbar element. |
| `cdr` | `ChangeDetectorRef` | The injected change detector. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxFor` | `IgxForOfContext<T, U>`: `$implicit` (the item), `igxForOf` (the items), `index`, `count`, `first`, `last`, `even`, `odd` | Structural directive that renders the template for each visible item. |
| `igxGridFor` | `IgxGridForOfContext<T, U>`: the `IgxForOfContext` members and `igxGridForOf` | Grid version of `igxFor`. |
| `igx-display-container` | | Rendered container of the item views. |
| `igx-virtual-helper`, `igx-horizontal-virtual-helper` | | Rendered vertical and horizontal scrollbars. |

### Services

| Service | Description |
|---|---|
| `IgxForOfScrollSyncService` | Provided by each `igxFor`. Holds the scrollbar the directive uses for its orientation. Methods: `setScrollMaster(dir: string, scroll: VirtualHelperBaseDirective)`, `getScrollMaster(dir: string)`. |
| `IgxForOfSyncService` | Root service through which the `igxGridFor` directives share their item sizes and chunk size. Its methods are internal. |

### Types

| Type | Description |
|---|---|
| `IForOfState` | `startIndex?: number`, `chunkSize?: number`, and `owner` from `IBaseEventArgs`. |
| `IForOfDataChangeEventArgs` | `containerSize: number`, `state: IForOfState`. |
| `IForOfDataChangingEventArgs` | **Deprecated** since 19.2.7; use `IForOfDataChangeEventArgs`. |
| `IgxForOfContext`, `IgxGridForOfContext` | Template contexts, see [Templates and directives](#templates-and-directives). |

### Theming

The directive has no theme function. Structural styles: `igx-display-container` (and `--inactive` when the items are not virtualized, `--scrolling` while scrolling, `--scrollbar` when the scrollbar after it has a scrollable range), and `igx-vhelper--vertical` / `igx-vhelper--horizontal` for the scrollbars, sized by the `--vhelper-scrollbar-size` variable that the vertical scrollbar sets on the document element to the native scrollbar size. The scrollbar colors come from the scrollbar theme.

## Accessibility

### ARIA support

The directive renders no ARIA roles or attributes. Only the visible items are in the DOM, so components that use it must expose the item count and positions to assistive technologies themselves.

### RTL support

Horizontal virtualization supports right-to-left direction, read from the computed `direction` of the display container: the scroll position is mirrored and the display container is offset with a positive `left`.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Container size | `igxForContainerSize` must be set for virtualization. The parent element should have that size with `overflow: hidden` and `position: relative`. |
| Horizontal item sizes | They come from the data items or `igxForItemSize`; items without a size get `0` until they are measured. |
| Remote data | The directive does not request data; the app loads it in `chunkPreload` and sets `igxForOf`. |
| Maximum element size | Above the maximum element size of the browser, the scrollbar moves in larger steps per pixel. |
| Wheel and touch scrolling | The directive scrolls the display container itself on mouse wheel and touch, with smoothing for the wheel and inertia after a swipe. |

## References

- [Virtual For Directive topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/for_of.html)
- [`README.md`](README.md)
