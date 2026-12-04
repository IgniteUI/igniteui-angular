# Select specification

- [Select specification](#select-specification)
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
    - [Positioning](#positioning)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [IgxSelectComponent inputs](#igxselectcomponent-inputs)
    - [IgxSelectComponent outputs](#igxselectcomponent-outputs)
    - [IgxSelectComponent methods](#igxselectcomponent-methods)
    - [IgxSelectComponent properties](#igxselectcomponent-properties)
    - [IgxSelectItemComponent](#igxselectitemcomponent)
    - [IgxSelectGroupComponent](#igxselectgroupcomponent)
    - [IgxSelectOverlapPositionStrategy](#igxselectoverlappositionstrategy)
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
| 1 | 2026-12-02 | Moved from the wiki (IgxSelect Specification) and updated to the current implementation (22.4.0) |

## Overview

The select (`igx-select`, `IgxSelectComponent`) is a read-only input in an input group with a drop down list for the selection of a single item. It extends `IgxDropDownComponent`, implements `ControlValueAccessor` and works with template-driven, reactive and Signal Forms. The user can pick an item with the mouse or the keyboard, and can jump to items by typing their first characters.

### Objectives

- Provide an input that selects a single item from a drop down list.
- Navigate and select quickly with the keyboard, including type-ahead by the item text.
- Integrate with Angular forms and the input group features: label, prefix, suffix, hint and placeholder.

### Acceptance criteria

1. Clicking the input group (except the hint), `Enter`, `Space` or `Alt` + `ArrowDown` / `ArrowUp` opens the list when the select is enabled and has items.
2. Picking an item with a click, `Enter` or `Space` emits the cancelable `selectionChanging`, updates `value` and the bound form control, shows the item text in the input and closes the list.
3. While the list is closed, `ArrowUp` / `ArrowDown` and typed characters change the selection directly.
4. While the list is open, the arrow keys, `Home`, `End` and typed characters move the focus without changing the selection.
5. `Escape`, `Tab`, `Shift` + `Tab`, `Alt` + arrow keys and an outside click close the list without changing the selection.
6. Setting `value` selects the first item with that value, or clears the selection when no item matches.
7. Disabled items and items with a `null` or `undefined` value cannot become the selected item.

## User stories

### End-user stories

- As an end user, I want an input that lets me pick a single item from a drop down list.
- As an end user, I want to navigate the list quickly and to select and confirm an item with the keyboard.
- As an end user, I want to press a character key repeatedly to cycle through the items that start with it, and to type the first characters of an item to jump to it.
- As an end user, I want to close the list without selecting anything.
- As an end user, I want to see the selected item when the list opens.
- As an end user, I want long item text cut with an ellipsis to fit the available width.

### Developer stories

- As a developer, I want to get and set the selected value.
- As a developer, I want to set the text shown in the input for an item, when the item template has more than text.
- As a developer, I want a placeholder when there is no selection.
- As a developer, I want to declare the items, groups and their templates.
- As a developer, I want to be notified, with an option to cancel, when the selection changes, and when the list opens and closes.
- As a developer, I want to use the select in a form and validate it.
- As a developer, I want a header and a footer template around the list.
- As a developer, I want to project a label, a hint, prefixes and suffixes, and to replace the toggle icon.
- As a developer, I want to choose how the list is positioned, including over the input.

## Functionality

### End-user experience

The select renders an `igx-input-group` with a read-only input that shows the text of the selected item, or the placeholder. A toggle icon (`input_expand` / `input_collapse`) is rendered as the last suffix, after any projected suffixes.

When the list opens, the selected item is focused and scrolled into view; without a selection, the first enabled item is focused. The list has a maximum height of 256px by default. Item text does not wrap and is cut with an ellipsis. Clicking the header or footer does not move the focus out of the input.

Choosing the already selected item closes the list without emitting `selectionChanging`. The select shows the invalid style when the bound control is invalid and touched or dirty, and a required asterisk when the control is required.

### Developer experience

```html
<igx-select [(ngModel)]="fruit" placeholder="Pick one" (selectionChanging)="onSelecting($event)">
    <label igxLabel>Fruit</label>
    <igx-prefix><igx-icon>local_florist</igx-icon></igx-prefix>
    @for (f of fruits; track f.id) {
        <igx-select-item [value]="f.id" [text]="f.name" [disabled]="f.disabled">
            <igx-icon igxPrefix>{{ f.icon }}</igx-icon>{{ f.name }}
        </igx-select-item>
    }
    <igx-hint>Choose a fruit</igx-hint>
    <ng-template igxSelectHeader><div>Header</div></ng-template>
    <ng-template igxSelectFooter><div>Footer</div></ng-template>
    <ng-template igxSelectToggleIcon let-collapsed>
        <igx-icon>{{ collapsed ? 'expand_more' : 'expand_less' }}</igx-icon>
    </ng-template>
</igx-select>
```

Items can be grouped with `igx-select-item-group`:

```html
<igx-select>
    @for (group of groups; track group.name) {
        <igx-select-item-group [label]="group.name">
            @for (item of group.items; track item) {
                <igx-select-item [value]="item">{{ item }}</igx-select-item>
            }
        </igx-select-item-group>
    }
</igx-select>
```

The input shows the item `text`, or the trimmed `textContent` of the item when `text` is not set. Setting `value`, or writing a value through the form control, does not emit `selectionChanging`. Setting `selected` on an item, a click, `Enter`, `Space`, the arrow keys while closed and type-ahead while closed select through `selectionChanging`. The `type` input defaults to the injected `IGX_INPUT_GROUP_TYPE` or `'box'`.

`IGX_SELECT_DIRECTIVES` contains the select, item and group components, the header, footer and toggle icon directives, and `IgxLabelDirective`, `IgxPrefixDirective`, `IgxSuffixDirective` and `IgxHintDirective`. `IgxSelectModule` is also available.

### Positioning

By default the list opens below the input group bundle, or above it when there is not enough space (`AutoPositionStrategy` with `AbsoluteScrollStrategy`, not modal, the bundle excluded from outside clicks). `overlaySettings`, and the settings passed to `open()` or `toggle()`, are merged over these defaults.

`IgxSelectOverlapPositionStrategy` positions the list over the input so that the text of the selected (or first) item overlaps the text in the input:

- With enough space above and below, the selected item is placed over the input and the list is scrolled to it.
- With limited space on one side, the list fills the visible space (with a small padding) and scrolls the remaining distance, so that the selected item stays over the input or at least visible.

```ts
this.select.overlaySettings = {
    positionStrategy: new IgxSelectOverlapPositionStrategy(this.select)
};
```

### Localization

None. The select has no resource strings; the item text comes from the application. Type-ahead compares the item text case-insensitively and works with non-Latin characters.

### Keyboard navigation

The keys are handled on the input.

When the list is closed:

| Keys | Description |
|---|---|
| `Enter`, `Space` | Open the list. |
| `Alt` + `ArrowDown`, `Alt` + `ArrowUp` | Open the list. |
| `ArrowDown` | Selects the next enabled item. Does not wrap. |
| `ArrowUp` | Selects the previous enabled item. Does not wrap. |
| Character keys | Select the next enabled item whose text starts with the typed characters (see below). |

When the list is open:

| Keys | Description |
|---|---|
| `ArrowDown`, `ArrowUp` | Focus the next or the previous enabled item. Do not wrap. |
| `Home`, `End` | Focus the first or the last enabled item. |
| `Enter`, `Space` | Select the focused item and close the list. |
| `Escape` | Closes the list without changing the selection. |
| `Tab`, `Shift` + `Tab` | Close the list; focus moves on. |
| `Alt` + `ArrowDown`, `Alt` + `ArrowUp` | Close the list. |
| Character keys | Focus the next enabled item whose text starts with the typed characters. |

Type-ahead collects the characters typed within 500ms. It searches after the active item and wraps to the start. When nothing matches and the first and the last collected characters are the same, such as `ppp`, it searches by the first character only, so a repeated character cycles through the items that start with it. When nothing matches, the active item does not change.

## API

### IgxSelectComponent inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `value` | `any` | `undefined` | The selected value. Selects the first item with this value, or clears the selection when none matches. |
| `placeholder` | `string` | `undefined` | The input placeholder shown without a selection. |
| `disabled` | `boolean` | `false` | Disables the input and prevents opening. Items can still be selected from code. |
| `overlaySettings` | `OverlaySettings` | `undefined` | Overlay settings merged over the defaults. |
| `type` | `IgxInputGroupType` | `IGX_INPUT_GROUP_TYPE` or `'box'` | The input group type: `'line' \| 'box' \| 'border' \| 'search'` (`'search'` renders as `'line'`). |
| `id` | `string` | `igx-drop-down-<n>` | The `id` of the select. The list `id` is `<id>-list`. |
| `labelledBy` | `string` | `undefined` | The `aria-labelledby` of the input and the list. Defaults to the `id` of the projected `igxLabel`. |

### IgxSelectComponent outputs

| Name | Type | Description |
|---|---|---|
| `selectionChanging` | `EventEmitter<ISelectionEventArgs>` | Emitted before the selection changes by user interaction or by an item's `selected`. Cancelable. |
| `opening` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted before the list opens. Cancelable. |
| `opened` | `EventEmitter<IBaseEventArgs>` | Emitted after the list opens. |
| `closing` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted before the list closes. Cancelable. |
| `closed` | `EventEmitter<IBaseEventArgs>` | Emitted after the list closes. |

### IgxSelectComponent methods

| Signature | Description |
|---|---|
| `open(overlaySettings?: OverlaySettings): void` | Opens the list. Does nothing when the select is disabled or has no items. |
| `close(event?: Event): void` | Closes the list. |
| `toggle(overlaySettings?: OverlaySettings): void` | Opens or closes the list. |
| `setSelectedItem(index: number): void` | Selects the item at `index` of `items` and emits `selectionChanging`. |
| `clearSelection(): void` | Emits `selectionChanging` and, when not canceled, clears the selection. Does not update `value` or the bound form control. |
| `navigateItem(index: number): void` | Focuses the item at `index` of `items`. |

### IgxSelectComponent properties

| Name | Type | Description |
|---|---|---|
| `collapsed` | `boolean` | Whether the list is closed. |
| `items` | `IgxDropDownItemBaseDirective[]` | All items. |
| `headers` | `IgxDropDownItemBaseDirective[]` | Header items. |
| `toggleIconTemplate` | `TemplateRef<any>` | The `igxSelectToggleIcon` template. |
| `headerTemplate` | `TemplateRef<any>` | The `igxSelectHeader` template. |
| `footerTemplate` | `TemplateRef<any>` | The `igxSelectFooter` template. |
| `element` | `HTMLElement` | The host element. |
| `listId` | `string` | The `id` of the list. |

### IgxSelectItemComponent

`igx-select-item` extends `IgxDropDownItemComponent` (see the [drop down specification](../drop-down/specification.md)), without `isHeader`.

| Name | Type | Default | Description |
|---|---|---|---|
| `value` | `any` | `undefined` | The item value. An item with a `null` or `undefined` value clears the selection when chosen. |
| `text` | `string` | `undefined` | The text shown in the input when the item is selected. Defaults to the item `textContent`. |
| `selected` | `boolean` | `false` | Whether the item is selected. Setting `true` selects it through `selectionChanging`; setting `false` has no effect. Always `false` for disabled items. |
| `disabled` | `boolean` | `false` | Disables the item. |
| `id`, `index`, `role`, `ariaLabel` | | | As in `igx-drop-down-item`. |

### IgxSelectGroupComponent

`igx-select-item-group` extends `IgxDropDownGroupComponent`.

| Name | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | `undefined` | The group label. |
| `disabled` | `boolean` | `false` | Sets `aria-disabled` and the `igx-drop-down__group--disabled` class on the group. Its `igx-select-item` elements are not disabled (see [Assumptions and limitations](#assumptions-and-limitations)). |

### IgxSelectOverlapPositionStrategy

| Signature | Description |
|---|---|
| `new IgxSelectOverlapPositionStrategy(select: IgxSelectComponent, settings?: PositionSettings)` | A position strategy that places the selected item over the input. Defaults to fade animations. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-select-item` | None | An item. Projects `igx-prefix` / `[igxPrefix]`, the content and `igx-suffix` / `[igxSuffix]`. |
| `igx-select-item-group` | None | Groups `igx-select-item` elements under a label. |
| `[igxLabel]` | None | The label of the input group. |
| `igx-prefix`, `[igxPrefix]` | None | Prefixes of the input group. |
| `igx-suffix`, `[igxSuffix]` | None | Suffixes of the input group, rendered before the toggle icon. |
| `igx-hint`, `[igxHint]` | None | The hint of the input group. A click on it does not toggle the list. |
| `igxSelectToggleIcon` | `$implicit`: `collapsed` | Replaces the toggle icon. |
| `igxSelectHeader` | None | Content above the list. |
| `igxSelectFooter` | None | Content below the list. |

### Theming

The select is styled with the `select-theme()` Sass function, on top of the input group theme; its list uses the drop down styles (`drop-down-theme()`). The input group `type` sets the input appearance.

## Accessibility

### ARIA support

The input has:

- `role="combobox"` and `aria-haspopup="listbox"`
- `aria-expanded`: `true` while the list is open
- `aria-owns`: the `id` of the list
- `aria-activedescendant`: the `id` of the focused item while the list is open
- `aria-labelledby`: `labelledBy`, or the `id` of the projected `igxLabel`
- `aria-required`: whether the bound control is required

The list has `role="listbox"` and the same `aria-labelledby`. Each item has `role="option"`, `aria-selected` and `aria-disabled`; each group has `role="group"` and `aria-labelledby` that points to its label.

### RTL support

The select has no direction-specific logic. The input group and the list follow the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Single selection only. | Use the combo for multiple selection. |
| Setting `value` does not emit `selectionChanging`. | Only user interaction, `selected` on an item and the selection methods emit it. |
| Items need a `value` to stay selected. | Choosing an item with a `null` or `undefined` value clears the selection. |
| Duplicate values select the first matching item. | |
| The list is not virtualized. | All items are rendered while the list is open. |
| The maximum list height is 256px by default. | `maxHeight` is inherited from the drop down and still binds, but it is hidden from the select API. |
| A disabled group does not disable its items. | Items look up `IgxDropDownGroupComponent`, which `igx-select-item-group` does not provide. Disable each item instead. |

## References

- [Select topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/select)
- [README](README.md)
- [Drop Down specification](../drop-down/specification.md)
- [Original issue #3374](https://github.com/IgniteUI/igniteui-angular/issues/3374)
- [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
