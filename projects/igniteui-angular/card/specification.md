# Card specification

- [Card specification](#card-specification)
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
    - [Layout](#layout)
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
| 1 | 2026-12-02 | Moved from the wiki (Card-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-card` is a container that presents a single subject, such as a photo with a caption, a short text and related actions, as an entry point to more detailed information. It is composed of optional sections: header, media, content, actions and footer.

### Objectives

Let developers build simple, common cards with minimal effort and still customize the content, whose elements and size can vary from card to card.

### Acceptance criteria

1. A card can be composed of a header, media, content, actions and a footer, in any combination.
2. The header lays out a thumbnail (an avatar, media or any element marked as a thumbnail), a title and a subtitle.
3. The media section sizes its images and videos.
4. The actions section places buttons at its start and icons and icon buttons at its end, and supports explicit start / end placement.
5. The card can be laid out vertically (default) or horizontally, and outlined (default) or elevated.
6. The card renders `role="group"`.

## User stories

### End-user stories

As an end user, I want to:

- see details about a topic grouped in a clear, visually consistent container, so that I can scan it quickly;
- act on the topic from the card (for example like, share or open it), so that I do not have to look for the actions elsewhere.

### Developer stories

As a developer, I want to:

- add a card with a header, media, content and actions, so that I can present details about a topic;
- use cards standalone, in a list or in a grid, so that I can organize my application freely;
- add one, two or three lines of text to a card;
- place other components in a card (switch, checkbox, inputs, icons, avatar, badge, media, buttons), so that the card can be interactive;
- align the actions to the start or to the end, or justify them, so that I can order them easily;
- make the card horizontal or elevated, so that it fits my design.

## Functionality

### End-user experience

A card shows, from top to bottom (or from start to end when horizontal), the sections the developer added: header, media, content, actions and footer. The card has an outline. With `elevated` it also has a resting shadow, which changes to the hover shadow when the pointer is over the card.

### Developer experience

```html
<igx-card elevated>
    <igx-card-header>
        <igx-avatar src="avatar.jpg"></igx-avatar>
        <h4 igxCardHeaderTitle>Elon Musk</h4>
        <h5 igxCardHeaderSubtitle>Entrepreneur</h5>
    </igx-card-header>

    <igx-card-media height="200px">
        <img src="image.jpg">
    </igx-card-media>

    <igx-card-content>
        <p>Elon Musk is known for founding Tesla Motors and SpaceX.</p>
    </igx-card-content>

    <igx-card-actions>
        <button type="button" igxButton>Like</button>
        <button type="button" igxButton>Share</button>
        <button type="button" igxIconButton="flat" igxEnd>
            <igx-icon>favorite</igx-icon>
        </button>
    </igx-card-actions>
</igx-card>
```

### Layout

- `igx-card-header` projects `igx-avatar`, `igx-card-media` and `[igxCardThumbnail]` elements into its thumbnail area, and `[igxCardHeaderTitle]` and `[igxCardHeaderSubtitle]` elements (and elements with the `igx-card-header__title`, `igx-card-header__title--small` or `igx-card-header__subtitle` class) into its titles area. Other content follows them. The thumbnail and the titles are side by side, or stacked when `vertical` is `true`.
- `igx-card-actions` projects `[igxStart]` elements and `[igxButton]` elements without `igxEnd` into its start area, and `[igxEnd]` elements, `[igxIconButton]` elements without `igxStart` and `igx-icon` elements without `igxStart` into its end area. Other content is projected as is. With `layout="justify"` the elements are spread evenly along the actions area.
- When the card is `horizontal`, the sections are placed side by side. Card actions whose `vertical` input is not set follow the card: they are vertical while the card is horizontal and update when `horizontal` changes. Setting `vertical` explicitly takes precedence.
- `igx-card-header`, `igx-card-content`, `[igxCardHeaderTitle]` and `[igxCardHeaderSubtitle]` apply `igxNoTypography`, so the card styles the text placed in them instead of the global typography classes.

### Localization

The card has no resource strings.

### Keyboard navigation

The card adds no keyboard handling. Focus moves through the interactive elements placed in it in DOM order.

| Keys | Description |
|---|---|
| `Tab` / `Shift + Tab` | Moves focus to the next / previous focusable element in the card. |

## API

### Inputs

`IgxCardComponent` (`igx-card`):

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-card-{n}` | The `id` attribute of the card. Generated when not set. |
| `role` | `string` | `'group'` | The `role` attribute of the card. |
| `elevated` | `boolean` | `false` | Adds a shadow to the card. The outline stays. |
| `horizontal` | `boolean` | `false` | Lays out the card sections horizontally. |

`IgxCardHeaderComponent` (`igx-card-header`):

| Name | Type | Default | Description |
|---|---|---|---|
| `vertical` | `boolean` | `false` | Stacks the thumbnail above the titles instead of placing them side by side. |

`IgxCardMediaDirective` (`igx-card-media`):

| Name | Type | Default | Description |
|---|---|---|---|
| `width` | `string` | `'auto'` | The `width` and `min-width` of the media container. |
| `height` | `string` | `'auto'` | The `height` of the media container. |
| `role` | `string` | `'img'` | The `role` attribute of the media container. |

`IgxCardActionsComponent` (`igx-card-actions`):

| Name | Type | Default | Description |
|---|---|---|---|
| `layout` | `IgxCardActionsLayout \| string` | `'start'` | `'start'` or `'justify'`. `'justify'` spreads the actions evenly. |
| `vertical` | `boolean` | the card's `horizontal` | Lays out the actions vertically. When not set, follows the `horizontal` property of the parent card. |

`IgxCardFooterDirective` (`igx-card-footer`):

| Name | Type | Default | Description |
|---|---|---|---|
| `role` | `string` | `'footer'` | The `role` attribute of the footer. |

### Outputs

None.

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `IgxCardActionsComponent.isJustifyLayout` | `boolean` | Whether `layout` is `'justify'`. Read-only. |
| `IgxCardActionsComponent.card` | `IgxCardComponent` | The parent card. |

`IgxCardActionsLayout` is a constant and type with the values `START` (`'start'`) and `JUSTIFY` (`'justify'`).

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-card` | Component | The card container. |
| `igx-card-header` | Inside `igx-card` | The header, with thumbnail and titles areas. |
| `[igxCardThumbnail]` | Inside `igx-card-header` | Marks an element to place in the header thumbnail area. |
| `[igxCardHeaderTitle]` | Inside `igx-card-header` | Marks the header title. |
| `[igxCardHeaderSubtitle]` | Inside `igx-card-header` | Marks the header subtitle. |
| `igx-card-media` | Inside `igx-card` or `igx-card-header` | A container that sizes images and videos. |
| `igx-card-content` | Inside `igx-card` | The content container. |
| `igx-card-actions` | Inside `igx-card` | The actions container. Requires a parent `igx-card`. |
| `[igxStart]` / `[igxEnd]` | Inside `igx-card-actions` | Places an element in the start / end area of the actions. |
| `igx-card-footer` | Inside `igx-card` | The footer container. |
| `IGX_CARD_DIRECTIVES` | Standalone imports | All card components and directives. |
| `IgxCardModule` | NgModule | Kept for backward compatibility. |

### Theming

Use the `card-theme()` Sass function with the `tokens()` mixin to style the card: background, outline color, border radius, elevations (resting and hover), header text, subtitle text and content text colors, and the actions text color. The card has the `igx-card` class, plus `igx-card--elevated` and `igx-card--horizontal`; the actions have `igx-card-actions--vertical` and `igx-card-actions--justify`; the header has `igx-card-header--vertical`.

## Accessibility

### ARIA support

- `igx-card` has `role="group"` and an `id` by default.
- `igx-card-media` has `role="img"` by default. Change it when the media is not an image, for example to `presentation` for a decorative container.
- `igx-card-footer` has `role="footer"` by default.
- The card does not set `aria-labelledby` or `aria-describedby`; add them when the card needs an accessible name.

### RTL support

The card works in a right-to-left context without additional setup. The start and end areas of the header and the actions follow the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Content is not validated | The card renders any content; it only positions the elements it recognizes. |
| `igx-card-actions` needs a card | `igx-card-actions` injects the parent `igx-card` and cannot be used on its own. |
| `role="footer"` | `footer` is not a WAI-ARIA role; set `role` on `igx-card-footer` to a valid role when needed. |

## References

- [Card documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/card.html)
- [README](README.md)
