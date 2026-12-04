# Paginator specification

- [Paginator specification](#paginator-specification)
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
    - [Page size selector](#page-size-selector)
    - [Page navigation](#page-navigation)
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
| 1 | 2026-12-02 | Moved from the wiki (Grid-Paging-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-paginator` (`IgxPaginatorComponent`) splits a set of records into pages. It shows the current page and the total number of pages, lets the user move between pages, and lets the user choose how many records a page shows. It works on its own or inside the grids (`igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` and their row islands), which use it for their paging feature.

The paginator does not slice data itself. It keeps the paging state (`page`, `perPage`, `totalRecords`, `totalPages`) and emits events that the host (for example a grid or the application) uses to show the matching records.

By default it renders two built-in parts:

- `igx-page-size` (`IgxPageSizeSelectorComponent`) – a label and a select to choose the records per page.
- `igx-page-nav` (`IgxPageNavigationComponent`) – first, previous, next and last page buttons and the "page of total" text.

The default content can be replaced with `igx-paginator-content` (`IgxPaginatorContentDirective`).

### Objectives

- Show the current page and the total number of pages.
- Let users move to the first, previous, next and last page.
- Let users choose the number of records per page.
- Let developers replace the layout with custom content that uses the paginator API.

### Acceptance criteria

1. `totalPages` is `ceil(totalRecords / perPage)`.
2. The navigation text shows `<page + 1> of <totalPages>`, and `1 of 1` when there are no records.
3. The first and previous buttons are disabled on the first page; the next and last buttons are disabled on the last page.
4. Changing `perPage` keeps the current page in range and adds the new value to the select options.
5. Paging can be cancelled through the `paging` event.
6. The labels and button texts are localizable.
7. When `igx-paginator-content` is projected, the default page size selector and navigation are not rendered.

## User stories

### End-user stories

- As an end user, I want to see which page I am on and how many pages there are.
- As an end user, I want to go to the first, previous, next or last page with buttons.
- As an end user, I want to choose how many records a page shows.

### Developer stories

- As a developer, I want to set the number of records per page and the page size options.
- As a developer, I want to set the total number of records, for example for remote data, so that the number of pages is right.
- As a developer, I want to be notified before and after the page changes and to cancel a page change.
- As a developer, I want to provide my own paginator layout, reusing the built-in page size selector and page navigation where needed.
- As a developer, I want to localize the paginator texts and style it with a theme.

## Functionality

### End-user experience

- The page size selector is at the start of the paginator: the "Items per page" label followed by a select with the options.
- The page navigation is at the end: first page, previous page, the "`<page>` of `<total>`" text, next page and last page.
- Inside a grid, the paginator is displayed at the bottom of the grid. See the grid paging documentation for the grid behavior.

### Developer experience

Standalone use:

```html
<igx-paginator
    [totalRecords]="total"
    [perPage]="perPage"
    [selectOptions]="[10, 25, 50, 100]"
    (perPageChange)="perPage = $event"
    (pageChange)="loadPage($event)">
</igx-paginator>
```

Custom content, reusing the built-in parts:

```html
<igx-paginator #paginator [totalRecords]="20">
    <igx-paginator-content>
        <igx-page-size></igx-page-size>
        <button igxButton="flat" [disabled]="paginator.isFirstPage" (click)="paginator.previousPage()">PREV</button>
        <span>Page {{ paginator.page + 1 }} of {{ paginator.totalPages }}</span>
        <button igxButton="flat" [disabled]="paginator.isLastPage" (click)="paginator.nextPage()">NEXT</button>
    </igx-paginator-content>
</igx-paginator>
```

Paging in a child grid of a hierarchical grid uses the `*igxPaginator` structural directive on the row island:

```html
<igx-row-island key="childData">
    <igx-paginator *igxPaginator></igx-paginator>
</igx-row-island>
```

Behavior details:

- `page` is zero-based. Setting it emits `paging` (cancelable), then `pageChange` and `pagingDone`. Negative values and values greater than `totalPages` are ignored.
- `paginate(index)` ignores indexes outside `0` to `totalPages - 1`.
- Setting `perPage` emits `perPageChange`, recalculates `totalPages` and moves to the last page when the current page is out of range. Negative values are ignored.
- Setting `totalRecords` recalculates `totalPages` and resets `page` to `0` when it is greater than `totalPages`.
- `selectOptions` are sorted and made unique, and the current `perPage` is always one of them.

### Localization

The paginator uses `IPaginatorResourceStrings`. Set `resourceStrings` to override some or all of them; the rest keep the current global values and follow global i18n changes.

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_paginator_label` | `Items per page` | The page size selector label. |
| `igx_paginator_pager_text` | `of` | The text between the current page and the total pages. |
| `igx_paginator_first_page_button_text` | `Go to first page` | The `title` and `aria-label` of the first page button. |
| `igx_paginator_previous_page_button_text` | `Previous page` | The `title` and `aria-label` of the previous page button. |
| `igx_paginator_next_page_button_text` | `Next page` | The `title` and `aria-label` of the next page button. |
| `igx_paginator_last_page_button_text` | `Go to last page` | The `title` and `aria-label` of the last page button. |

### Keyboard navigation

The paginator has no keyboard handlers of its own. Its parts are native buttons and an `igx-select`.

| Keys | Description |
|---|---|
| `Tab` / `Shift + Tab` | Moves focus between the page size select and the enabled navigation buttons. Disabled buttons are skipped. |
| `Enter` / `Space` | Activates the focused navigation button. |
| Select keys | The page size select follows the `igx-select` keyboard navigation. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `page` | `number` | `0` | The current, zero-based page. |
| `perPage` | `number` | `15` | The number of records per page. |
| `totalRecords` | `number` | `undefined` | The total number of records. |
| `selectOptions` | `number[]` | `[5, 10, 15, 25, 50, 100, 500]` | The options of the page size select. `perPage` is added when missing. |
| `overlaySettings` | `OverlaySettings` | `{}` | The overlay settings of the page size select. Merged with the current settings. |
| `resourceStrings` | `IPaginatorResourceStrings` | Current global resource strings | Overrides the paginator texts. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `paging` | `EventEmitter<IPageCancellableEventArgs>` | Emitted before the page changes, with `current` and `next`. Set `cancel` to `true` to keep the page. |
| `pageChange` | `EventEmitter<number>` | Emitted after the page changes, with the new page. |
| `pagingDone` | `EventEmitter<IPageEventArgs>` | Emitted after the page changes, with `previous` and `current`. |
| `perPageChange` | `EventEmitter<number>` | Emitted after `perPage` changes, with the new value. |

### Methods

| Signature | Description |
|---|---|
| `nextPage(): void` | Goes to the next page, unless the paginator is on the last page. |
| `previousPage(): void` | Goes to the previous page, unless the paginator is on the first page. |
| `paginate(val: number): void` | Goes to the page with the given zero-based index, if it is in range. |

### Properties

| Name | Type | Description |
|---|---|---|
| `totalPages` | `number` | The number of pages, calculated from `totalRecords` and `perPage`. |
| `isFirstPage` | `boolean` | Read-only. `true` when `page` is `0`. |
| `isLastPage` | `boolean` | Read-only. `true` when `page + 1 >= totalPages`. |
| `nativeElement` | `HTMLElement` | Read-only. The host element. |

### Page size selector

`igx-page-size` (`IgxPageSizeSelectorComponent`) renders a label and an `igx-select` bound to `perPage` and `selectOptions` of the parent paginator. It must be placed inside an `igx-paginator`.

| Name | Kind | Type | Description |
|---|---|---|---|
| `id` | Input | `string` | The host `id`. Defaults to `'igx-paginator-<n>'`. |
| `labelId` | Property | `string` | Read-only. The `id` of the label: `'<id>-label'`. |
| `paginator` | Property | `IgxPaginatorComponent` | The parent paginator. |

### Page navigation

`igx-page-nav` (`IgxPageNavigationComponent`) renders the first, previous, next and last page buttons and the page text. It must be placed inside an `igx-paginator`.

| Name | Kind | Type | Description |
|---|---|---|---|
| `role` | Input | `string` | The host `role`. Defaults to `'navigation'`. |
| `paginator` | Property | `IgxPaginatorComponent` | The parent paginator. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-paginator-content`, `[igxPaginatorContent]` | Content of `igx-paginator` | Custom paginator content. Replaces the default page size selector and page navigation. |
| `igx-page-size` | Inside `igx-paginator` | The built-in page size selector. |
| `igx-page-nav` | Inside `igx-paginator` | The built-in page navigation. |
| `*igxPaginator` | On `igx-paginator` inside `igx-row-island` | Marks the paginator template for the child grids of a hierarchical grid. |
| `IGX_PAGINATOR_DIRECTIVES` | Standalone import | Imports the paginator, the page size selector, the page navigation, `IgxPaginatorContentDirective` and `IgxPaginatorDirective`. |

### Theming

Use the `paginator-theme()` Sass function. It accepts `$foreground`, `$background`, `$border-color` and `$accent-color`. The paginator supports the `--ig-size` small, medium and large sizes. The parts are `igx-paginator`, `igx-paginator-content`, `igx-page-size` (with `__label` and `__select`) and `igx-page-nav` (with `__text`).

## Accessibility

### ARIA support

- `igx-page-nav` has `role="navigation"` (configurable through `role`).
- Each navigation button has `aria-label` and `title` from the resource strings, and `aria-disabled` that matches its `disabled` state.
- The page text has `aria-current="page"`.
- The select of `igx-page-size` is labelled by the label element through `aria-labelledby`.

### RTL support

The paginator uses logical properties, so the page size selector and the navigation swap sides in RTL. The navigation icons are mirrored in RTL.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No data slicing | The paginator keeps the paging state only. The grid or the application shows the matching records. |
| `page` range check | The `page` setter accepts values up to `totalPages` inclusive; `paginate()` limits the index to `totalPages - 1`. |
| Built-in parts need a paginator | `igx-page-size` and `igx-page-nav` inject the host `igx-paginator` and work only inside it. |
| Grid paging | Grid-specific paging, such as remote paging and the tree and hierarchical grid rules, is described with the grid paging feature. |

## References

- [Paginator documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/paginator)
- [Grid paging documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/paging)
