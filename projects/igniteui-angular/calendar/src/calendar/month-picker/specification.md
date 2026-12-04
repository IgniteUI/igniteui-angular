# Month picker specification

- [Month picker specification](#month-picker-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Month-Picker-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-month-picker` (`IgxMonthPickerComponent`) is an Angular month and year picker with an interface similar to `igx-calendar`, but only for months and years. It shows the months view of a year and a years view, and lets users select a month of a year. The value is a `Date` in local time. It implements `ControlValueAccessor`, so it works with template-driven and reactive forms.

It was requested in [#3126](https://github.com/IgniteUI/igniteui-angular/issues/3126).

### Objectives

- Show the selected month and year.
- Select a month and a year with the mouse, touch and the keyboard.
- Set the selected month and year programmatically.
- Navigate to previous and next years and to a years view.
- Localize and format the month and year names.

### Acceptance criteria

1. Selecting a month updates `value` and the bound model and emits `selected`.
2. The previous and next buttons, `PageUp` and `PageDown` change the year (or the page of years) without selecting.
3. Selecting a year in the years view returns to the months view of that year.
4. The month picker can be operated with the keyboard only, as described in [Keyboard navigation](#keyboard-navigation).
5. The month and year names follow `locale`, `formatOptions` and `formatViews`.

## User stories

### End-user stories

- As an end user, I want to select a month and a year.
- As an end user, I want to navigate to past and upcoming years with the navigation buttons, swipe gestures and the keyboard.
- As an end user, I want to open a years view to reach a distant year quickly.
- As an end user, I want to operate the month picker with the keyboard.

### Developer stories

- As a developer, I want to add a month picker to my application and bind it to a date with `value`, `ngModel` or a form control.
- As a developer, I want to set the year that is shown initially.
- As a developer, I want to set the locale and the format of the month and year names.
- As a developer, I want to be notified when a month is selected, when the displayed year changes and when the view changes.

## Functionality

### End-user experience

The month picker renders a subheader with the year button and the previous and next buttons, and below it the months view (the twelve months of the displayed year, three per row). Clicking the year button opens the years view (15 years per page) with the page range in the subheader; selecting a year returns to the months view of that year.

The active month (initially the month of `viewDate`, then the one reached with the keyboard) is marked as selected, the current month as current, and the active item is highlighted while the month picker has focus. The marked month is not taken from `value`.

Months view and years view (design):

![Month picker months view](https://i.ibb.co/njCcHJ0/Month.png)
![Month picker years view](https://i.ibb.co/bRm9H25/Year.png)

### Developer experience

```html
<igx-month-picker [(ngModel)]="date" [viewDate]="viewDate"></igx-month-picker>
```

```typescript
import { IgxMonthPickerComponent } from 'igniteui-angular/calendar';

public formatViews = { month: true, year: true };
public formatOptions = { month: 'short', year: '2-digit' };
```

```html
<igx-month-picker [formatOptions]="formatOptions" [formatViews]="formatViews" locale="de"></igx-month-picker>
```

- Selecting a month selects the first day of that month and moves `viewDate` to it.
- The previous and next buttons change the displayed year in the months view and the page of 15 years in the years view. They do not emit `selected`.
- Selecting a year in the years view does not emit `selected`; it only changes `viewDate` and opens the months view.
- The month picker is a standalone component. It is not attached to an input; place it where it should be shown, for example in a drop-down or a dialog.

### Localization

- `locale` (a BCP 47 tag) formats the month names, the years and the labels. When it is not set, the month picker uses the global `LOCALE_ID` (if it is not the default) or the global i18n locale, and follows runtime locale changes.
- The months are formatted with `formatOptions.month` when `formatViews.month` is `true` (the default), otherwise they show their `Date.getMonth()` value. The years are formatted with `formatOptions.year` when `formatViews.year` is `true`.
- Resource strings (`ICalendarResourceStrings`): `igx_calendar_previous_year`, `igx_calendar_next_year`, `igx_calendar_previous_years`, `igx_calendar_next_years`, `igx_calendar_select_year` and `igx_calendar_singular_single_selection`.

### Keyboard navigation

The body of the month picker (the element with `role="grid"`) is one tab stop; the active month or year is exposed through `aria-activedescendant`. The year button and the previous and next buttons are separate tab stops.

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves between the body, the year button and the previous and next buttons. |
| `ArrowLeft` / `ArrowRight` | Moves the active month or year one item back or forward. Moving past the first or last item shows the previous or next year (page of years). |
| `ArrowUp` / `ArrowDown` | Moves the active month or year three items (one row) back or forward. |
| `Home` / `End` | Moves to the first or last month (year) of the page. |
| `Enter` / `Space` | Months view: selects the active month. Years view: selects the active year and opens the months view. |
| `PageUp` / `PageDown` | Shows the previous or next year (months view) or 15 years (years view). `Shift` has the same effect, but in the months view it does not emit `viewDateChanged`. Pressed elsewhere in the month picker, for example on the year button, `PageUp` / `PageDown` without modifiers have the same effect and emit `viewDateChanged`. |
| `Enter` / `Space` on the previous or next button | Shows the previous or next year (page of years). |
| `Enter` / `Space` on the year button | Opens the years view. |

- The month picker matches the modifiers exactly. The arrow keys, `Home`, `End`, `Enter` and `Space` combined with `Shift`, `Ctrl`, `Alt` or `Meta`, and `PageUp` and `PageDown` combined with `Ctrl`, `Alt` or `Meta`, do not navigate or select, and the browser default runs. `Shift` + `PageUp` / `PageDown` page only in the body.
- The arrow keys, `Home`, `End`, `PageUp` and `PageDown` prevent their default action; `Enter` and `Space` do not. The keys handled in the body also stop their propagation, so a `keydown` listener on the month picker host does not receive them.
- A held arrow key keeps moving the active month or year.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-month-picker-<n>'` | The `id` of the host element. |
| `value` | `Date \| string` | `undefined` | The selected date. Accepts an ISO date string. |
| `viewDate` | `Date \| string` | The first day of the current month | The date whose year is shown. Always set to the first day of the month. |
| `activeView` | `IgxCalendarView` | `'year'` | The active view: `'year'` (months view) or `'decade'` (years view). Set to `'year'` on initialization. |
| `locale` | `string` | The application locale | The locale used to format the months and years. |
| `formatOptions` | `IFormattingOptions` | `{ day: 'numeric', month: 'long', weekday: 'narrow', year: 'numeric' }` | `Intl.DateTimeFormat` options. The month picker uses `month` and `year`. Merged with the defaults. |
| `formatViews` | `IFormattingViews` | `{ day: false, month: true, year: false }` | Whether the months and years are formatted. The month picker uses `month` and `year`. |
| `resourceStrings` | `ICalendarResourceStrings` | The resources of the current locale | Custom resource strings, merged with the defaults. |
| `selection` | `string` | `'single'` | Inherited from the calendar base. The month picker is designed for `single` selection. |

`weekStart`, `disabledDates`, `specialDates` and `hideOutsideDays` are inherited from the calendar base and have no effect on the month picker.

### Outputs

| Name | Type | Description |
|---|---|---|
| `selected` | `EventEmitter<Date \| Date[]>` | Emitted when a month is selected with the mouse or the keyboard. Emits the selected dates array. Not emitted when the year changes through the navigation buttons, the years view or `PageUp`/`PageDown`. |
| `viewDateChanged` | `EventEmitter<IViewDateChangeEventArgs>` | Emitted with the previous and current `viewDate` when the previous and next buttons, swipe, `PageUp`/`PageDown` or the arrow keys of the months view change the displayed year (or page of years), and when the active view changes. Not emitted for `Shift` + `PageUp`/`PageDown` in the months view or when the arrow keys change the page of years. |
| `activeViewChanged` | `EventEmitter<IgxCalendarView>` | Emitted when the active view changes. |

### Methods

| Signature | Description |
|---|---|
| `selectDate(value: Date): void` | Selects the date and moves `viewDate` to it. Does not emit `selected`. |
| `deselectDate(value?: Date \| Date[] \| string): void` | Deselects the date. Without an argument, clears the selection. |
| `formattedYears(value: Date): string` | Returns the formatted years of an array of dates, joined with `' - '`. |

### Properties

None.

### Templates and directives

None. The month picker does not support the calendar header, subheader or day templates.

### Theming

The month picker is styled with `calendar-theme()` (passed to the `tokens()` mixin), which sets the colors of the subheader, the navigation buttons and the months and years views.

## Accessibility

### ARIA support

- The body has `role="grid"`, `tabindex="0"`, `aria-activedescendant` (the id of the active month or year, which follows keyboard navigation), `aria-multiselectable` (`false` for `single` selection) and `aria-labelledby` an off-screen "Calendar" description.
- The months view and the years view have `role="rowgroup"`; their items have `role="gridcell"`, `aria-selected` and an `aria-label` with the full month name and year (or the full year). Years also have `aria-current`.
- The year button has `role="button"` and an `aria-label` such as "2024, Select Year". The previous and next buttons have `role="button"` and an `aria-label` such as "Previous Year" or "Next 15 Years".
- An off-screen `aria-live="polite"` region announces the displayed year in the months view, and the subheader announces the page of years in the years view.

### RTL support

The previous and next arrow icons are mirrored in a right-to-left direction. The arrow keys are not mirrored.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The value is a full `Date`. | The selected date is the first day of the selected month at midnight. |
| There is no input or display format. | The month picker is not attached to an input; formatting applies only to the month and year names in the views. |
| `disabledDates` are not applied. | Every month and year can be selected. |

## References

- [Calendar specification](../../../specification.md)
- [Calendar views specification](../../../calendar-views.specification.md)
- [Month picker README](README.md)
- [Calendar documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/calendar)
- [Angular Material Datepicker](https://material.angular.io/components/datepicker/overview)
