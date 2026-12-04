# Time Picker specification

- [Time Picker specification](#time-picker-specification)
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
    - [Validation](#validation)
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
| 1 | 2026-12-02 | Moved from the wiki (Time-Picker-Specification) and updated to the current implementation (22.4.0) |

## Overview

The time picker (`igx-time-picker`) lets the user type a time or select it from a drop-down or a dialog with lists of hours, minutes, seconds and AM/PM. The input and display formats can be customized and follow the locale.

- In `dropdown` mode (the default), the input is editable (a masked date-time editor) and the lists open in a drop-down under the input.
- In `dialog` mode, the input is read-only, and clicking it opens the lists in a modal dialog with a header that shows the selected time.

```html
<igx-time-picker [(ngModel)]="time">
    <label igxLabel>Select time</label>
</igx-time-picker>
```

### Objectives

- Select a time from the drop-down or the dialog.
- Type, paste, and drag and drop a time into the input (dropdown mode).
- Support a minimum and maximum value, and validation with forms.
- Bind the value with `ngModel`, reactive forms and two-way binding.
- Customize the input and display formats, and follow the locale.
- Navigate and change the time parts with the keyboard, the mouse wheel and touch.
- Set the orientation of the dialog header.
- Customize the position of the drop-down and the action buttons.
- Support assistive technologies.

### Acceptance criteria

1. In dropdown mode the user can type a time in the input and select it from the drop-down; in dialog mode the input is read-only and the time is selected from the dialog.
2. The lists show the time parts of the applied format, in steps of `itemsDelta`, within `minValue` and `maxValue`.
3. `OK`, `Enter` and an outside click accept the selected time; `Cancel` and `Escape` discard it.
4. A value outside `minValue` and `maxValue` makes a bound form control invalid.
5. The value can be a `Date` or an ISO time string, and keeps its type when changed.
6. The format follows the locale when `inputFormat` and `displayFormat` are not set.
7. Opening and closing can be canceled through `opening` and `closing`.

## User stories

### End-user stories

As an end user, I want to:

- see the selected time highlighted;
- see clearly which time part has the focus;
- select a time from a drop-down or a dialog;
- change the time parts with the arrow keys or the mouse wheel, in the input and in the drop-down or dialog;
- edit the time parts in the input (dropdown mode);
- discard my changes with the Cancel button or `Escape`;
- confirm the selected time with the OK button, `Enter` or a click outside the picker;
- see only the times allowed by a range, when one is set;
- know when the time I entered is not valid;
- clear the selected time;
- see the time in the format of my locale, for example 12-hour with AM/PM or 24-hour.

### Developer stories

As a developer, I want to:

- show the picker in a drop-down or a dialog;
- set the input and display formats, or have them follow the locale;
- use 12-hour (with AM/PM) and 24-hour formats;
- set whether spinning the time parts wraps around;
- set the step of the hour, minute and second items;
- limit the time to a range, and handle values outside it;
- bind the value with `ngModel` and reactive forms;
- cancel the opening and closing of the drop-down or dialog;
- format the displayed value with a custom function;
- set the label, prefixes, suffixes and hint of the input;
- use a default template that needs no configuration;
- customize the action buttons;
- set the orientation of the dialog header;
- customize the position and the animation of the drop-down.

## Functionality

### End-user experience

- The clock icon (prefix) toggles the drop-down or dialog. Its `title` is "Choose Time" when there is no value and "Change Time" when there is one.
- A clear icon (suffix) is shown when there is a value. Clearing a `Date` value resets its time to `00:00:00`, so the icon is hidden for a `Date` at midnight. Clearing a string value sets it to `null`.
- In dropdown mode the input is editable: the user types the time parts in a mask, and the arrow keys and the mouse wheel spin the part at the caret. In dialog mode the input is read-only and clicking it opens the dialog.
- The drop-down or dialog has a list for each time part in the applied format (hours, minutes, seconds, AM/PM). The selected item of each list is highlighted, and the list with the focus is marked active. Hovering a list focuses it.
- The lists show the items between `minValue` (rounded up to the next item) and `maxValue` (rounded down to the last item), or the whole day, in steps of `itemsDelta` starting from zero. For example, a minutes delta of `20` shows `00`, `20` and `40`.
- On opening, the selected item is the time of the value. When there is no value, the minimum time is selected. A value outside the range selects the nearest end of the range, and a value that does not match `itemsDelta` is rounded up to the next item.
- The input follows the items selected in the lists.
- The dialog has a header with the selected time, unless `hideHeader` is set. `headerOrientation` places it above (`horizontal`) or beside (`vertical`) the lists.
- `OK`, `Enter` and a click outside accept the selected time and close. `Cancel` and `Escape` restore the value from before the opening and close. After closing, the focus returns to the input, except after an outside click in dropdown mode.

Design hand-off from the original specification:

- [Filled input, dropdown and dialog mode](https://i.ibb.co/LhMLLvm/Filled-Input-Dropdown-Dialog-Mode.png)
- [Focused input in editable dropdown mode](https://i.ibb.co/Qbgsk8G/Focused-Input-in-Editable-Dropdown-Mode.png)
- [Dropdown mode, 12-hour](https://i.ibb.co/QK3BgyQ/dropdown.png)
- [Dialog mode, 12-hour, horizontal header](https://i.ibb.co/S6ptwwf/tp-horiz.png)
- [Dialog mode, 12-hour, vertical header](https://i.ibb.co/2K90Yp6/tp-vert.png)

### Developer experience

Import `IGX_TIME_PICKER_DIRECTIVES` (standalone) or `IgxTimePickerModule`. By default the picker is in dropdown mode with an editable input. Project a label, prefixes, suffixes and a hint into the input group:

```html
<igx-time-picker #picker [(value)]="time" inputFormat="HH:mm" [itemsDelta]="{ hours: 1, minutes: 15 }"
    minValue="08:00" maxValue="18:00">
    <label igxLabel>Meeting time</label>
    <igx-icon igxSuffix (click)="picker.increment(DatePart.Minutes, 15)">expand_less</igx-icon>
    <igx-hint>Office hours only</igx-hint>
</igx-time-picker>
```

- Several `igxPrefix` and `igxSuffix` elements stack one after the other and keep the default icons.
- An `igx-picker-toggle` replaces the default clock icon and toggles the picker on click; an `igx-picker-clear` replaces the default clear icon and clears the value on click.

```html
<igx-time-picker>
    <igx-picker-toggle igxPrefix><igx-icon>access_time</igx-icon></igx-picker-toggle>
</igx-time-picker>
```

- An `igxPickerActions` template replaces the default Cancel and OK buttons:

```html
<igx-time-picker #picker>
    <ng-template igxPickerActions>
        <button igxButton="flat" (click)="picker.select(now)">Now</button>
    </ng-template>
</igx-time-picker>
```

- The value can be a `Date` or an ISO time string, for example `'14:30:00'`. A `Date` value keeps its date part when the time changes; a string value is updated as an `HH:mm:ss.SSS` string. When there is no value, a selected time is set as a `Date`.
- `inputFormat` sets the editor mask. When it is not set, it is inferred from `displayFormat` if that has only numeric parts, otherwise it is the default time format of the locale. `displayFormat` is applied while the input is not focused and accepts Angular `DatePipe` formats; `formatter` replaces it with a custom function.
- `itemsDelta` sets both the step of the list items and the spin step of the editor.
- `overlaySettings` and `outlet` change how and where the drop-down or dialog is shown. The defaults are a non-modal drop-down positioned with `AutoPositionStrategy` and a modal dialog; both close on an outside click.

### Validation

The time picker is a `ControlValueAccessor` and a `Validator`, so it works with `ngModel`, `formControlName` and Signal Forms. A value outside `minValue` and `maxValue` adds `minValue` or `maxValue` errors to the control, and an invalid `Date` adds a `value` error. The input group shows the invalid state once the control is touched or dirty, and the required state of the control. `validationFailed` is emitted when the user types or spins a time that is not valid or outside the range.

### Localization

- Resource strings (`ITimePickerResourceStrings`): `igx_time_picker_ok` ("OK"), `igx_time_picker_cancel` ("Cancel"), `igx_time_picker_change_time` ("Change Time") and `igx_time_picker_choose_time` ("Choose Time"). Set them per instance with `resourceStrings`, or globally. `okButtonLabel` and `cancelButtonLabel` override the button texts.
- `locale` sets the locale of the formats and the resource strings. When it is not set, the picker uses the global `LOCALE_ID` (if it is not the default) or the global locale set with `setCurrentI18n`, and updates when the global locale changes. The default formats follow the locale; for example, the AM/PM part is not shown for locales that do not use it.

### Keyboard navigation

On the input:

| Keys | Description |
|---|---|
| `Space` | Opens the drop-down or dialog and focuses the first list. |
| `Alt` + `Arrow Down` | Dropdown mode: opens the drop-down and focuses the first list. |
| `Alt` + `Arrow Up` | Dropdown mode: closes the drop-down. |
| `Escape` | Restores the value and closes the drop-down or dialog. |
| Other keys | Dropdown mode: edit and spin the time parts as in the `igxDateTimeEditor` directive. |

In the drop-down or dialog lists:

| Keys | Description |
|---|---|
| `Arrow Down` / `Arrow Up` | Selects the next / previous item of the focused list. Wraps around when `spinLoop` is `true`. Repeats while held. |
| `Arrow Right` / `Arrow Left` | Focuses the next / previous list. |
| `Enter` | Accepts the selected time and closes. |
| `Escape` | Discards the selection, restores the value and closes. |
| `Tab` / `Shift` + `Tab` | Moves the focus between the lists and the action buttons. |

The mouse wheel and a vertical touch pan over a list select the next or previous item.

## API

### Inputs

`IgxTimePickerComponent` (`igx-time-picker`)

| Name | Type | Default | Description |
|---|---|---|---|
| `value` | `Date \| string` | `undefined` | The value. A string must be an ISO time. Supports two-way binding with `valueChange`. |
| `mode` | `PickerInteractionMode` (`'dropdown' \| 'dialog'`) | `'dropdown'` | Whether the lists open in a drop-down with an editable input or in a dialog with a read-only input. |
| `inputFormat` | `string` | Inferred from `displayFormat`, or the locale time format | The editor mask and placeholder format. |
| `displayFormat` | `string` | `inputFormat` | The format of the value while the input is not focused. Accepts `DatePipe` formats. |
| `formatter` | `(val: Date) => string` | `undefined` | A custom function that formats the displayed value. |
| `minValue` | `Date \| string` | `undefined` | The minimum time. A string must be in ISO format. |
| `maxValue` | `Date \| string` | `undefined` | The maximum time. A string must be in ISO format. |
| `itemsDelta` | `Pick<DatePartDeltas, 'hours' \| 'minutes' \| 'seconds' \| 'fractionalSeconds'>` | `{ hours: 1, minutes: 1, seconds: 1, fractionalSeconds: 1 }` | The step of the list items and of spinning in the editor. Partial values are merged with the current ones. |
| `spinLoop` | `boolean` | `true` | Whether spinning wraps around at the ends of the lists and the editor parts. |
| `headerOrientation` | `PickerHeaderOrientation` (`'horizontal' \| 'vertical'`) | `'horizontal'` | The orientation of the dialog header. Dialog mode only. |
| `hideHeader` | `boolean` | `false` | Hides the dialog header. |
| `okButtonLabel` | `string` | The `igx_time_picker_ok` resource string | The text of the OK button. An empty string hides it. |
| `cancelButtonLabel` | `string` | The `igx_time_picker_cancel` resource string | The text of the Cancel button. An empty string hides it. |
| `resourceStrings` | `ITimePickerResourceStrings` | The current resource strings | Resource strings for this instance. |
| `locale` | `string` | The application locale | The locale of the formats and the resource strings. |
| `placeholder` | `string` | `''` | The placeholder of the input. |
| `disabled` | `boolean` | `false` | Disables the picker. |
| `overlaySettings` | `OverlaySettings` | `undefined` | Overrides the default overlay settings of the drop-down or dialog. |
| `outlet` | `IgxOverlayOutletDirective \| ElementRef` | `undefined` | **Deprecated** since 21.2.0; overlays use the HTML Popover API, so define the picker in the intended DOM position instead. The container in which the drop-down or dialog is rendered. |
| `type` | `IgxInputGroupType` | The injected `IGX_INPUT_GROUP_TYPE`, otherwise `'box'` | The input group type. |
| `id` | `string` | `'igx-time-picker-<n>'` | The `id` of the host element. |
| `tabIndex` | `number \| string` | `undefined` | Inherited from the picker base. Not applied by the time picker. |
| `weekStart` | `WEEKDAYS \| number` | The first day of the week of the locale | Inherited from the picker base. Not used by the time picker. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `valueChange` | `EventEmitter<Date \| string>` | Emitted when the value changes. |
| `validationFailed` | `EventEmitter<IgxTimePickerValidationFailedEventArgs>` | Emitted when the user types or spins a time that is not valid or outside the range. Arguments: `owner`, `previousValue`, `currentValue`. |
| `opening` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted before the drop-down or dialog opens. Cancelable. |
| `opened` | `EventEmitter<IBaseEventArgs>` | Emitted after the drop-down or dialog opens. |
| `closing` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted before the drop-down or dialog closes. Cancelable. |
| `closed` | `EventEmitter<IBaseEventArgs>` | Emitted after the drop-down or dialog closes. |
| `selected` | `EventEmitter<Date>` | Declared as emitted after a selection; the time picker does not emit it. |

### Methods

| Signature | Description |
|---|---|
| `open(settings?: OverlaySettings): void` | Opens the drop-down or dialog. Does nothing when the picker is disabled or already open. |
| `close(): void` | Closes the drop-down or dialog. |
| `toggle(settings?: OverlaySettings): void` | Opens or closes the drop-down or dialog. |
| `clear(): void` | Resets the time of a `Date` value to `00:00:00`, or sets a string value to `null`. Closes the drop-down or dialog. Does nothing when the picker is disabled. |
| `select(date: Date \| string): void` | Sets the value. |
| `increment(datePart?: DatePart, delta?: number): void` | Increments a time part (by default the part at the caret while the input is focused, otherwise hours) by `delta` or by `itemsDelta`. |
| `decrement(datePart?: DatePart, delta?: number): void` | Decrements a time part (by default the part at the caret while the input is focused, otherwise hours) by `delta` or by `itemsDelta`. |

### Properties

| Name | Type | Description |
|---|---|---|
| `collapsed` | `boolean` | Whether the drop-down or dialog is closed (read-only). |
| `element` | `ElementRef` | The host element. |

Exported types: `IgxTimePickerValidationFailedEventArgs`, `IgxItemListDirective`, `IgxTimeItemDirective`, `IGX_TIME_PICKER_DIRECTIVES`, `IgxTimePickerModule`.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxLabel]` | None | The label of the input. |
| `igx-prefix`, `[igxPrefix]` | None | Content before the input. |
| `igx-suffix`, `[igxSuffix]` | None | Content after the input. |
| `igx-hint`, `[igxHint]` | None | A hint under the input. |
| `igx-picker-toggle` | None | Replaces the default clock icon; toggles the picker on click. |
| `igx-picker-clear` | None | Replaces the default clear icon; clears the value on click. |
| `ng-template[igxPickerActions]` | None | Replaces the default Cancel and OK buttons. |

### Theming

The drop-down and dialog are styled with the `time-picker-theme()` Sass function (header, lists, selected and active items, and the action area). The input is styled by the input group theme.

## Accessibility

### ARIA support

- The input has `role="combobox"`, `aria-haspopup="dialog"`, `aria-expanded` (whether the drop-down or dialog is open) and `aria-labelledby` (the `id` of the projected `igxLabel`).
- The default clock icon has a `title`: the `igx_time_picker_choose_time` string without a value, the `igx_time_picker_change_time` string with one.
- The drop-down or dialog container has `role="dialog"`. Each list has `tabindex="0"`.
- Each item has an `aria-label` with the type of its list: `hour`, `minutes`, `seconds` or `ampm`. The selected item of a list also has `role="spinbutton"`, `aria-valuenow`, `aria-valuemin` and `aria-valuemax`.

### RTL support

In a `[dir="rtl"]` context, the lists are reordered with CSS `order`: seconds, minutes, hours, AM/PM. The time in the dialog header is laid out in reverse and aligned to the end.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The time is the only part of the value that the picker changes. | A `Date` value keeps its date part. `minValue` and `maxValue` compare only the time. |
| The list items start from zero in steps of `itemsDelta`. | Values that do not match the steps are rounded up to the next item when selected in the lists. |
| The item `aria-label` values are not localized. | They are the fixed strings `hour`, `minutes`, `seconds` and `ampm`. |
| `selected` is not emitted. | Use `valueChange`. |

## References

- [Time Picker documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/time-picker)
- [Date Time Editor documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/date-time-editor)
- [Angular DatePipe](https://angular.dev/api/common/DatePipe)
- [README](README.md)
