# Calendar views specification

- [Calendar views specification](#calendar-views-specification)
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
    - [Days view inputs](#days-view-inputs)
    - [Days view outputs](#days-view-outputs)
    - [Months view inputs](#months-view-inputs)
    - [Years view inputs](#years-view-inputs)
    - [Months and years view outputs](#months-and-years-view-outputs)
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
| 1 | 2026-12-02 | Moved from the wiki (Calendar-Views-Specification) and updated to the current implementation (22.4.0) |

## Overview

The calendar views are the three views of `igx-calendar`, which can also be used on their own:

- `igx-days-view` (`IgxDaysViewComponent`) displays the days of a month and supports single, multiple and range selection.
- `igx-months-view` (`IgxMonthsViewComponent`) displays the twelve months of a year and selects a month.
- `igx-years-view` (`IgxYearsViewComponent`) displays a page of 15 years and selects a year.

Each view implements `ControlValueAccessor`, so it can be bound with `ngModel` or a form control. The calendar and the month picker use the views internally (see [Calendar specification](specification.md) and [Month picker specification](src/calendar/month-picker/specification.md)).

### Objectives

- Use each view of the calendar independently.
- Display the days, months or years and select a value.
- Localize and format the displayed values.
- Support keyboard navigation and assistive technologies.

### Acceptance criteria

1. Each view can be used as a standalone component and as a form control.
2. The days view supports `single`, `multi` and `range` selection, disabled and special dates, week numbers and a day template.
3. The months and years views select a date and emit `selected`.
4. Each view can be operated with the keyboard only, as described in [Keyboard navigation](#keyboard-navigation).
5. The displayed values follow `locale` and the format inputs.

## User stories

### End-user stories

- As an end user, I want to pick a day, a month or a year with the mouse.
- As an end user, I want to navigate through the days, months or years and pick one with the keyboard.
- As an end user, I want to see the values in my locale and format.
- As an end user, I want a visual clue that some days are disabled or special.
- As an end user, I want to select a single day, several days or a range of days in the days view.

### Developer stories

- As a developer, I want to use a days, months or years view as a separate component.
- As a developer, I want to bind a view to a date in the model, with `ngModel` or a form control.
- As a developer, I want to set the locale and format of a view.
- As a developer, I want to be notified when a value is selected.
- As a developer, I want to set the first day of the week and the selection type of the days view.
- As a developer, I want to mark days as disabled or special in the days view.

## Functionality

### End-user experience

- The days view shows a row with the weekday names, then one row per week. Days of the previous and next month are inactive; they can be hidden with `hideLeadingDays`, `hideTrailingDays` or `hideOutsideDays`. Today, selected, special, disabled, weekend and range days have their own styling. Week numbers can be shown as the first column.
- The months view shows the twelve months of the year of `date`, three per row. The month of `date` is marked as selected and the current month is marked as current.
- The years view shows the 15 years of the page that contains `date` (the page starts at a multiple of 15). The year of `date` is marked as selected and the current year is marked as current.
- The active item is highlighted while the view has focus.
- Clicking a day, month or year selects it.

### Developer experience

```typescript
public date = new Date(1984, 1, 7);
```

```html
<igx-days-view [(ngModel)]="date" [viewDate]="date" selection="single" (selected)="onDays($event)"></igx-days-view>

<igx-months-view [(ngModel)]="date" locale="fr" monthFormat="long" (selected)="onMonth($event)"></igx-months-view>

<igx-years-view [(ngModel)]="date" yearFormat="2-digit" [formatView]="true" (selected)="onYear($event)"></igx-years-view>
```

- The days view binds its selected date or dates (`value`); the months and years views bind `date`.
- The months and years views mark the bound control as touched when they lose focus. The days view does not.
- A day template set through `dayTemplate` replaces the content of the day cells of the days view, with the same context and rules as the calendar day template.

### Localization

- `locale` formats the weekday, month and year names. When it is not set, the days view uses the global `LOCALE_ID` (if it is not the default) or the global i18n locale; the months and years views use the global i18n locale. The views follow runtime locale changes.
- The days view uses `formatOptions` and `formatViews` like the calendar, and `weekStart` defaults to the first day of the week of the locale.
- The months view formats the month names with `monthFormat` when `formatView` is `true`; otherwise it shows the `Date.getMonth()` value. The years view formats the years with `yearFormat` when `formatView` is `true`; otherwise it shows the full year.
- The days view uses the calendar resource strings `igx_calendar_range_start` and `igx_calendar_range_end` in the labels of the range ends. The months and years views have no resource strings.

### Keyboard navigation

Each view is one tab stop (`tabIndex` `0` by default); the active item is exposed through `aria-activedescendant`.

| Keys | Description |
|---|---|
| `ArrowLeft` / `ArrowRight` | Days view: moves the active date one day back or forward. Months and years views: moves one month or year. |
| `ArrowUp` / `ArrowDown` | Days view: moves the active date one week back or forward. Months and years views: moves three months or years. |
| `Enter` | Selects the active day, month or year. |
| `Space` | Days view: selects the active date. |
| `Home` | Days view: moves to the first enabled date of the active month. Months and years views: moves to the first item of the page. |
| `End` | Days view: moves to the last enabled date of the active month. Months and years views: moves to the last item of the page. |

- In the days view, the arrow keys skip disabled dates. When the active date leaves the displayed month, the view shows the new month.
- In the months and years views, moving past the first or last item moves to the previous or next year or page of years.

## API

### Days view inputs

`igx-days-view` has the inputs of the calendar base: `selection`, `value`, `viewDate`, `locale`, `weekStart`, `formatOptions`, `formatViews`, `disabledDates`, `specialDates`, `hideOutsideDays`, `resourceStrings` and `activeView` (see the [Calendar specification](specification.md#inputs)), and:

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-days-view-<n>'` | The `id` of the host element. |
| `tabIndex` | `number` | `0` | The `tabindex` of the host. With `-1`, `aria-activedescendant` is not rendered and a click does not focus the view. |
| `role` | `string` | `'grid'` | The `role` of the host. |
| `standalone` | `boolean` | `true` | Whether the view is styled as a standalone component. The calendar sets it to `false`. |
| `showWeekNumbers` | `boolean` | `undefined` | Shows the week numbers as the first column. |
| `hideLeadingDays` | `boolean` | `hideOutsideDays` | Hides the days of the previous month. |
| `hideTrailingDays` | `boolean` | `hideOutsideDays` | Hides the days of the next month. |
| `showActiveDay` | `boolean` | `undefined` | Highlights the active day. Set to `true` while the view has focus. |
| `dayTemplate` | `TemplateRef<IgxCalendarDayTemplateContext> \| null` | `null` | The template of the day cell content. |

### Days view outputs

| Name | Type | Description |
|---|---|---|
| `selected` | `EventEmitter<Date \| Date[]>` | Emitted when a day is selected with the mouse or the keyboard. Emits the selected dates as a `Date[]`. |
| `viewDateChanged` | `EventEmitter<IViewDateChangeEventArgs>` | Inherited from the calendar base; not emitted by the days view. |
| `activeViewChanged` | `EventEmitter<IgxCalendarView>` | Inherited from the calendar base; not emitted by the days view. |

### Months view inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-months-view-<n>'` | The `id` of the host element. |
| `date` | `Date` | The current date | The selected date. Values that are not dates are ignored. |
| `locale` | `string` | The global i18n locale | The locale used to format the months. |
| `monthFormat` | `string` | `'short'` | The `Intl.DateTimeFormat` `month` option. |
| `formatView` | `boolean` | `true` | Whether the months are formatted with `locale` and `monthFormat`. |
| `showActive` | `boolean` | `false` | Highlights the active month. Set to `true` while the view has focus. |
| `tabIndex` | `number` | `0` | The `tabindex` of the host. With `-1`, `aria-activedescendant` is not rendered. |
| `role` | `string` | `'grid'` | The `role` of the host. |

### Years view inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `date` | `Date` | The current date | The selected date. Values that are not dates are ignored. |
| `locale` | `string` | The global i18n locale | The locale used to format the years. |
| `yearFormat` | `string` | `'numeric'` | The `Intl.DateTimeFormat` `year` option. |
| `formatView` | `boolean` | `undefined` | Whether the years are formatted with `locale` and `yearFormat`. |
| `showActive` | `boolean` | `false` | Highlights the active year. Set to `true` while the view has focus. |
| `tabIndex` | `number` | `0` | The `tabindex` of the host. With `-1`, `aria-activedescendant` is not rendered. |
| `role` | `string` | `'grid'` | The `role` of the host. |

### Months and years view outputs

| Name | Type | Description |
|---|---|---|
| `selected` | `EventEmitter<Date>` | Emitted with the selected date when a month or year is clicked or selected with `Enter`. |

### Methods

The days view has the `selectDate(value)` and `deselectDate(value?)` methods of the calendar base (see the [Calendar specification](specification.md#methods)). The months and years views have no public methods.

### Properties

None.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-days-view` | | The days view component. |
| `igx-months-view` | | The months view component. |
| `igx-years-view` | | The years view component. |
| `dayTemplate` input | `IgxCalendarDayTemplateContext` | Replaces the content of the day cells of the days view. See the [Calendar specification](specification.md#day-template). |
| `igxCalendarMonth` | | Marks a month item of the months view (`exportAs: 'igxCalendarMonth'`). Used by the months view template. |

### Theming

The views are styled with `calendar-theme()` (passed to the `tokens()` mixin). A standalone view (`standalone` is `true`) gets the `igx-days-view--standalone` or `igx-calendar-view--standalone` class, which receives the calendar theme tokens; inside the calendar the tokens come from the calendar.

## Accessibility

### ARIA support

- Each view host has `role="grid"` (configurable with `role`) and, unless `tabIndex` is `-1`, `aria-activedescendant` set to the id of the active item.
- Days view: the weekday row has `role="row"` with `role="columnheader"` cells labelled with the full weekday name; each week has `role="row"`; the week number has `role="rowheader"`. Each day has `role="gridcell"`, `aria-selected`, `aria-disabled` and an `aria-label` with the full date, followed by "Range start" or "Range end" for the ends of a range. Days of the displayed month have an `id` (the date timestamp). With a day template, the cell is described by the template content through `aria-describedby`.
- Months view: the items are in a `role="row"` element; each month has `role="gridcell"`, an `id` (the date timestamp), `aria-selected` and an `aria-label` with the full month name and year.
- Years view: each year has `role="gridcell"`, an `id`, `aria-selected`, `aria-current` (whether it is the current year) and an `aria-label` with the full year.
- The visible text of the month and year items is `aria-hidden`; the label is announced instead.

### RTL support

The views have no right-to-left specific behavior. The arrow keys are not mirrored.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The years view always shows 15 years. | The page starts at a multiple of 15. |
| `Space` does not select in the months and years views. | Only `Enter` selects. Inside the calendar and the month picker, `Space` selects as well. |
| The standalone views have no paging buttons. | The page changes only through keyboard navigation (or through `date`/`viewDate`). |
| The years view has no `id` input. | |

## References

- [Calendar specification](specification.md)
- [Month picker specification](src/calendar/month-picker/specification.md)
- [Calendar README](README.md)
- [Calendar documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/calendar)
