# Date range picker specification

- [Date range picker specification](#date-range-picker-specification)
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
    - [Behaviors](#behaviors)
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
| 1 | 2026-12-02 | Moved from the wiki (Date-Range-Picker-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-date-range-picker` (`IgxDateRangePickerComponent`) is an Angular component that lets users select a range of dates from an `igx-calendar` in a popup, or type the start and end dates. Its value is a `DateRange`:

```typescript
/** Represents a range between two dates. */
export interface DateRange {
    start: Date | string;
    end: Date | string;
}
```

It renders either:

- a single read-only input that shows the range as `start - end` (the default template), or
- two editable inputs, when `igx-date-range-start` and `igx-date-range-end` are projected.

The calendar opens in a drop-down (`dropdown` mode, the default) or in a modal dialog (`dialog` mode). The picker extends `PickerBaseDirective` and uses `IgxCalendarContainerComponent` (see the [Date picker specification](../../specification.md#calendar-container-and-picker-base)).

### Objectives

- Select a range of dates from the calendar.
- Dropdown and dialog modes.
- Type, paste, drag and drop the start and end dates in two inputs, with an immediate effect in the calendar.
- Min, max, disabled and special dates.
- Model binding and validation.
- Customizable input and display formats.
- Keyboard shortcuts to open and close the calendar, and the keyboard navigation of the editors and the calendar.
- Calendar options: header (dialog mode), orientation, week start, outside days, one or two months, week numbers, active date and day template.
- Predefined and custom ranges rendered as chips.
- Customizable positioning and animation of the popup, and custom actions.
- ARIA support and the themes of the library.

### Acceptance criteria

1. The value can be set by selecting a range in the calendar, by typing in the two inputs, by selecting a range chip, through `value` and `select()`, and through `ngModel` or a form control.
2. In dropdown mode the popup closes when the range is complete; in dialog mode it closes with the **Done** or **Cancel** button, and **Cancel** restores the previous value.
3. The `opening` and `closing` events can cancel the action.
4. `minValue`, `maxValue` and `disabledDates` make the bound control invalid and disable those dates in the calendar.
5. The calendar can be opened and closed with the keyboard as described in [Keyboard navigation](#keyboard-navigation).

## User stories

### End-user stories

- As an end user, I want to see today's date (day of the week, date of the month) in the calendar.
- As an end user, I want to see the selected range and the business, weekend and disabled days.
- As an end user, I want to navigate to upcoming and past months and years with the mouse, swipe gestures and the keyboard.
- As an end user, I want to type the start and end dates (two-input mode).
- As an end user, I want to be told when the dates I entered are not valid or are out of range.
- As an end user, I want to select a range with one click from a set of predefined ranges.

### Developer stories

- As a developer, I want to show or hide the days of the previous and next months.
- As a developer, I want to set the first day of the week and the date formats, or have them taken from the locale.
- As a developer, I want to cancel the opening and closing of the popup.
- As a developer, I want a default template that needs no configuration.
- As a developer, I want to bind the picker with `ngModel`, a form control or `[(value)]`.
- As a developer, I want to provide a custom formatter for the displayed range.
- As a developer, I want to set a label and a placeholder.
- As a developer, I want to choose between a single input with both dates and two inputs for the start and end dates.
- As a developer, I want to define custom content for the separator between the two inputs.
- As a developer, I want to set special and disabled dates in the calendar.
- As a developer, I want to show one or two months in the calendar.
- As a developer, I want to react to user interactions through events.
- As a developer, I want to show chips with predefined ranges (last 7 days, current month, last 30 days, year to date) and my own ranges.
- As a developer, I want to define custom actions in the popup.
- As a developer, I want to style the parts of the component.
- As a developer, I want to customize the content of the day cells of the calendar, so that I can show per-day information such as prices or availability while selecting a range.

## Functionality

### End-user experience

Design hand-off: [Date Range Picker (Figma)](https://www.figma.com/design/yflYezgkYi5MRpslW3TXye/Date-Range-Picker?m=auto&node-id=0-1&t=uWyhd8xkwvOvpyyT-1)

- Single input: the input is read-only and shows the range formatted with `displayFormat` (or `formatter`), for example `2/1/2020 - 2/4/2020`. When empty, it shows `placeholder`, or `<format> - <format>`. A toggle icon (prefix) and, while there is a value, a clear icon (suffix) are rendered.
- Two inputs: the start and end inputs are editable date-time editors, separated by "to" (or a custom separator). They have no default toggle or clear icons.
- The calendar shows two months by default and uses range selection. It shows a header only in dialog mode (unless `hideHeader` is set).
- Predefined and custom ranges are rendered as chips in the popup.

### Developer experience

```html
<!-- Single read-only input -->
<igx-date-range-picker [(ngModel)]="range" [displayMonthsCount]="2">
    <label igxLabel>Dates</label>
</igx-date-range-picker>

<!-- Two editable inputs -->
<igx-date-range-picker [(ngModel)]="range">
    <igx-date-range-start>
        <input igxInput igxDateTimeEditor type="text">
        <igx-picker-toggle igxPrefix>
            <igx-icon>calendar_view_day</igx-icon>
        </igx-picker-toggle>
    </igx-date-range-start>
    <ng-template igxDateRangeSeparator>-</ng-template>
    <igx-date-range-end>
        <input igxInput igxDateTimeEditor type="text">
        <igx-picker-clear igxSuffix>
            <igx-icon>clear</igx-icon>
        </igx-picker-clear>
    </igx-date-range-end>
</igx-date-range-picker>
```

- `igxPrefix`, `igxSuffix` and `igxHint` elements are projected into the single input group. With two inputs, project them into `igx-date-range-start` and `igx-date-range-end`.
- `igx-picker-toggle` and `igx-picker-clear` replace the default toggle and clear icons. With two inputs, add them to the start or end input to get a toggle or clear icon.
- `displayFormat`, `inputFormat` and `locale` are passed to the editors of the two inputs.
- `customRanges` adds chips for `CustomDateRange` objects (`{ label: string; dateRange: DateRange }`); `usePredefinedRanges` adds the built-in ranges. The chips are rendered by the internal `igx-predefined-ranges-area` component.

```html
<igx-date-range-picker [usePredefinedRanges]="true" [customRanges]="ranges"></igx-date-range-picker>
```

- Templates marked with `igxCalendarHeader`, `igxCalendarHeaderTitle`, `igxCalendarSubheader` and `igxCalendarDay` are passed to the calendar. The day template is applied to all displayed months; its context exposes `firstInRange`, `lastInRange`, `withinRange` and `withinPreviewRange`. Adding, replacing or removing it while the popup is open updates the open calendar.

```html
<igx-date-range-picker>
    <ng-template igxCalendarDay let-date let-formattedDate="formattedDate">
        <span>{{ formattedDate }}</span>
        <small>{{ getPrice(date) }}</small>
    </ng-template>
</igx-date-range-picker>
```

- A template marked with `igxPickerActions` replaces the action buttons. Its context (`$implicit`) is the calendar.

### Behaviors

- Opening:
    - The toggle icon (default or projected) opens and closes the popup in both modes.
    - In dialog mode, clicking the input (or either of the two inputs) opens the popup. In dropdown mode, clicking an input does not open it.
    - When the popup has opened, the calendar receives the focus.
- Selection:
    - Selecting the first date sets both `start` and `end` to it. Selecting the second date completes the range; dates selected in reverse order are sorted.
    - In dropdown mode, the popup closes when the range is complete.
    - In dialog mode, the **Done** button closes the popup and keeps the value, and the **Cancel** button closes it and restores the value the picker had when it opened.
    - The clear icon (default or projected) clears the value, the calendar selection and the inputs. It does nothing when the picker is disabled.
- Typing (two inputs):
    - The popup stays open while the user clicks in and types in the inputs.
    - The typed dates update the value, the calendar selection and the calendar view, and the active date becomes the last typed date.
    - While the popup is open, when the start date is later than the end date, the two editors swap their values.
- Active date:
    - The calendar active date is `activeDate`, when set.
    - Otherwise it is the first defined date of the value (`start`, then `end`).
    - Otherwise it is the active date of the calendar, by default today.
- Range chips:
    - Selecting a chip selects its range. In dropdown mode the popup closes; in dialog mode it stays open.
    - The predefined ranges are "Last 7 Days" (7 days ago to today), "Current Month", "Last 30 Days" (29 days ago to today) and "Year to Date".
- Closing focuses the last focused input, unless the popup closes because of a click outside it in dropdown mode.

### Validation

The picker implements `ControlValueAccessor` and `Validator`, and works with `ngModel`, reactive forms and Signal Forms. Both inputs show the state of the bound control. The validator returns:

- `startValue` or `endValue` when the start or end editor has no value (two inputs);
- `dateIsDisabled` when a date of the range is in `disabledDates`;
- `minValue` when the start or end is before `minValue`, and `maxValue` when one is after `maxValue`.

When `minValue` or `maxValue` is not set, the `minValue` of the start editor and the `maxValue` of the end editor are used for the calendar and the validation.

### Localization

- `locale` (a BCP 47 tag) formats the displayed range and is passed to the editors and the calendar. When it is not set, the picker uses the global `LOCALE_ID` (if it is not the default) or the global i18n locale, and follows runtime locale changes.
- `inputFormat` defaults to the default input format of the locale; `displayFormat` defaults to `inputFormat` and accepts predefined formats such as `shortDate` or `longDate`.
- `weekStart` defaults to the first day of the week of the locale.
- Resource strings (`IDateRangePickerResourceStrings`, set through `resourceStrings` or the global i18n): `igx_date_range_picker_date_separator`, `igx_date_range_picker_done_button`, `igx_date_range_picker_cancel_button`, `igx_date_range_picker_last7Days`, `igx_date_range_picker_currentMonth`, `igx_date_range_picker_last30Days` and `igx_date_range_picker_yearToDate`. The calendar uses its own resource strings for its `locale`.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Alt` + `ArrowDown` (input focused) | Opens the calendar and focuses it. |
| `Alt` + `ArrowUp` | Closes the calendar and focuses the last focused input. |
| `Escape` | Closes the calendar and focuses the last focused input. |

- The keys do not open the calendar when the picker is disabled or read-only. The default browser action of `Alt` + `ArrowDown`/`ArrowUp` is prevented.
- Inside the editors of the two inputs, the keyboard navigation of `igxDateTimeEditor` applies. Inside the calendar, the [calendar keyboard navigation](../../../calendar/specification.md#keyboard-navigation) applies.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `value` | `DateRange \| null` | `undefined` | The selected range. Two-way bindable with `valueChange`. |
| `mode` | `PickerInteractionMode` (`'dropdown' \| 'dialog'`) | `'dropdown'` | The interaction mode. |
| `displayFormat` | `string` | `inputFormat` | The format of the dates while the inputs are not focused (Angular `DatePipe` formats). |
| `inputFormat` | `string` | The default input format of `locale` | The editor mask and placeholder of the two inputs. |
| `formatter` | `(val: DateRange) => string` | `undefined` | A custom formatter of the displayed range (single input). |
| `placeholder` | `string` | `''` | The placeholder of the single input. |
| `minValue` | `Date \| string` | `undefined` | The minimum valid date. Earlier dates are disabled in the calendar. |
| `maxValue` | `Date \| string` | `undefined` | The maximum valid date. Later dates are disabled in the calendar. |
| `disabledDates` | `DateRangeDescriptor[]` | `null` | Dates that are disabled in the calendar and invalid in the value. |
| `specialDates` | `DateRangeDescriptor[]` | `null` | Dates that are marked as special in the calendar. |
| `activeDate` | `Date` | The first defined date of the value, or today | The date that is active and shown when the calendar opens. |
| `displayMonthsCount` | `number` | `2` | The number of months in the calendar, limited to `1`-`2`. |
| `orientation` | `PickerCalendarOrientation` (`'horizontal' \| 'vertical'`) | `'horizontal'` | The layout of the months in the calendar. |
| `headerOrientation` | `PickerHeaderOrientation` (`'horizontal' \| 'vertical'`) | `'horizontal'` | The orientation of the calendar header (dialog mode). |
| `hideHeader` | `boolean` | `false` | Hides the calendar header in dialog mode. |
| `hideOutsideDays` | `boolean` | `undefined` | Hides the days that do not belong to the displayed month. |
| `showWeekNumbers` | `boolean` | `false` | Shows the week numbers in the calendar. |
| `weekStart` | `WEEKDAYS \| number` | The first day of the week of `locale` | The first day of the week. |
| `locale` | `string` | The application locale | The locale of the inputs and the calendar. |
| `doneButtonText` | `string` | `igx_date_range_picker_done_button` ("Done") | The text of the **Done** button (dialog mode). |
| `cancelButtonText` | `string` | `igx_date_range_picker_cancel_button` ("Cancel") | The text of the **Cancel** button (dialog mode). |
| `usePredefinedRanges` | `boolean` | `false` | Renders the built-in predefined range chips. |
| `customRanges` | `CustomDateRange[]` | `[]` | Custom ranges rendered as chips. |
| `overlaySettings` | `OverlaySettings` | `undefined` | Overlay settings merged with the defaults of the mode. |
| `outlet` | `IgxOverlayOutletDirective \| ElementRef` | `undefined` | **Deprecated** since 21.2.0; overlays use the HTML Popover API, so define the picker in the intended DOM position instead. The container of the popup. |
| `type` | `IgxInputGroupType` | The `IGX_INPUT_GROUP_TYPE` token, or `box` | The style of the single input group. |
| `tabIndex` | `number \| string` | `undefined` | Inherited from the picker base. Not applied to the inputs by the date range picker. |
| `disabled` | `boolean` | `false` | Disables the picker. |
| `resourceStrings` | `IDateRangePickerResourceStrings` | The resources of the current locale | Custom resource strings, merged with the defaults. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `valueChange` | `EventEmitter<DateRange>` | Emitted when the value changes. Used for two-way binding. |
| `opening` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted when the popup starts opening. Cancelable. |
| `opened` | `EventEmitter<IBaseEventArgs>` | Emitted after the popup has opened. |
| `closing` | `EventEmitter<IBaseCancelableBrowserEventArgs>` | Emitted when the popup starts closing. Cancelable. |
| `closed` | `EventEmitter<IBaseEventArgs>` | Emitted after the popup has closed. |

### Methods

| Signature | Description |
|---|---|
| `open(overlaySettings?: OverlaySettings): void` | Opens the popup. Does nothing when it is open, disabled or read-only. |
| `close(): void` | Closes the popup. |
| `toggle(overlaySettings?: OverlaySettings): void` | Opens or closes the popup. |
| `select(startDate: Date, endDate?: Date): void` | Selects the range. Without `endDate`, the range is the single `startDate`. |
| `clear(): void` | Clears the value, the calendar selection and the inputs. Does nothing when the picker is disabled. |

### Properties

| Name | Type | Description |
|---|---|---|
| `collapsed` | `boolean` | Whether the popup is closed. |
| `label` | `IgxLabelDirective \| undefined` | The projected label. |
| `hint` | `IgxHintDirective` | The projected hint. |
| `pickerActions` | `IgxPickerActionsDirective` | The projected `igxPickerActions` template. |
| `element` | `ElementRef` | The host element. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-date-range-picker` | | The date range picker component. |
| `igx-date-range-start` | | The start input. Contains an `input` with `igxInput` and `igxDateTimeEditor`. Extends `igx-input-group`. |
| `igx-date-range-end` | | The end input. Contains an `input` with `igxInput` and `igxDateTimeEditor`. Extends `igx-input-group`. |
| `igxDateRangeSeparator` | | Replaces the separator between the two inputs (default "to"). |
| `igxLabel`, `igxPrefix`, `igxSuffix`, `igxHint` | | The label, prefixes, suffixes and hint of the single input. |
| `igx-picker-toggle` | | Replaces the default toggle icon. |
| `igx-picker-clear` | | Replaces the default clear icon. |
| `igxPickerActions` | `$implicit`: the calendar | Replaces the action buttons of the popup. |
| `igxCalendarHeader` | Calendar header context | Passed to the calendar. |
| `igxCalendarHeaderTitle` | Calendar header context | Passed to the calendar. |
| `igxCalendarSubheader` | Calendar subheader context | Passed to the calendar. |
| `igxCalendarDay` | `IgxCalendarDayTemplateContext` | Passed to the calendar as its day template. |

`IGX_DATE_RANGE_PICKER_DIRECTIVES` contains all of the above except `igxPickerActions`.

### Theming

The picker is styled with `date-range-picker-theme()` (the color of the separator label), `calendar-theme()` for the popup and `input-group-theme()` for the inputs, each passed to the `tokens()` mixin. With the Indigo theme, the **Done** button is contained and the **Cancel** button is outlined in dialog mode.

## Accessibility

### ARIA support

- The single input has `role="combobox"`, `aria-haspopup="grid"`, `aria-expanded` (whether the popup is open) and `aria-labelledby` the id of the projected `igxLabel`. The default toggle and clear icons are `aria-hidden`.
- The two inputs get their ARIA from `igxInput` and `igxDateTimeEditor`.
- The calendar in the popup has the ARIA described in the [Calendar specification](../../../calendar/specification.md#aria-support).

### RTL support

The picker has no right-to-left specific behavior of its own. In the calendar, the navigation icons are mirrored in a right-to-left direction; the arrow keys are not mirrored.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The calendar shows at most two months. | `displayMonthsCount` is limited to `1`-`2`. |
| The single input is always read-only. | Use two inputs to type the dates. |
| The **Done** and **Cancel** buttons are rendered only in dialog mode. | |
| Calendar options are applied when the popup opens. | Except the value and the day template, changes while the popup is open are not passed to the open calendar. |
| The picker has no calendar format options. | The calendar uses its default `formatOptions` and `formatViews`. |

## References

- [Date picker specification](../../specification.md)
- [Calendar specification](../../../calendar/specification.md)
- [Calendar views specification](../../../calendar/calendar-views.specification.md)
- [Month picker specification](../../../calendar/src/calendar/month-picker/specification.md)
- [Date range picker README](README.md)
- [Date range picker documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/date-range-picker)
