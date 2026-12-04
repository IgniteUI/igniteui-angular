# Button group specification

- [Button group specification](#button-group-specification)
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
    - [Selection](#selection)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Interfaces and types](#interfaces-and-types)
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
| 1 | 2026-12-02 | Moved from the wiki (Button-Group-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-buttongroup` groups a series of `igxButton` buttons and manages their layout and selection. The buttons are either generated from the `values` input, projected in the content, or both.

### Objectives

- Group related buttons in a horizontal or vertical layout.
- Manage the selection of the buttons in single, single-required or multiple selection mode.
- Disable all buttons of the group at once.

### Acceptance criteria

1. Renders `igxButton` buttons projected in its content.
2. Renders a button for every `IButtonGroupButton` item in `values`, before the projected buttons.
3. Supports horizontal (default) and vertical alignment.
4. Supports `single` (default), `singleRequired` and `multi` selection modes.
5. Selection can be set declaratively, through the `selected` input of the buttons or the `selected` flag of the `values` items, and through the `selectButton()` / `deselectButton()` methods.
6. Disabling the group disables all of its buttons.
7. Emits `selected` and `deselected` only for user interaction.
8. Renders `role="group"` and reflects the selection state of every button in `aria-pressed`.

## User stories

### End-user stories

As an end user, I want to:

- see which buttons are selected and which are disabled, so that I know the state of the group;
- select and deselect buttons with a pointer device and with the keyboard, so that I can use the group either way.

### Developer stories

As a developer, I want to:

- group `igxButton` buttons, so that they look and behave as one control;
- generate the buttons from a collection, so that I do not repeat markup;
- set the alignment of the group, so that it fits my layout;
- set the selection mode (single, single required or multiple), so that the group behaves as a toggle, a radio group or a set of check buttons;
- set and get the selection through the group or through its buttons, so that I can bind it to my model;
- disable the group, so that none of its buttons can be used.

## Functionality

### End-user experience

The group renders its buttons next to each other (horizontally by default, or vertically), styled according to the active theme. Selected buttons have a distinct selected style, disabled buttons a disabled style.

[Design hand-off](https://www.figma.com/file/0iCinYLqmAN5sbv305sw0C/Button-Group?type=design&node-id=0%3A1&mode=design&t=OrGA5waIsxFqL76N-1)

### Developer experience

Buttons generated from `values`:

```typescript
public fontOptions: IButtonGroupButton[] = [
    { label: 'Bold', icon: 'format_bold', selected: true },
    { label: 'Italic', icon: 'format_italic' },
    { label: 'Underline', icon: 'format_underlined', disabled: true }
];
```

```html
<igx-buttongroup selectionMode="multi" [values]="fontOptions" alignment="vertical"></igx-buttongroup>
```

Projected buttons:

```html
<igx-buttongroup selectionMode="singleRequired" (selected)="onSelected($event)">
    <button igxButton [selected]="true">Day</button>
    <button igxButton>Week</button>
    <button igxButton>Month</button>
</igx-buttongroup>
```

Each `values` item is rendered as a flat `igxButton` with an optional `igx-icon`, a label, a ripple and its own `disabled` state. The items are tracked by `label`, so labels should be unique; replacing an item with a new object that has the same `label` updates the existing button. Buttons rendered from `values` come first in `buttons`, followed by the projected buttons. Buttons added to or removed from the content at runtime, and `values` items added or removed, re-initialize the group.

### Selection

- A click on a button (pointer, or `Enter` / `Space` on the focused native button) toggles its selection according to `selectionMode` and emits `selected` or `deselected`.
- In `single` and `singleRequired` modes, selecting a button deselects the previously selected one and emits `deselected` for it.
- In `singleRequired` mode, a selected button cannot be deselected through user interaction, and clicking it emits no event. The group behaves like a radio group.
- In `multi` mode, every button toggles independently.
- On initialization, buttons whose `selected` input (or `values` item `selected` flag) is `true` are selected. In `single` and `singleRequired` modes only the last of them stays selected.
- Changing the `selected` input of a button at runtime updates the selection of the group (the group observes the `data-selected` attribute of its buttons) without emitting events.
- `selectButton()` and `deselectButton()` change the selection without emitting events. Indexes out of range are ignored.
- The `selected` flag of the `values` items is kept in sync with the selection of their buttons.
- Changing `selectionMode` at runtime to a different value deselects all buttons.

### Localization

The group has no resource strings. The text of the buttons comes from the `values` labels or the projected content.

### Keyboard navigation

The group adds no keyboard handling of its own. The buttons are native, focusable buttons.

| Keys | Description |
|---|---|
| `Tab` / `Shift + Tab` | Moves focus to the next / previous enabled button of the group. |
| `Enter` / `Space` | Clicks the focused button, which toggles its selection according to `selectionMode`. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-buttongroup-{n}` | The `id` attribute of the host. Generated when not set. |
| `selectionMode` | `'single' \| 'singleRequired' \| 'multi'` | `'single'` | The selection mode. Changing it at runtime clears the selection. |
| `values` | `IButtonGroupButton[]` | `[]` | The buttons to render before the projected buttons. |
| `disabled` | `boolean` | `false` | Disables all buttons of the group. |
| `alignment` | `ButtonGroupAlignment` | `'horizontal'` | The layout of the buttons: `'horizontal'` or `'vertical'`. |
| `itemContentCssClass` | `string` | `undefined` | A CSS class added to the content of the buttons rendered from `values`. A falsy value keeps the previous class. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `selected` | `EventEmitter<IButtonGroupEventArgs>` | Emitted when the user selects a button. |
| `deselected` | `EventEmitter<IButtonGroupEventArgs>` | Emitted when the user deselects a button, or when selecting a button deselects another one in `single` / `singleRequired` mode. |

### Methods

| Signature | Description |
|---|---|
| `selectButton(index: number): void` | Selects the button at `index`. Does not emit events. Ignores indexes out of range. |
| `deselectButton(index: number): void` | Deselects the button at `index`. Does not emit events. Ignores indexes out of range. |
| `updateDeselected(index: number): void` | Updates the group's selection state, `aria-pressed` and CSS class of the button at `index` as deselected, without changing the button's `selected` input. Used by the group itself; use `deselectButton()` instead. |

### Properties

| Name | Type | Description |
|---|---|---|
| `buttons` | `IgxButtonDirective[]` | All buttons of the group: the ones rendered from `values`, then the projected ones. Read-only. |
| `selectedButtons` | `IgxButtonDirective[]` | The selected buttons. Read-only. |
| `isVertical` | `boolean` | Whether `alignment` is `'vertical'`. Read-only. |
| `role` | `string` | The `role` attribute of the host. Defaults to `'group'`. |

### Interfaces and types

`IButtonGroupButton`, the item type of `values`:

| Name | Type | Description |
|---|---|---|
| `label` | `string` | Required. The text of the button and its `aria-label`. Used to track the item, so it should be unique. |
| `icon` | `string` | The name of an icon displayed before the label. |
| `ripple` | `string` | The color of the ripple shown on click. |
| `selected` | `boolean` | Whether the button is selected. Kept in sync with the selection of the group. |
| `disabled` | `boolean` | Whether the button is disabled. |
| `togglable` | `boolean` | Rendered as the `data-togglable` attribute of the button. |

`IButtonGroupEventArgs` extends `IBaseEventArgs` with `owner: IgxButtonGroupComponent`, `button: IgxButtonDirective` and `index: number`.

`ButtonGroupAlignment` is a constant and type with the values `horizontal` and `vertical`.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-buttongroup` | Component selector | The button group. |
| `[igxButton]` | Content | The buttons the group manages. Other projected elements are rendered but not managed. |
| `IGX_BUTTON_GROUP_DIRECTIVES` | Standalone imports | `IgxButtonGroupComponent` and `IgxButtonDirective`. |
| `IgxButtonGroupModule` | NgModule | Kept for backward compatibility. |

### Theming

Use the `button-group-theme()` Sass function with the `tokens()` mixin to style the group: the colors of the idle, hover, focused, selected and disabled buttons, the borders, the border radius and the elevation. The host has the `igx-button-group` class, and `igx-button-group--vertical` when vertical. The managed buttons have the `igx-button-group__item` class, and `igx-button-group__item--selected` when selected.

## Accessibility

### ARIA support

- The host has `role="group"` (the `role` property) and an `id`.
- A button gets `aria-pressed="true"` when it is selected and `aria-pressed="false"` when it is deselected.
- The buttons rendered from `values` have `aria-label` set to the item `label`.
- Disabled buttons have the native `disabled` attribute.

### RTL support

The group works in a right-to-left context without additional setup. The horizontal layout follows the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Only `igxButton` buttons are managed | Any element can be projected, but only `[igxButton]` buttons take part in selection and disabling. |
| No events for programmatic selection | `selectButton()`, `deselectButton()` and changes to the `selected` input of the buttons do not emit `selected` / `deselected`. |
| Unique labels | `values` items are tracked by `label`; duplicate labels are not supported. |
| `aria-pressed` before the first change | A button that has not been selected or deselected yet has no `aria-pressed` attribute. |

## References

- [Button Group documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/buttongroup.html)
- [README](README.md)
- [Button directive](../directives/src/directives/button/README.md)
