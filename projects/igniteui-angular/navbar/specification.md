# Navbar specification

- [Navbar specification](#navbar-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Navigation-Bar-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igx-navbar` component is a toolbar placed above the application content. It shows a title, an optional action button on the left (for example a back or menu button) and any actions on the right. It supports parent-child navigation patterns in an application.

### Objectives

Provide a templatable, toolbar-like area at the top of the screen for high-level application navigation, with a minimal API. The navbar is mobile-first but works equally well on desktop.

### Acceptance criteria

1. The developer can set a title or provide custom title content.
2. The developer can show an action button with an icon and handle its click.
3. The developer can replace the action button with custom content.
4. The developer can add action content on the right side.
5. The navbar renders as a navigation landmark labeled by its title.

## User stories

### End-user stories

1. As an end user, I want a back button, so that I can return to the previous view.
2. As an end user, I want a title, so that I know which page I am on.
3. As an end user, I want action buttons, so that I can navigate to other pages.
4. As an end user, I want a search in the navbar, so that I can find content more easily.

### Developer stories

1. As a developer, I want a title, so that I can tell users which page they are on.
2. As a developer, I want a back or menu button, so that users can go to the previous view or open a menu.
3. As a developer, I want to show or hide the action button, so that it is shown only when it applies (for example, when the user can go back).
4. As a developer, I want a custom action element, so that I can define a different interaction than the default one.
5. As a developer, I want to add action icons and other content, such as a search input, on the right side.
6. As a developer, I want custom title content, such as a logo.

## Functionality

### End-user experience

The navbar has three areas:

1. Left: the action button (an icon) or the custom action content.
2. Middle: the title (an `h1`) or the custom title content.
3. Right: any projected content, such as icons, buttons or a search input.

Clicking the action button emits the `action` event.

### Developer experience

```html
<igx-navbar
    [title]="currentView"
    actionButtonIcon="arrow_back"
    [isActionButtonVisible]="canGoBack()"
    (action)="navigateBack()">
    <igx-icon>search</igx-icon>
    <igx-icon>more_vert</igx-icon>
</igx-navbar>
```

Custom action and title content:

```html
<igx-navbar>
    <igx-navbar-action>
        <button igxIconButton="flat" (click)="drawer.toggle()">
            <igx-icon>menu</igx-icon>
        </button>
    </igx-navbar-action>
    <igx-navbar-title>
        <img src="logo.svg" alt="My App" />
    </igx-navbar-title>
</igx-navbar>
```

The default action button is shown only when `actionButtonIcon` is set, `isActionButtonVisible` is `true` and no custom action content is projected. Custom title content replaces the `title`.

### Localization

None. The navbar has no resource strings; all texts are set by the developer.

### Keyboard navigation

None. The navbar does not handle keys. The default action button is an icon that responds to clicks only; use custom action content with a button for keyboard access. Projected content follows the native tab order.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-navbar-{n}` | The `id` attribute of the navbar. |
| `title` | `string` | `undefined` | The title text. Ignored when custom title content is projected. |
| `titleId` | `string` | `igx-navbar-title-{n}` | The `id` of the built-in title element, referenced by `aria-labelledby`. |
| `actionButtonIcon` | `string` | `undefined` | The name of the action button icon. The button is not shown when it is not set. |
| `isActionButtonVisible` | `boolean` | `true` | Whether the action button is shown. Reads `false` when `actionButtonIcon` is not set or custom action content is projected. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `action` | `EventEmitter<IgxNavbarComponent>` | Emitted when the default action button is clicked. The argument is the navbar. |

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `isTitleContentVisible` | `boolean` | Whether custom title content is projected. Read-only. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-navbar-action`, `[igxNavbarAction]` | Content projection | Custom content of the left area. Replaces the default action button. |
| `igx-navbar-title`, `[igxNavbarTitle]` | Content projection | Custom content of the middle area. Replaces the `title`. |
| Default content | Content projection | Content of the right area. |

`IGX_NAVBAR_DIRECTIVES` contains the component and both directives. `IgxNavbarModule` is kept for backward compatibility.

### Theming

The navbar is styled with `navbar-theme()` and applied with the `tokens()` mixin. The theme controls the background, the text color, the border color, the shadow and the idle and hover icon colors.

## Accessibility

### ARIA support

- The navbar renders a `nav` element with `role="navigation"`.
- The `nav` element has `aria-labelledby` set to `titleId`; the built-in title `h1` has that `id`.

### RTL support

The left area is at the inline start and the right area at the inline end of the navbar, so they swap sides in right-to-left documents.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Default action button is not focusable | It is an `igx-icon` with a click handler. Use `igx-navbar-action` with a button for keyboard users. |
| `aria-labelledby` with a custom title | The `igx-navbar-title` directive does not get the `titleId`; set `id="{{ titleId }}"` on the custom content, or `titleId` to its id. |
| No navigation logic | The navbar does not track pages or history; the developer handles `action`. |
| No scroll behavior | The navbar does not hide on scroll; it is positioned by the application. |

## References

- [Navbar documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/navbar)
- [Navigation Drawer specification](../navigation-drawer/specification.md)
