# Date picker specification

- [Date picker specification](#date-picker-specification)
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
    - [Calendar container and picker base](#calendar-container-and-picker-base)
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
| 1 | 2026-12-02 | Moved from the wiki (Date-Picker-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-date-picker` (`IgxDatePickerComponent`) is an Angular date picker that combines an input with an `igx-calendar` in a popup. The user types a date in the input or selects one from the calendar. The input and display formats are customizable.

The picker has two modes:

- `dropdown` (default): the input is editable (through `igxDateTimeEditor`) and the calendar opens in a drop-down below the input.
- `dialog`: the input is read-only and clicking it opens the calendar in a modal dialog.

```html
<igx-date-picker [(ngModel)]="date">
    <label igxLabel>Date</label>
</igx-date-picker>
```

The entry point also contains `PickerBaseDirective`, the base class of `igx-date-picker` and `igx-date-range-picker`, and `IgxCalendarContainerComponent`, the popup that hosts the calendar of both pickers.

### Objectives

- Select a date from the calendar or type it in the input.
- Dropdown and dialog modes.
- Typing, pasting, dragging and dropping a date string into the editor (dropdown mode).
- Model binding and validation, including min and max values and disabled dates.
- Customizable input and display formats.
- Localization.
- Keyboard shortcuts to open and close the calendar, and the keyboard navigation of the editor and the calendar.
- Calendar options: header orientation and visibility (dialog mode), week start, outside days, number and orientation of months, week numbers, special and disabled dates, and day template.
- Customizable positioning and animation of the popup.
- Customizable action buttons.
- ARIA support.

### Acceptance criteria

1. The value can be set by typing (dropdown mode), by selecting a date in the calendar, through `value`, `select()` and `selectToday()`, and through `ngModel` or a form control.
2. Selecting a date in the calendar sets the value and closes the popup.
3. The `opening` and `closing` events can cancel the action.
4. `minValue`, `maxValue` and `disabledDates` make the bound control invalid and disable those dates in the calendar.
5. The calendar can be opened and closed with the keyboard as described in [Keyboard navigation](#keyboard-navigation).
6. The calendar options of the picker are passed to the calendar every time it opens.

## User stories

### End-user stories

- As an end user, I want to see today's date highlighted in the calendar.
- As an end user, I want to select a date from a drop-down or dialog calendar.
- As an end user, I want to see the selected date and the business, weekend, disabled and special days.
- As an end user, I want to navigate to upcoming and past days, months and years with the mouse, swipe gestures and the keyboard.
- As an end user, I want to type a date in the input (dropdown mode).
- As an end user, I want to be told when the date I entered is not valid or is out of range.
- As an end user, I want to see more than one month and the week numbers in the calendar.
- As an end user, I want to see the date in a format familiar to me, for example 1 Dec 2021, 1.12.2021 or 12/1/2021.

### Developer stories

- As a developer, I want to add a shortcut that selects today's date.
- As a developer, I want to show or hide the days of the previous and next months.
- As a developer, I want to set the first day of the week and the date formats, or have them taken from the locale.
- As a developer, I want to show or hide the week numbers.
- As a developer, I want to cancel the opening and closing of the popup.
- As a developer, I want a default template that needs no configuration.
- As a developer, I want to bind the picker with `ngModel`, a form control or `[(value)]`.
- As a developer, I want to provide a custom formatter for the displayed value.
- As a developer, I want to set a label, a placeholder, prefixes, suffixes and a hint.
- As a developer, I want to choose between the dropdown and dialog modes.
- As a developer, I want to set the number of displayed months in the calendar.
- As a developer, I want to customize the action buttons and the toggle and clear icons.
- As a developer, I want to set the locale of the picker.
- As a developer, I want to set the header orientation and hide the header (dialog mode).
- As a developer, I want to customize the position and animation of the popup.
- As a developer, I want to set disabled and special dates.
- As a developer, I want to customize the content of the day cells of the calendar, so that I can show additional per-day information.

## Functionality

### End-user experience

- In dropdown mode the user can type, paste, drag and drop a value in the input. The calendar opens from the toggle icon or with the keyboard; clicking the input does not open it.
- In dialog mode the input is read-only and clicking anywhere on it opens the calendar. The calendar shows a header, in horizontal or vertical orientation, unless `hideHeader` is set. In dropdown mode the calendar has no header.
- Selecting a date in the calendar sets the value, closes the popup and returns the focus to the input. The time part of the current value is kept.
- When the popup opens, the calendar receives the focus and its active date is `activeDate` (by default the value, or today).
- The calendar disables the dates before `minValue`, after `maxValue` and in `disabledDates`.
- A clear icon is shown while the picker has a value. Clicking it clears the value.
- When `todayButtonLabel` or `cancelButtonLabel` is set, the popup shows a "today" button, which selects today and closes the popup, or a "cancel" button, which closes the popup and keeps the value.

Design:

- Filled input (dropdown and dialog mode): ![Filled input](https://i.ibb.co/ncDcv4n/Filled-input.png)
- Focused input in dropdown mode: ![Editable input in dropdown mode](https://i.ibb.co/FXySRWL/Editable-Input-in-Dropdown-Mode.png)
- Dropdown mode with buttons: ![Dropdown mode](https://i.ibb.co/9qs0WZw/Dropdown-Mode-default-Date-Picker.png)
- Dialog mode with a horizontal header: ![Dialog mode](https://i.ibb.co/j5yjrHf/Dialog-Mode-Date-Picker.png)
- Dialog mode with a vertical header: ![Dialog mode vertical](https://i.ibb.co/N2vBXZj/Dialog-Mode-Vertical.png)
- Multiple months: ![Multi-view mode](https://i.ibb.co/gTZmFjz/Multi-View-Mode.png)

### Developer experience

```html
<igx-date-picker #picker
    [(ngModel)]="date"
    mode="dialog"
    displayFormat="longDate"
    inputFormat="dd/MM/yyyy"
    [minValue]="min"
    [displayMonthsCount]="2"
    todayButtonLabel="Today"
    cancelButtonLabel="Cancel">
    <label igxLabel>Date</label>
    <igx-hint>Choose a date</igx-hint>
</igx-date-picker>
```

- `displayFormat` uses the Angular `DatePipe` formats and is applied while the input is not focused. `inputFormat` is the editor mask. When `inputFormat` is not set, the editor uses `displayFormat` if it has only numeric date parts, otherwise the default input format of the locale.
- `formatter` replaces the displayed value with a custom string.
- `igxPrefix`, `igxSuffix` and `igxHint` elements are projected into the input group. Several prefixes and suffixes stack.
- `igx-picker-toggle` replaces the default toggle icon and `igx-picker-clear` replaces the default clear icon. Both can be marked as `igxPrefix` or `igxSuffix`.

```html
<igx-date-picker>
    <igx-picker-toggle igxPrefix>
        <igx-icon>calendar_view_day</igx-icon>
    </igx-picker-toggle>
</igx-date-picker>
```

- A template marked with `igxPickerActions` replaces the action buttons. Its context (`$implicit`) is the calendar.
- Templates marked with `igxCalendarHeader`, `igxCalendarHeaderTitle`, `igxCalendarSubheader` and `igxCalendarDay` are passed to the calendar. Adding, replacing or removing a day template while the popup is open updates the open calendar.

```html
<igx-date-picker>
    <ng-template igxCalendarDay let-date let-formattedDate="formattedDate">
        <span>{{ formattedDate }}</span>
    </ng-template>
</igx-date-picker>
```

- `overlaySettings` are merged with the defaults. The dropdown defaults are an `AutoPositionStrategy` with fade animations, an `AbsoluteScrollStrategy`, `closeOnOutsideClick` and `closeOnEscape`, non-modal. The dialog defaults are modal with `closeOnOutsideClick` and `closeOnEscape`. `open()` and `toggle()` accept settings that override both.
- `increment()` and `decrement()` spin a date part of the editor; `spinDelta` and `spinLoop` configure the spinning.

### Validation

The picker implements `ControlValueAccessor` and `Validator`, and works with `ngModel`, reactive forms and Signal Forms. The input shows the invalid state of the bound control after it is touched or changed. The validator returns:

- `{ value: true }` for an invalid `Date`;
- `dateIsDisabled` when the value is in `disabledDates`;
- `minValue` or `maxValue` when the value is outside the range.

`validationFailed` is emitted when the user types or spins an invalid date in the editor.

### Calendar container and picker base

- `IgxCalendarContainerComponent` (`igx-calendar-container`, hidden) is attached to the overlay when the popup opens. It renders the calendar, the predefined ranges area (date range picker only), a divider and the action buttons. It handles `Alt` + `ArrowUp` to close the popup.
- `PickerBaseDirective` is the abstract base of the date picker and the date range picker. It holds the shared inputs (formats, `placeholder`, `mode`, header options, `overlaySettings`, `disabled`, `locale`, `weekStart`, `outlet`, `type`, `tabIndex`), the `opening`, `opened`, `closing` and `closed` events, the `collapsed` state, the toggle and clear icon handling and the projection of prefixes, suffixes and hints.

### Localization

- `locale` (a BCP 47 tag) is used by the editor and the calendar. When it is not set, the picker uses the global `LOCALE_ID` (if it is not the default) or the global i18n locale, and follows runtime locale changes.
- `weekStart` defaults to the first day of the week of the locale.
- `calendarFormat` and `formatViews` format the calendar views (see the [Calendar specification](../calendar/specification.md#localization)).
- Resource strings (`IDatePickerResourceStrings`, set through `resourceStrings` or the global i18n): `igx_date_picker_change_date` and `igx_date_picker_choose_date`, the titles of the default toggle icon. The calendar uses its own resource strings for its `locale`.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Space` (input focused) | Opens the calendar and focuses it. |
| `Alt` + `ArrowDown` (input focused) | Opens the calendar and focuses it. |
| `Alt` + `ArrowUp` | Closes the calendar and focuses the input. |
| `Escape` | Closes the calendar and focuses the input. |
| `Enter` / `Space` (calendar focused) | Selects the active date, closes the calendar and focuses the input. |

- The keys do not open the calendar when the picker is disabled or read-only. The default browser action of `Alt` + `ArrowDown`/`ArrowUp` and `Space` is prevented.
- Inside the editor, the keyboard navigation of `igxDateTimeEditor` applies. Inside the calendar, the [calendar keyboard navigation](../calendar/specification.md#keyboard-navigation) applies.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-date-picker-<n>'` | The `id` of the host element. |
| `value` | `Date \| string` | `undefined` | The selected date. Accepts an ISO date string. Two-way bindable with `valueChange`. |
| `mode` | `PickerInteractionMode` (`'dropdown' \| 'dialog'`) | `'dropdown'` | The interaction mode. |
| `inputFormat` | `string` | The default input format of `locale` | The editor mask. Also the placeholder when none is set. |
| `displayFormat` | `string` | `inputFormat` | The format of the value while the input is not focused (Angular `DatePipe` formats). |
| `formatter` | `(val: Date) => string` | `undefined` | A custom formatter of the displayed value. |
| `placeholder` | `string` | `''` | The placeholder of the input. |
| `minValue` | `Date \| string` | `undefined` | The minimum valid value. Earlier dates are disabled in the calendar. |
| `maxValue` | `Date \| string` | `undefined` | The maximum valid value. Later dates are disabled in the calendar. |
| `disabledDates` | `DateRangeDescriptor[]` | `null` | Dates that are disabled in the calendar and invalid as a value. |
| `specialDates` | `DateRangeDescriptor[]` | `null` | Dates that are marked as special in the calendar. |
| `activeDate` | `Date` | The value, or today | The date that is active and shown when the calendar opens. |
| `displayMonthsCount` | `number` | `1` | The number of months in the calendar. |
| `orientation` | `PickerCalendarOrientation` (`'horizontal' \| 'vertical'`) | `'horizontal'` | The layout of the months in the calendar. |
| `headerOrientation` | `PickerHeaderOrientation` (`'horizontal' \| 'vertical'`) | `'horizontal'` | The orientation of the calendar header (dialog mode). |
| `hideHeader` | `boolean` | `false` | Hides the calendar header in dialog mode. |
| `hideOutsideDays` | `boolean` | `undefined` | Hides the days that do not belong to the displayed month. |
| `showWeekNumbers` | `boolean` | `undefined` | Shows the week numbers in the calendar. |
| `weekStart` | `WEEKDAYS \| number` | The first day of the week of `locale` | The first day of the week. |
| `calendarFormat` | `IFormattingOptions` | `{ day: 'numeric', month: 'short', weekday: 'short', year: 'numeric' }` | The format options of the calendar. Merged with the defaults. |
| `formatViews` | `IFormattingViews` | `{ day: false, month: true, year: false }` | Which calendar views are formatted. Merged with the defaults. |
| `locale` | `string` | The application locale | The locale of the editor and the calendar. |
| `todayButtonLabel` | `string` | `undefined` | The label of the "today" button. The button is rendered only when set. |
| `cancelButtonLabel` | `string` | `undefined` | The label of the button that closes the popup. The button is rendered only when set. |
| `spinLoop` | `boolean` | `true` | Whether a spun date part loops over its range. |
| `spinDelta` | `Pick<DatePartDeltas, 'date' \| 'month' \| 'year'>` | `1` for each part | The spin step of each date part. |
| `overlaySettings` | `OverlaySettings` | `undefined` | Overlay settings merged with the defaults of the mode. |
| `outlet` | `IgxOverlayOutletDirective \| ElementRef` | `undefined` | **Deprecated** since 21.2.0; overlays use the HTML Popover API, so define the picker in the intended DOM position instead. The container of the popup. |
| `type` | `IgxInputGroupType` | The `IGX_INPUT_GROUP_TYPE` token, or `box` | The style of the input group. |
| `tabIndex` | `number \| string` | `undefined` | Inherited from the picker base. Not applied to the input by the date picker. |
| `disabled` | `boolean` | `false` | Disables the picker. |
| `resourceStrings` | `IDatePickerResourceStrings` | The resources of the current locale | Custom resource strings, merged with the defaults. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `valueChange` | `EventEmitter<Date>` | Emitted when the value changes. Used for two-way binding. |
| `validationFailed` | `EventEmitter<IDatePickerValidationFailedEventArgs>` | Emitted when the user types or spins an invalid date. Contains `owner`, `prevValue` and `currentValue`. |
| `opening` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted when the popup starts opening. Cancelable. |
| `opened` | `EventEmitter<IBaseEventArgs>` | Emitted after the popup has opened. |
| `closing` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted when the popup starts closing. Cancelable. |
| `closed` | `EventEmitter<IBaseEventArgs>` | Emitted after the popup has closed. |

### Methods

| Signature | Description |
|---|---|
| `open(settings?: OverlaySettings): void` | Opens the popup. Does nothing when it is open, disabled or read-only. |
| `close(): void` | Closes the popup. |
| `toggle(settings?: OverlaySettings): void` | Opens or closes the popup. |
| `select(value: Date): void` | Sets the value. |
| `selectToday(): void` | Sets the value to today (at midnight) and closes the popup. |
| `clear(): void` | Clears the value and the calendar selection. |
| `increment(datePart?: DatePart, delta?: number): void` | Increments a date part of the value (by default the date). `delta` overrides `spinDelta`. |
| `decrement(datePart?: DatePart, delta?: number): void` | Decrements a date part of the value (by default the date). `delta` overrides `spinDelta`. |

### Properties

| Name | Type | Description |
|---|---|---|
| `collapsed` | `boolean` | Whether the popup is closed. |
| `element` | `ElementRef` | The host element. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-date-picker` | | The date picker component. |
| `igxLabel` | | The label of the input. |
| `igxPrefix`, `igxSuffix` | | Elements before and after the input. |
| `igxHint` | | A hint below the input. |
| `igx-picker-toggle` | | Replaces the default toggle icon. |
| `igx-picker-clear` | | Replaces the default clear icon. |
| `igxPickerActions` | `$implicit`: the calendar | Replaces the action buttons of the popup. |
| `igxCalendarHeader` | Calendar header context | Passed to the calendar. |
| `igxCalendarHeaderTitle` | Calendar header context | Passed to the calendar. |
| `igxCalendarSubheader` | Calendar subheader context | Passed to the calendar. |
| `igxCalendarDay` | `IgxCalendarDayTemplateContext` | Passed to the calendar as its day template. |

`IGX_DATE_PICKER_DIRECTIVES` contains all of the above.

### Theming

The popup is styled with `calendar-theme()` and the input with `input-group-theme()` (passed to the `tokens()` mixin). The `igx-date-picker` styles remove the calendar border inside the popup and lay out the divider and the action buttons.

## Accessibility

### ARIA support

- The input has `role="combobox"`, `aria-haspopup="dialog"`, `aria-expanded` (whether the popup is open), `aria-autocomplete="none"` and `aria-labelledby` the id of the projected `igxLabel`.
- The default toggle icon has a `title`: "Choose Date" when there is no value and "Change Date" when there is one.
- The calendar in the popup has the ARIA described in the [Calendar specification](../calendar/specification.md#aria-support).

### RTL support

The picker has no right-to-left specific behavior of its own. In the calendar, the navigation icons are mirrored in a right-to-left direction; the arrow keys are not mirrored.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The input is read-only in dialog mode. | The value is set only from the calendar. |
| The calendar has no header in dropdown mode. | `headerOrientation` and `hideHeader` apply only in dialog mode. |
| Calendar options are applied when the popup opens. | Except the value and the day template, changes while the popup is open are not passed to the open calendar. |
| The time part of the value is kept when a date is selected in the calendar. | |

## References

- [Calendar specification](../calendar/specification.md)
- [Calendar views specification](../calendar/calendar-views.specification.md)
- [Month picker specification](../calendar/src/calendar/month-picker/specification.md)
- [Date range picker specification](src/date-range-picker/specification.md)
- [Date picker README](src/date-picker/README.md)
- [Date picker documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/date-picker)
- [W3C WAI-ARIA date picker combobox example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-datepicker/)
