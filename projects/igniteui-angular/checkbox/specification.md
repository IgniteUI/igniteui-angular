# Checkbox specification

- [Checkbox specification](#checkbox-specification)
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
    - [Forms and validation](#forms-and-validation)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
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
| 1 | 2026-12-02 | Moved from the wiki (Checkbox-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-checkbox` lets the user make a binary choice for a certain condition. It wraps a native `<input type="checkbox">` and behaves like it, adding an indeterminate state, a label that can be placed before or after the box, a ripple effect, read-only mode and integration with Angular forms.

Most of its inputs, outputs and behavior come from the internal `CheckboxBaseDirective` (`directives/src/directives/checkbox/checkbox-base.directive.ts`), which it shares with `igx-switch`. They are documented here as members of the checkbox.

### Objectives

Provide an API for the common cases of making a binary choice, in and out of forms.

### Acceptance criteria

1. The checkbox renders a box that reflects the unchecked, checked and indeterminate states.
2. Clicking the box or the label toggles the checked state.
3. The checkbox has a `name` and a `value`, like the native checkbox.
4. The checkbox can be disabled, read-only and required.
5. The checkbox has a label, projected as content, positioned before or after the box.
6. The checkbox can be used with the keyboard and the mouse.
7. The checkbox emits `change` when the user changes its checked state.
8. The checkbox works with template-driven, reactive and Signal Forms, and shows an invalid state.
9. The checkbox is accessible.

## User stories

### End-user stories

As an end user, I want to:

- see the state of a checkbox change when I interact with it;
- tell whether a checkbox is checked, unchecked, indeterminate or disabled;
- identify the option through its label;
- toggle the checkbox by clicking the box or its label, or with the keyboard;
- see when my selection is invalid, so that I can fix it.

### Developer stories

As a developer, I want to:

- display a binary choice;
- set the `name` of the checkbox, so that I can identify it among other controls;
- set the `value` of the checkbox, so that I can associate information with it;
- set the initial state: checked, unchecked or indeterminate;
- disable the checkbox, or make it read-only, so that the user cannot change its state;
- place content between the tags of the checkbox, so that it is used as its label;
- position the label before or after the box, so that it fits the design;
- bind the checkbox with `ngModel`, `formControlName` or `[formField]`, and have it reflect the required, disabled and invalid state of the control;
- listen to the `change` event, so that I can react to user changes;
- customize the appearance of the checkbox, so that it fits my application.

## Functionality

### End-user experience

The checkbox is a small square box. Unchecked, the box has only an outline. Checked, the box is filled and shows a tick mark; indeterminate, it is filled and shows a dash. The label is shown after the box by default, or before it. Clicking anywhere on the component (the box or the label) toggles the checked state. A ripple is shown around the box on click unless it is disabled. Disabled and invalid checkboxes have their own styles, and the box shows a focus style after keyboard interaction.

### Developer experience

```html
<igx-checkbox [checked]="task.done" (change)="onChange($event)">
    {{ task.label }}
</igx-checkbox>

<igx-checkbox labelPosition="before" [indeterminate]="someSelected" [(ngModel)]="allSelected">
    Select all
</igx-checkbox>
```

- A user click toggles `checked`, clears `indeterminate`, focuses the native input and emits `change` with the new `checked` value and the checkbox `value`. Setting `checked` in code does not emit `change`.
- When the checkbox is `disabled` or `readonly`, a click does not change its state and the native change is prevented. A read-only checkbox keeps its normal style and can be focused; it is meant for complex controls that manage the state through binding.
- The native `change` event of the input does not bubble out of the component; use the `change` output instead.

### Forms and validation

- The checkbox is a `ControlValueAccessor` when an `NgControl` is on the same element (`ngModel`, `formControlName`, `formControl`, `[formField]`). The control value is the `checked` state. Writing a value does not emit `change`.
- The disabled state of the control reaches the checkbox (`setDisabledState`).
- When the control has validators, `required` reflects `Validators.required` and `Validators.requiredTrue` (or the Signal Forms `required` rule) after the view initializes.
- With a control, the invalid state follows the control's validity once the control is touched or dirty and the checkbox is neither disabled nor read-only. An untouched, pristine control (for example after `reset()`) is not shown as invalid.
- Without a control, a `required` checkbox becomes invalid when the user unchecks it or it loses focus while unchecked.
- An `invalid` value set explicitly is applied directly, except for a Signal Forms field that is untouched and pristine.
- Losing focus marks the control as touched.

### Localization

The checkbox has no resource strings. The label text is projected content.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Tab` / `Shift + Tab` | Moves focus to / from the native input. Shows the focus style. |
| `Space` | Toggles the checked state (native checkbox behavior) and emits `change`. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-checkbox-{n}` | The `id` attribute of the host. Generated when not set. |
| `labelId` | `string` | `igx-checkbox-{n}-label` | The `id` of the label element. |
| `name` | `string` | `undefined` | The `name` attribute of the native input. |
| `value` | `any` | `undefined` | The `value` attribute of the native input. Sent in the `change` event arguments. |
| `tabindex` | `number` | `null` | The `tabindex` of the native input. |
| `checked` | `boolean` | `false` | Whether the checkbox is checked. |
| `indeterminate` | `boolean` | `false` | Shows the indeterminate state. Cleared on user click. |
| `disabled` | `boolean` | `false` | Disables the checkbox. |
| `readonly` | `boolean` | `false` | Prevents user interaction from changing the state while keeping the normal style. |
| `required` | `boolean` | `false` | Makes the checkbox required. Also `true` when the native input has a `required` attribute. |
| `invalid` | `boolean` | `false` | Shows the invalid state. Set automatically when the checkbox is in a form or required. |
| `labelPosition` | `LabelPosition \| string` | `'after'` | Places the label `'before'` or `'after'` the box. |
| `disableRipple` | `boolean` | `false` | Disables the ripple effect. |
| `disableTransitions` | `boolean` | `false` | Disables the CSS transitions of the checkbox. |
| `aria-labelledby` | `string` | the default `labelId` | The `aria-labelledby` of the native input. Not rendered when `aria-label` is set. |
| `aria-label` | `string \| null` | `null` | The `aria-label` of the native input. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `change` | `EventEmitter<IChangeCheckboxEventArgs>` | Emitted when the user changes the checked state. |

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `focused` | `boolean` | Whether the checkbox shows the focus style. Set on keyboard interaction and cleared on blur. |
| `nativeElement` | `HTMLInputElement` | The native input element. Read-only. |
| `nativeInput` | `ElementRef` | The native input element reference. |
| `nativeLabel` | `ElementRef` | The element that renders the box. |
| `placeholderLabel` | `ElementRef` | The element that holds the projected label. |
| `cssClass` | `string` | The `igx-checkbox` class of the host. |
| `ngControl` | `NgControl \| null` | The form control directive on the element, if any. |

### Types

| Name | Description |
|---|---|
| `IChangeCheckboxEventArgs` | Extends `IBaseEventArgs` with `checked: boolean` and `value?: any`. `owner` is the checkbox. |
| `LabelPosition` | Constant and type with the values `BEFORE` (`'before'`) and `AFTER` (`'after'`). |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-checkbox` | Component | The checkbox. Its content is the label. |
| `IgxCheckboxModule` | NgModule | Kept for backward compatibility. |

### Theming

Use the `checkbox-theme()` Sass function with the `tokens()` mixin to style the checkbox: the label color, the empty, fill, tick and focus colors, and the disabled and error colors. The host has the `igx-checkbox` class and the `igx-checkbox--checked`, `igx-checkbox--indeterminate`, `igx-checkbox--disabled`, `igx-checkbox--invalid`, `igx-checkbox--focused` and `igx-checkbox--plain` (transitions disabled) modifiers. The Indigo theme uses its own tick mark.

## Accessibility

### ARIA support

The native `<input type="checkbox">` carries the semantics:

- `aria-checked`: `mixed` when indeterminate, otherwise `true` / `false`.
- `aria-required` and the native `required` attribute follow `required`.
- `aria-invalid` follows `invalid`.
- `aria-labelledby` points to the label element (`labelId`) by default. When `aria-label` is set, `aria-label` is rendered and `aria-labelledby` is not.
- The native `disabled` attribute follows `disabled`.

### RTL support

The checkbox works in a right-to-left context without additional setup. The label positions `before` and `after` follow the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No focus or blur outputs | The checkbox emits only `change`. Listen to the native `focusin` / `focusout` events of the host instead. |
| No toggle method | There is no API to toggle the checkbox with an event; set `checked` instead, which does not emit `change`. |
| Generated ids | `labelId` and `aria-labelledby` are generated from the default `id` when the component is created. Setting `id` does not update them. |
| Validation message | The checkbox shows an invalid state but no validation message. |

## References

- [Checkbox documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/checkbox.html)
- [README](README.md)
- [Switch specification](../switch/specification.md)
