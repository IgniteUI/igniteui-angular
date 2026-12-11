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
| 1 | 2026-12-02 | Moved from the wiki (List-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igx-list` component is a vertical container for similar items (`igx-list-item`). Items can be grouped under header items, laid out with thumbnail, line and action areas, selected, hidden and panned (swiped) left or right. The list shows a template when it is empty or loading. The `navigation` input turns the list into an ARIA listbox (`listbox`) or an ARIA layout grid with one cell per row (`grid`), with keyboard navigation and a single tab stop; by default (`none`) it is a static list.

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
7. The developer can make the list a listbox, or a grid for items with their own controls, that the end user navigates with the keyboard.

## User stories

### End-user stories

1. As an end user, I want a list of information, so that I can quickly review rows of data.
2. As an end user, I want to scroll the list vertically, so that I can see all items.
3. As an end user, I want to swipe items, so that I can trigger quick actions.
4. As an end user, I want to click an item, so that a certain behavior is triggered.
5. As an end user, I want to move between the items with the arrow keys and type-ahead, and activate an item with `Enter` or `Space`.
6. As an end user, I want to reach the controls of an item, such as a delete button, with the keyboard.
7. As a screen reader user, I want each item announced by its title, its selected state and its group.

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
11. As a developer, I want to set the keyboard navigation and the ARIA pattern of the list with one input.

## Functionality

### End-user experience

- The list scrolls vertically when its items overflow; it never scrolls horizontally.
- Header items use the header style and separate groups of items.
- Items are styled on hover, focus within, press (active) and when selected.
- When panning is allowed, pressing and dragging an item horizontally moves its content and shows the matching panning template behind it. Releasing past `panEndTriggeringThreshold` of the item width completes the pan; otherwise the item returns to its position.
- When `isLoading` is `true`, the list shows the loading template after its items. Otherwise, when the list has no items, it shows the empty template. Headers and hidden items do not count, so a list with only headers, or whose items are all hidden (for example by `igxFilter`), shows the empty template. The default templates show a localized message.
- In a listbox or grid, the focused item shows an inset focus ring, also when it is selected. While the list has no options, the list itself takes the focus and shows the ring.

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

A listbox, and a grid for items with their own controls:

```html
<igx-list navigation="listbox" aria-label="Employees" aria-multiselectable="true">
    @for (employee of employees; track employee.id) {
        <igx-list-item [selected]="employee.selected" (click)="employee.selected = !employee.selected">
            <span igxListLineTitle>{{ employee.name }}</span>
            <span igxListLineSubTitle>{{ employee.position }}</span>
        </igx-list-item>
    }
</igx-list>

<igx-list navigation="grid" aria-label="Tasks">
    @for (task of tasks; track task.id) {
        <igx-list-item (click)="open(task)">
            <span igxListLineTitle>{{ task.name }}</span>
            <button igxIconButton="flat" igxListAction aria-label="Delete" (click)="$event.stopPropagation(); remove(task)">
                <igx-icon>delete</igx-icon>
            </button>
        </igx-list-item>
    }
</igx-list>
```

- `navigation="listbox"` or `navigation="grid"` sets the roles of the list and its items, the single tab stop, the keyboard navigation and the naming of the items (see [ARIA support](#aria-support)). Changing `navigation` back to `none` removes the attributes that the list wrote.
- Give the list an accessible name with `aria-label` or `aria-labelledby`; headers do not name it. Set `aria-multiselectable="true"` when more than one item can be selected.
- Keep focusable controls out of the options of a listbox; use `grid` for items with controls. A selection checkbox in a listbox option should be `inert` and bound to the item `selected` state.
- A click on a control in a grid row also reaches the row; call `$event.stopPropagation()` in the control handler when it must not activate the row.
- The list follows the focus: the option focused last keeps the tab stop. When the focused option is removed or hidden, the focus moves to the option that takes its place, else to the next one that renders, else to the previous one, else to the list. When a focused control is removed, or becomes disabled, inert or hidden, and its row stays, the focus moves to the row. When the focus had already left to no element, such as after a click on the page, a removal or hiding does not take it back. When options are added while the empty list has the focus, the focus moves to the tab stop.

### Localization

The resource strings are `IListResourceStrings`, set with the `resourceStrings` input or the global resources:

| Key | Use |
|---|---|
| `igx_list_no_items` | Message of the default empty template. |
| `igx_list_loading` | Message of the default loading template. |

### Keyboard navigation

With `navigation` set to `none` (the default), the list and its items do not handle keys and are not focusable; focusable content inside items follows the native tab order.

With `listbox` or `grid`, the list has a single tab stop: the option focused last, else the first selected option, else the first option. Headers, hidden items and items that do not render for another reason, such as a `display: none` style, are skipped by the tab stop, the arrow keys and the type-ahead. When no option renders, the list itself is the tab stop (`tabindex="0"`, unless the app sets its own `tabindex`). Held arrow keys keep moving the focus. The keys below are handled only when pressed without `Alt`, `Ctrl`, `Meta` or `Shift`, except `Shift` + `Tab`, and the type-ahead, which takes `Shift` for capital letters.

Listbox, and a focused grid row:

| Keys | Description |
|---|---|
| `ArrowDown` / `ArrowUp` | Focuses the next / previous option. Stops at the last / first option; the key stays prevented. |
| `Home` / `End` | Focuses the first / last option. |
| `Enter` / `Space` | Clicks the focused option, so `click` and `itemClicked` fire. Holding the key down clicks once. |
| Printable characters | Type-ahead: focuses the next option whose `igxListLineTitle`, else its text, starts with the typed characters, case-insensitively and wrapping around. Characters typed within 500ms form one term; a repeated character moves through the options that start with it. `Space` is a character while a search is active. |
| `Tab` / `Shift` + `Tab` | Leaves the list. |
| `Escape` / `F2` | Not handled on an option or a row. |

In a listbox, keys pressed on content inside an option are not handled by the list.

Grid: a row is one cell; its controls are the tabbable elements in it, with each composite widget (such as `igx-tabs`, an element with the `toolbar` role, or a nested listbox or grid) counted as one control.

| Focus | Keys | Description |
|---|---|---|
| Row | `ArrowRight` / `ArrowLeft` | Focuses the first / last control of the row; mirrored in RTL. Without controls, the key is not handled and keeps its default. |
| Control | `ArrowRight` / `ArrowLeft` | Focuses the next / previous control, and from the last / first control the row; mirrored in RTL. |
| Control | `ArrowDown` / `ArrowUp` | Focuses the next / previous row. |
| Control | `Escape` / `F2` | Focuses the row, unless the control already prevented the key. |
| Control | `Tab` / `Shift` + `Tab` | Leaves the list. The controls keep their own `tabindex`. |
| Control | Other keys | The control's own behavior. |

A control that uses the arrow keys itself, such as a text field, a slider or a combo, keeps them. A composite widget is entered at its own tab stop, such as the selected tab, and keeps the arrow keys that it handles and those of its orientation, so `ArrowDown` / `ArrowUp` move on from horizontal tabs. A group of native radio buttons is entered at its checked radio. Disabled, inert and hidden controls are skipped. An empty grid list is one row: `ArrowRight` / `ArrowLeft` reach the controls of its empty template.

## API

### Inputs

`IgxListComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-list-{n}` | The `id` attribute of the list. |
| `role` | `string` | `'list'` | The `role` attribute of the list. Ignored while `navigation` is `listbox` or `grid`: the role is then `'listbox'` or `'grid'`. |
| `navigation` | `IgxListNavigation` | `'none'` | The keyboard navigation and the ARIA pattern: `'none'`, a static list; `'listbox'`, an ARIA listbox; `'grid'`, an ARIA layout grid with one cell per row. `null` or `undefined` sets `'none'`. |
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
| `selected` | `boolean` | `false` | Whether the item is selected. Ignored for headers. In a listbox it sets `aria-selected`; in a grid only selected rows get it, unless the list has `aria-multiselectable`. |
| `index` | `number` | The position in `children` | The index of the item. |
| `role` | `string` | `'separator'` for headers; for items `'option'` in a listbox, `'row'` in a grid, `'listitem'` otherwise | The `role` attribute of the item. A set value wins. |

### Outputs

`IgxListComponent`:

| Name | Type | Description |
|---|---|---|
| `itemClicked` | `EventEmitter<IListItemClickEventArgs>` | Emitted when an item is clicked, or activated with `Enter` or `Space` in a listbox or grid; then `event` is the synthetic `MouseEvent` of that click. `direction` is the direction of a pan that ended just before the click, or `NONE`. |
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
| `isListEmpty` | `boolean` | Whether the list has no items that are not headers or hidden. Sets the `igx-list--empty` class. Read-only. |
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

### Types

| Name | Description |
|---|---|
| `IgxListNavigation` | Constant and type of the `navigation` values: `None` (`'none'`), `Listbox` (`'listbox'`) and `Grid` (`'grid'`). |
| `IListItemClickEventArgs` | The `itemClicked` arguments: `item`, `event`, `direction` and `owner`. |
| `IListItemPanningEventArgs` | The pan event arguments: `item`, `direction`, `keepItem` and `owner`. |
| `IPanStateChangeEventArgs` | The `panStateChange` arguments: `oldState`, `newState`, `item` and `owner`. |
| `IgxListPanState` | Enum of the pan states: `NONE`, `LEFT`, `RIGHT`. |

### Theming

The list is styled with `list-theme()` and applied with the `tokens()` mixin. The theme controls the list and header backgrounds, the item background and the text, title, subtitle, action and thumbnail colors for the idle, hover, active and selected states, the border and the border radius of the list and its items, and the color of the focus ring (`item-focus-outline-color`) of a focused option, row or empty list in a listbox or grid. In forced colors mode, the focus ring uses the system `Highlight` color. The list size follows `--ig-size`.

## Accessibility

### ARIA support

With `navigation` set to `none`:

- The list has `role="list"` (`role` input).
- A header item has `role="separator"` and other items have `role="listitem"` (`role` input).
- An item has `aria-label` when `ariaLabel` is set.

With `listbox` or `grid`:

- The list has `role="listbox"` or `role="grid"`, and its items `role="option"` or `role="row"`. In a grid, the content of each row has `role="gridcell"`.
- The tab stop option or row has `tabindex="0"`, the other options and rows `tabindex="-1"`.
- Options have `aria-selected` from `selected`. In a grid, every row has `aria-selected` when the list has `aria-multiselectable` (`"true"` or `"false"`); otherwise only selected rows have it.
- An item with an `igxListLineTitle` gets `aria-labelledby` pointing to its title, and `aria-describedby` pointing to its `igxListLineSubTitle`, then to the header above it. A title or subtitle without an `id` gets one. An item without a title is named by its content and described by its header. Text outside the title and subtitle is not read when the item gets the focus.
- An `aria-label`, `aria-labelledby` or `aria-describedby` that the app sets or binds on an item wins over the generated one.
- Headers have `aria-hidden="true"` and act as group names through `aria-describedby`; a header without an `id` gets one.
- While `isLoading` is `true`, the list has `aria-busy="true"`.
- While the list has no options, its empty or loading message, the default or a custom template, is wrapped in an element with the item role (and a `gridcell` in a grid), so it is read as an option. While the list has options, the loading message has `aria-hidden="true"`.
- The app names the list with `aria-label` or `aria-labelledby`, and sets `aria-multiselectable="true"` for a multi-select listbox.

### RTL support

The actions area is at the inline end of the item. In a right-to-left document, icons in the actions area are mirrored. In a grid, `ArrowRight` and `ArrowLeft` between a row and its controls are mirrored. Panning directions are physical: left and right do not swap.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No keyboard navigation by default | With `navigation` set to `none`, the list does not move focus between items. Set `listbox` or `grid`. |
| Touch scrolling | Items track gestures only when panning is allowed, so touch scrolling works without panning. |
| Virtualization | The keyboard navigation only moves between the rendered items. A list virtualized with `igxFor` is not scrolled to the items that are not rendered, so do not set `navigation` on it; manage its focus in the app with `aria-activedescendant`. |
| Controls in a listbox | The listbox does not handle keys pressed on content inside an option, and focusable controls there stay in the tab order. Use `grid` for items with controls. |
| Role-only listbox | A list that only sets `role="listbox"` without `navigation`, such as the grid Excel-style filter list, keeps the static list behavior and manages its focus itself. |
| No selection handling | The list does not change `selected` on click or key press; the app updates it, for example in a `click` or `itemClicked` handler. |

## References

- [List documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/list)
- [WAI-ARIA list role](https://www.w3.org/TR/wai-aria-1.1/#list)
- [WAI-ARIA listitem role](https://www.w3.org/TR/wai-aria-1.1/#listitem)
- [WAI-ARIA separator role](https://www.w3.org/TR/wai-aria-1.1/#separator)
- [ARIA APG listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)
- [ARIA APG grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)
- [README](README.md)
