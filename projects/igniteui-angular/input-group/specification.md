# Input Group specification

- [Input Group specification](#input-group-specification)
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
    - [Theming](#theming)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-02 | Moved from the wiki (Input-Group-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igx-input-group` component wraps a native `input` or `textarea` marked with `igxInput` and adds a label, a prefix, a suffix and hints around it. It styles the field for its state (focused, filled, disabled, read-only, required, valid, invalid) and supports several visual types. It also renders a styled file input for `type="file"`. The same directives are used by other components, such as the combo, select and date pickers.

### Objectives

Provide a simple, common-case input field that can be customized with a label, a placeholder, hints, a prefix and a suffix, and that shows its validation state.

### Acceptance criteria

1. The input can be focused and typed in, and handles `focus` and `blur`.
2. The developer can add a label, a placeholder and hints at the start and the end.
3. The developer can add prefixes and suffixes, including interactive ones.
4. The input group shows its states: focused, filled, disabled, read-only, required, valid and invalid.
5. The developer can set the visual type per instance or globally with `IGX_INPUT_GROUP_TYPE`.
6. The developer can use a multi-line input (`textarea`) and a file input.
7. The input works with template-driven, reactive and Signal Forms.

## User stories

### End-user stories

1. As an end user, I want to type in a field, so that I can enter values in the application.
2. As an end user, I want a visual indicator (bottom line, box or border), so that I know where to type.
3. As an end user, I want the field to show its state, so that I know how to interact with it.
4. As an end user, I want a label, so that I know what to enter.
5. As an end user, I want hints, so that I get help, counters and validation messages.
6. As an end user, I want an asterisk on required fields, so that I do not miss them.
7. As an end user, I want a prefix and a suffix, so that I have more context, and I want to act on them (for example, clear the value).
8. As an end user, I want to enter several lines of text and resize the field.

### Developer stories

1. As a developer, I want to use different native input types (text, email, number, password, search, tel, url, date, time, file, and so on).
2. As a developer, I want to add a label, so that the user knows what to enter.
3. As a developer, I want to add a placeholder, with or without a label.
4. As a developer, I want to add hints aligned at the start and the end, containing text or icons.
5. As a developer, I want to choose a line, box, border or search style.
6. As a developer, I want to mark the input as required.
7. As a developer, I want to add a prefix and a suffix and make them interactive.
8. As a developer, I want the input group to show validation states from my form control.
9. As a developer, I want a multi-line input (`textarea`).
10. As a developer, I want to use native validation attributes such as `minlength`, `maxlength`, `pattern` and `readonly`.
11. As a developer, I want to set the type globally with `IGX_INPUT_GROUP_TYPE` and override it per instance.

## Functionality

### End-user experience

- The input group has the label, a bundle with the prefix area, the input and the suffix area, and a hint area below.
- With the `border` type the label is rendered in a notch of the outline; with the other types it is rendered above the bundle.
- Clicking anywhere in the input group (for example on a prefix) focuses the input, unless `suppressInputAutofocus` is `true`. While the input is focused, pressing on another part of the group does not move focus away from the input.
- Clicks in the hint area do not focus the input.
- A required input shows an asterisk in the label.
- The valid (success) state is shown while the input is focused and has validators; the invalid state is shown after the control is touched or dirty. A pending async validator shows the initial state.
- A `textarea` gets `rows="3"` when `rows` is not set.
- A file input shows an upload button, the selected file names (or a placeholder) and a clear icon when files are selected.

### Developer experience

```html
<igx-input-group type="border">
    <igx-prefix>+359</igx-prefix>
    <label igxLabel for="phone">Phone</label>
    <input igxInput id="phone" name="phone" type="tel" required [(ngModel)]="user.phone" />
    <igx-suffix><igx-icon>phone</igx-icon></igx-suffix>
    <igx-hint position="start">Ex.: +359 888 123 456</igx-hint>
</igx-input-group>
```

Set the type for all input groups, including those inside other components:

```typescript
providers: [{ provide: IGX_INPUT_GROUP_TYPE, useValue: 'line' }]
```

The `type` input overrides the token. The `line`, `box` and `border` types apply only with the Material theme; the other themes have one style each. The `search` type applies in all themes but not to a file input or a `textarea`.

The theme of the input group comes from `THEME_TOKEN`, or from the theme set on the page in CSS when the token is not preferred, and can be set with the `theme` input.

`igxReadOnlyInput` sets the read-only style when the input is read-only through another component, for example a picker in read-only mode:

```html
<igx-input-group>
    <input igxInput [igxReadOnlyInput]="isReadOnly" />
</igx-input-group>
```

### Localization

The resource strings are `IInputResourceStrings`, set with the `resourceStrings` input or the global resources:

| Key | Use |
|---|---|
| `igx_input_upload_button` | Text of the upload button of a file input. |
| `igx_input_file_placeholder` | Text shown when no file is selected. |

### Keyboard navigation

| Keys | Description |
|---|---|
| `Tab` | Moves focus to the input and to focusable prefixes and suffixes, in DOM order. |
| `Enter` | On the clear icon of a file input, clears the selected files. |

All other keys are handled by the native input.

## API

### Inputs

`IgxInputGroupComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `type` | `IgxInputGroupType` | `IGX_INPUT_GROUP_TYPE` value or `'box'` | The visual type: `'line' \| 'box' \| 'border' \| 'search'`. |
| `theme` | `IgxTheme` | The `THEME_TOKEN` theme | The theme of the input group: `'material' \| 'fluent' \| 'bootstrap' \| 'indigo'`. |
| `suppressInputAutofocus` | `boolean` | `false` | Prevents focusing the input on clicks on other parts of the group, so that the software keyboard does not open on mobile. |
| `resourceStrings` | `IInputResourceStrings` | Current global resources | The resource strings. |

`IgxInputDirective` (`[igxInput]`, exported as `igxInput`):

| Name | Type | Default | Description |
|---|---|---|---|
| `value` | `any` | `''` | The value of the native element. |
| `disabled` | `boolean` | `false` | Disables the input and the input group. Synced with the form control. |
| `required` | `boolean` | `false` | Marks the input as required. Also `true` when the form control has a required validator. |

`IgxHintDirective` (`[igxHint]`, `igx-hint`):

| Name | Type | Default | Description |
|---|---|---|---|
| `position` | `string` | `'start'` | The alignment of the hint: `'start' \| 'end'`. |

`IgxLabelDirective` (`[igxLabel]`):

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-label-{n}` | The `id` attribute of the label. |

`IgxReadOnlyInputDirective` (`[igxReadOnlyInput]`, exported as `igxReadOnlyInput`):

| Name | Type | Default | Description |
|---|---|---|---|
| `igxReadOnlyInput` | `boolean` | `false` | Sets the read-only state of the parent input group. |

### Outputs

None.

### Methods

| Signature | Description |
|---|---|
| `IgxInputDirective.focus(): void` | Focuses the native element. |

### Properties

`IgxInputGroupComponent`:

| Name | Type | Description |
|---|---|---|
| `element` | `ElementRef<HTMLElement>` | The host element. |
| `defaultClass` | `boolean` | Whether the `igx-input-group` class is applied. Defaults to `true`. |
| `hasHints` | `boolean` | Whether the input group has hints. Read-only. |
| `hasBorder` | `boolean` | Whether the type is `line` or `box` with the Material theme. Read-only. |
| `isTypeLine` | `boolean` | Whether the type is `line` with the Material theme. Read-only. |
| `isTypeBox` | `boolean` | Whether the type is `box` with the Material theme. Read-only. |
| `isTypeBorder` | `boolean` | Whether the type is `border` with the Material theme. Read-only. |
| `isTypeSearch` | `boolean` | Whether the type is `search`; not set for a file input or a `textarea`. Read-only. |
| `isTypeFluent` | `boolean` | Whether the theme is Fluent. Read-only. |
| `isTypeBootstrap` | `boolean` | Whether the theme is Bootstrap. Read-only. |
| `isTypeIndigo` | `boolean` | Whether the theme is Indigo. Read-only. |

`IgxInputDirective`:

| Name | Type | Description |
|---|---|---|
| `nativeElement` | `HTMLInputElement` | The native element. Read-only. |
| `inputGroup` | `IgxInputGroupBase` | The parent input group. |
| `isInput` | `boolean` | Whether the host is an `input` (adds `igx-input-group__input`). |
| `isTextArea` | `boolean` | Whether the host is a `textarea` (adds `igx-input-group__textarea`). |
| `focused` | `boolean` | Whether the input is focused. Read-only. |
| `valid` | `IgxInputState` | The validation state: `INITIAL`, `VALID` or `INVALID`. Can be set. |
| `isValid` | `boolean` | Whether the state is not `INVALID`. Read-only. |
| `hasPlaceholder` | `boolean` | Whether the native element has a `placeholder` attribute. Read-only. |
| `placeholder` | `string` | The placeholder text. Read-only. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxInput]` | `input` or `textarea` in the group | The editable element. Required. |
| `[igxLabel]` | Element in the group | The label. |
| `igx-prefix`, `[igxPrefix]` | Element in the group | Content at the start of the bundle. The `[igxStart]` selector also applies the directive, but the group does not project it. |
| `igx-suffix`, `[igxSuffix]` | Element in the group | Content at the end of the bundle. The `[igxEnd]` selector also applies the directive, but the group does not project it. |
| `igx-hint`, `[igxHint]` | Element in the group | Helper text below the bundle. |
| `[igxReadOnlyInput]` | The `igxInput` element | Sets the read-only style. |
| `IGX_INPUT_GROUP_TYPE` | DI token | The default type for all input groups. |

`IGX_INPUT_GROUP_DIRECTIVES` contains the component and the input, label, prefix, suffix and hint directives. `IgxInputGroupModule` is kept for backward compatibility.

### Theming

The input group is styled with `input-group-theme()` and the file input with `file-input-theme()`, both applied with the `tokens()` mixin. The theme controls the text, placeholder, prefix, suffix, helper text and line colors, the box and border backgrounds and border colors per state, the search shadows and the border radius of each type.

## Accessibility

### ARIA support

- The `igxInput` element has `aria-required` that reflects `required`.
- The `igxInput` element has `aria-invalid` that is `true` when the state is `INVALID` (set when a form control is bound).
- The upload button of a file input has `tabindex="-1"`; the clear icon has `tabindex="0"` and `title="clear files"`.
- The developer links the label and the input with `for` and `id`; the input group does not set `aria-labelledby`.

### RTL support

The prefix area is at the inline start and the suffix area at the inline end, so they swap sides in right-to-left documents.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| One input per group | The group uses the first `igxInput` element. |
| Types depend on the theme | `line`, `box` and `border` apply only with the Material theme. |
| Default type changed | Since 22.0.0 the default type is `box` (it was `line`). The `ng update` migration keeps `line` on existing instances. |
| File input clear text | The `title` of the clear icon ("clear files") is not localized. |

## References

- [Input Group documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/input-group)
- [Label and Input documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/label-input)
- [Material Design text fields](https://m3.material.io/components/text-fields/overview)
