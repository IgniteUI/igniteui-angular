# Badge specification

- [Badge specification](#badge-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Badge-Specification) and updated to the current implementation (22.4.0) |
| 2 | 2026-12-21 | `role` and `label` are inputs, and `aria-label` is an input alias of `label` (#17851) |

## Overview

`igx-badge` is a small, rounded indicator that shows that there is an update or a status on a related item, such as an avatar, a navigation menu or a list item. It shows a value (text or number), an icon, or a minimal dot with no content, in a color that depends on its type.

### Objectives

- Indicate a status change of a related element.
- Support a value, an icon, custom content, or a dot with no content.
- Support types that indicate importance: `primary`, `info`, `success`, `warning` and `error`.
- Support rounded and square shapes, an outline, and small, medium and large sizes.

Design handoff in Figma: [Badge enhancements](https://www.figma.com/design/MXNCaAaRgt3XbXNG8vpbA8/Badge-Enhancements?node-id=300-17382&p=f&t=tVtRyjmvozsTyFzr-0)

### Acceptance criteria

1. The badge shows a value.
2. The badge shows an icon, from the Material icons or from a registered icon family.
3. The badge renders as a dot without content when `dot` is set.
4. The badge adapts its width to its content.
5. The badge has a type: `primary`, `info`, `success`, `warning` or `error`.
6. The badge can have an outline that is drawn outside of the badge, so that it does not affect the content.
7. The badge can be rounded or square.
8. The badge comes in small, medium and large sizes.

## User stories

### End-user stories

- As an end user, I want to notice and understand the status of an element from the badge attached to it, its color and its value.

### Developer stories

- As a developer, I want to use the badge with other components, such as avatars, navigation menus and list items.
- As a developer, I want to position the badge relative to another element, for example in the top-right corner of an avatar.
- As a developer, I want to use different types, such as a success or a warning badge.
- As a developer, I want to show text, a number or an icon, or a dot with no content, in any type.
- As a developer, I want to set the fill and the outline color of the badge, with the outline drawn outside of the content.
- As a developer, I want to choose between small, medium and large badges.
- As a developer, I want to choose between a rounded and a square badge.

## Functionality

### End-user experience

The badge is a small circular or rectangular element with a value, an icon, or no content (dot). Its background color depends on its type. Its width grows with its content. A badge with only an icon has no inline padding. A dot badge is a small circle (`dot-size` of the theme) and hides its content elements.

### Developer experience

Import `IgxBadgeComponent` (or `IgxBadgeModule`) from `igniteui-angular/badge`.

```html
<div class="avatar-with-badge">
    <igx-avatar initials="ZK" shape="circle"></igx-avatar>
    <igx-badge type="error" value="6"></igx-badge>
</div>

<igx-badge icon="check" type="success" shape="square"></igx-badge>
<igx-badge icon="heart-monitor" iconSet="imx-icons"></igx-badge>
<igx-badge dot outlined type="error"></igx-badge>
```

- The badge is an inline element. It has no position input; the developer positions it, for example absolutely inside a positioned container.
- The size follows the `--ig-size` CSS custom property (`1` small, `2` medium, `3` large). When `--ig-size` is not set, the theme default is used: medium, and large in the Indigo theme.
- `value` is rendered when it is truthy, or when it is `0` and no `icon` is set. `icon` is rendered whenever it is set, so a badge with both a non-zero value and an icon shows both.
- Projected content is rendered after the value and the icon.
- An unknown `type` renders the badge with the primary colors.

### Localization

The badge has no resource strings. The default `aria-label` (`badge`) and `aria-roledescription` are English strings built by the component. Set `label` or `aria-label` to give the badge a localized accessible name.

### Keyboard navigation

None. The badge is not focusable.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-badge-${n}` | The id of the badge, bound to the `id` attribute of the host element. |
| `type` | `string \| IgxBadgeType` | `'primary'` | The type of the badge: `primary`, `info`, `success`, `warning` or `error`. Changes the colors of the badge. |
| `value` | `string \| number` | `''` | The value shown in the badge. |
| `icon` | `string` | `undefined` | The name of the icon shown in the badge. |
| `iconSet` | `string` | `undefined` | The icon family of `icon`, when it is not a Material icon. |
| `shape` | `'rounded' \| 'square'` | `'rounded'` | The shape of the badge. Ignored for a dot badge. |
| `outlined` | `boolean` | `false` | Draws an outline around the badge. |
| `dot` | `boolean` | `false` | Renders the badge as a dot without content. |
| `role` | `string` | `'status'` | The `role` of the host element. |
| `label` | `string` | `'badge'` | The `aria-label` of the host element, the accessible name of the badge. |
| `aria-label` | `string \| null` | `'badge'` | Alias of `label`, so an `aria-label` set on the badge in a template becomes its accessible name. `null` sets the default `'badge'`. Reading the `ariaLabel` property returns `label`. |

### Outputs

None.

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `cssClass` | `string` | The `igx-badge` class of the host. |
| `infoClass` | `boolean` | Read-only. `true` when `type` is `info`. |
| `successClass` | `boolean` | Read-only. `true` when `type` is `success`. |
| `warningClass` | `boolean` | Read-only. `true` when `type` is `warning`. |
| `errorClass` | `boolean` | Read-only. `true` when `type` is `error`. |

### Types

| Name | Values |
|---|---|
| `IgxBadgeType` | `PRIMARY: 'primary'`, `INFO: 'info'`, `SUCCESS: 'success'`, `WARNING: 'warning'`, `ERROR: 'error'` |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-badge` | None | The badge component (`IgxBadgeComponent`). Projects its content after the value and the icon. |
| `IgxBadgeModule` | None | `NgModule` that exports `IgxBadgeComponent`, kept for backwards compatibility. |

### Theming

The badge is styled with `badge-theme()`, which sets the `$background-color`, the `$text-color`, the `$icon-color`, the `$border-color` (the outline), the `$border-radius` (the square shape), the `$shadow`, the `$size` and the `$dot-size`. The text and icon colors are derived from the background when not set. The `info`, `success`, `warning` and `error` types use the palette colors. The host gets the `igx-badge--info`, `igx-badge--success`, `igx-badge--warning`, `igx-badge--error`, `igx-badge--outlined`, `igx-badge--square` and `igx-badge--dot` modifier classes.

## Accessibility

### ARIA support

The host has:

- `role`, `status` by default. Set the `role` input to change it, for example `role="note"` or `role="img"`.
- `aria-label`, `badge` by default. Set the `label` input or the `aria-label` attribute to give the badge a meaningful name, for example `aria-label="3 new messages"`, because the default does not describe its meaning. A dot badge has no visible content, so its `aria-label` is the only place to state what it indicates.
- `aria-roledescription` that describes the type and the content, for example `success type badge with icon type check`, `error badge type with value 6`, or `primary badge type without value`.

### RTL support

The badge has no direction-dependent behavior. Its padding uses logical CSS properties.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The badge does not position itself. | Place it in a positioned container and position it with CSS. |
| Value and icon can be shown together. | A non-zero `value` is rendered even when `icon` is set. |
| A dot badge hides its content elements. | The value, the icon and projected elements get `display: none`. Projected bare text nodes are not hidden. |
| The size is set with `--ig-size`. | There is no size input. |
| `label` and `aria-label` set the same value. | When both are set, the one applied last wins. Set only one of them. |

## References

- [Badge documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/badge)
- [Avatar specification](../avatar/specification.md)
