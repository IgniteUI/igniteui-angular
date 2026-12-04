# Combo specification

- [Combo specification](#combo-specification)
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
    - [Selection event lifecycle](#selection-event-lifecycle)
    - [Filtering](#filtering)
    - [Grouping](#grouping)
    - [Custom values](#custom-values)
    - [Remote data and virtualization](#remote-data-and-virtualization)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Event arguments](#event-arguments)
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
| 1 | 2026-12-02 | Moved from the wiki (IgxCombo (Component)) and updated to the current implementation (22.4.0) |

## Overview

The combo (`igx-combo`, `IgxComboComponent`) combines a read-only input, a search input and a virtualized drop down list with checkboxes for the selection of multiple items. It supports local and remote data, filtering, grouping, custom values, templates and Angular forms (template-driven, reactive and Signal Forms) through `ControlValueAccessor`.

The shared API lives in `IgxComboBaseDirective`, which is also the base of the [simple combo](../simple-combo/specification.md).

### Objectives

- Select multiple items from a list bound to primitive values, objects or a remote service.
- Filter the list while typing in a search input, and optionally add values that are not in the list.
- Handle large data sets with virtualization and remote paging.
- Navigate and select with the keyboard.

### Acceptance criteria

1. Clicking the input group, `ArrowDown` or `Alt` + `ArrowDown` opens the list; the search input, or the list when `autoFocusSearch` is `false`, receives the focus.
2. Clicking an item, its checkbox, or pressing `Space` on it toggles its selection; selected items are shown in the input separated by `, ` in selection order.
3. Every selection change emits the cancelable `selectionChanging` and, when not canceled, `selectionChanged` with the committed state.
4. Typing in the search input filters the list; the search text and the filter are cleared when the list closes.
5. With `allowCustomValues`, an "Add item" button appears when the search text matches no item, and adds and selects the text.
6. With `groupKey`, items are grouped under non-selectable headers sorted by `groupSortingDirection`.
7. The clear button and `Escape` on the closed combo clear the selection.
8. The combo works as a form control, shows the validation state and the required asterisk.

## User stories

### End-user stories

- As an end user, I want to select multiple items from a drop down list, each with a distinct selected style and a checkbox.
- As an end user, I want to type a value that is not in the list, so that I can add it.
- As an end user, I want to clear the selected items easily.
- As an end user, I want long lists to load and scroll quickly.
- As an end user, I want to filter the list by typing, and to switch the case sensitivity of the search.
- As an end user, I want to open the list, select, deselect and confirm items, and close the list without changes, all with the keyboard.
- As an end user, I want long item text cut with an ellipsis to fit the available width.

### Developer stories

- As a developer, I want to bind the combo to primitive values, to objects with a value and a display property, or to a remote service.
- As a developer, I want to get and set the selected values, including falsy values such as `0`, `false`, `''`, `null` and `NaN`.
- As a developer, I want to template the items, group headers, header, footer, empty state, add button, and the toggle and clear icons.
- As a developer, I want to project a label, prefixes, suffixes and a hint, as in an input group.
- As a developer, I want to change the data and the filtering at runtime, including a custom filter function.
- As a developer, I want to be notified before and after the selection changes, when the list opens and closes, when the search text changes and when an item is added.
- As a developer, I want to set the item height, the list height and width, and the overlay settings.

## Functionality

### End-user experience

The combo renders an `igx-input-group` with a read-only input that shows the display text of the selection, or the placeholder. The suffixes are, in order: the projected suffixes, the clear button (when there is a selection and `disableClear` is `false`) and the toggle icon (`input_expand` / `input_collapse`).

The list opens in an overlay below the input group bundle, or above it when there is not enough space (`AutoPositionStrategy`, `AbsoluteScrollStrategy`, not modal, closes on an outside click, the bundle excluded from outside clicks). Its width is `itemsWidth` or 100% of the combo. It contains, in order: the search input with an optional case-sensitivity toggle, the header template, the virtualized items with checkboxes, the empty message or the "Add item" button, and the footer template. Item text does not wrap and is cut with an ellipsis.

Closing the list clears the search text and the filter. When the list is closed by a user action other than `Tab`, the control is marked as touched and its validity is updated.

### Developer experience

```html
<igx-combo [data]="cities" valueKey="id" displayKey="name" groupKey="region"
           [(ngModel)]="selectedIds" placeholder="Cities"
           [allowCustomValues]="true" [showSearchCaseIcon]="true"
           (selectionChanging)="onChanging($event)">
    <label igxLabel>Cities</label>
    <ng-template igxComboItem let-item let-key="valueKey">
        <span>{{ item.name }}</span> <small>{{ item[key] }}</small>
    </ng-template>
    <ng-template igxComboHeaderItem let-item let-key="groupKey">{{ item[key] }}</ng-template>
</igx-combo>
```

`value` is the array of selected `valueKey` values, or the selected items when there is no `valueKey`. `selection` is always the array of selected data items. `select`, `deselect` and `setSelectedItem` take values in the same form as `value`.

`IGX_COMBO_DIRECTIVES` contains the combo, its template directives and `IgxLabelDirective`, `IgxPrefixDirective`, `IgxSuffixDirective` and `IgxHintDirective`. `IgxComboModule` is also available.

### Selection event lifecycle

1. `selectionChanging` is emitted before the selection is committed. It is cancelable, and its `newValue` and `displayText` can be changed.
2. When not canceled, the combo commits `newValue`, updates `value`, `selection` and the display text (a changed `displayText` is kept), and calls the `ControlValueAccessor` change callback.
3. `selectionChanged` is emitted with the committed state. It is not cancelable. Because the change callback runs first, a model change made in `ngModelChange` is reflected in `selectionChanged`; keeping the event and the model consistent is then up to the application.

Both events are emitted for user interaction and for the selection methods. Writing a value through the form control does not emit them.

### Filtering

- The search input is shown when filtering is enabled or `allowCustomValues` is `true`.
- By default, an item matches when its `filteringOptions.filteringKey` (default: `displayKey`) value, or the primitive item, contains the search text. Matching is case-insensitive unless `filteringOptions.caseSensitive` is `true`; `showSearchCaseIcon` adds a toggle for it.
- `filterFunction` replaces the matching. `comboIgnoreDiacriticsFilter` is provided to ignore accents, for example `resume` matches `résumé`.
- `disableFiltering` turns filtering off.
- `searchInputUpdate` is emitted on every change of the search text. Canceling it skips filtering for that text.
- `selectAllItems()` and `deselectAllItems()` affect only the filtered items unless `ignoreFilter` is `true`.

### Grouping

- Setting `groupKey` groups the items by that property. Items whose group value is `null` or `undefined` are grouped together and sorted as `Other`; the header of that group shows their empty group value.
- The groups are sorted by `groupSortingDirection` (default `SortingDirection.Asc`) with a locale-aware `Intl.Collator`; `SortingDirection.None` keeps the data order. Items within a group keep the data order.
- Group headers are rendered with `role="group"` and cannot be selected. A group with no filtered items is not shown.

### Custom values

With `allowCustomValues`, the "Add item" button is shown when the search text matches no item display text exactly (ignoring case and surrounding spaces). Activating it emits the cancelable `addition`. When not canceled, the `addedItem` is pushed to `data` and `data` is reassigned with a copy; the item is then selected. With a `displayKey`, the new item is `{ [valueKey]: text, [displayKey]: text }`; with a `groupKey`, it goes to the `Other` group.

### Remote data and virtualization

The items are rendered by `igx-virtual-scroll`. Rows are measured once rendered; until then, they use `itemHeight`, the measured height of the first item, or 40px.

For remote data, set `totalItemCount` to the total number of records, bind `valueKey` and `displayKey`, and handle `dataPreLoad`, which reports the wanted `startIndex` and `chunkSize`. The combo then shows the display text of selected records it has seen, even when they are not in the loaded page. `virtualizationState` can be set to scroll to a start index.

### Localization

The combo uses `IComboResourceStrings` (`ComboResourceStringsEN`), set per combo with `resourceStrings` or globally:

| Resource string | Used for |
|---|---|
| `igx_combo_empty_message` | The empty list message. |
| `igx_combo_filter_search_placeholder` | The search input placeholder when filtering is enabled. |
| `igx_combo_addCustomValues_placeholder` | The search placeholder when filtering is disabled, and the "Add item" text and `aria-label`. |
| `igx_combo_clearItems_placeholder` | The `aria-label` of the clear button. |
| `igx_combo_aria_label_options` | The `aria-label` of the input when items are selected. |
| `igx_combo_aria_label_no_options` | The `aria-label` of the input when no item is selected. |

The combo updates when the global resources change. The group sorting uses `Intl.Collator`.

### Keyboard navigation

When the combo input is focused and the list is closed:

| Keys | Description |
|---|---|
| `ArrowDown`, `Alt` + `ArrowDown` | Open the list. |
| `Escape` | Clears the selection. |

When the search input is focused:

| Keys | Description |
|---|---|
| `ArrowDown` | Focuses the first item. |
| `ArrowUp`, `Alt` + `ArrowUp` | Close the list and focus the combo input. |
| `Escape` | Closes the list. |
| `Tab` | Closes the list and focuses the combo input, so the focus moves on from it. |
| Other keys | Edit the search text. |

When the list is focused:

| Keys | Description |
|---|---|
| `ArrowDown` | Focuses the next item; from the last item, the "Add item" button when visible. |
| `ArrowUp` | Focuses the previous item; from the first item, the search input, or the combo input and closes the list when there is no search input. |
| `Home`, `End` | Focus the first or the last item. |
| `Space` | Toggles the selection of the focused item. |
| `Enter` | On the "Add item" button, adds the search text; otherwise closes the list. |
| `Escape` | Closes the list. |
| `Tab` | Closes the list and focuses the combo input. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-combo-<n>` | The `id` of the combo. A falsy value is ignored. |
| `data` | `any[] \| null` | `[]` | The data. `undefined` entries are removed; `null` becomes `[]`. |
| `valueKey` | `string` | `null` | The property used as the value of object items. |
| `displayKey` | `string` | `valueKey` | The property shown for object items. |
| `groupKey` | `string` | `''` | The property to group the items by. |
| `groupSortingDirection` | `SortingDirection` | `SortingDirection.Asc` | The sort order of the groups. |
| `allowCustomValues` | `boolean` | `false` | Shows the "Add item" button for unmatched search text. |
| `disableFiltering` | `boolean` | `false` | Turns filtering off. |
| `showSearchCaseIcon` | `boolean` | `false` | Shows the case-sensitivity toggle in the search input. |
| `filteringOptions` | `IComboFilteringOptions` | `{ caseSensitive: false }` | `caseSensitive` and `filteringKey` of the search. |
| `filterFunction` | `(collection: any[], searchValue: any, filteringOptions: IComboFilteringOptions) => any[]` | contains match | A custom filter. |
| `autoFocusSearch` | `boolean` | `true` | Focuses the search input on open; when `false`, the list is focused. |
| `placeholder` | `string` | `undefined` | The placeholder of the combo input. |
| `searchPlaceholder` | `string` | `undefined` | The search input placeholder. **Deprecated** since 18.2.0; use the resource strings. |
| `width` | `string` | `undefined` | The width of the combo. |
| `itemsWidth` | `string` | `'100%'` of the combo | The width of the list. |
| `itemHeight` | `number` | `undefined` | The item height in pixels. |
| `itemsMaxHeight` | `number` | `itemHeight` × 10 when `itemHeight` is set | The maximum list height in pixels. |
| `overlaySettings` | `OverlaySettings` | `null` | Overlay settings merged over the defaults. |
| `type` | `IgxInputGroupType` | `IGX_INPUT_GROUP_TYPE` or `'box'` | `'line' \| 'box' \| 'border' \| 'search'` (`'search'` renders as `'box'`). |
| `disabled` | `boolean` | `false` | Disables the combo. |
| `disableClear` | `boolean` | `false` | Hides the clear button. |
| `ariaLabelledBy` | `string` | `undefined` | The `aria-labelledby` of the input and the list. |
| `resourceStrings` | `IComboResourceStrings` | current global strings | The resource strings. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `selectionChanging` | `EventEmitter<IComboSelectionChangingEventArgs>` | Before the selection changes. Cancelable. |
| `selectionChanged` | `EventEmitter<IComboSelectionChangedEventArgs>` | After the selection is committed. |
| `searchInputUpdate` | `EventEmitter<IComboSearchInputEventArgs>` | The search text changes. Cancelable. |
| `addition` | `EventEmitter<IComboItemAdditionEvent>` | A custom item is about to be added. Cancelable; `addedItem` can be changed. |
| `dataPreLoad` | `EventEmitter<IForOfState>` | The virtual window changes and its data should be loaded. |
| `opening` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Before the list opens. Cancelable. |
| `opened` | `EventEmitter<IBaseEventArgs>` | After the list opens. |
| `closing` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Before the list closes. Cancelable. |
| `closed` | `EventEmitter<IBaseEventArgs>` | After the list closes. |

### Methods

| Signature | Description |
|---|---|
| `open(): void` | Opens the list. |
| `close(): void` | Closes the list. |
| `toggle(): void` | Opens or closes the list. |
| `select(newItems: any[], clearCurrentSelection?: boolean, event?: Event): void` | Adds the items to the selection, or replaces it. |
| `deselect(items: any[], event?: Event): void` | Removes the items from the selection. |
| `selectAllItems(ignoreFilter?: boolean, event?: Event): void` | Selects the filtered items, or all items. |
| `deselectAllItems(ignoreFilter?: boolean, event?: Event): void` | Deselects the filtered items, or all items. |
| `setSelectedItem(itemID: any, select = true, event?: Event): void` | Selects or deselects one item. `undefined` is ignored. |
| `triggerCheck(): void` | Runs change detection on the combo. |

### Properties

| Name | Type | Description |
|---|---|---|
| `value` | `any[]` | The selected values. Read-only; set it through the form control or the selection methods. |
| `selection` | `any[]` | The selected data items. |
| `displayValue` | `string` | The text in the combo input. |
| `collapsed` | `boolean` | Whether the list is closed. |
| `valid` | `IgxInputState` | Gets or sets the validation state of the input. |
| `virtualizationState` | `IForOfState` | Gets or sets the virtual window (`startIndex`, `chunkSize`). |
| `totalItemCount` | `number` | Gets or sets the total number of remote records. |
| `itemTemplate`, `headerTemplate`, `footerTemplate`, `headerItemTemplate`, `addItemTemplate`, `emptyTemplate`, `toggleIconTemplate`, `clearIconTemplate` | `TemplateRef<any>` | The templates. They can also be set in code. |
| `document` | `Document` | The document the combo is rendered in. |

### Event arguments

| Name | Members |
|---|---|
| `IComboSelectionChangedEventArgs` | `oldValue`, `newValue` (values), `oldSelection`, `newSelection` (items), `added`, `removed` (items), `displayText: string`, `event?: Event`, `owner` |
| `IComboSelectionChangingEventArgs` | `IComboSelectionChangedEventArgs` + `cancel: boolean` |
| `IComboSearchInputEventArgs` | `searchText: string`, `cancel: boolean`, `owner` |
| `IComboItemAdditionEvent` | `oldCollection`, `addedItem`, `newCollection`, `cancel: boolean`, `owner` |
| `IComboFilteringOptions` | `caseSensitive?: boolean`, `filteringKey?: string` |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxComboItem` | `$implicit`: item, `data`, `valueKey`, `displayKey` | The item content. |
| `igxComboHeaderItem` | `$implicit`: group header, `data`, `valueKey`, `groupKey`, `displayKey` | The group header content. |
| `igxComboHeader` | None | Content above the items. |
| `igxComboFooter` | None | Content below the items. |
| `igxComboEmpty` | None | Shown when no item matches. |
| `igxComboAddItem` | None | Replaces the default "Add item" button. |
| `igxComboToggleIcon` | `$implicit`: `collapsed` | Replaces the toggle icon. |
| `igxComboClearIcon` | None | Replaces the clear icon. |
| `[igxLabel]`, `igx-prefix`, `igx-suffix`, `igx-hint` | None | Projected into the input group. |

### Theming

The combo is styled with the `combo-theme()` Sass function, which covers the search separator, the case-sensitivity icon, the empty list and the toggle and clear buttons. The list items and group headers are styled with `drop-down-theme()`, and the item checkboxes with `checkbox-theme()`. The input group `type` sets the input appearance.

## Accessibility

### ARIA support

- The combo input has `role="combobox"`, `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` (the `id` of the list) and `aria-labelledby` from `ariaLabelledBy`, the projected `igxLabel` or the placeholder. Its `aria-label` comes from `igx_combo_aria_label_options` or `igx_combo_aria_label_no_options`.
- The search input has `role="searchbox"`, `aria-autocomplete="list"` and `aria-label="search"`.
- The list has `role="listbox"` and the same `aria-labelledby`. Its focusable container has `aria-multiselectable="true"` and `aria-activedescendant` set to the active item.
- Items have `role="option"`, `aria-selected`, `aria-disabled` and an `aria-label` from the item value; group headers have `role="group"`.
- The clear button has an `aria-label` from `igx_combo_clearItems_placeholder`. The "Add item" button has `role="button"` and an `aria-label`.

### RTL support

The combo has no direction-specific logic. The input group and the list follow the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Multiple selection only. | Use the simple combo for single selection. |
| `undefined` cannot be a data item or a value. | It is removed from `data` and from written values. An object item whose `valueKey` is `undefined` is shown but cannot be selected. |
| Values are not validated against the data. | A value that is not in the data is still selected and kept in the model. The application should remove invalid values, especially with remote or dynamic data. |
| Remote selection needs the data once. | With a predefined selection and remote data, the input stays empty until the selected records are loaded. |
| Adding a custom value mutates `data`. | The item is pushed to the bound array before `data` is reassigned. |
| Object keys are matched by deep equality. | In-place changes that create an earlier duplicate of a cached key are not detected without rebinding `data`. |

## References

- [Combo topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/combo)
- [README](README.md)
- [Simple Combo specification](../simple-combo/specification.md)
- [Drop Down specification](../drop-down/specification.md)
- [Original issue #1260](https://github.com/IgniteUI/igniteui-angular/issues/1260)
- [API updates issue #13089](https://github.com/IgniteUI/igniteui-angular/issues/13089)
