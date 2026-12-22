# Drop Down specification

- [Drop Down specification](#drop-down-specification)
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
    - [Virtualization](#virtualization)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [IgxDropDownComponent inputs](#igxdropdowncomponent-inputs)
    - [IgxDropDownComponent outputs](#igxdropdowncomponent-outputs)
    - [IgxDropDownComponent methods](#igxdropdowncomponent-methods)
    - [IgxDropDownComponent properties](#igxdropdowncomponent-properties)
    - [IgxDropDownItemComponent](#igxdropdownitemcomponent)
    - [IgxDropDownGroupComponent](#igxdropdowngroupcomponent)
    - [IgxDropDownItemNavigationDirective](#igxdropdownitemnavigationdirective)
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
| 1 | 2026-12-02 | Moved from the wiki (DropDown Specification) and updated to the current implementation (22.4.0) |

## Overview

The drop down (`igx-drop-down`, `IgxDropDownComponent`) displays a scrollable list of items in an overlay, above the other content of the application. The items can be grouped, marked as headers or disabled. The drop down supports the selection of a single item: clicking or tapping an item selects it and closes the drop down. Keyboard navigation is added with the `igxDropDownItemNavigation` directive on the element that has the focus, usually the drop down target.

The drop down is also the base of the select (`igx-select`) and of the autocomplete (`igxAutocomplete`). Its base classes (`IgxDropDownBaseDirective`, `IgxDropDownItemBaseDirective`) are also used by the combo.

### Objectives

- Display a list of items, optionally grouped, in an overlay above all other in-app UI.
- Support the selection of a single item by mouse, touch and keyboard.
- Scroll long lists, including virtualized lists of large data.

### Acceptance criteria

1. Clicking a selectable item selects it, emits `selectionChanging` and closes the drop down.
2. With `igxDropDownItemNavigation`, `ArrowUp` / `ArrowDown` / `Home` / `End` move the focus over the items, skipping headers and disabled items, without changing the selection.
3. `Enter` and `Space` select the focused item and close the drop down; `Escape` and `Tab` close it without changing the selection.
4. Opening and closing emit the cancelable `opening` / `closing` and then `opened` / `closed`.
5. Items in a disabled group are disabled.
6. On open, the selected item is focused and scrolled into view.

## User stories

### End-user stories

- As an end user, I want to see a list of the available choices in a drop down, so that I can pick one.
- As an end user, I want the drop down above all other elements on the page.
- As an end user, I want to select a choice by click, by tap, or with `Space` and `Enter`.
- As an end user, I want to move through the choices with the arrow keys and `Home` / `End`, and to scroll long lists.
- As an end user, I want the choices grouped when that helps, and to see which choices are disabled, selected, focused or hovered.
- As an end user, I want to close the drop down by selecting an item or by pressing `Escape`, and to have my selection preserved.
- As an end user, I want long item text cut with an ellipsis to fit the available width.

### Developer stories

- As a developer, I want to select an item from code and to be notified, with an option to cancel, when the selection changes.
- As a developer, I want to attach the drop down to any element and position it with overlay settings.
- As a developer, I want to set the width, the height and the maximum height of the drop down.
- As a developer, I want to change or disable the open and close animations.
- As a developer, I want to group items, add headers and separators, and disable items or groups.
- As a developer, I want to show a large data set with virtualization.

## Functionality

### End-user experience

The drop down renders its items in a list with a minimum width of 128px. Item text does not wrap and is cut with an ellipsis when it overflows. Headers (`isHeader`) and group labels are not selectable. Disabled items and items in a disabled group are styled as disabled, cannot be focused or selected, and clicking them keeps the focus on the current item.

When the drop down opens, the selected item gets the focus style and is scrolled to the middle of the list. With no selected item and `allowItemsFocus` set, the first item is focused. The items are rendered only while the drop down is open.

By default `open()` uses a `ConnectedPositioningStrategy`, closes on an outside click, and is not modal. Any `OverlaySettings` passed to `open()` or `toggle()` override these values.

### Developer experience

```html
<button [igxToggleAction]="dropDown" [igxDropDownItemNavigation]="dropDown">Choose</button>
<igx-drop-down #dropDown (selectionChanging)="onSelection($event)">
    @for (item of items; track item.id) {
        <igx-drop-down-item [value]="item.id" [disabled]="item.disabled" [isHeader]="item.header">
            {{ item.text }}
        </igx-drop-down-item>
    }
</igx-drop-down>
```

Groups keep hierarchical data without flattening it:

```html
<igx-drop-down>
    @for (group of foods; track group.name) {
        <igx-drop-down-item-group [label]="group.name">
            @for (food of group.entries; track food.refNo) {
                <igx-drop-down-item [value]="food.refNo">{{ food.name }}</igx-drop-down-item>
            }
        </igx-drop-down-item-group>
    }
</igx-drop-down>
```

Programmatic selection: `dropDown.setSelectedItem(2)` selects the item at index 2 of `items` and emits `selectionChanging`. Setting an item's `selected` input does not emit `selectionChanging`. `clearSelection()` emits `selectionChanging` with a `null` `newSelection`.

`IGX_DROP_DOWN_DIRECTIVES` contains `IgxDropDownComponent`, `IgxDropDownItemComponent`, `IgxDropDownGroupComponent` and `IgxDropDownItemNavigationDirective`. `IgxDropDownModule` is also available.

### Virtualization

The drop down accepts a projected `igx-virtual-scroll` (with an `igxVirtualItem` template) or `*igxFor`. The items must bind `value` and `index`, where `index` is the index in the whole data set. With virtualization:

- `selectedItem`, `newSelection` and `oldSelection` are `{ value, index }` objects instead of item components.
- `setSelectedItem(index)` and `navigateItem(index)` take the index in the data set; `setSelectedItem` ignores an index that is not loaded.
- The selection and the focused item are kept while the items are recycled. When the drop down opens, the list scrolls the selected item to the middle, or to the top when there is no selection.
- `*igxFor` gets an item size of 28px.

### Localization

None. The drop down has no resource strings; the item text comes from the application.

### Keyboard navigation

Keys are handled by the `igxDropDownItemNavigation` directive only while the drop down is open. The directive prevents the default action of the handled keys, except `Tab`.

| Keys | Description |
|---|---|
| `ArrowDown` | Focuses the next enabled item. Does not wrap. |
| `ArrowUp` | Focuses the previous enabled item. Does not wrap. |
| `Home` | Focuses the first enabled item. |
| `End` | Focuses the last enabled item. Without virtualization, does nothing while no item is focused. |
| `Enter`, `Space` | Selects the focused item and closes the drop down. |
| `Escape` | Closes the drop down without changing the selection. |
| `Tab` | Closes the drop down without changing the selection; focus moves on. |

Moving the focus does not change the selection. With `allowItemsFocus`, the focused item also receives the browser focus. `PageUp` and `PageDown` are not handled.

## API

### IgxDropDownComponent inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-drop-down-<n>` | The `id` of the drop down. |
| `width` | `string` | `undefined` | The width of the list. |
| `height` | `string` | `undefined` | The height of the list. |
| `maxHeight` | `string` | `null` | The maximum height of the list. |
| `allowItemsFocus` | `boolean` | `false` | Whether the items get a `tabindex` and the browser focus when they are focused by navigation or on open. |
| `labelledBy` | `string` | `undefined` | The `aria-labelledby` of the list. |
| `role` | `string` | `'listbox'` | The `role` of the list. |

### IgxDropDownComponent outputs

| Name | Type | Description |
|---|---|---|
| `selectionChanging` | `EventEmitter<ISelectionEventArgs>` | Emitted before the selection changes, with `oldSelection`, `newSelection` and `owner`. Cancelable. |
| `opening` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted before the drop down opens. Cancelable. |
| `opened` | `EventEmitter<IBaseEventArgs>` | Emitted after the drop down opens. |
| `closing` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted before the drop down closes. Cancelable. |
| `closed` | `EventEmitter<IBaseEventArgs>` | Emitted after the drop down closes. |

### IgxDropDownComponent methods

| Signature | Description |
|---|---|
| `open(overlaySettings?: OverlaySettings): void` | Opens the drop down. The settings are merged over the defaults. |
| `close(event?: Event): void` | Closes the drop down. |
| `toggle(overlaySettings?: OverlaySettings): void` | Opens the drop down when it is collapsed or closing; otherwise closes it. |
| `setSelectedItem(index: number): void` | Selects the item at `index` and emits `selectionChanging`. An index out of range is ignored. |
| `clearSelection(): void` | Clears the selection and emits `selectionChanging` with a `null` `newSelection`. |
| `navigateItem(index: number): void` | Focuses the item at `index` of `items` (or of the data set when virtualized). |
| `onItemActionKey(key: DropDownActionKey, event?: Event): void` | Handles an action key: `'enter'` and `'space'` select the focused item; every key then closes the drop down. Called by the navigation directive. |

### IgxDropDownComponent properties

| Name | Type | Description |
|---|---|---|
| `selectedItem` | `IgxDropDownItemBaseDirective` | The selected item, or `null`. |
| `collapsed` | `boolean` | Whether the drop down is closed. |
| `items` | `IgxDropDownItemBaseDirective[]` | All items that are not headers. |
| `headers` | `IgxDropDownItemBaseDirective[]` | All header items. |
| `element` | `HTMLElement` | The host element. |
| `listId` | `string` | The `id` of the inner list, `<id>-list`. |
| `document` | `Document` | The document the drop down is rendered in. |

### IgxDropDownItemComponent

`igx-drop-down-item` inputs:

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-drop-down-item-<n>` | The `id` of the item. |
| `value` | `any` | `undefined` | The value of the item. Required with virtualization. |
| `index` | `number` | the position in `items` | The data index of the item. Required with virtualization. |
| `selected` | `boolean` | `false` | Whether the item is selected. Supports `[(selected)]`. Setting it does not emit `selectionChanging`. Ignored for headers. |
| `isHeader` | `boolean` | `undefined` | Renders the item as a non-selectable header. |
| `disabled` | `boolean` | `false` | Disables the item. Always `true` inside a disabled group. |
| `role` | `string` | `'option'` | The `role` of the item. |
| `ariaLabel` | `string \| null` | `value` | The `aria-label` of the item. Falls back to `value`. |

Properties:

| Name | Type | Description |
|---|---|---|
| `focused` | `boolean` | Whether the item is the focused (active) item. Always `false` for headers and disabled items. |

### IgxDropDownGroupComponent

`igx-drop-down-item-group` inputs:

| Name | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | `undefined` | The label rendered above the group items. |
| `disabled` | `boolean` | `false` | Disables all items in the group. |

Properties:

| Name | Type | Description |
|---|---|---|
| `labelledBy` | `string` | The `id` of the group label, used for `aria-labelledby`. |

### IgxDropDownItemNavigationDirective

| Member | Type | Description |
|---|---|---|
| `igxDropDownItemNavigation` (input `target`) | `IgxDropDownBaseDirective` | The drop down to navigate. Falls back to the drop down on the same element. |
| `activeDescendant` | `string` | Bound to `aria-activedescendant` of the host. |
| `handleKeyDown(event: KeyboardEvent): void` | method | Handles the navigation keys of the host. |
| `onArrowDownKeyDown(): void` | method | Focuses the next item. |
| `onArrowUpKeyDown(): void` | method | Focuses the previous item. |
| `onHomeKeyDown(): void` | method | Focuses the first item. |
| `onEndKeyDown(): void` | method | Focuses the last item. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-drop-down-item` | None | An item. Projects `igx-prefix` / `[igxPrefix]`, the content, `igx-suffix` / `[igxSuffix]` and `igx-divider`. |
| `igx-drop-down-item-group` | None | Groups `igx-drop-down-item` elements under a label. Other content is not projected. |
| `[igxDropDownItemNavigation]` | None | Adds keyboard navigation to its host. |
| `igx-virtual-scroll` with `igxVirtualItem` | `$implicit`: item, `index` | Virtualized items. |
| `*igxFor` | `$implicit`: item, `index` | Virtualized items. |

### Theming

The drop down is styled with the `drop-down-theme()` Sass function. It defines the background, the text and the item colors for the hover, focus, selected and disabled states, the header and group colors, the border, the shadow and the border radius.

## Accessibility

### ARIA support

- The inner list has `role="listbox"` (the `role` input), the `id` `<id>-list` and `aria-labelledby` from `labelledBy`.
- Each item has `role="option"`, `aria-selected`, `aria-disabled` and an `aria-label` from `ariaLabel` or `value`.
- A group has `role="group"`, `aria-labelledby` that points to its label and `aria-disabled`.
- The host of `igxDropDownItemNavigation` has `aria-activedescendant` set to the `id` of the focused item. With virtualization, it is set only when the focused row is rendered.

### RTL support

The drop down has no direction-specific logic. Navigation is vertical and does not depend on the direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Single selection only. | Multiple selection is provided by the combo. |
| Keyboard navigation needs `igxDropDownItemNavigation`. | Without it, the drop down handles only the mouse and touch. |
| Moving the focus does not change the selection. | Only `Enter`, `Space` and click select. |
| `PageUp` and `PageDown` are not handled. | |
| The default width is not limited. | There is a minimum width of 128px and no maximum width; set `width` when needed. |
| A group projects only `igx-drop-down-item` elements. | Other content in a group is not rendered. |
| Virtualized items need `value` and `index`. | `value` must be unique. |

## References

- [Drop Down topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/drop-down)
- [README](README.md)
- [Autocomplete specification](src/drop-down/autocomplete/specification.md)
- [Select specification](../select/specification.md)
- [Original issue #984](https://github.com/IgniteUI/igniteui-angular/issues/984)
