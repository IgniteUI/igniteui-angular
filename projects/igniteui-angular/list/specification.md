# List specification

- [List specification](#list-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (List-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igx-list` component is a vertical container for similar items (`igx-list-item`). Items can be grouped under header items, laid out with thumbnail, line and action areas, selected, hidden and panned (swiped) left or right. The list shows a template when it is empty or loading.

```html
<igx-list>
    <igx-list-item [isHeader]="true">Header 1</igx-list-item>
    <igx-list-item>Item 1</igx-list-item>
    <igx-list-item>Item 2</igx-list-item>
    <igx-list-item [isHeader]="true">Header 2</igx-list-item>
    <igx-list-item>Item 3</igx-list-item>
</igx-list>
```

### Objectives

Provide a simple, common-case list that is easy to customize. A list item holds text or any HTML content, and groups of items can be labeled by header items.

### Acceptance criteria

1. The developer can add a list and render items from data with `@for`.
2. The developer can mark items as headers that label the items below them.
3. The end user can view the list and scroll it vertically.
4. The end user can pan (swipe) items left or right when the developer allows it.
5. The developer can handle item clicks.
6. The developer can provide templates for the empty and the loading states.

## User stories

### End-user stories

1. As an end user, I want a list of information, so that I can quickly review rows of data.
2. As an end user, I want to scroll the list vertically, so that I can see all items.
3. As an end user, I want to swipe items, so that I can trigger quick actions.
4. As an end user, I want to click an item, so that a certain behavior is triggered.

### Developer stories

1. As a developer, I want to add a list, so that I can show rows of similar items.
2. As a developer, I want the list to scroll vertically, so that I can add as many items as I need.
3. As a developer, I want to render items from data with `@for`.
4. As a developer, I want to add header items, so that I can group items.
5. As a developer, I want to run my own logic when an item is clicked.
6. As a developer, I want to provide a template for the empty list.
7. As a developer, I want to show a loading template while data is loading.
8. As a developer, I want to allow left and right panning of items and show templates behind them.
9. As a developer, I want to mark an item as selected.
10. As a developer, I want to place a thumbnail, title, subtitle and actions in an item.

## Functionality

### End-user experience

- The list scrolls vertically when its items overflow; it never scrolls horizontally.
- Header items use the header style and separate groups of items.
- Items are styled on hover, focus within, press (active) and when selected.
- When panning is allowed, pressing and dragging an item horizontally moves its content and shows the matching panning template behind it. Releasing past `panEndTriggeringThreshold` of the item width completes the pan; otherwise the item returns to its position.
- When `isLoading` is `true`, the list shows the loading template after its items. Otherwise, when the list has no items, it shows the empty template. The default templates show a localized message.

### Developer experience

```html
<igx-list [allowLeftPanning]="true" (leftPan)="onLeftPan($event)" (itemClicked)="onClick($event)">
    <igx-list-item [isHeader]="true">Contacts</igx-list-item>
    @for (contact of contacts; track contact.id) {
        <igx-list-item [selected]="contact === selected">
            <igx-avatar igxListThumbnail [src]="contact.photo"></igx-avatar>
            <h4 igxListLineTitle>{{ contact.name }}</h4>
            <p igxListLineSubTitle>{{ contact.phone }}</p>
            <igx-icon igxListAction>star</igx-icon>
        </igx-list-item>
    }
    <ng-template igxListItemLeftPanning>
        <igx-icon>delete</igx-icon>Delete
    </ng-template>
    <ng-template igxEmptyList>
        <p>No contacts</p>
    </ng-template>
    <ng-template igxDataLoading>
        <p>Loading contacts...</p>
    </ng-template>
</igx-list>
```

In a `leftPan` or `rightPan` handler, set `keepItem` to `true` to return the item to its position instead of leaving it panned.

### Localization

The resource strings are `IListResourceStrings`, set with the `resourceStrings` input or the global resources:

| Key | Use |
|---|---|
| `igx_list_no_items` | Message of the default empty template. |
| `igx_list_loading` | Message of the default loading template. |

### Keyboard navigation

None. The list and its items do not handle keys and are not focusable by default; focusable content inside items follows the native tab order.

## API

### Inputs

`IgxListComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-list-{n}` | The `id` attribute of the list. |
| `role` | `string` | `'list'` | The `role` attribute of the list. |
| `allowLeftPanning` | `boolean` | `false` | Whether items can be panned to the left. |
| `allowRightPanning` | `boolean` | `false` | Whether items can be panned to the right. |
| `panEndTriggeringThreshold` | `number` | `0.5` | The part of the item width after which a pan is completed. |
| `isLoading` | `boolean` | `false` | Whether the list is loading data; shows the loading template, also when the list has items. |
| `resourceStrings` | `IListResourceStrings` | Current global resources | The resource strings. |

`IgxListItemComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `isHeader` | `boolean` | `undefined` | Whether the item is a header. |
| `hidden` | `boolean` | `false` | Whether the item is hidden (`display: none`). |
| `selected` | `boolean` | `false` | Whether the item is selected. Ignored for headers. |
| `index` | `number` | The position in `children` | The index of the item. |
| `role` | `string` | `'separator'` for headers, `'listitem'` otherwise | The `role` attribute of the item. |

### Outputs

`IgxListComponent`:

| Name | Type | Description |
|---|---|---|
| `itemClicked` | `EventEmitter<IListItemClickEventArgs>` | Emitted when an item is clicked. `direction` is the direction of a pan that ended just before the click, or `NONE`. |
| `startPan` | `EventEmitter<IListItemPanningEventArgs>` | Emitted when a pan starts on an item. |
| `endPan` | `EventEmitter<IListItemPanningEventArgs>` | Emitted when a pan ends or is cancelled. |
| `leftPan` | `EventEmitter<IListItemPanningEventArgs>` | Emitted when a left pan passes the threshold. Set `keepItem` to `true` to return the item. |
| `rightPan` | `EventEmitter<IListItemPanningEventArgs>` | Emitted when a right pan passes the threshold. Set `keepItem` to `true` to return the item. |
| `resetPan` | `EventEmitter<IgxListComponent>` | Emitted when a pan does not reach the threshold and the item returns. The argument is the list item. |
| `panStateChange` | `EventEmitter<IPanStateChangeEventArgs>` | Emitted when the pan state of an item changes, with `oldState`, `newState` and `item`. |

### Methods

None.

### Properties

`IgxListComponent`:

| Name | Type | Description |
|---|---|---|
| `children` | `QueryList<IgxListItemComponent>` | All items and headers. |
| `items` | `IgxListItemComponent[]` | The items that are not headers, sorted by `index`. Read-only. |
| `headers` | `IgxListItemComponent[]` | The header items. Read-only. |
| `isListEmpty` | `boolean` | Whether the list has no items. Read-only. |
| `emptyListTemplate` | `IgxEmptyListTemplateDirective` | The custom empty template. |
| `dataLoadingTemplate` | `IgxDataLoadingTemplateDirective` | The custom loading template. |
| `listItemLeftPanningTemplate` | `IgxListItemLeftPanningTemplateDirective` | The template shown when an item is panned left. |
| `listItemRightPanningTemplate` | `IgxListItemRightPanningTemplateDirective` | The template shown when an item is panned right. |
| `template` | `TemplateRef<any>` | The empty or loading template in use. Read-only. |
| `context` | `any` | The template context: `{ $implicit: list }`. Read-only. |
| `element` | `ElementRef` | The host element. |

`IgxListItemComponent`:

| Name | Type | Description |
|---|---|---|
| `list` | `IgxListBaseDirective` | The parent list. |
| `panState` | `IgxListPanState` | `NONE`, `LEFT` or `RIGHT`. Read-only. |
| `element` | `HTMLElement` | The host element. Read-only. |
| `contentElement` | `HTMLElement` | The content container of a non-header item. Read-only. |
| `context` | `any` | The template context: `{ $implicit: item }`. Read-only. |
| `width` | `number` | The width of the item. Read-only. |
| `maxLeft` | `number` | The leftmost pan position (`-width`). Read-only. |
| `maxRight` | `number` | The rightmost pan position (`width`). Read-only. |
| `ariaLabel` | `string` | The `aria-label` attribute of the item. |
| `touchAction` | `string` | The `touch-action` style; `'pan-y'`. |
| `headerStyle` | `boolean` | Whether the header style is applied. Read-only. |
| `innerStyle` | `boolean` | Whether the item style is applied. Read-only. |
| `display` | `string` | `'none'` when hidden. Read-only. |
| `leftPanningTemplateElement` | `any` | The element that holds the left panning template. |
| `rightPanningTemplateElement` | `any` | The element that holds the right panning template. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-list-item` | Content of `igx-list` | A list item or header. |
| `[igxListThumbnail]` | Content of an item | Placed first in the item, for example an avatar. `igx-avatar` is placed there by default. |
| `[igxListLine]` | Content of an item | Text content, between the thumbnail and the actions. |
| `[igxListLineTitle]` | Content of an item | The title, in the lines area. |
| `[igxListLineSubTitle]` | Content of an item | The subtitle, in the lines area. |
| `[igxListAction]` | Content of an item | Placed last in the item, for example an icon or a checkbox. |
| `ng-template[igxEmptyList]` | `$implicit`: the list | Shown when the list has no items and is not loading. |
| `ng-template[igxDataLoading]` | `$implicit`: the list | Shown when `isLoading` is `true`. |
| `ng-template[igxListItemLeftPanning]` | `$implicit`: the item | Shown behind an item that is panned left. |
| `ng-template[igxListItemRightPanning]` | `$implicit`: the item | Shown behind an item that is panned right. |

`IGX_LIST_DIRECTIVES` contains the list, the item and all directives above. `IgxListModule` is kept for backward compatibility.

### Theming

The list is styled with `list-theme()` and applied with the `tokens()` mixin. The theme controls the list and header backgrounds, the item background and the text, title, subtitle, action and thumbnail colors for the idle, hover, active and selected states, the border and the border radius of the list and its items. The list size follows `--ig-size`.

## Accessibility

### ARIA support

- The list has `role="list"` (`role` input).
- A header item has `role="separator"` and other items have `role="listitem"` (`role` input).
- An item has `aria-label` when `ariaLabel` is set.

### RTL support

The actions area is at the inline end of the item. In a right-to-left document, icons in the actions area are mirrored. Panning directions are physical: left and right do not swap.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No keyboard navigation | The list does not move focus between items with arrow keys. |
| Touch scrolling | Items track gestures only when panning is allowed, so touch scrolling works without panning. |

## References

- [List documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/list)
- [WAI-ARIA list role](https://www.w3.org/TR/wai-aria-1.1/#list)
- [WAI-ARIA listitem role](https://www.w3.org/TR/wai-aria-1.1/#listitem)
- [WAI-ARIA separator role](https://www.w3.org/TR/wai-aria-1.1/#separator)
