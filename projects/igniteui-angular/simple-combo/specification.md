# Simple Combo specification

- [Simple Combo specification](#simple-combo-specification)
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
    - [Forms and empty values](#forms-and-empty-values)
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
| 1 | 2026-12-02 | Moved from the wiki (Simple Combo) and updated to the current implementation (22.4.0) |

## Overview

The simple combo (`igx-simple-combo`, `IgxSimpleComboComponent`) is the single-selection variant of the [combo](../combo/specification.md). The user types in the combo input itself to filter the list; there is no separate search input and the items have no checkboxes. Choosing an item replaces the previous selection.

It extends `IgxComboBaseDirective` and shares the combo data binding, filtering, grouping, custom values, remote data, virtualization, templates and theming. This specification describes the differences.

### Objectives

- Fill a form field by selecting a single value from a list.
- Filter the list by typing in the input, and optionally add a value that is not in the list.
- Navigate and select with the keyboard, including selecting the typed value with `Tab`.

### Acceptance criteria

1. Typing in the input opens the list, filters it and highlights the first item.
2. `Enter`, a click (on an item that is not selected), or `Tab` on a highlighted item selects it, shows its text in the input and closes the list.
3. `Space` in the list selects the focused item without closing the list.
4. Deleting all text, `Backspace`, `Delete`, the clear button or `Escape` on the closed combo clears the selection.
5. Leaving the input with text that matches no item clears the selection.
6. The clear button is shown only while an item is selected.
7. In a required form control, `null`, `undefined` and `''` cannot be selected.

## User stories

### End-user stories

- As an end user, I want to type in the input to search for the value I want to select.
- As an end user, I want to clear the typed text to see all values again.
- As an end user, I want to clear my selection by erasing the text in the input.
- As an end user, I want the list to open when I click the input or the toggle icon, or when I start typing.
- As an end user, I want to navigate and select with the keyboard, so that I fill forms faster.
- As an end user, I want a click on a value to select it and close the list.
- As an end user, I want the typed value selected when I press `Tab` and it matches an item, so that I can move on to the next field.

### Developer stories

- As a developer, I want the list filtered by the typed text out of the box.
- As a developer, I want to chain simple combos in a cascade, so that each one shows values that depend on the previous selection.
- As a developer, I want the simple combo themed with the rest of the components.
- As a developer, I want the simple combo to work with form validation.

## Functionality

### End-user experience

The simple combo renders an `igx-input-group` with an editable input. The suffixes are, in order: the projected suffixes, the clear button (while an item is selected and `disableClear` is `false`), the case-sensitivity toggle (`showSearchCaseIcon`) and the toggle icon.

- Clicking the input opens the list. Clicking the toggle icon opens or closes it. The clear button clears the selection without opening the list.
- Typing opens the list (when the input has the focus), filters it and highlights the first item. When an item is selected, typing deselects it and the input keeps the typed text. Removing all text clears the selection and shows all items.
- When an item is selected, its display text is shown in the input and selected (highlighted) when the input gets the focus.
- Clicking an item selects it, closes the list and focuses the input; clicking the selected item clears the selection. There are no checkboxes.
- When the list closes because of a click elsewhere, or the input loses the focus while closed, a text that matches no item display text clears the selection.

### Developer experience

```html
<igx-simple-combo [data]="cities" valueKey="id" displayKey="name"
                  [(ngModel)]="cityId" placeholder="City"
                  (selectionChanging)="onChanging($event)">
    <label igxLabel>City</label>
</igx-simple-combo>
```

Cascading combos bind the `data` of the next combo to the selection of the previous one:

```html
<igx-simple-combo [data]="countries" displayKey="name" (selectionChanged)="regions = $event.newSelection?.regions ?? []"></igx-simple-combo>
<igx-simple-combo [data]="regions" displayKey="name"></igx-simple-combo>
```

`value` is the selected `valueKey` value, or the selected item when there is no `valueKey`. `selection` is the selected data item. `select(item)` takes a value in the same form as `value`; `deselect()` clears the selection.

`IGX_SIMPLE_COMBO_DIRECTIVES` contains the simple combo, the combo template directives and `IgxLabelDirective`, `IgxPrefixDirective`, `IgxSuffixDirective` and `IgxHintDirective`. `IgxSimpleComboModule` is also available.

### Selection event lifecycle

The simple combo follows the [combo lifecycle](../combo/specification.md#selection-event-lifecycle): `selectionChanging` (cancelable, `newValue` and `displayText` can be changed), then the commit and the `ControlValueAccessor` change callback, then `selectionChanged` with the committed state.

- The events are emitted only when the selected item changes; selecting the selected item again emits nothing.
- Typing while an item is selected emits both events with an `undefined` `newValue` and clears the selection.
- When `selectionChanging` is canceled, the input shows the text of the previous selection.

### Forms and empty values

- Falsy values other than `undefined` (`0`, `false`, `''`, `null`, `NaN`) can be selected.
- In a reactive form (`FormGroupDirective`), `null` cannot be selected.
- When the control is required, `null`, `undefined` and `''` cannot be selected, and the clear button is not shown until a value is selected.
- An empty object (`{}`) is a valid selection and shows the clear button.
- Deleting all text in the input sets the model to `null`.

### Localization

The simple combo uses the combo resource strings (`IComboResourceStrings`): `igx_combo_empty_message`, `igx_combo_addCustomValues_placeholder`, `igx_combo_clearItems_placeholder`, `igx_combo_aria_label_options` and `igx_combo_aria_label_no_options`. It has no search input, so `igx_combo_filter_search_placeholder` is not used.

### Keyboard navigation

When the input is focused:

| Keys | Description |
|---|---|
| `ArrowDown`, `Alt` + `ArrowDown` | Open the list when closed. When open, focus the list: the selected item, or the first item; with no items and `allowCustomValues`, the "Add item" button. |
| `ArrowUp`, `Alt` + `ArrowUp` | Close the list. |
| `Enter` | When the list is open and an item matches the text, selects the highlighted item and closes the list. Does nothing when no item matches. |
| `Tab` | When the list is open and an item matches the text, selects the highlighted item and closes the list; otherwise clears unmatched text and closes the list. The focus moves on. |
| `Backspace`, `Delete` | Clear the selection; the input text is edited as usual. |
| `Escape` | When open, closes the list. When closed, clears the selection and the input. The focus stays in the input. |
| Other keys | Edit the text and filter the list. |

When the list is focused:

| Keys | Description |
|---|---|
| `ArrowDown` | Focuses the next item; from the last item, the "Add item" button when visible. |
| `ArrowUp` | Focuses the previous item; from the first item, the input, and the list stays open. |
| `Alt` + `ArrowUp` | Closes the list and focuses the input. |
| `Home`, `End` | Focus the first or the last item. |
| `Space` | Selects the focused item, or clears the selection when the item is selected, without closing the list. |
| `Enter` | Selects the focused item, closes the list and focuses the input; on the "Add item" button, adds the typed text. |
| `Escape` | Closes the list and focuses the input. |
| `Tab` | Closes the list. |

## API

The inputs, outputs, methods and properties not listed here are as in the [combo](../combo/specification.md#api).

### Inputs

All combo inputs except `autoFocusSearch` and `searchPlaceholder`: `id`, `data`, `valueKey`, `displayKey`, `groupKey`, `groupSortingDirection`, `allowCustomValues`, `disableFiltering`, `showSearchCaseIcon`, `filteringOptions`, `filterFunction`, `placeholder`, `width`, `itemsWidth`, `itemHeight`, `itemsMaxHeight`, `overlaySettings`, `type`, `disabled`, `disableClear`, `ariaLabelledBy` and `resourceStrings`.

| Name | Type | Default | Description |
|---|---|---|---|
| `type` | `IgxInputGroupType` | `IGX_INPUT_GROUP_TYPE` or `'box'` | `'line' \| 'box' \| 'border' \| 'search'`, passed to the input group as is. |
| `showSearchCaseIcon` | `boolean` | `false` | Shows the case-sensitivity toggle as a suffix of the input. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `selectionChanging` | `EventEmitter<ISimpleComboSelectionChangingEventArgs>` | Before the selection changes. Cancelable. |
| `selectionChanged` | `EventEmitter<ISimpleComboSelectionChangedEventArgs>` | After the selection is committed. |
| `searchInputUpdate` | `EventEmitter<IComboSearchInputEventArgs>` | The input text changes by typing or pasting. Cancelable. |
| `addition` | `EventEmitter<IComboItemAdditionEvent>` | A custom item is about to be added. Cancelable. |
| `dataPreLoad` | `EventEmitter<IForOfState>` | The virtual window changes and its data should be loaded. |
| `opening`, `closing` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Before the list opens or closes. Cancelable. |
| `opened`, `closed` | `EventEmitter<IBaseEventArgs>` | After the list opens or closes. |

### Methods

| Signature | Description |
|---|---|
| `open(): void` | Opens the list. |
| `close(): void` | Closes the list. |
| `toggle(): void` | Opens or closes the list. |
| `select(item: any): void` | Selects the item with this value, replacing the selection. `undefined` is ignored. |
| `deselect(): void` | Clears the selection. |
| `triggerCheck(): void` | Runs change detection on the combo. |

### Properties

| Name | Type | Description |
|---|---|---|
| `value` | `any` | The selected value. Read-only. |
| `selection` | `any` | The selected data item. |
| `displayValue` | `string` | The text of the selection. |
| `collapsed` | `boolean` | Whether the list is closed. |
| `valid` | `IgxInputState` | Gets or sets the validation state of the input. |
| `virtualizationState` | `IForOfState` | Gets or sets the virtual window. |
| `totalItemCount` | `number` | Gets or sets the total number of remote records. |
| `itemTemplate`, `headerTemplate`, `footerTemplate`, `headerItemTemplate`, `addItemTemplate`, `emptyTemplate`, `toggleIconTemplate`, `clearIconTemplate` | `TemplateRef<any>` | The templates. |
| `document` | `Document` | The document the combo is rendered in. |

### Event arguments

| Name | Members |
|---|---|
| `ISimpleComboSelectionChangedEventArgs` | `oldValue`, `newValue` (values), `oldSelection`, `newSelection` (items), `displayText: string`, `owner` |
| `ISimpleComboSelectionChangingEventArgs` | `ISimpleComboSelectionChangedEventArgs` + `cancel: boolean` |

### Templates and directives

The combo templates apply, except that there is no search input: `igxComboItem`, `igxComboHeaderItem`, `igxComboHeader`, `igxComboFooter`, `igxComboEmpty`, `igxComboAddItem`, `igxComboToggleIcon` (`$implicit`: `collapsed`) and `igxComboClearIcon`, and the projected `[igxLabel]`, `igx-prefix`, `igx-suffix` and `igx-hint`.

### Theming

The simple combo is styled with the `combo-theme()` Sass function, as the combo.

## Accessibility

### ARIA support

- The input has `role="combobox"`, `aria-haspopup="listbox"`, `aria-autocomplete="list"`, `aria-readonly="false"`, `aria-expanded`, `aria-controls` (the `id` of the list) and `aria-labelledby` from `ariaLabelledBy`, the projected `igxLabel` or the placeholder. Its `aria-label` comes from `igx_combo_aria_label_options` or `igx_combo_aria_label_no_options`.
- The list has `role="listbox"` and the same `aria-labelledby`. Its focusable container has `aria-activedescendant` set to the active item.
- Items have `role="option"`, `aria-selected`, `aria-disabled` and an `aria-label` from the item value; group headers have `role="group"`.
- The clear button has an `aria-label` from `igx_combo_clearItems_placeholder`. The "Add item" button has `role="button"` and an `aria-label`.

### RTL support

The simple combo has no direction-specific logic. The input group and the list follow the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Single selection only. | Use the combo for multiple selection. |
| Remote selection needs the data once. | With a predefined selection and remote data, the input stays empty until the selected record is loaded. |
| Unmatched text is cleared on blur. | With remote data, the text is compared with the display text of the selection. |
| `undefined` cannot be a value. | It is removed from `data` and ignored by `select()`. |
| Required controls reject empty values. | `null`, `undefined` and `''` cannot be selected when the control is required. |

## References

- [Simple Combo topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/simple-combo)
- [README](README.md)
- [Combo specification](../combo/specification.md)
