# Layout specification

- [Layout specification](#layout-specification)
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
| 1 | 2026-12-03 | Created from the current implementation (22.4.0) |

## Overview

The layout directives apply CSS flexbox layout through attributes.

- `igxLayout` (`IgxLayoutDirective`) makes its host a flex container and sets the direction, wrapping and alignment of its immediate children.
- `igxFlex` (`IgxFlexDirective`) sets the `flex` and `order` styles of a flex item.

Both directives are standalone and are exported from `igniteui-angular/directives`. `IgxLayoutModule` exports them for backward compatibility.

### Objectives

- Let developers lay out content in rows or columns without writing CSS.
- Control wrapping, alignment, growing, shrinking, basis and order of the items through attributes.

### Acceptance criteria

1. `igxLayout` sets `display: flex` on its host.
2. `igxLayout` sets `flex-direction`, `flex-wrap`, `justify-content` and `align-items` from its inputs.
3. `igxFlex` sets the `flex` style from its value, or from the grow, shrink and basis inputs when the value is empty.
4. `igxFlex` sets the `order` style.

## User stories

### End-user stories

None. The directives only affect the layout of the content.

### Developer stories

- As a developer, I want to arrange elements in a row or a column, so that I can build page layouts with attributes only.
- As a developer, I want to reverse the direction and set the wrapping and alignment, so that the layout fits the content.
- As a developer, I want to set how each item grows, shrinks and is ordered, so that I can size items relative to each other.

## Functionality

### End-user experience

The content is laid out with CSS flexbox as configured. The directives add no interaction.

### Developer experience

```html
<div igxLayout igxLayoutDir="column" igxLayoutJustify="space-between">
    <div igxFlex [igxFlexGrow]="0">Header</div>
    <div igxFlex>Content</div>
    <div igxFlex="0 0 48px" [igxFlexOrder]="2">Footer</div>
</div>
```

Host styles of `igxLayout`:

| Style | Value |
|---|---|
| `display` | `flex` |
| `flex-direction` | `row` when `igxLayoutDir` is `row`, otherwise `column`; `row-reverse` or `column-reverse` when `igxLayoutReverse` is `true`. |
| `flex-wrap` | `igxLayoutWrap` |
| `justify-content` | `igxLayoutJustify` |
| `align-items` | `igxLayoutItemAlign` |

Host styles of `igxFlex`:

| Style | Value |
|---|---|
| `flex` | The `igxFlex` value when it is not empty; otherwise `"<igxFlexGrow> <igxFlexShrink> <igxFlexBasis>"`. |
| `order` | `igxFlexOrder`, or `0` when it is falsy. |

### Localization

None.

### Keyboard navigation

None. The directives add no keyboard handling. `igxFlexOrder` changes the visual order only; the focus order follows the DOM order.

## API

### Inputs

`IgxLayoutDirective`:

| Name | Type | Default | Description |
|---|---|---|---|
| `igxLayoutDir` | `string` | `'row'` | The direction of the children: `row`, or any other value for `column`. |
| `igxLayoutReverse` | `boolean` | `false` | Reverses the direction: `row` goes from the end to the start, `column` goes from bottom to top. Accepts attribute values. |
| `igxLayoutWrap` | `string` | `'nowrap'` | The `flex-wrap` value: `nowrap`, `wrap` or `wrap-reverse`. |
| `igxLayoutJustify` | `string` | `'flex-start'` | The `justify-content` value, for example `flex-end`, `center`, `space-between` or `space-around`. |
| `igxLayoutItemAlign` | `string` | `'stretch'` | The `align-items` value, for example `flex-start`, `flex-end`, `center` or `baseline`. |

`IgxFlexDirective`:

| Name | Type | Default | Description |
|---|---|---|---|
| `igxFlex` | `string` | `''` | The `flex` shorthand value. When set, it overrides `igxFlexGrow`, `igxFlexShrink` and `igxFlexBasis`. |
| `igxFlexGrow` | `number` | `1` | The `flex-grow` part of the `flex` style. |
| `igxFlexShrink` | `number` | `1` | The `flex-shrink` part of the `flex` style. |
| `igxFlexBasis` | `string` | `'auto'` | The `flex-basis` part of the `flex` style, for example `content`, `max-content`, `min-content`, `fit-content` or a length. |
| `igxFlexOrder` | `number` | `0` | The `order` style. |

### Outputs

None.

### Methods

None.

### Properties

None beyond the inputs.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxLayout]` | Any element | Makes the element a flex container. |
| `[igxFlex]` | Any element, usually a child of `igxLayout` | Sets the `flex` and `order` styles of the element. |

### Theming

None. The directives set inline styles only.

## Accessibility

### ARIA support

None. The directives set no ARIA attributes.

### RTL support

The `row` direction follows the document direction: in right-to-left documents the children are laid out from right to left, and `igxLayoutReverse` lays them out from left to right.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Immediate children only | `igxLayout` affects only the flex items that are its immediate children. |
| Values are not validated | String inputs are applied to the styles as they are. Invalid CSS values are ignored by the browser. |
| Inline styles | The styles are set as inline host styles and take precedence over stylesheet rules without `!important`. |
| `igxFlex` outside `igxLayout` | The `flex` and `order` styles have no effect unless the parent is a flex container. |

## References

- [Layout topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/layout)
- [README](README.md)
