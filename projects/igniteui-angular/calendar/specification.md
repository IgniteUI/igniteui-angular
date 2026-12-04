# Calendar specification

- [Calendar specification](#calendar-specification)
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
    - [Views and navigation](#views-and-navigation)
    - [Day template](#day-template)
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
| 1 | 2026-12-02 | Moved from the wiki (igxCalendar-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-calendar` (`IgxCalendarComponent`) is an Angular calendar that displays date information and lets users select a single date, several dates or a range of dates. It has three views: the days view, the months view and the years view. It can display several months side by side, week numbers, disabled and special dates, and custom content in the day cells. It implements `ControlValueAccessor`, so it works with template-driven and reactive forms.

The calendar is also the popup of `igx-date-picker` and `igx-date-range-picker`.

### Objectives

- Display date information in a days, months and years view.
- Select a single date, multiple dates (also across months) or a range of dates (also across months).
- Display more than one month at a time.
- Display week numbers.
- Mark dates as disabled or special.
- Localize and format the dates through `locale`, `formatOptions` and `formatViews`.
- Let developers template the header, the subheader and the content of the day cells.
- Support keyboard navigation and assistive technologies.

### Acceptance criteria

1. The calendar supports `single`, `multi` and `range` selection through the UI, the `value` input, `selectDate()` and `deselectDate()`, and through `ngModel` and reactive forms.
2. Disabled dates cannot be selected and are skipped by keyboard navigation.
3. `monthsViewNumber` renders that number of consecutive months, and selection, focus and keyboard navigation work across them.
4. The calendar can be operated with the keyboard only, as described in [Keyboard navigation](#keyboard-navigation).
5. Dates, month and year names are formatted according to `locale`, `formatOptions` and `formatViews`.
6. A day template replaces only the content of the day cells; selection, focus, keyboard navigation, ARIA and state styling of the cells are preserved.

## User stories

### End-user stories

- As an end user, I want to select a date, several dates or a range of dates, so that I can pick the dates for an action.
- As an end user, I want to select a range that spans more than one month, so that I can define a multi-day selection in one step.
- As an end user, I want to navigate to the previous and next months and years with the mouse, touch and the keyboard.
- As an end user, I want to switch to a months view and a years view, so that I can quickly reach a distant date.
- As an end user, I want to see which dates are disabled (for example past dates or holidays) and which are special.
- As an end user, I want to see the week numbers as the first column of the days view.
- As an end user, I want to see the dates in my locale.
- As an end user, I want to see additional information in the day cells (for example events or prices), so that I can choose a date without opening another view.
- As an end user, I want selection, keyboard navigation and focus to work the same way when the day cells are customized.

### Developer stories

- As a developer, I want to set the selection type (`single`, `multi` or `range`), so that the calendar fits the use case.
- As a developer, I want to bind the selected value with `value`, `ngModel` or a form control.
- As a developer, I want to set the locale, the format options and which views are formatted.
- As a developer, I want to set the first day of the week, or have it taken from the locale.
- As a developer, I want to mark dates as disabled or special with `DateRangeDescriptor` objects.
- As a developer, I want to set the number of displayed months and their orientation.
- As a developer, I want to hide the days that do not belong to the displayed month.
- As a developer, I want to show or hide the week numbers.
- As a developer, I want to template the header, the header title and the subheader.
- As a developer, I want to template the content of the day cells, either as projected content or through an input, and receive the date and its state in the template context.
- As a developer, I want to be notified when the selection, the displayed month or the active view changes.

## Functionality

### End-user experience

The calendar renders, from top to bottom:

- A header (only when `hasHeader` is `true` and `selection` is `single` or `range`). It shows a title ("Select Date" or "Select Range") and the selected date, or the start and end of the selected range. `headerOrientation="vertical"` renders the header to the side of the body.
- A subheader for every displayed month with a month button and a year button, and the previous and next buttons. In the months view the subheader shows the year; in the years view it shows the range of years.
- The body: the days, the months or the years view.

Week numbers in the days view (design):

![Calendar week numbers](https://i.ibb.co/bmZq3jX/Calendar-week-numbers.jpg)

Days that do not belong to the displayed month are shown as inactive, or are hidden with `hideOutsideDays`. When several months are displayed, the leading days are shown only in the first month and the trailing days only in the last month. Today, selected, special, disabled, weekend and range days have their own styling. While a range is being selected, hovering or moving the active date shows a preview of the range.

### Developer experience

```html
<igx-calendar
    selection="range"
    [weekStart]="1"
    [monthsViewNumber]="2"
    [disabledDates]="disabledDates"
    [(ngModel)]="range"
    (selected)="onSelected($event)">
</igx-calendar>
```

```typescript
import { IgxCalendarComponent } from 'igniteui-angular/calendar';
import { DateRangeType } from 'igniteui-angular/core';

public disabledDates = [{ type: DateRangeType.Weekends }];
```

`IGX_CALENDAR_DIRECTIVES` contains the calendar, its views, the month picker and the template directives. The days, months and years views can also be used on their own (see [Calendar views specification](calendar-views.specification.md)).

### Selection

- `single`: clicking or pressing `Enter`/`Space` on a day selects it. `value` is a `Date`.
- `multi`: clicking a day toggles it. `Shift` + click selects (or deselects) all dates between the last clicked date and the clicked date. `value` is a sorted `Date[]`; disabled dates are removed from it.
- `range`: the first click starts a range and the second click completes it (in either order). Clicking the start date again clears the range. `Shift` + click extends or shortens the range. `value` is a `Date[]` with every date of the range.
- Changing `selection` clears the selection. Setting an unknown value throws `Invalid selection value`.
- `selectDate()` accepts a `Date`, a `Date[]` or an ISO date string. In `range` mode an array selects the range between its earliest and latest date. `deselectDate()` without an argument clears the selection; in `multi` and `range` mode the argument must be an array, and in `range` mode any date range that overlaps the selected range clears the whole range.
- Setting `value` the first time also sets `viewDate` to the value (or the earliest date of an array), unless `viewDate` was set before it.
- Clicking a day of the previous or next month moves the view to that month.
- The time part of the dates is dropped, except for a single `Date` passed to `selectDate()` in `multi` or `range` mode.

### Views and navigation

- `activeView` is `'month'` (days view), `'year'` (months view) or `'decade'` (years view, 15 years per page).
- The month button opens the months view and the year button opens the years view. Selecting a month opens the days view; selecting a year opens the months view.
- The previous and next buttons page by one month in the days view, one year in the months view and 15 years in the years view.
- The calendar listens for the `swipeleft` and `swiperight` events of the views and shows the next or previous page.
- `orientation` sets whether the displayed months are laid out horizontally or vertically.
- Week numbers follow ISO 8601 when the week starts on Monday; for other week starts the weeks are counted from the first week of the year.

### Day template

The content of each day cell can be replaced with a template. The day cell (`igx-day-item`) keeps its styling, selection, focus, keyboard navigation and ARIA attributes; only the content is templated.

```html
<!-- Projected template -->
<igx-calendar>
    <ng-template igxCalendarDay let-date let-formattedDate="formattedDate">
        <span>{{ formattedDate }}</span>
        @if (hasEvent(date)) { <span class="dot">event</span> }
    </ng-template>
</igx-calendar>

<!-- Template reference through the input -->
<igx-calendar [dayTemplate]="dayTpl"></igx-calendar>
<ng-template #dayTpl let-date>{{ date.getDate() }}</ng-template>
```

- When both are set, the `dayTemplate` input takes precedence over the projected `igxCalendarDay` template.
- The template is applied to every days view when `monthsViewNumber` is greater than `1`.
- The template is not rendered for hidden days (`hideOutsideDays`).
- Only the days view is templated; the months and years views are not affected.
- `IgxCalendarDayTemplateDirective` must be imported (directly or through `IGX_CALENDAR_DIRECTIVES`), otherwise the attribute is ignored.

### Localization

- `locale` (a BCP 47 tag) formats the dates, the weekday names, the month names and the years. When it is not set, the calendar uses the global `LOCALE_ID` (if it is not the default) or the global i18n locale, and follows runtime locale changes.
- `weekStart` defaults to the first day of the week of the locale.
- `formatOptions` (`day`, `month`, `weekday`, `year`) are `Intl.DateTimeFormat` options. `formatViews` sets which views use them; unformatted days and years are plain numbers, unformatted months are their `Date.getMonth()` value.
- Resource strings (`ICalendarResourceStrings`, set through `resourceStrings` or the global i18n): `igx_calendar_previous_month`, `igx_calendar_next_month`, `igx_calendar_previous_year`, `igx_calendar_next_year`, `igx_calendar_previous_years`, `igx_calendar_next_years`, `igx_calendar_select_date`, `igx_calendar_select_month`, `igx_calendar_select_year`, `igx_calendar_range_start`, `igx_calendar_range_end`, `igx_calendar_range_label_start`, `igx_calendar_range_label_end`, `igx_calendar_range_placeholder`, `igx_calendar_selected_month_is`, `igx_calendar_first_picker_of`, `igx_calendar_multi_selection`, `igx_calendar_range_selection`, `igx_calendar_single_selection`, `igx_calendar_singular_multi_selection`, `igx_calendar_singular_range_selection`, `igx_calendar_singular_single_selection`.

### Keyboard navigation

The calendar body (the element with `role="grid"`) is one tab stop; the active date is exposed through `aria-activedescendant` and is not focused itself. Each month button and year button, and the previous and next buttons, are separate tab stops. The keys below apply when the body is focused.

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves between the calendar body, the month and year buttons and the previous and next buttons. |
| `ArrowLeft` / `ArrowRight` | Days view: moves the active date one day back or forward. Months and years view: moves one item. |
| `ArrowUp` / `ArrowDown` | Days view: moves the active date one week back or forward. Months and years view: moves three items (one row). |
| `Enter` / `Space` | Days view: selects the active date. Months view: selects the month and opens the days view. Years view: selects the year and opens the months view. |
| `Home` | Days view: moves to the first enabled date of the first displayed month. Months and years view: moves to the first item. |
| `End` | Days view: moves to the last enabled date of the last displayed month. Months and years view: moves to the last item. |
| `PageUp` / `PageDown` | Shows the previous or next month (days view), year (months view) or 15 years (years view). |
| `Shift` + `PageUp` / `Shift` + `PageDown` | Days view: shows the previous or next year. |
| `Enter` / `Space` on the previous or next button | Shows the previous or next page. |
| `Enter` / `Space` on the month button | Opens the months view. |
| `Enter` / `Space` on the year button | Opens the years view. |

- The calendar matches the modifiers exactly. The arrow keys, `Home`, `End`, `Enter` and `Space` combined with `Shift`, `Ctrl`, `Alt` or `Meta`, and `PageUp` and `PageDown` combined with `Ctrl`, `Alt` or `Meta`, do not navigate or select, and the browser default runs. `Shift` + `PageUp` / `PageDown` still page (in the months and years views like `PageUp` / `PageDown`).
- Keys pressed outside the calendar body, for example on a button in a custom header, are not handled by the body.
- The arrow keys, `PageUp` and `PageDown` prevent their default action, and so do `Home` and `End` in the months and years views. `Enter` and `Space`, and `Home` and `End` in the days view, do not. In the months and years views the arrow keys, `Home`, `End` and `Enter` / `Space` also stop their propagation, so a `keydown` listener on the calendar host does not receive them; in the days view they propagate.
- A held arrow key keeps moving the active date.
- Arrow keys skip disabled dates. When the new active date is outside the displayed months, the view moves by one month.
- After paging, the active date keeps its day of the month in the new month; when that day is disabled or does not exist, the first day of the month is used.
- Week numbers and weekday labels are not navigable.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-calendar-<n>'` | The `id` of the host element. |
| `selection` | `string` (`'single' \| 'multi' \| 'range'`) | `'single'` | The selection type. Changing it clears the selection. |
| `value` | `Date \| Date[] \| string` | `undefined` | The selected date (`single`) or dates (`multi`, `range`). Accepts an ISO date string. |
| `viewDate` | `Date \| string` | The first day of the current month | The month shown in the days view. Always set to the first day of the month. |
| `activeView` | `IgxCalendarView` (`'month' \| 'year' \| 'decade'`) | `'month'` | The active view. |
| `locale` | `string` | The application locale | The locale used to format the dates. |
| `weekStart` | `WEEKDAYS \| number` | The first day of the week of `locale` | The first day of the week. |
| `formatOptions` | `IFormattingOptions` | `{ day: 'numeric', month: 'long', weekday: 'narrow', year: 'numeric' }` | `Intl.DateTimeFormat` options of the views. Merged with the defaults. |
| `formatViews` | `IFormattingViews` | `{ day: false, month: true, year: false }` | Which views are formatted with `locale` and `formatOptions`. Does not affect the header. |
| `disabledDates` | `DateRangeDescriptor[]` | `[]` | Dates that cannot be selected. |
| `specialDates` | `DateRangeDescriptor[]` | `[]` | Dates that are marked as special. |
| `hideOutsideDays` | `boolean` | `false` | Hides the days that do not belong to the displayed month. |
| `monthsViewNumber` | `number` | `1` | The number of displayed months. Values lower than `1` are ignored. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | The layout of the displayed months. |
| `headerOrientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | The position of the header: above (`horizontal`) or to the side of (`vertical`) the body. |
| `hasHeader` | `boolean` | `true` | Whether the header is rendered. The header is rendered only for `single` and `range` selection. |
| `vertical` | `boolean` | `false` | Not used by the layout since `orientation` and `headerOrientation` replaced it (17.2.0). |
| `showWeekNumbers` | `boolean` | `false` | Shows the week numbers as the first column of the days view. |
| `dayTemplate` | `TemplateRef<IgxCalendarDayTemplateContext> \| null` | `null` | The template of the day cell content. Takes precedence over a projected `igxCalendarDay` template. |
| `resourceStrings` | `ICalendarResourceStrings` | The resources of the current locale | Custom resource strings, merged with the defaults. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `selected` | `EventEmitter<Date \| Date[]>` | Emitted when a date is selected or deselected through the UI. Emits a `Date` for `single` selection and a `Date[]` otherwise. Not emitted by `selectDate()`, `deselectDate()` or `value`. |
| `viewDateChanged` | `EventEmitter<IViewDateChangeEventArgs>` | Emitted with the previous and current `viewDate` when the days view is paged (previous and next buttons, swipe, `PageUp`/`PageDown` without `Shift`, arrow keys past the displayed months), and when the active view changes. Not emitted for `Shift` + `PageUp`/`PageDown`, for a click on a day of another month or when the months and years views are paged. |
| `activeViewChanged` | `EventEmitter<IgxCalendarView>` | Emitted when the active view changes. |

### Methods

| Signature | Description |
|---|---|
| `selectDate(value: Date \| Date[] \| string): void` | Selects the date or dates according to `selection`. Does not emit `selected`. |
| `deselectDate(value?: Date \| Date[] \| string): void` | Deselects the date or dates. Without an argument, clears the selection. In `multi` and `range` mode, pass an array. |
| `updateActiveDescendant(date: Date): void` | Sets the item exposed through `aria-activedescendant` in the months and years views. Used by the template. |
| `formattedYears(value: Date): string` | Returns the formatted years of an array of dates, joined with `' - '`. Used by the template. |

### Properties

| Name | Type | Description |
|---|---|---|
| `headerTemplate` | `TemplateRef<any> \| null` | The template of the `igxCalendarHeader` directive. Settable with a directive instance. |
| `headerTitleTemplate` | `TemplateRef<any> \| null` | The template of the `igxCalendarHeaderTitle` directive. Settable with a directive instance. |
| `subheaderTemplate` | `TemplateRef<any> \| null` | The template of the `igxCalendarSubheader` directive. Settable with a directive instance. |
| `headerContext` | `object` | The context of the header templates (the selected date, or today). |
| `context` | `object` | The context of the subheader template for `viewDate`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-calendar` | | The calendar component. |
| `igxCalendarHeader` | `$implicit`: date parts of the selected date (or today) | Replaces the selected date in the header. |
| `igxCalendarHeaderTitle` | `$implicit`: date parts of the selected date (or today) | Replaces the title of the header. |
| `igxCalendarSubheader` | `$implicit`: date parts of the view date of the month view (offset by `index` months) | Replaces the content of the subheader in every view. |
| `igxCalendarDay` | `IgxCalendarDayTemplateContext` | Replaces the content of the day cells. |

The context of the header and subheader templates contains `date`, `index` (the index of the month view), and the `era`, `year`, `month`, `day` and `weekday` parts formatted with `locale` and `formatOptions`. Each part is `{ value, literal, combined }`.

`IgxCalendarDayTemplateContext`:

| Name | Type | Description |
|---|---|---|
| `$implicit`, `date` | `Date` | The date of the day cell. |
| `formattedDate` | `string` | The default text of the cell, formatted with `formatOptions` and `formatViews`. |
| `selected` | `boolean` | Whether the day is rendered as selected. |
| `disabled` | `boolean` | Whether the day is disabled through `disabledDates`. |
| `special` | `boolean` | Whether the day is special through `specialDates`. |
| `today` | `boolean` | Whether the day is today. |
| `weekend` | `boolean` | Whether the day is a weekend day. |
| `currentMonth` | `boolean` | Whether the day belongs to the displayed month. |
| `active` | `boolean` | Whether the day is the active (keyboard) day. |
| `firstInRange` | `boolean` | Whether the day is the first day of the selected or previewed range. |
| `lastInRange` | `boolean` | Whether the day is the last day of the selected or previewed range. |
| `withinRange` | `boolean` | Whether the day is within the selected range. Always `false` unless `selection` is `range`. |
| `withinPreviewRange` | `boolean` | Whether the day is within the previewed range while a range is being selected. |

### Theming

The calendar is styled with `calendar-theme()` (passed to the `tokens()` mixin). It sets the colors of the header, the subheader and navigation, the weekday labels, the day states (selected, current, special, disabled, range, week numbers) and the months and years views. The size follows `--ig-size`.

## Accessibility

### ARIA support

- The body has `role="grid"`, `tabindex="0"`, `aria-activedescendant` (the id of the active day, month or year), `aria-multiselectable` (`true` unless `selection` is `single`) and `aria-labelledby` an off-screen description of the selection type and number of months (for example "Range selection calendar").
- The days views have `role="rowgroup"`. The weekday row has `role="row"` with `role="columnheader"` cells labelled with the full weekday name. Every week has `role="row"`; the week number has `role="rowheader"`.
- Each day has `role="gridcell"`, `aria-selected`, `aria-disabled` and an `aria-label` with the full date, followed by "Range start" or "Range end" for the ends of a range. Days of the displayed month have an `id` (the date timestamp). With a day template, the cell is described by the template content through `aria-describedby`.
- The month and year buttons and the previous and next buttons have `role="button"` and an `aria-label` (for example "March, Select Month" or "Previous Month, February").
- An off-screen `aria-live="polite"` region announces the displayed month and year (or the year in the months view).
- The header has `aria-labelledby` its title and date elements.

### RTL support

The previous and next arrow icons are mirrored in a right-to-left direction. The arrow keys are not mirrored.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The header is not rendered for `multi` selection. | Regardless of `hasHeader`. |
| The range header placeholders are not localized. | The header shows "Start" and "End" until the range has a start and an end date. |
| A day template should not contain focusable elements. | A click anywhere in the cell selects the date; the template text is announced as the cell description. |
| The years view always shows 15 years. | The page starts at a multiple of 15. |
| Dates are compared without their time. | Selected dates are stored at midnight, except a single `Date` passed to `selectDate()` in `multi` or `range` mode. |

## References

- [Calendar views specification](calendar-views.specification.md)
- [Month picker specification](src/calendar/month-picker/specification.md)
- [Date picker specification](../date-picker/specification.md)
- [Date range picker specification](../date-picker/src/date-range-picker/specification.md)
- [Calendar README](README.md)
- [Calendar documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/calendar)
