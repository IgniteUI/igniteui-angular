# Date time editor specification

- [Date time editor specification](#date-time-editor-specification)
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
    - [Input format](#input-format)
    - [Display format](#display-format)
    - [Value and validation](#value-and-validation)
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
| 1 | 2026-12-03 | Moved from the wiki (DateTime-Editor-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igxDateTimeEditor` directive lets the end user enter and edit a date, a time, or both in a text `<input>`. It extends `igxMask`: while the input is focused, it shows a mask built from the input format; when the input is not focused, it shows the value in the display format. It supports min and max values, spinning date and time parts with the keyboard and the mouse wheel, and works with `ngModel` and reactive forms as a value accessor and a validator. The date picker, the time picker and the date range picker use it for their inputs.

### Objectives

- Bind the value with `ngModel` or reactive forms, and validate it.
- Navigate between the date and time parts with the keyboard, increment and decrement them, and set the current date and time.
- Support separate, locale-aware input and display formats.
- Support min and max values.

### Acceptance criteria

1. The input shows the input format mask while focused and the display format otherwise.
2. The input format and the display format can be set; when not set, they come from the locale and `defaultFormatType`.
3. Partially entered dates are completed on blur, and invalid dates are rejected.
4. `minValue` and `maxValue` control the validity of the form control and do not block the input.
5. `ArrowUp` and `ArrowDown`, the mouse wheel and the `increment` and `decrement` methods spin the date and time parts, with or without looping.
6. `valueChange` is emitted when the value changes, and `validationFailed` when the value is invalid or out of range.
7. The edits, spins and `Ctrl` + `;` can be undone and redone.

## User stories

### End-user stories

- As an end user, I want to see the date and time in a defined format.
- As an end user, I want to edit the date and time in the input.
- As an end user, I want to paste or drop dates into the input.
- As an end user, I want the parts I need to fill to be shown with prompt characters while I edit.
- As an end user, I want to see a placeholder that shows what to type when the input is empty.
- As an end user, I want partial dates to be completed and invalid dates to be rejected.
- As an end user, I want to increment and decrement the part at the caret with the arrow keys or the mouse wheel.
- As an end user, I want to undo and redo my edits.

### Developer stories

- As a developer, I want to set the input format and a different display format.
- As a developer, I want the input format to be used as the placeholder when no placeholder is set.
- As a developer, I want to set the prompt character.
- As a developer, I want to use predefined formats, such as `shortDate` or `longDate`, resolved by the locale.
- As a developer, I want the editor to be editable, read-only or disabled.
- As a developer, I want to bind the value with `ngModel` or a reactive form, as a `Date` or an ISO 8601 string.
- As a developer, I want to know when the value changes and when it is invalid or out of range.
- As a developer, I want to choose whether spinning a part loops over, and set the spin step for each part.
- As a developer, I want min and max values that control the validity of the form control.
- As a developer, I want to use the editor on an input inside `igx-input-group`.

## Functionality

### End-user experience

When the input is not focused, it shows the value in the display format, or the placeholder when there is no value. When it gets focus, it shows the value in the input format with the prompt character (`_` by default) in the empty positions, and all text is selected. Typing fills the positions of the mask. On blur, an incomplete input is completed, and the value is shown in the display format again.

### Developer experience

Import `IgxDateTimeEditorDirective` (or `IgxDateTimeEditorModule`) from `igniteui-angular/directives`. Use the directive on an `<input type="text">`, preferably inside an `igx-input-group`.

```html
<igx-input-group>
    <input type="text" igxInput [igxDateTimeEditor]="'dd/MM/yyyy'" [displayFormat]="'shortDate'"
        [minValue]="minDate" [maxValue]="maxDate" [(ngModel)]="date" />
</igx-input-group>

<igx-input-group>
    <input type="text" igxInput #timeEditor="igxDateTimeEditor" [igxDateTimeEditor]="'HH:mm'"
        [spinDelta]="{ minutes: 15 }" [spinLoop]="false" [(ngModel)]="date" />
    <igx-suffix>
        <igx-icon (click)="timeEditor.increment(datePart.Minutes)">keyboard_arrow_up</igx-icon>
        <igx-icon (click)="timeEditor.decrement(datePart.Minutes)">keyboard_arrow_down</igx-icon>
    </igx-suffix>
</igx-input-group>
```

- When the input has no `placeholder`, or its placeholder is the previous input format, the directive sets it to the input format.
- When the input is `readonly`, keyboard handling is skipped and the mask is not shown on focus.
- The mouse wheel spins the part at the caret while the input is focused (one step for each 50 pixels of vertical scrolling), and the page does not scroll.
- Spinning with no value sets the value to the current date and time.
- When the input is not focused, `increment()` and `decrement()` without a part spin the date, or the hours when the format has no date part.
- Changes to `locale` and `defaultFormatType` at runtime update the default formats and the mask.
- The editor works when the input is inside a shadow root.
- The decimal digits of the numbering systems that `igxMask` converts, such as Arabic-Indic, Devanagari, Thai and full-width, are converted to the digits 0-9. Other Unicode numbers, such as superscript two (U+00B2), are rejected, because the date parts are read as numbers.
- Undo and redo work as in `igxMask` (see the [mask specification](../mask/specification.md#undo-and-redo)). Each spin of a part (arrow key, mouse wheel, `increment()` or `decrement()` while focused) and `Ctrl` + `;` is a step of its own. A step keeps the whole date, so undo also restores the parts that the input format does not show. A restored step updates the value and emits `valueChanged`, `valueChange` and `validationFailed` as typing does.
- The undo history is dropped when a different date is set from outside (`value`, `writeValue`, or a date selected in the calendar of a picker), when the date changes by a spin while the input is not focused, and when `inputFormat` or `promptChar` changes. It is kept while the input loses and regains the focus.

### Input format

The input format is set with `[igxDateTimeEditor]`. It can contain only numeric date and time parts and literals:

| Format | Description |
|---|---|
| `d`, `dd` | Day. Edited with two digits. |
| `M`, `MM` | Month. Edited with two digits. |
| `yy` | Two-digit year. |
| `y`, `yyy`, `yyyy` | Year. Edited with four digits. |
| `h`, `hh` | Hours in 12-hour format. Edited with two digits. |
| `H`, `HH` | Hours in 24-hour format. Edited with two digits. |
| `m`, `mm` | Minutes. Edited with two digits. |
| `s`, `ss` | Seconds. Edited with two digits. |
| `S`, `SS`, `SSS` | Fractional seconds. Edited with three digits. |
| `tt`, `a`, `aa`, `aaa`, `aaaa` | AM/PM. |
| `aaaaa` | a/p. |

When the input format is not set, it is the `displayFormat` when that has only numeric parts (`short`, `shortDate`, `shortTime` and `mediumTime` are resolved to their numeric locale format). Otherwise it is the locale's numeric format for `defaultFormatType`: date (`date`), hours and minutes (`time`), or both with seconds (`dateTime`), with leading zeros.

### Display format

`displayFormat` accepts the predefined `DatePipe` formats, such as `shortDate` and `longDate`, and custom formats with the characters that `DatePipe` supports, such as `EE/MM/yyyy`. It defaults to the input format when that is set, and to the locale's default format for `defaultFormatType` otherwise. When `displayValuePipe` is set, the value is shown through the pipe instead.

### Value and validation

- `value` accepts a `Date` or an ISO 8601 string. `valueChange` emits a `Date`, or `null` when the value is cleared.
- While typing, the value is updated when the input is complete. An incomplete input sets the value to `null`.
- When a complete input is not a valid date, `validationFailed` is emitted with `newValue` set to `null`. When the handler sets `newValue` to a valid date, that date is used; otherwise the value is `null`.
- On blur, an incomplete input is completed: an empty day or month becomes `1`, and empty time parts become `0`. An empty year becomes 2000. Years 0-49 become 2000-2049 and years 50-99 become 1950-1999. An invalid date, for example `33/33/33`, clears the input.
- `valueChange` is emitted when the value changes and the input is complete or empty.
- `minValue` and `maxValue` accept a `Date` or a string in the input format. They do not block the input. When the value is outside the range, the validator returns `{ minValue: true }` or `{ maxValue: true }`, and a value set by user input or the methods emits `validationFailed`. For the `validationFailed` check, a string `minValue` or `maxValue` is parsed as an ISO 8601 string, not in the input format. Only the date parts are compared when the format has no time parts, and only the time parts when it has no date parts.
- The validator returns `{ value: true }` for an invalid `Date`, and `null` when there is no value.
- `spinLoop` set to `true` loops a part within its range (for example, minutes from 59 to 00) without changing the other parts. Set to `false`, the part stops at its limit. The year does not loop. When the day is greater than the days of the new month or year, it is set to the last day.

### Localization

The editor has no resource strings. `locale` (Angular's `LOCALE_ID` by default) sets the default input and display formats, the order of the parts and whether AM/PM is used, and the formatting of the display value. Formatting uses the library's i18n formatter: a locale registered with `registerLocaleData` is used by Angular's formatting; otherwise `Intl` is used. IME composition is supported: the composed text is parsed when the composition ends.

### Keyboard navigation

| Keys | Description |
|---|---|
| `ArrowLeft`, `ArrowRight`, `Home`, `End` | Move the caret (native behavior). |
| `Ctrl` + `ArrowLeft` | Moves the caret to the start of the current part, or of the previous one. |
| `Ctrl` + `ArrowRight` | Moves the caret to the end of the current part, or of the next one. |
| `ArrowUp` | Increments the part at the caret. |
| `ArrowDown` | Decrements the part at the caret. |
| `Ctrl` + `;` | Sets the current date and time as the value. |
| `Ctrl` + `Z`, `Meta` + `Z` | Undoes the last step (from `igxMask`). |
| `Ctrl` + `Y`, `Ctrl` + `Shift` + `Z`, `Meta` + `Shift` + `Z` | Redoes the last undone step (from `igxMask`). |

Key combinations with `Alt` are not handled by the editor, so the pickers can use `Alt` + `ArrowDown` and `Alt` + `ArrowUp`. A `readonly` input handles none of these keys.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxDateTimeEditor` (`inputFormat`) | `string` | Locale-based | The input format and mask. |
| `displayFormat` | `string` | The input format, or locale-based | The format of the value when the input is not focused. |
| `value` | `Date \| string \| null` | `undefined` | The value, as a `Date` or an ISO 8601 string. |
| `minValue` | `string \| Date` | `undefined` | The minimum valid value. A string must be in the input format. |
| `maxValue` | `string \| Date` | `undefined` | The maximum valid value. A string must be in the input format. |
| `spinLoop` | `boolean` | `true` | Loops the spun part within its range. |
| `spinDelta` | `DatePartDeltas` | `undefined` | The spin step for each part. Each defaults to `1`. |
| `locale` | `string` | `LOCALE_ID` | The locale of the default formats and of the display value. |
| `defaultFormatType` | `'date' \| 'time' \| 'dateTime'` | `'date'` | The parts of the default input format. |
| `promptChar` | `string` | `'_'` | Inherited from `igxMask`, with the same rules. The character of the empty positions. A character that is special in a regular expression, such as `.`, `[` or `*`, is read as that character. |
| `includeLiterals`, `displayValuePipe`, `focusedValuePipe` | | | Inherited from `igxMask`. `displayValuePipe` replaces the display format when set. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `valueChange` | `EventEmitter<Date>` | Emitted when the value changes, by user input or by the methods. |
| `validationFailed` | `EventEmitter<IgxDateTimeEditorEventArgs>` | Emitted when the value is outside `minValue` and `maxValue`, or when a complete input is not a valid date. |
| `valueChanged` | `EventEmitter<IMaskEventArgs>` | Inherited from `igxMask`. Emitted on user input with the raw and the formatted text. |

### Methods

| Signature | Description |
|---|---|
| `clear(): void` | Sets the value to `null`, emits `valueChange` and selects the input text. |
| `increment(datePart?: DatePart, delta?: number): void` | Increments `datePart`, or the part at the caret, by `delta`, or by `spinDelta`. |
| `decrement(datePart?: DatePart, delta?: number): void` | Decrements `datePart`, or the part at the caret, by `delta`, or by `spinDelta`. |

### Properties

None besides the inputs. `inputFormat` and `displayFormat` return the resolved formats when they are not set.

### Types

| Name | Description |
|---|---|
| `IgxDateTimeEditorEventArgs` | `oldValue?: Date` (read-only), `newValue?: Date` (can be changed in a `validationFailed` handler), `userInput: string` (read-only, the text in the input). |
| `DatePart` | From `igniteui-angular/core`. `Date`, `Month`, `Year`, `Hours`, `Minutes`, `Seconds`, `FractionalSeconds`, `AmPm`, `Literal`. |
| `DatePartDeltas` | From `igniteui-angular/core`. Optional `date`, `month`, `year`, `hours`, `minutes`, `seconds`, `fractionalSeconds` numbers. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxDateTimeEditor]` | None | `IgxDateTimeEditorDirective`. Exported as `igxDateTimeEditor`. Provides `NG_VALUE_ACCESSOR` and `NG_VALIDATORS`. |
| `IgxDateTimeEditorModule` | None | `NgModule` that exports the directive, kept for backwards compatibility. |

### Theming

None. The directive has no styles; it is styled by the input it is applied to, for example `igxInput` in an `igx-input-group` (`input-group-theme()`).

## Accessibility

### ARIA support

The directive sets no ARIA attributes. It sets the `placeholder` of the input to the input format when the input has no placeholder of its own. The input group provides the label and the invalid state.

### RTL support

The editor has no direction-dependent behavior. The order of the parts follows the input format, which follows the locale when it is not set.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Only `<input type="text">` is supported. | `type="date"` and the other date and time types do not allow the caret positioning and selection that the mask needs. |
| The input format can contain only numeric parts and AM/PM. | Non-numeric display formats, such as `longDate`, are not used as the input format. |
| The century of two-digit years is fixed. | Years 0-49 become 2000-2049 and 50-99 become 1950-1999. There is no century threshold setting. |
| Invalid dates are not corrected. | An invalid complete input emits `validationFailed` and sets the value to `null`, unless the handler sets `newValue`. |
| Min and max do not block the input. | They only make the form control invalid and emit `validationFailed`. |
| Disabled state. | The editor follows the `disabled` attribute of the input; it has no disabled logic of its own. |
| The undo history is the editor's own. | It holds up to 100 steps and is dropped when a different date is set from outside or the input format changes. |

## References

- [Date time editor README](README.md)
- [Date time editor documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/date-time-editor)
- [Mask directive specification](../mask/specification.md)
- [Date picker specification](../../../../date-picker/specification.md)
- [Issue #6271: separate the date and time editing from the pickers](https://github.com/IgniteUI/igniteui-angular/issues/6271)
