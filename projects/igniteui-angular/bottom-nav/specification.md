# Bottom Navigation specification

- [Bottom Navigation specification](#bottom-navigation-specification)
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
    - [Routing](#routing)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Event arguments](#event-arguments)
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
| 1 | 2026-12-02 | Moved from the wiki (Bottom-Nav-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-bottom-nav` organizes the content of an app into screens or modes and lets the user switch between them from a bar of headers fixed to the bottom of the viewport. It contains `igx-bottom-nav-item` components. Each item wraps an `igx-bottom-nav-header`, which holds an icon and/or a label, and an optional `igx-bottom-nav-content`, which holds the content of the screen. The bottom navigation can also be used without contents, as a navigation bar integrated with a router.

### Objectives

- Follow a mobile-first approach that suits hybrid applications.
- Select a header and show its content.
- Show the selected, unselected and disabled states of the items.
- Let the developer template the header with an icon, a label and, for example, a badge that indicates updates.
- Let the developer select an item through code.
- Support navigation with a router, without contents.

### Acceptance criteria

1. The bottom navigation lays out its headers by itself, distributing them evenly across the bar.
2. Items can be disabled.
3. Headers can be templated with an icon and a label.
4. The content can contain arbitrary HTML.
5. Clicking a header selects its item and shows its content.
6. Only one item is selected at a time; the states of the headers and the contents are in sync.
7. The selection can be changed through `selectedIndex` or the `selected` input of an item, and the change can be canceled.

## User stories

### End-user stories

- As an end user, I want to switch between contents by clicking the header of an item.
- As an end user, I want to tell apart the selected, unselected and disabled items.
- As an end user, I want to know which content each header leads to, from a clear label and/or icon.
- As an end user, I want to be notified through the headers of updates in one or more of the contents.

### Developer stories

- As a developer, I want to show several items (typically 3 to 5) with their contents in a bottom navigation.
- As a developer, I want to customize each header with a label, an icon, or both.
- As a developer, I want to show updates in an item with a badge in its header.
- As a developer, I want to set the selected item through code and react to selection changes.
- As a developer, I want to disable some items.
- As a developer, I want the headers to be distributed evenly across the bar.
- As a developer, I want to use the bottom navigation with a router instead of contents.

## Functionality

### End-user experience

The headers are shown in a bar, `56px` high, fixed to the bottom of the viewport. The headers share the width of the bar evenly, each between `80px` and `168px` wide, and are centered in the bar. Each header shows an icon above a single-line label; a label that does not fit is truncated with an ellipsis. The selected header uses the selected colors. A disabled header is dimmed and cannot be clicked. Only the content of the selected item is displayed, above the bar.

Three items with icons only:

![Three items with icons only](https://i.ibb.co/x2j8pJQ/Bottom-nav-3-items-icons-only.png)

Four items, one with a badge with a number:

![Item with a numeric badge](https://i.ibb.co/c2qKVFW/Bottom-nav-4-items-badge-with-a-number.png)

An item with a simple badge:

![Item with a simple badge](https://i.ibb.co/TT7Ltmm/Bottom-nav-4-items-simple-badge.png)

Five items with labels and icons in selected, unselected and disabled states:

![Selected, unselected and disabled items](https://i.ibb.co/gwBshMG/Bottom-nav-5-items-with-labels-and-icons-states.png)

An item with a truncated label:

![Truncated label](https://i.ibb.co/BNP6gft/Bottom-nav-truncated-label.png)

### Developer experience

Import `IGX_BOTTOM_NAV_DIRECTIVES` (or `IgxBottomNavModule`) from `igniteui-angular/bottom-nav`.

```html
<igx-bottom-nav [(selectedIndex)]="index" (selectedItemChange)="onItemChange($event)">
    <igx-bottom-nav-item>
        <igx-bottom-nav-header>
            <igx-icon igxBottomNavHeaderIcon>library_music</igx-icon>
            <span igxBottomNavHeaderLabel>Songs</span>
        </igx-bottom-nav-header>
        <igx-bottom-nav-content>Songs content</igx-bottom-nav-content>
    </igx-bottom-nav-item>
    <igx-bottom-nav-item [disabled]="true">
        <igx-bottom-nav-header>
            <igx-icon igxBottomNavHeaderIcon>video_library</igx-icon>
            <span igxBottomNavHeaderLabel>Movies</span>
        </igx-bottom-nav-header>
        <igx-bottom-nav-content>Movies content</igx-bottom-nav-content>
    </igx-bottom-nav-item>
</igx-bottom-nav>
```

- When items have contents and no item is selected initially, the first item is selected (`selectedIndex` is `0`). Without contents, `selectedIndex` is `-1` until an item is selected.
- An item with `selected` set to `true` sets `selectedIndex` to its index. Deselecting the last selected item sets `selectedIndex` to `-1`.
- Changing `selectedIndex` emits `selectedIndexChanging` (cancelable; `newIndex` can be changed), then `selectedIndexChange` and `selectedItemChange`.
- When items are added or removed, the item marked as `selected` is selected; otherwise the selection stays on the same index, or moves to the last item when the index is out of range.
- Clicking a header selects its item only when the item has a content.
- The content transition is not animated by default (`disableAnimation` is `true`).

### Routing

Without contents, the headers can drive a router. The component is not tied to a particular router; the selection is bound to the router state:

```html
<router-outlet></router-outlet>

<igx-bottom-nav>
    <igx-bottom-nav-item routerLinkActive #rla1="routerLinkActive" [selected]="rla1.isActive">
        <igx-bottom-nav-header routerLink="/view1">
            <igx-icon igxBottomNavHeaderIcon>folder</igx-icon>
            <span igxBottomNavHeaderLabel>View 1</span>
        </igx-bottom-nav-header>
    </igx-bottom-nav-item>
    <igx-bottom-nav-item routerLinkActive #rla2="routerLinkActive" [selected]="rla2.isActive">
        <igx-bottom-nav-header routerLink="/view2">
            <igx-icon igxBottomNavHeaderIcon>folder</igx-icon>
            <span igxBottomNavHeaderLabel>View 2</span>
        </igx-bottom-nav-header>
    </igx-bottom-nav-item>
</igx-bottom-nav>
```

### Localization

The bottom navigation has no resource strings. The labels are provided by the developer.

### Keyboard navigation

The bottom navigation has no keyboard handling of its own. Only the header and the content of the selected item are in the tab sequence (`tabindex="0"`); the other headers and contents have `tabindex="-1"`.

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves the focus to or from the selected header and the selected content. |

## API

### Inputs

`IgxBottomNavComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `selectedIndex` | `number` | `0` when the items have contents, otherwise `-1` | The index of the selected item. Supports two-way binding. |
| `disableAnimation` | `boolean` | `true` | Disables the transition animation of the contents. |

`IgxBottomNavItemComponent`:

| Name | Type | Default | Description |
|---|---|---|---|
| `selected` | `boolean` | `false` | Whether the item is selected. Supports two-way binding. |
| `disabled` | `boolean` | `false` | Whether the item is disabled. |

### Outputs

`IgxBottomNavComponent`:

| Name | Type | Description |
|---|---|---|
| `selectedIndexChanging` | `EventEmitter<ITabsSelectedIndexChangingEventArgs>` | Emitted before the selected index changes. Cancelable. |
| `selectedIndexChange` | `EventEmitter<number>` | Emitted after the selected index changes. |
| `selectedItemChange` | `EventEmitter<ITabsSelectedItemChangeEventArgs>` | Emitted after the selected item changes. |

`IgxBottomNavItemComponent`:

| Name | Type | Description |
|---|---|---|
| `selectedChange` | `EventEmitter<boolean>` | Emitted when `selected` changes. |

### Methods

None.

### Properties

`IgxBottomNavComponent`:

| Name | Type | Description |
|---|---|---|
| `items` | `QueryList<IgxTabItemDirective>` | The items of the bottom navigation. |
| `selectedItem` | `IgxTabItemDirective` | Read-only. The selected item, or `null` when no item is selected. |

### Event arguments

| Name | Members | Description |
|---|---|---|
| `ITabsSelectedIndexChangingEventArgs` | `owner: IgxTabsDirective`, `cancel: boolean`, `oldIndex: number`, `newIndex: number` | Set `cancel` to `true` to keep the current selection, or change `newIndex` to select another item. |
| `ITabsSelectedItemChangeEventArgs` | `owner: IgxTabsDirective`, `oldItem: IgxTabItemDirective`, `newItem: IgxTabItemDirective` | The previous and the new selected item. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-bottom-nav` | None | The bottom navigation component (`IgxBottomNavComponent`). |
| `igx-bottom-nav-item` | None | An item (`IgxBottomNavItemComponent`). Holds one header and an optional content. |
| `igx-bottom-nav-header` | None | The header of an item (`IgxBottomNavHeaderComponent`). Projects any content, for example an icon, a label and a badge. |
| `igx-bottom-nav-content` | None | The content of an item (`IgxBottomNavContentComponent`). Displayed only when its item is selected. |
| `igxBottomNavHeaderIcon` / `igx-bottom-nav-header-icon` | None | Marks the icon of a header (`IgxBottomNavHeaderIconDirective`) for styling. |
| `igxBottomNavHeaderLabel` / `igx-bottom-nav-header-label` | None | Marks the label of a header (`IgxBottomNavHeaderLabelDirective`) for styling. Applies `IgxNoTypographyDirective`. |
| `IGX_BOTTOM_NAV_DIRECTIVES` | None | The components and directives above for standalone imports. |
| `IgxBottomNavModule` | None | `NgModule` that exports `IGX_BOTTOM_NAV_DIRECTIVES`, kept for backwards compatibility. |

### Theming

The bottom navigation is styled with `bottom-nav-theme()`, which sets the bar `$background`, `$border-color` and `$shadow`, and the `$icon-color`, `$label-color`, `$icon-selected-color`, `$label-selected-color`, `$icon-disabled-color` and `$label-disabled-color`. Setting the background derives the idle colors; the icon and label colors derive each other. The headers get the `igx-bottom-nav__menu-item--selected` and `igx-bottom-nav__menu-item--disabled` modifier classes.

## Accessibility

### ARIA support

- The headers container has `role="tablist"` and `aria-orientation="horizontal"`.
- Each header has `role="tab"`, `aria-selected`, `aria-disabled`, and, when the item has a content, an `id` and `aria-controls` with the id of the content.
- Each content has `role="tabpanel"`, an `id`, and `aria-labelledby` with the id of its header.
- The ids are generated as `igx-bottom-nav-header-<n>` and `igx-bottom-nav-content-<n>`, unless the header already has an `id`.

### RTL support

The bar uses logical CSS properties. When the content transition is animated (`disableAnimation` is `false`), the slide direction is reversed in RTL.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No arrow-key navigation between the headers. | Only the selected header is focusable, and the headers do not handle `Enter`, `Space` or the arrow keys. |
| The bar is fixed to the bottom of the viewport. | Leave room below the content of the page for the `56px` bar. |
| The label is shown on a single line. | Longer labels are truncated with an ellipsis. |
| Clicking a header selects its item only when the item has a content. | Without contents, bind `selected` to the router state. |
| The badge has no built-in placement in the header. | Position it with CSS inside the header. |
| The bottom navigation does not hide or show itself on scroll. | |

## References

- [Bottom Navigation documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/tabbar)
- [Tabs specification](../tabs/specification.md)
- [Material Design bottom navigation](https://m2.material.io/components/bottom-navigation)
