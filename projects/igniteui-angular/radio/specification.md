# Radio specification

- [Radio specification](#radio-specification)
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
    - [Radio group](#radio-group)
    - [Forms and validation](#forms-and-validation)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Radio group API](#radio-group-api)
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
| 1 | 2026-12-02 | Moved from the wiki (Radio-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-radio` is a radio button that lets the user select one option from a set. It wraps a native `<input type="radio">` and adds a label that can be placed before or after the button, a ripple effect and integration with Angular forms. The `igx-radio-group` directive (`IgxRadioGroupDirective`) groups radio buttons: it manages their name, selection, required, disabled and invalid state, their layout and their keyboard navigation, and binds the selected value to a form control.

`igx-radio` shares its base inputs and behavior with `igx-checkbox` through the internal `CheckboxBaseDirective`. They are documented here as members of the radio button.

### Objectives

Provide an API for the common cases of selecting one option from a set, and report the validity of the selection in forms.

### Acceptance criteria

1. Each radio button has a `name` and a `value`.
2. Each radio button can be disabled.
3. Each radio button can be used with the mouse and the keyboard.
4. Each radio button has an optional label, projected as content, positioned before or after the button.
5. A radio button emits `change` when the user selects it.
6. A radio group lays out its buttons in a row or a column.
7. A radio group gives its buttons a common name and keeps one of them selected according to its `value`.
8. A radio group can be required, and can be disabled through its form control.
9. Radio buttons and radio groups work with template-driven, reactive and Signal Forms, and show an invalid state.
10. Radio buttons and radio groups are accessible.

## User stories

### End-user stories

As an end user, I want to:

- tell whether a radio button, or a whole group, is disabled;
- select a radio button with the mouse, or move between the buttons of a group with the arrow and Tab keys;
- tell the selected button from the others;
- identify each option through its label;
- see when my selection is invalid, so that I can fix it;
- see the labels of a group aligned consistently, so that the options are easy to read.

### Developer stories

As a developer, I want to:

- set the `name` of a radio button, so that it is grouped with other buttons;
- set the `value` of a radio button, so that it represents a piece of information;
- place content between the tags of a radio button, so that it is used as its label;
- use radio buttons in forms, as I would native radio inputs;
- position the label before or after the button, so that it fits my design;
- disable a radio button, so that the user cannot select it;
- select a radio button declaratively or in code;
- set the invalid state of a radio button or a group;
- listen to the `change` event, so that I can react to user selection;
- group radio buttons and bind the group to a form control, so that the selected value is the control value;
- lay out a group horizontally or vertically;
- customize the appearance of the radio buttons, so that they fit my application.

## Functionality

### End-user experience

A radio button is a small circle. Unselected, it is an outlined circle; selected, it shows a filled inner circle inside the outline. The label is shown after the button by default, or before it. Clicking the button or its label selects it; a selected button cannot be deselected by clicking it. A ripple is shown on click unless it is disabled. Disabled and invalid buttons have their own styles, and the button shows a focus style after keyboard interaction. In a group, the arrow keys move the selection between the buttons.

### Developer experience

Radio buttons in a group bound to a form control:

```html
<igx-radio-group name="fruit" alignment="vertical" [(ngModel)]="favoriteFruit" (change)="onChange($event)">
    @for (fruit of fruits; track fruit) {
        <igx-radio [value]="fruit">{{ fruit }}</igx-radio>
    }
</igx-radio-group>
```

Stand-alone radio buttons:

```html
@for (item of ['Foo', 'Bar', 'Baz']; track item) {
    <igx-radio name="group" [value]="item" [(ngModel)]="user.favorite">{{ item }}</igx-radio>
}
```

- A user click, or `select()`, checks an unchecked button and emits `change` with `checked: true` and the button `value`. Clicking a checked button does nothing. Setting `checked` in code does not emit `change`.
- `deselect()` unchecks the button without emitting `change`.
- Disabled buttons ignore pointer interaction.
- With `ngModel` or another form control on the radio button itself, the control value is the `value` of the selected button: `select()` writes the button `value` to the control, and writing a value checks the button whose `value` matches it and unchecks the others. A button without a `value` takes the first value written to it.

### Radio group

- `igx-radio-group` (or the `igxRadioGroup` attribute) registers the `igx-radio` buttons in its content, including buttons added later and buttons nested deeper in the content, and unregisters them when they are destroyed.
- The group gives all of its buttons its `name` (generated when not set), overriding their own, and its `required` state.
- Setting `value` checks the button with that `value` and unchecks the others; `null` unchecks all. Setting `selected` sets `value` to the button `value`.
- When one of its buttons is selected, by the user or through the button's `select()`, the group unchecks the others, updates `selected` and `value`, emits `change` and updates its form control.
- The group lays out its buttons horizontally by default, or vertically with `alignment="vertical"`.
- The group has the `igx-radio-group--disabled` class when all of its buttons are disabled, and `igx-radio-group--before` when any button has its label before it.
- A click inside the group moves focus to the selected button and does not bubble out of the group.

### Forms and validation

- The radio group is a `ControlValueAccessor` when an `NgControl` is on the same element (`ngModel`, `formControlName`, `formControl`, `[formField]`). The control value is the `value` of the selected button.
- A radio button is a `ControlValueAccessor` when an `NgControl` is on it (see [Developer experience](#developer-experience)).
- Disabling the group's form control disables all of its buttons; enabling it again keeps the buttons that are disabled in the template disabled.
- When the group's control has validators, the group `required` state reflects `Validators.required` and `Validators.requiredTrue` (or the Signal Forms `required` rule) and is passed to the buttons.
- The group shows the invalid state when its control is invalid, enabled, and touched or dirty. An untouched, pristine control (for example after `reset()`) is not shown as invalid. The group passes its invalid state to all of its buttons.
- A blur of any button in the group marks the group's control as touched, and makes the group invalid if the button is invalid.
- When the selected button has its own form control, the group takes its validity.
- Without a form control, a `required` radio button becomes invalid when it loses focus unchecked.
- An `invalid` value set explicitly on a button or a group is applied directly, except for a Signal Forms field that is untouched and pristine.

### Localization

The radio button and the radio group have no resource strings. The label text is projected content.

### Keyboard navigation

Radio buttons in an `igx-radio-group`:

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves focus to / from the group. Once a button is checked, the group gives it `tabindex="0"` and the other buttons `tabindex="-1"`; before that, the native tab order of radio inputs that share a name applies. Shows the focus style on the focused button. |
| `ArrowDown` / `ArrowRight` | Selects and focuses the next enabled button (`ArrowRight` selects the previous one in RTL), wrapping from the last to the first. Selects the first enabled button when none is checked. |
| `ArrowUp` / `ArrowLeft` | Selects and focuses the previous enabled button (`ArrowLeft` selects the next one in RTL), wrapping from the first to the last. Selects the last enabled button when none is checked. |
| `Space` | Selects the focused button (native radio behavior). |

The arrow keys emit `change` and prevent the default browser action, and keep moving the selection while held. The group ignores an arrow key pressed with `Alt`, `Ctrl`, `Meta` or `Shift`; the browser's native radio navigation may still apply. The `Tab` and `Shift` + `Tab` keydown does not propagate out of the group while it has unchecked enabled buttons. Stand-alone radio buttons use the native radio input keyboard behavior.

## API

### Inputs

`IgxRadioComponent` (`igx-radio`):

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-checkbox-{n}` | The `id` attribute of the host. Generated when not set. |
| `labelId` | `string` | `igx-checkbox-{n}-label` | The `id` of the label element. |
| `name` | `string` | `undefined` | The `name` attribute of the native input. Set by the parent group. |
| `value` | `any` | `undefined` | The value of the radio button. |
| `tabindex` | `number` | `null` | The `tabindex` of the native input. Managed by the parent group once a button is checked. |
| `checked` | `boolean` | `false` | Whether the radio button is selected. |
| `disabled` | `boolean` | `false` | Disables the radio button. A button is also disabled when the group's form control is disabled. |
| `required` | `boolean` | `false` | Makes the radio button required. Set by the parent group. Also `true` when the native input has a `required` attribute. |
| `invalid` | `boolean` | `false` | Shows the invalid state. Set by the parent group or the form control. |
| `labelPosition` | `LabelPosition \| string` | `'after'` | Places the label `'before'` or `'after'` the button. |
| `disableRipple` | `boolean` | `false` | Disables the ripple effect. |
| `aria-labelledby` | `string` | the default `labelId` | The `aria-labelledby` of the native input. Not rendered when `aria-label` is set. |
| `aria-label` | `string \| null` | `null` | The `aria-label` of the native input. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `change` | `EventEmitter<IChangeCheckboxEventArgs>` | Emitted when the radio button is selected by the user or by `select()`. The native `change` event of the input does not bubble out of the radio button. |

### Methods

| Signature | Description |
|---|---|
| `select(): void` | Checks the radio button, emits `change` and updates its form control. No operation when already checked. |
| `deselect(): void` | Unchecks the radio button and clears its focus style. Does not emit `change`. |
| `writeValue(value: any): void` | Checks the radio button when `value` equals its `value`, otherwise deselects it. A button without a `value` takes `value`. |

### Properties

| Name | Type | Description |
|---|---|---|
| `focused` | `boolean` | Whether the radio button shows the focus style. |
| `nativeElement` | `HTMLInputElement` | The native input element. Read-only. |
| `nativeInput` | `ElementRef` | The native input element reference. |
| `nativeLabel` | `ElementRef` | The element that renders the circle. |
| `placeholderLabel` | `ElementRef` | The element that holds the projected label. |
| `cssClass` | `string` | The `igx-radio` class of the host. |
| `ngControl` | `NgControl \| null` | The form control directive on the element, if any. |

### Radio group API

`IgxRadioGroupDirective` (`igx-radio-group`, `[igxRadioGroup]`, exported as `igxRadioGroup`) inputs:

| Name | Type | Default | Description |
|---|---|---|---|
| `name` | `string` | `igx-radio-group-{n}` | The name given to all buttons of the group. |
| `value` | `any` | `null` | The value of the selected button. Setting it selects the matching button. |
| `selected` | `IgxRadioComponent \| null` | `null` | The selected button. Setting it sets `value`. |
| `required` | `boolean` | `false` | Makes the group and its buttons required. |
| `invalid` | `boolean` | `false` | Shows the invalid state on the group's buttons. |
| `alignment` | `RadioGroupAlignment` | `'horizontal'` | Lays out the buttons in a row (`'horizontal'`) or a column (`'vertical'`). |

Outputs:

| Name | Type | Description |
|---|---|---|
| `change` | `EventEmitter<IChangeCheckboxEventArgs>` | Emitted when a button of the group is selected by the user or through its `select()`. Not emitted when `value` or `selected` is set. `owner` is the selected button. |

Methods:

| Signature | Description |
|---|---|
| `writeValue(value: any): void` | Sets `value`, selecting the matching button. |

Properties:

| Name | Type | Description |
|---|---|---|
| `radioButtons` | `QueryList<IgxRadioComponent>` | The radio buttons registered with the group. Read-only. |
| `ngControl` | `NgControl \| null` | The form control directive on the element, if any. |

### Types

| Name | Description |
|---|---|
| `IChangeCheckboxEventArgs` | Extends `IBaseEventArgs` with `checked: boolean` and `value?: any`. `owner` is the radio button. Exported from `igniteui-angular/checkbox` and `igniteui-angular/directives`. |
| `LabelPosition` | Constant and type with the values `BEFORE` (`'before'`) and `AFTER` (`'after'`). Exported from `igniteui-angular/checkbox` and `igniteui-angular/directives`. |
| `RadioGroupAlignment` | Constant and type with the values `horizontal` and `vertical`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-radio` | Component | The radio button. Its content is the label. |
| `igx-radio-group`, `[igxRadioGroup]` | Directive | Groups the `igx-radio` buttons in its content. |
| `IGX_RADIO_GROUP_DIRECTIVES` | Standalone imports | `IgxRadioGroupDirective` and `IgxRadioComponent`. |
| `IgxRadioModule` | NgModule | Exports `IgxRadioGroupDirective` and `IgxRadioComponent`. Kept for backward compatibility. |

### Theming

Use the `radio-theme()` Sass function with the `tokens()` mixin to style the radio buttons: the label color, the empty, fill and hover colors, the disabled colors, the focus colors and the error colors. The radio button has the `igx-radio` class and the `igx-radio--checked`, `igx-radio--disabled`, `igx-radio--invalid` and `igx-radio--focused` modifiers. The group has the `igx-radio-group` class and the `igx-radio-group--vertical`, `igx-radio-group--before` and `igx-radio-group--disabled` modifiers.

## Accessibility

### ARIA support

The native `<input type="radio">` of each button carries the semantics:

- `aria-checked` follows `checked`.
- `aria-required` and the native `required` attribute follow `required`.
- `aria-invalid` follows `invalid`.
- `aria-labelledby` points to the label element (`labelId`) by default. When `aria-label` is set, `aria-label` is rendered and `aria-labelledby` is not.
- The native `disabled` attribute follows `disabled`.
- In a group, the checked button has `tabindex="0"` and the others `tabindex="-1"`.

### RTL support

In a right-to-left context, `ArrowLeft` and `ArrowRight` in a radio group are mirrored (see [Keyboard navigation](#keyboard-navigation)). The label positions `before` and `after` follow the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No `radiogroup` role | The radio group does not render `role="radiogroup"`; add it, with an accessible name, on the host when needed. |
| No `disabled` input on the group | Disable the group through its form control, or disable each button. |
| No group label position | The group does not set the label position of its buttons; set `labelPosition` on each button. |
| No read-only state | The radio button has no `readonly` input. |
| Clicks do not bubble out of the group | The group stops the propagation of `click` events from its content. |
| No focus or blur outputs | The radio button and the group emit only `change`. Listen to the native `focusin` / `focusout` events instead. |
| Generated ids | The radio button ids are generated with the `igx-checkbox-` prefix. `labelId` and `aria-labelledby` are generated from the default `id` when the component is created; setting `id` does not update them. |
| Validation message | The radio button and the group show an invalid state but no validation message. |

## References

- [Radio button documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/radio_button.html)
- [README](README.md)
- [Checkbox specification](../checkbox/specification.md)
