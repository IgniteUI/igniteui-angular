# Avatar specification

- [Avatar specification](#avatar-specification)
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
    - [Types](#types)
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
| 1 | 2026-12-02 | Moved from the wiki (Avatar-specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-avatar` shows a visual representation of a user, typically in a user profile, a list item or a toolbar. It shows an image, initials, an icon or custom content, in a square, rounded or circular shape and in three sizes.

### Objectives

- Provide an API for the most common use cases and leave the developer maximum flexibility.
- Support image, initials, icon and custom content.
- Support square, rounded and circular shapes, and small, medium and large sizes.

### Acceptance criteria

1. The avatar shows an image from a URL set with `src`.
2. The avatar shows up to two initials set with `initials`.
3. The avatar shows a Material icon set with `icon`.
4. The avatar shows projected content when no image, icon or initials are set.
5. The avatar has a `size` (`small`, `medium`, `large`) that changes its width and height.
6. The avatar has a `shape` (`square`, `rounded`, `circle`).
7. The colors of the avatar can be customized through its theme.

## User stories

### End-user stories

- As an end user, I want to see a visual representation of myself or of other users as an image, initials or an icon.

### Developer stories

- As a developer, I want to display an image, initials or an icon as an avatar by binding an input.
- As a developer, I want to show avatars in different sizes, for example large ones for profile screens and small ones for list items and toolbars.
- As a developer, I want to choose between square, rounded and circular avatars.
- As a developer, I want to customize the background and foreground colors of the avatar.
- As a developer, I want to project custom content in the avatar.

## Functionality

### End-user experience

The avatar always shows one of an image, initials, an icon or custom content. It is square, rounded or circular, and small, medium or large.

When more than one of `src`, `icon` and `initials` is set, the avatar picks its type in this order: image (`src`), icon (`icon`), initials (`initials`). When none is set, it shows the projected content (custom type). Initials are shown in uppercase and are cut to the first two characters. The image is rendered as the background image of an inner element and covers the avatar.

### Developer experience

Import `IgxAvatarComponent` (or `IgxAvatarModule`) from `igniteui-angular/avatar`.

```html
<igx-avatar initials="ZK" shape="circle" size="large"></igx-avatar>
<igx-avatar icon="person" shape="rounded"></igx-avatar>
<igx-avatar src="images/picture.jpg" size="medium"></igx-avatar>
<igx-avatar>
    <span>ABC</span>
</igx-avatar>
```

- `size` accepts `small`, `medium` and `large`; any other value is changed to `small`. When `size` is set, the avatar sets `--component-size` to `var(--ig-size-<size>)`. When it is not set, the avatar takes its size from the inherited `--ig-size` or the theme default.
- Each path segment of `src` is URI-encoded (`encodeURI`) before it is used, so a path with spaces or other special characters still loads.
- The type (and `aria-roledescription`) is computed on initialization.

### Localization

The avatar has no resource strings. `aria-label` (`avatar`) and `aria-roledescription` are English strings set by the component.

### Keyboard navigation

None. The avatar is not focusable.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-avatar-${n}` | The id of the avatar, bound to the `id` attribute of the host element. |
| `src` | `string` | `undefined` | The URL of the image. Takes precedence over `icon` and `initials`. |
| `initials` | `string` | `undefined` | The initials to show. Only the first two characters are rendered. |
| `icon` | `string` | `undefined` | The name of a Material icon to show. Takes precedence over `initials`. |
| `shape` | `'square' \| 'rounded' \| 'circle'` | `'square'` | The shape of the avatar. |
| `size` | `string \| IgxAvatarSize` | `'small'` | The size of the avatar: `small`, `medium` or `large`. Invalid values are changed to `small`. |
| `color` | `string` | `undefined` | **Deprecated** since 17.2.0; use `avatar-theme()`. Sets the `color` style of the host. |
| `bgColor` | `string` | `undefined` | **Deprecated** since 17.2.0; use `avatar-theme()`. Sets the `background` style of the host. |

### Outputs

None.

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `type` | `IgxAvatarType` | Read-only. The type of the avatar: `image`, `icon`, `initials` or `custom`. |
| `ariaLabel` | `string` | The `aria-label` of the host. Default `avatar`. |
| `role` | `string` | The `role` of the host. Default `img`. |
| `roleDescription` | `string` | The `aria-roledescription` of the host: `image avatar`, `icon avatar`, `initials avatar` or `custom avatar`. |
| `elementRef` | `ElementRef` | The host element. |

### Types

| Name | Values |
|---|---|
| `IgxAvatarSize` | `SMALL: 'small'`, `MEDIUM: 'medium'`, `LARGE: 'large'` |
| `IgxAvatarType` | `INITIALS: 'initials'`, `IMAGE: 'image'`, `ICON: 'icon'`, `CUSTOM: 'custom'` |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-avatar` | None | The avatar component (`IgxAvatarComponent`). Projected content is shown when the type is `custom`. |
| `IgxAvatarModule` | None | `NgModule` that exports `IgxAvatarComponent`, kept for backwards compatibility. |

### Theming

The avatar is styled with `avatar-theme()`, which sets the `$background`, the `$color` of the initials, the `$icon-color`, the `$border-radius` (used by the rounded shape) and the `$size`. The text and icon colors are derived from the background when not set. The host gets the `igx-avatar--rounded`, `igx-avatar--circle`, `igx-avatar--image`, `igx-avatar--icon` and `igx-avatar--initials` modifier classes.

## Accessibility

### ARIA support

The host has:

- `role="img"`.
- `aria-label="avatar"`.
- `aria-roledescription` that describes the type: `image avatar`, `icon avatar`, `initials avatar` or `custom avatar`.

### RTL support

The avatar has no direction-dependent behavior.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Only the first two characters of `initials` are shown. | |
| The type is computed once for `aria-roledescription`. | `aria-roledescription` is set on initialization and does not change when `src`, `icon` or `initials` change later. The rendered content does follow the current type. |
| The image is a CSS background image. | It has no `alt` text; the host `aria-label` describes the avatar. |
| Icons come from the Material icon font. | `icon` renders an `igx-icon` with the default family. |

## References

- [Avatar documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/avatar)
- [WAI-ARIA `img` role](https://www.w3.org/TR/wai-aria/#img)
