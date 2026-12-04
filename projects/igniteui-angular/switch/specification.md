# Switch specification

- [Switch specification](#switch-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Switch-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-switch` lets the user turn a single setting on or off. It wraps a native `<input type="checkbox">` rendered as a track with a thumb, and adds a label that can be placed before or after the switch, a ripple effect and integration with Angular forms.

Most of its inputs, outputs and behavior come from the internal `CheckboxBaseDirective` (`directives/src/directives/checkbox/checkbox-base.directive.ts`), which it shares with `igx-checkbox`. They are documented here as members of the switch.

### Objectives

Provide an API for the common cases of making a binary choice for a single setting, in and out of forms.

### Acceptance criteria

1. The switch renders a track and a thumb that reflect the on and off states.
2. Clicking the switch or its label toggles the checked state.
3. The switch has a `name` and a `value`, like the native checkbox.
4. The switch can be disabled and required.
5. The switch has a label, projected as content, positioned before or after the control.
6. The switch can be used with the keyboard and the mouse.
7. The switch emits `change` when the user changes its checked state.
8. The switch works with template-driven, reactive and Signal Forms, and reflects an invalid state in `aria-invalid` and the `igx-switch--invalid` class.
9. The switch is accessible.

## User stories

### End-user stories

As an end user, I want to:

- see the state of a switch change when I interact with it;
- tell whether a switch is on, off or disabled;
- identify the setting through its label;
- toggle the switch by clicking it or its label, or with the keyboard.

### Developer stories

As a developer, I want to:

- display a binary choice for a setting;
- set the `name` of the switch, so that I can identify it among other controls;
- set the `value` of the switch, so that I can associate information with it;
- place content between the tags of the switch, so that it is used as its label;
- set the initial state: on or off;
- disable the switch, so that the user cannot change its state;
- use the switch in a form, bound with `ngModel`, `formControlName` or `[formField]`;
- position the label before or after the switch, so that it fits the design;
- listen to the `change` event, so that I can react to user changes;
- customize the appearance of the switch, so that it fits my application.

## Functionality

### End-user experience

The switch is a track with a round thumb. When the user turns the switch on, the thumb moves to the other end of the track and the track and thumb change color. The label is shown after the switch by default, or before it. Clicking anywhere on the component (the track or the label) toggles the state. A ripple is shown around the thumb on click unless it is disabled. Disabled switches have their own styles (the built-in themes do not style the invalid state), and the switch shows a focus style after keyboard interaction.

### Developer experience

```html
<igx-switch [(ngModel)]="user.subscribed">
    Subscribed
</igx-switch>

<form [formGroup]="form">
    <igx-switch formControlName="notifications" labelPosition="before" (change)="onChange($event)">
        Notifications
    </igx-switch>
</form>
```

- A user click toggles `checked`, focuses the native input and emits `change` with the new `checked` value and the switch `value`. Setting `checked` in code does not emit `change`.
- When the switch is `disabled`, or `readonly` is set in code, a click does not change its state and the native change is prevented.
- The native `change` event of the input does not bubble out of the component; use the `change` output instead.

### Forms and validation

- The switch is a `ControlValueAccessor` when an `NgControl` is on the same element (`ngModel`, `formControlName`, `formControl`, `[formField]`). The control value is the `checked` state. Writing a value does not emit `change`.
- The disabled state of the control reaches the switch (`setDisabledState`).
- When the control has validators, `required` reflects `Validators.required` and `Validators.requiredTrue` (or the Signal Forms `required` rule) after the view initializes.
- With a control, the invalid state follows the control's validity once the control is touched or dirty and the switch is not disabled. An untouched, pristine control (for example after `reset()`) is not shown as invalid.
- Without a control, a `required` switch becomes invalid when the user turns it off or it loses focus while off.
- An `invalid` value set explicitly is applied directly, except for a Signal Forms field that is untouched and pristine.
- Losing focus marks the control as touched.

### Localization

The switch has no resource strings. The label text is projected content.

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
| `checked` | `boolean` | `false` | Whether the switch is on. |
| `disabled` | `boolean` | `false` | Disables the switch. |
| `required` | `boolean` | `false` | Makes the switch required. Also `true` when the native input has a `required` attribute. |
| `invalid` | `boolean` | `false` | Shows the invalid state. Set automatically when the switch is in a form or required. |
| `labelPosition` | `LabelPosition \| string` | `'after'` | Places the label `'before'` or `'after'` the switch. |
| `disableRipple` | `boolean` | `false` | Disables the ripple effect. |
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
| `focused` | `boolean` | Whether the switch shows the focus style. Set on keyboard interaction and cleared on blur. |
| `readonly` | `boolean` | When `true`, user interaction does not change the state. Not an input of the switch; set it in code. |
| `nativeElement` | `HTMLInputElement` | The native input element. Read-only. |
| `nativeInput` | `ElementRef` | The native input element reference. |
| `nativeLabel` | `ElementRef` | The element that renders the track and thumb. |
| `placeholderLabel` | `ElementRef` | The element that holds the projected label. |
| `cssClass` | `string` | The `igx-switch` class of the host. |
| `ngControl` | `NgControl \| null` | The form control directive on the element, if any. |

### Types

| Name | Description |
|---|---|
| `IChangeCheckboxEventArgs` | Extends `IBaseEventArgs` with `checked: boolean` and `value?: any`. `owner` is the switch. Exported from `igniteui-angular/checkbox` and `igniteui-angular/directives`. |
| `LabelPosition` | Constant and type with the values `BEFORE` (`'before'`) and `AFTER` (`'after'`). Exported from `igniteui-angular/checkbox` and `igniteui-angular/directives`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-switch` | Component | The switch. Its content is the label. |
| `IgxSwitchModule` | NgModule | Kept for backward compatibility. |

### Theming

Use the `switch-theme()` Sass function with the `tokens()` mixin to style the switch: the thumb and track colors in the on, off, hover and disabled states, the border colors, the label colors, the thumb shadows, the border radii and the focus colors. The host has the `igx-switch` class and the `igx-switch--checked`, `igx-switch--disabled`, `igx-switch--invalid` and `igx-switch--focused` modifiers. The themes have no styles for `igx-switch--invalid`.

## Accessibility

### ARIA support

The native `<input type="checkbox">` carries the semantics:

- `aria-checked` follows `checked`.
- `aria-required` and the native `required` attribute follow `required`.
- `aria-invalid` follows `invalid`.
- `aria-labelledby` points to the label element (`labelId`) by default. When `aria-label` is set, `aria-label` is rendered and `aria-labelledby` is not.
- The native `disabled` attribute follows `disabled`.

### RTL support

The switch works in a right-to-left context without additional setup. The label positions `before` and `after` follow the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Checkbox role | The native input has the `checkbox` role; the switch does not render `role="switch"`. |
| No indeterminate state | The switch has no indeterminate state. |
| `checked` attribute | `checked` has no boolean attribute transform on the switch; bind it (`[checked]="true"`) instead of using the bare `checked` attribute. |
| Generated ids | The ids are generated with the `igx-checkbox-` prefix. `labelId` and `aria-labelledby` are generated from the default `id` when the component is created; setting `id` does not update them. |
| No focus or blur outputs | The switch emits only `change`. Listen to the native `focusin` / `focusout` events of the host instead. |
| No toggle method | There is no API to toggle the switch with an event; set `checked` instead, which does not emit `change`. |
| Validation message | The switch sets `aria-invalid` and the `igx-switch--invalid` class, but shows no invalid style and no validation message. |

## References

- [Switch documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/switch)
- [README](README.md)
- [Checkbox specification](../checkbox/specification.md)
