# Autocomplete specification

- [Autocomplete specification](#autocomplete-specification)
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
    - [Types](#types)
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
| 1 | 2026-12-02 | Moved from the wiki (igxAutocomplete Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igxAutocomplete` directive (`IgxAutocompleteDirective`, exported as `igxAutocomplete`) enhances a text input or a textarea with a panel of suggestions. The panel is an `igx-drop-down` that the developer provides and filters. When the user picks a suggestion, the directive writes its value to the input or to the bound form control.

The directive does not keep a selection: each pick only updates the input value.

### Objectives

- Show a developer-defined drop down of suggestions while the user types.
- Navigate and pick suggestions with the keyboard while the focus stays in the input.
- Pick suggestions with the mouse or touch.

### Acceptance criteria

1. Typing in the input opens the drop down when it has items, and the first item is highlighted.
2. `ArrowUp` / `ArrowDown`, with or without `Alt`, open the drop down; when it is open they move the highlight.
3. `Enter` or a click on an item emits the cancelable `selectionChanging`, then writes the item value to the input or the form control and closes the drop down.
4. `Escape`, `Tab` and a click outside the input and its input group close the drop down.
5. The drop down closes when it has no items and reopens when items appear while the user is typing.
6. When `igxAutocompleteDisabled` is `true`, the drop down does not open.
7. The browser autofill is turned off on the host.

## User stories

### End-user stories

- As an end user, I want suggestions to open when I start typing, so that I can complete the input faster.
- As an end user, I want the first suggestion highlighted, so that I can confirm it with `Enter`.
- As an end user, I want to move through the suggestions with the arrow keys while I keep typing in the input.
- As an end user, I want to pick a suggestion with the mouse, touch or the keyboard.
- As an end user, I want the suggestion panel as wide as the input or its input group.
- As an end user, I want to close the panel with `Escape`, `Tab` or by clicking elsewhere.
- As an end user, I do not want the browser autofill to cover the suggestions.

### Developer stories

- As a developer, I want to provide my own template for the suggestion items.
- As a developer, I want to control where and how the panel is rendered.
- As a developer, I want to be notified, and to be able to cancel, when the user picks a suggestion.
- As a developer, I want to enable and disable the autocomplete at runtime.
- As a developer, I want the directive to work with template-driven and reactive forms.

## Functionality

### End-user experience

Typing in the input opens the drop down when it has at least one item and highlights the first item. Each change of the items, for example when the application filters them, highlights the first item again. When no items match, the drop down closes, and it reopens when items appear while the user is still typing. Focusing or clicking the input does not open the drop down.

The drop down is positioned at the input group, or at the input when there is no group. When the drop down has no `width`, it takes the width of the input group or the input.

`Space`, `Home`, `End` and the other keys keep their default input behavior. Clicking the input or its input group does not close the drop down; clicking elsewhere does. IME composition is supported: navigation keys are ignored while text is composed.

### Developer experience

```html
<igx-input-group>
    <input igxInput name="towns" type="text" [(ngModel)]="town"
           [igxAutocomplete]="townsPanel"
           [igxAutocompleteSettings]="settings"
           (selectionChanging)="onPick($event)" />
    <label igxLabel for="towns">Towns</label>
</igx-input-group>
<igx-drop-down #townsPanel maxHeight="400px">
    @for (t of towns | startsWith: town; track t) {
        <igx-drop-down-item [value]="t">{{ t }}</igx-drop-down-item>
    }
</igx-drop-down>
```

```ts
public settings: AutocompleteOverlaySettings = {
    positionStrategy: new ConnectedPositioningStrategy({
        openAnimation: null,
        closeAnimation: null,
        verticalDirection: VerticalAlignment.Top
    })
};
```

The value of the picked item is written with `setValue` to the `NgModel` or `FormControlName` on the host, or to the input `value` when there is none. Bind `value` on the drop down items. The filtering is up to the application.

The default overlay settings are: the input group (or input) as target, `modal: false`, `AutoPositionStrategy`, `AbsoluteScrollStrategy`, and the target excluded from outside clicks. `igxAutocompleteSettings` overrides them.

`IgxAutocompleteModule` is also available.

### Localization

None. The directive has no resource strings.

### Keyboard navigation

| Keys | Description |
|---|---|
| Typing | Opens the drop down when it has items. |
| `ArrowDown`, `Alt` + `ArrowDown` | Opens the drop down when closed; otherwise highlights the next item. |
| `ArrowUp`, `Alt` + `ArrowUp` | Opens the drop down when closed; otherwise highlights the previous item. |
| `Enter` | When open, picks the highlighted item and closes the drop down. Does not open it. |
| `Escape` | Closes the drop down. |
| `Tab`, `Shift` + `Tab` | Closes the drop down; focus moves on. |
| `Space`, `Home`, `End` | Default input behavior. `Space` does not pick an item. |

The focus stays in the input. The highlighted item is reported with `aria-activedescendant`.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxAutocomplete` | `IgxDropDownComponent` | `undefined` | The drop down that provides the suggestions. |
| `igxAutocompleteSettings` | `AutocompleteOverlaySettings` | `undefined` | Overlay settings merged over the defaults. |
| `igxAutocompleteDisabled` | `boolean` | `false` | Prevents the drop down from opening. Does not affect the host element and does not close an open drop down. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `selectionChanging` | `EventEmitter<AutocompleteSelectionChangingEventArgs>` | Emitted when the user picks an item, before the value is written. Cancel it to keep the value unchanged; a canceled click also keeps the drop down open, while `Enter` still closes it. |

### Methods

| Signature | Description |
|---|---|
| `open(): void` | Opens the drop down unless the directive is disabled, the drop down is open or it has no items, and highlights the first item. |
| `close(): void` | Closes the drop down. |

### Types

| Name | Members |
|---|---|
| `AutocompleteSelectionChangingEventArgs` | `value: string`, `cancel: boolean`, `owner?` |
| `AutocompleteOverlaySettings` | `positionStrategy?: IPositionStrategy`, `scrollStrategy?: IScrollStrategy`, `outlet?: IgxOverlayOutletDirective \| ElementRef` (**Deprecated** since 21.2.0; define the drop down at the intended DOM position instead) |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxAutocomplete]` | None | Applied to an `input` or `textarea`, optionally with `igxInput` in an `igx-input-group`. |
| `igx-drop-down` / `igx-drop-down-item` | None | The suggestion panel and its items. Groups, headers and item templates are supported. |

### Theming

The directive has no styles of its own. The suggestions use the drop down theme, `drop-down-theme()`.

## Accessibility

### ARIA support

The host element gets:

- `role="combobox"`
- `aria-autocomplete="list"`
- `aria-haspopup="listbox"`
- `aria-expanded`: `true` while the drop down is open
- `aria-owns`: the `id` of the drop down list (`<drop down id>-list`)
- `aria-activedescendant`: the `id` of the highlighted item while the drop down is open
- `autocomplete="off"`

The drop down renders `role="listbox"`, the items `role="option"`, the groups `role="group"`, and `aria-disabled` on disabled items and groups. See the [drop down specification](../../../specification.md).

### RTL support

The directive has no direction-specific logic. The drop down position follows the position strategy.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The application filters the items. | The directive only opens, navigates and writes the picked value. |
| There is no selection state. | The directive cancels the drop down selection on each pick, so no item stays selected. |
| `Home` and `End` do not navigate. | They move the caret in the input. |
| Disabling does not close an open drop down. | Call `close()` when disabling at runtime. |
| `igxAutocompleteSettings` covers positioning and scrolling. | Other overlay settings are not part of `AutocompleteOverlaySettings`. |

## References

- [Autocomplete topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/autocomplete)
- [README](README.md)
- [Drop Down specification](../../../specification.md)
- [Original issue #3585](https://github.com/IgniteUI/igniteui-angular/issues/3585)
- [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
