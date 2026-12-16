# Tabs specification

- [Tabs specification](#tabs-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Tabs-Specification) and updated to the current implementation (22.4.0) |

## Overview

The tabs component (`igx-tabs`) organizes similar content into views and lets the user switch between them. It contains tab items (`igx-tab-item`); each item has a header (`igx-tab-header`) and, optionally, content (`igx-tab-content`). The header can hold a label, an icon, a prefix, a suffix or any other content.

By default, the headers are in a row above the content. With `headerPosition` set to `start` or `end`, they are in a column before or after the content. The headers scroll when they do not fit.

The tabs can also be used as a tab strip for routing: the items have no content, and the selection follows the router.

### Objectives

- Select a tab header and view its content.
- Show the selected, unselected and disabled states of the tabs.
- Align the headers to the start, end or center, or justify them.
- Place the headers above the content, or in a column at its start or end.
- Template the header with an icon, a label, a prefix and a suffix (for example a close button).
- Scroll the headers when they do not fit.
- Navigate the tabs with the keyboard.
- Wrap long labels to a second line.

### Acceptance criteria

1. The tabs render a header for every `igx-tab-item` and the content of the selected item.
2. The headers can be scrolled with the scroll buttons when they do not fit.
3. A tab item can be disabled.
4. A tab header can contain an icon, a label, a prefix, a suffix or any content.
5. A tab content can contain any HTML.
6. The selected tab can be set from code, through `selectedIndex` or the item `selected`.
7. The end user can select a tab by clicking its header or with the keyboard.
8. The selected and disabled states of the headers and the contents are synchronized.
9. The headers can be placed above the content or in a column at its start or end.

## User stories

### End-user stories

As an end user, I want to:

- switch between the tabs by clicking their headers;
- scroll to the tab headers that do not fit in the tabs;
- see tab headers with a label, an icon or both, and a close button;
- tell the selected, unselected and disabled tabs apart;
- see the tab headers in a row or in a column;
- close tabs, removing their headers (application logic).

### Developer stories

As a developer, I want to:

- display several tab items with their contents;
- customize each tab header with a label, an icon or both;
- set the selected tab from code;
- align the tab headers to the start, end or center, or justify them so that they share the width of the tabs;
- turn the content transition animation on and off;
- add a suffix, such as a close icon, to the tab header (closing a tab is application logic);
- disable some tabs;
- wrap long labels to a second line, truncated with an ellipsis when they are longer;
- place the tab headers in a column at the start or end of the content;
- use the tabs as a tab strip for routing.

## Functionality

### End-user experience

- The selected header has an active indicator: under it in a row of headers, and on the side of the column next to the content in a column of headers. The indicator moves to the newly selected header with a transition.
- Clicking a header that has content selects its tab. The previous content slides out and the new one in, in the direction of the selected tab, unless `disableAnimation` is set. Disabled headers do not react to the pointer.
- Alignment (`tabAlignment`): `start`, `end` and `center` size the headers to their content, within the minimum and maximum width of a header; `justify` gives all headers an equal share of the width (or of the free height in a column).
- Scrolling: when the headers do not fit, scroll buttons appear at both ends of the headers (above and below a column). A scroll button is disabled when there is nothing to scroll to in its direction. A scroll button scrolls to the next header that is not fully visible. A selected header that is partially visible is scrolled into view, as is a header focused with the keyboard; a header wider than the visible area is scrolled so that its start is visible. When hidden tabs become visible, for example in a dialog, the selected header is scrolled into view.
- Header position (`headerPosition`): with `start` or `end` the headers are in a column before or after the content. The column is as wide as its widest header, within the header width limits, and the content takes the rest of the width. The column scrolls when the tabs have a height and the headers do not fit.
- Long header labels wrap to a second line and are truncated with an ellipsis after it.

Design hand-off: [Tabs (Figma)](https://www.figma.com/file/ehPlFd2vk3t60b22mXpqoJ/Tabs?node-id=0%3A1)

- [Start, center and end alignment](https://i.ibb.co/9yL5Fy7/alignment-tabs.png)
- [Justify alignment](https://i.ibb.co/nRsbJ60/Fluid-Tab-Type-text-only-with-all-states.png)
- [Icon-only headers](https://i.ibb.co/mDRTmF4/Tabs-icon-only.png)
- [Text and icon stacked vertically](https://i.ibb.co/PcXCJK9/Tabs-text-and-icon-stacked-vertically.png)
- [Text and icon stacked horizontally](https://i.ibb.co/HYXqhGg/Content-fit-Tab-Type-text-and-icon-stacked-horizontally.png)
- [Headers with a close button suffix](https://i.ibb.co/kyBKG80/Tabs-suffix-close-button.png)
- [Label wrapped to a second line](https://i.ibb.co/YNkrJkJ/Tabs-second-line-text.png)
- [Headers in a column at the start](https://github.com/user-attachments/assets/281bb59c-68fc-42f8-bfbe-c6ccb7006106)
- [Headers in a column at the end](https://github.com/user-attachments/assets/ebe7f0c8-a027-4ebe-8b9b-0aa409288f23)
- [Headers at the start in a right-to-left layout](https://github.com/user-attachments/assets/3ea632a8-51f9-4ad7-9197-33aaaef28eee)
- [A column of headers that scrolls](https://github.com/user-attachments/assets/eced78c3-a31a-4e1b-a74b-cb8aac71a190)

### Developer experience

Import `IGX_TABS_DIRECTIVES` (standalone) or `IgxTabsModule`.

```html
<igx-tabs [(selectedIndex)]="index" tabAlignment="justify">
    <igx-tab-item>
        <igx-tab-header>
            <igx-icon igxTabHeaderIcon>folder</igx-icon>
            <span igxTabHeaderLabel>Tab 1</span>
            <igx-icon igxSuffix (click)="close(0)">close</igx-icon>
        </igx-tab-header>
        <igx-tab-content>Tab 1 content</igx-tab-content>
    </igx-tab-item>
    <igx-tab-item [disabled]="true">
        <igx-tab-header><span igxTabHeaderLabel>Tab 2</span></igx-tab-header>
        <igx-tab-content>Tab 2 content</igx-tab-content>
    </igx-tab-item>
</igx-tabs>
```

Headers in a column at the start of the content; give the tabs a height so that the column can scroll:

```html
<igx-tabs headerPosition="start" style="height: 320px">...</igx-tabs>
```

Tab strip for routing. The items have no content, so clicking a header does not select it; the selection is bound to the router state:

```html
<igx-tabs>
    <igx-tab-item routerLinkActive #rla1="routerLinkActive" [selected]="rla1.isActive">
        <igx-tab-header routerLink="/view1"><span igxTabHeaderLabel>View 1</span></igx-tab-header>
    </igx-tab-item>
    ...
</igx-tabs>
<router-outlet></router-outlet>
```

- When no item is `selected` and the items have content, the first tab is selected. Without content, `selectedIndex` stays `-1`.
- When tabs are added or removed, the tab marked `selected` is selected; otherwise the same index stays selected, or the last tab when the index is out of range.
- `selectedIndexChanging` can cancel the change or change `newIndex`.
- `activation="manual"` makes the arrow keys, `Home` and `End` only move the focus; `Enter` or `Space` selects the focused tab.
- Changing `headerPosition` at runtime keeps the selected tab and the focus and does not emit selection events.

### Localization

None. The tabs have no resource strings.

### Keyboard navigation

The keys work on a focused tab header. The arrow keys, `Home` and `End` skip disabled tabs, and the arrow keys wrap around at the ends. With `activation="auto"` (the default), the newly focused tab is also selected. The focused header is scrolled into view. A held arrow key keeps moving the focus. The header ignores these keys when they are pressed with `Alt`, `Ctrl`, `Meta` or `Shift`, or in an `input`, `textarea` or `select` inside the header.

| Keys | Description |
|---|---|
| `Tab` | Moves the focus into the headers, on the selected tab header, and from there to the selected tab content. |
| `ArrowRight` / `ArrowLeft` | Row of headers: focuses the next / previous tab. Swapped in RTL. |
| `ArrowDown` / `ArrowUp` | Column of headers: focuses the next / previous tab and prevents the page scroll. Not swapped in RTL. |
| `Home` / `End` | Focuses the first / last enabled tab. |
| `Enter` / `Space` | With `activation="manual"`, selects the focused tab. Prevents the default action in both modes. |

## API

### Inputs

`IgxTabsComponent` (`igx-tabs`)

| Name | Type | Default | Description |
|---|---|---|---|
| `selectedIndex` | `number` | `0` when the items have content and none is `selected`, otherwise `-1` | The index of the selected tab. Supports two-way binding. |
| `tabAlignment` | `string \| IgxTabsAlignment` (`'start' \| 'end' \| 'center' \| 'justify'`) | `'start'` | The alignment of the headers. |
| `headerPosition` | `IgxTabsHeaderPosition` (`'top' \| 'start' \| 'end'`) | `'top'` | The side of the content on which the headers are placed. `start` and `end` follow the text direction. |
| `activation` | `'auto' \| 'manual'` | `'auto'` | Whether keyboard navigation selects the focused tab (`auto`) or only focuses it (`manual`). |
| `disableAnimation` | `boolean` | `false` | Turns off the transition animation of the contents. |

`IgxTabItemComponent` (`igx-tab-item`)

| Name | Type | Default | Description |
|---|---|---|---|
| `selected` | `boolean` | `false` | Whether the tab is selected. Supports two-way binding with `selectedChange`. |
| `disabled` | `boolean` | `false` | Whether the tab is disabled. |

### Outputs

`IgxTabsComponent`

| Name | Type | Description |
|---|---|---|
| `selectedIndexChanging` | `EventEmitter<ITabsSelectedIndexChangingEventArgs>` | Emitted before the selected index changes. Arguments: `owner`, `oldIndex`, `newIndex` (writable), `cancel`. |
| `selectedIndexChange` | `EventEmitter<number>` | Emitted when the selected index changes. |
| `selectedItemChange` | `EventEmitter<ITabsSelectedItemChangeEventArgs>` | Emitted when the selected tab item changes. Arguments: `owner`, `oldItem`, `newItem`. Not emitted for the initial selection. |

`IgxTabItemComponent`

| Name | Type | Description |
|---|---|---|
| `selectedChange` | `EventEmitter<boolean>` | Emitted when the `selected` state of the item changes. |

### Methods

None.

### Properties

`IgxTabsComponent`

| Name | Type | Description |
|---|---|---|
| `items` | `QueryList<IgxTabItemDirective>` | The tab items. |
| `selectedItem` | `IgxTabItemDirective` | The selected tab item, or `null` (read-only). |

Exported types: `IgxTabsAlignment`, `IgxTabsHeaderPosition`, `ITabsSelectedIndexChangingEventArgs`, `ITabsSelectedItemChangeEventArgs`, `IgxTabsDirective`, `IgxTabItemDirective`, `IgxTabHeaderDirective`, `IgxTabContentDirective`, `IGX_TABS_DIRECTIVES`, `IgxTabsModule`.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-tab-item` | None | A tab. Holds one `igx-tab-header` and, optionally, one `igx-tab-content`. |
| `igx-tab-header` | None | The tab header. Its content is projected between the prefix and the suffix. |
| `igx-tab-content` | None | The tab content. Rendered only while the tab is selected or animating out. |
| `[igxTabHeaderIcon]`, `igx-tab-header-icon` | None | Marks the icon of a tab header for styling. |
| `[igxTabHeaderLabel]`, `igx-tab-header-label` | None | Marks the label of a tab header for styling. Opts out of the global typography classes. |
| `[igxPrefix]`, `igx-prefix` | None | Content before the header content. |
| `[igxSuffix]`, `igx-suffix` | None | Content after the header content, for example a close button. |

### Theming

The tabs are styled with the `tabs-theme()` Sass function, which covers the header background, the item colors in the default, hover, selected and disabled states, the active indicator, the scroll buttons and the content.

## Accessibility

### ARIA support

- The header wrapper has `role="tablist"` and `aria-orientation`: `horizontal` in a row and `vertical` in a column.
- Each `igx-tab-header` has `role="tab"`, `aria-selected`, `aria-disabled` and `tabindex` (`0` for the selected tab, `-1` for the others). When the item has content, the header gets an `id` and `aria-controls` with the `id` of the content.
- Each `igx-tab-content` has `role="tabpanel"`, `tabindex` (`0` when selected, `-1` otherwise), an `id` and `aria-labelledby` with the `id` of its header.
- The scroll buttons have `tabindex="-1"`.

### RTL support

The row of headers is mirrored in right-to-left layouts: the scroll buttons are mirrored, scrolling and the content animation follow the direction, and `Arrow Right` and `Arrow Left` are swapped. `start` and `end` follow the text direction, so `start` places the column of headers on the right. `Arrow Up` and `Arrow Down` are not swapped in a column.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| A column of headers needs a height to scroll. | Without a height, set on `igx-tabs` or given by its container, the tabs are as tall as the headers or the selected content, whichever is taller. |
| The content keeps its horizontal slide animation in every header position. | `disableAnimation` turns it off. The animation cannot be customized. |
| A column of headers is placed beside the tab content only. | With routing, the `router-outlet` is outside `igx-tabs`, so the application places it beside the headers. |
| Clicking a header without content does not select it. | In a routing tab strip, bind `selected` to the router state. |
| The scroll buttons have no accessible name and are not focusable. | Keyboard users scroll by moving the focus between the headers. |
| There is no overflow menu for the headers that do not fit. | The headers are only scrolled. |

## References

- [Tabs documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/tabs)
- [Material Design tabs](https://m3.material.io/components/tabs)
- [WAI-ARIA tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)
- [README](README.md)
