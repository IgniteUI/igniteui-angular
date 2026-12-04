# Carousel specification

- [Carousel specification](#carousel-specification)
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
    - [Playback](#playback)
    - [Touch gestures](#touch-gestures)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Slide API](#slide-api)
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
| 1 | 2026-12-02 | Moved from the wiki (Carousel-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-carousel` lets the user browse a collection of `igx-slide` slides, such as image galleries, cards, on-boarding tutorials or page-based interfaces, one slide at a time. It can be used as a full-screen element or inside another component.

### Objectives

Provide a customizable carousel with animated slide transitions, optional automatic rotation, previous / next buttons and indicators that can be shown, hidden and templated, touch gestures, keyboard navigation, localization and accessibility support.

### Acceptance criteria

1. Shows one slide at a time from the slides projected in its content, added declaratively or with `@for`.
2. Renders previous / next buttons and slide indicators, both of which can be hidden or templated.
3. Replaces the indicators with a "3 of 6" label when there are more slides than `maximumIndicatorsCount`.
4. Rotates the slides automatically when `interval` is set, pauses on user interaction when `pause` is `true`, and can be played and stopped through the API.
5. Can loop from the last slide back to the first, or stop at either end.
6. Supports horizontal (default) and vertical orientation, and `slide`, `fade` or no animation.
7. The active slide can be set declaratively or through the API.
8. Supports swipe gestures and keyboard navigation of the indicators, including RTL.
9. Renders the WAI-ARIA carousel pattern with tabbed indicators.

## User stories

### End-user stories

As an end user, I want to:

- navigate through a set of slides, so that I can see all of the content;
- go to the next and previous slide with buttons, so that I can browse at my own pace;
- go to a specific slide through its indicator, so that I can jump to it;
- navigate the slides with the keyboard, so that I do not need a pointer device;
- swipe the slides on a touch device, so that browsing feels natural;
- see which slide is current and how many slides there are, so that I know where I am in the collection;
- interact with the content of a slide, for example open a related article, so that I can get more details;
- have automatic rotation pause while I interact with the carousel, so that the slide does not change under me.

### Developer stories

As a developer, I want to:

- provide the slides declaratively or with `@for`, so that I can use static or dynamic content;
- set the active slide initially and change it programmatically, so that I control what is shown;
- show or hide the navigation buttons and indicators, and template them, so that they match my design;
- set a threshold of slides above which the indicators are replaced with a "3 of 6" label, so that many slides do not clutter the UI;
- make the slides loop or not, so that the first and last slides behave as I need;
- rotate the slides automatically at an interval and control the playback, so that I can build slide shows;
- choose the orientation and the animation, so that the carousel fits the page;
- disable touch gestures, so that they do not conflict with other gestures on the page;
- add and remove slides at runtime and be notified about it.

## Functionality

### End-user experience

The carousel shows the current slide, previous / next arrow buttons on its sides and a row of dot indicators, one per slide, with the current one highlighted. When there are more slides than `maximumIndicatorsCount`, a "3 of 6" label replaces the dots. In vertical mode the slides change along the vertical axis and the buttons and indicators are laid out vertically. Changing the slide plays a slide (default) or fade animation.

When `loop` is `false`, the previous button is disabled on the first slide and the next button on the last slide. When there are no slides, the buttons and indicators are not rendered.

### Developer experience

```html
<igx-carousel [interval]="3000" [loop]="false" animationType="fade" (slideChanged)="onSlideChanged($event)">
    @for (slide of slides; track slide.id) {
        <igx-slide [active]="slide.active">
            <img [src]="slide.image">
        </igx-slide>
    }

    <ng-template igxCarouselIndicator let-slide>
        <igx-icon>{{ slide.active ? 'radio_button_checked' : 'radio_button_unchecked' }}</igx-icon>
    </ng-template>

    <ng-template igxCarouselPrevButton let-disabled>
        <igx-icon [class.disabled]="disabled">arrow_back</igx-icon>
    </ng-template>

    <ng-template igxCarouselNextButton let-disabled>
        <igx-icon [class.disabled]="disabled">arrow_forward</igx-icon>
    </ng-template>
</igx-carousel>
```

- The slides are indexed in content order. When the slides are initialized and none is `active`, the first slide becomes active; when several are `active`, only one stays active.
- Setting `active` on a slide, clicking an indicator, `select()`, `next()` and `prev()` change the current slide and emit `slideChanged`. Without an explicit direction, the transition direction follows the slide position relative to the current slide.
- `next()` on the last slide and `prev()` on the first slide of a non-looping carousel call `stop()` instead of changing the slide.
- Slides added or removed in the content, or through `add()` and `remove()`, emit `slideAdded` / `slideRemoved`. When the current slide is removed, the slide at its index (or the last slide) becomes current.

### Playback

- The carousel starts playing once its slides are initialized and emits `carouselPlaying`. The slides change automatically only while `interval` is greater than `0`.
- When `pause` is `true`, hovering the carousel, tapping a slide or panning it stops the playback (`carouselPaused`). Leaving the carousel with the mouse, tapping a slide again or ending the pan resumes it (`carouselPlaying`), if it was stopped by that interaction.
- `stop()` does nothing when the carousel is not playing or `pause` is `false`. `play()` does nothing when the carousel is already playing.
- The automatic rotation of a non-looping carousel ends on the last slide, also when `pause` is `false`: `isPlaying` becomes `false` and `carouselPaused` is emitted.
- Adding or removing slides does not resume a stopped carousel, unless its automatic rotation ended on the last slide.

### Touch gestures

When `gesturesSupport` is `true` (default):

- Panning along the carousel axis (horizontal, or vertical when `vertical` is `true`) moves the current slide and reveals the next or previous one. Releasing the pan past half of the slide size, or with a fast swipe, changes the slide; otherwise the current slide moves back in place.
- A pan starts after the touch moves 5px; a shorter touch is a tap. A tap on a slide toggles the playback (see [Playback](#playback)); taps on the buttons and indicators do not.
- Pans across the carousel axis are left to the browser, so the page can scroll. The carousel sets `touch-action` to `pan-y` (horizontal) or `pan-x` (vertical), and `auto` when gestures are disabled.
- A pan does not reveal a slide past the first or last slide of a non-looping carousel, or when there is a single slide.

### Localization

The carousel uses these resource strings (`ICarouselResourceStrings`), which can be overridden through `resourceStrings` or the global resource strings:

| Key | Default (EN) | Used for |
|---|---|---|
| `igx_carousel_of` | `of` | The "3 of 6" label and the indicator `aria-label`. |
| `igx_carousel_slide` | `slide` | The indicator `aria-label`, for example "slide 3 of 6". |
| `igx_carousel_previous_slide` | `previous slide` | The `aria-label` of the previous button. |
| `igx_carousel_next_slide` | `next slide` | The `aria-label` of the next button. |

The carousel updates its strings when the global resource strings change.

### Keyboard navigation

Navigation buttons:

| Keys | Description |
|---|---|
| `Enter` / `Space` | Goes to the previous / next slide. |

Indicators (one indicator is in the tab order: the one of the current slide):

| Keys | Description |
|---|---|
| `Tab` | Moves focus to the indicator of the current slide and shows the focus style of the indicators. Pressed on an indicator, first moves the focus to the indicator of the current slide (autoplay can change the slide while another indicator has focus), then the browser moves the focus out of the indicators. |
| `Shift` + `Tab` | Pressed on an indicator, first moves the focus to the indicator of the current slide, then the browser moves the focus out of the indicators. |
| `ArrowRight` | Goes to the next slide (previous in RTL) and focuses its indicator. |
| `ArrowLeft` | Goes to the previous slide (next in RTL) and focuses its indicator. |
| `Home` | Goes to the first slide (last in RTL) and focuses its indicator. |
| `End` | Goes to the last slide (first in RTL) and focuses its indicator. |

The arrow keys respect `loop`, and a held arrow key keeps changing the slide. `Home` and `End` prevent the default action; the arrow keys and `Tab` do not. The indicators match the modifiers exactly: the arrow keys, `Home` and `End` combined with `Shift`, `Ctrl`, `Alt` or `Meta` do not change the slide, and the browser default runs. Keys pressed on a slide are not handled. The keys work the same in vertical mode and after the indicators are hidden and shown again.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-carousel-{n}` | The `id` attribute of the carousel. Generated when not set. |
| `loop` | `boolean` | `true` | Whether the carousel goes from the last slide to the first and back. When `false`, the automatic rotation ends on the last slide. |
| `pause` | `boolean` | `true` | Whether user interaction pauses the playback. |
| `interval` | `number` | `undefined` | The time in milliseconds between automatic slide changes. Without it the slides do not change automatically. |
| `navigation` | `boolean` | `true` | Whether to render the previous / next buttons. |
| `indicators` | `boolean` | `true` | Whether to render the indicators (or the "3 of 6" label). |
| `vertical` | `boolean` | `false` | Lays out and animates the carousel vertically. Touch pans follow the orientation. |
| `gesturesSupport` | `boolean` | `true` | Enables touch gestures. Can be changed at runtime. |
| `maximumIndicatorsCount` | `number` | `10` | The maximum number of indicators. With more slides, a "3 of 6" label is shown instead. |
| `indicatorsOrientation` | `CarouselIndicatorsOrientation` | `'end'` | Places the indicators at the `'start'` or the `'end'` of the carousel. |
| `animationType` | `CarouselAnimationType` | `'slide'` | The transition animation: `'slide'`, `'fade'` or `'none'`. |
| `resourceStrings` | `ICarouselResourceStrings` | EN strings | Overrides the resource strings. Missing keys fall back to the defaults. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `slideChanged` | `EventEmitter<ISlideEventArgs>` | Emitted after the current slide changes. |
| `slideAdded` | `EventEmitter<ISlideEventArgs>` | Emitted after a slide is added. |
| `slideRemoved` | `EventEmitter<ISlideEventArgs>` | Emitted after a slide is removed. |
| `carouselPaused` | `EventEmitter<IgxCarouselComponent>` | Emitted after the playback stops, including when the automatic rotation ends on the last slide of a non-looping carousel. |
| `carouselPlaying` | `EventEmitter<IgxCarouselComponent>` | Emitted after the playback starts or resumes. |

### Methods

| Signature | Description |
|---|---|
| `get(index: number): IgxSlideComponent` | Returns the slide with the given index, or `undefined`. |
| `add(slide: IgxSlideComponent): void` | Adds a slide at the end. Emits `slideAdded`. |
| `remove(slide: IgxSlideComponent): void` | Removes a slide of the carousel. Emits `slideRemoved`. Does nothing for a slide that is not in the carousel. |
| `select(slide: IgxSlideComponent, direction?: CarouselAnimationDirection): void` | Makes the slide current, animating in the given direction. Emits `slideChanged`. Does nothing for the current slide. |
| `select(index: number, direction?: CarouselAnimationDirection): void` | Makes the slide at the index current. Emits `slideChanged`. |
| `next(): void` | Goes to the next slide, or stops on the last slide of a non-looping carousel. |
| `prev(): void` | Goes to the previous slide, or stops on the first slide of a non-looping carousel. |
| `play(): void` | Starts or resumes the playback and emits `carouselPlaying`. No operation when already playing. |
| `stop(): void` | Stops the playback and emits `carouselPaused` when playing and `pause` is `true`. No operation otherwise. |

### Properties

| Name | Type | Description |
|---|---|---|
| `slides` | `QueryList<IgxSlideComponent>` | The slides of the carousel. |
| `total` | `number` | The number of slides. Read-only. |
| `current` | `number` | The index of the current slide. Read-only. |
| `isPlaying` | `boolean` | Whether the carousel is playing. Read-only. |
| `isDestroyed` | `boolean` | Whether the carousel is destroyed. Read-only. |
| `nativeElement` | `HTMLElement` | The host element. Read-only. |
| `touchAction` | `string` | The `touch-action` style of the host: `'pan-y'`, `'pan-x'` or `'auto'`. Read-only. |
| `role` | `string` | The `role` attribute of the host. Defaults to `'region'`. |
| `cssClass` | `string` | The `igx-carousel` class of the host. |
| `indicatorTemplate` | `TemplateRef<any>` | The custom indicator template, from `igxCarouselIndicator` or set in code. |
| `nextButtonTemplate` | `TemplateRef<any>` | The custom next button template, from `igxCarouselNextButton` or set in code. |
| `prevButtonTemplate` | `TemplateRef<any>` | The custom previous button template, from `igxCarouselPrevButton` or set in code. |

### Slide API

`IgxSlideComponent` (`igx-slide`) inputs:

| Name | Type | Default | Description |
|---|---|---|---|
| `active` | `boolean` | `false` | Whether the slide is current. Supports two-way binding (`[(active)]`). |
| `index` | `number` | set by the carousel | The index of the slide. The carousel sets it from the content order. |
| `total` | `number` | set by the carousel | The number of slides, used for the `aria-labelledby` reference. |
| `direction` | `CarouselAnimationDirection` | `NONE` | The direction the slide animates in. With `NONE`, it is resolved from the slide position. |
| `previous` | `boolean` | `false` | Marks the slide that is leaving or being revealed during a transition. Set by the carousel. |

`IgxSlideComponent` properties:

| Name | Type | Description |
|---|---|---|
| `nativeElement` | `HTMLElement` | The host element. Read-only. |
| `tab` | `string` | The `role` attribute of the slide. Defaults to `'tabpanel'`. |
| `cssClass` | `string` | The `igx-slide` class of the host. |
| `tabIndex` | `number \| null` | `0` for the active slide, otherwise `null`. **Deprecated** since 19.2.0; no replacement. |

`IgxSlideComponent` output `activeChange: EventEmitter<boolean>` supports the two-way binding of `active`.

### Types

| Name | Description |
|---|---|
| `ISlideEventArgs` | Extends `IBaseEventArgs` with `carousel: IgxCarouselComponent` and `slide: IgxSlideComponent`. |
| `CarouselAnimationType` | `'none' \| 'slide' \| 'fade'`. |
| `CarouselIndicatorsOrientation` | `'start' \| 'end' \| 'top' \| 'bottom'`. `top` is **Deprecated** since 19.1.0; use `start`. `bottom` is **Deprecated** since 19.1.0; use `end`. |
| `CarouselAnimationDirection` | Enum: `NONE`, `NEXT`, `PREV`. |
| `CarouselAnimationSettings` | `enterAnimation` and `leaveAnimation` animation references. |
| `IgxCarouselComponentBase`, `IgxSlideComponentBase` | Base class and interface shared with other components that animate slides. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-carousel` | Component | The carousel. |
| `igx-slide` | Inside `igx-carousel` | A slide. |
| `igxCarouselIndicator` | `$implicit`: `IgxSlideComponent` | The template of each indicator. |
| `igxCarouselNextButton` | `$implicit`: `boolean` (disabled) | The content of the next button. |
| `igxCarouselPrevButton` | `$implicit`: `boolean` (disabled) | The content of the previous button. |
| `IGX_CAROUSEL_DIRECTIVES` | Standalone imports | The carousel, the slide and the template directives. |
| `IgxCarouselModule` | NgModule | Kept for backward compatibility. |

The navigation button templates are rendered inside the carousel's own `<button>` elements, so they should not contain buttons themselves.

### Theming

Use the `carousel-theme()` Sass function with the `tokens()` mixin to style the slide background, the navigation buttons (background, arrow and border colors for idle, hover, focus and disabled states), and the indicators (container and label backgrounds, dot and border colors for idle, hover, focus and active states). The default arrows use the `carousel_prev` and `carousel_next` icons of the `default` icon family.

## Accessibility

### ARIA support

- The host has `role="region"`, `aria-roledescription="carousel"` and an `id`. When the "3 of 6" label is shown, the host has `aria-labelledby` pointing to it (`{id}-label`).
- The indicators container has `role="tablist"`. Each indicator has `role="tab"`, `id="tab-{index}-{total}"`, `aria-selected` (`true` for the current slide), `aria-controls="panel-{index}"`, an `aria-label` such as "slide 3 of 6", and `tabindex` `0` for the current slide and `-1` for the others.
- Each slide has `role="tabpanel"`, `id="panel-{index}"` and `aria-labelledby="tab-{index}-{total}"`. The current slide also has `tabindex="0"`.
- The previous / next buttons have `aria-label` from the resource strings and the native `disabled` attribute at the ends of a non-looping carousel. The default arrow icons have `aria-hidden="true"`.
- The slides container has `aria-live="off"` while the carousel is rotating automatically (playing with an `interval`), and `aria-live="polite"` otherwise, so manual slide changes are announced.

### RTL support

In a right-to-left context, `ArrowLeft` / `ArrowRight` and `Home` / `End` on the indicators are mirrored (see [Keyboard navigation](#keyboard-navigation)).

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| One slide at a time | Showing several slides at once (cover flow) is not supported. |
| Playing without an interval | The carousel enters the playing state (`isPlaying` is `true`, `carouselPlaying` is emitted) once its slides are initialized, even without an `interval`; the slides only change automatically when `interval` is greater than `0`. |
| Hidden indicators | When the indicators are hidden (`indicators` is `false` or there are more slides than `maximumIndicatorsCount`), the slides keep their `aria-labelledby` reference to indicator ids that are not rendered. |
| Role description | `aria-roledescription` is always the English "carousel"; it is not taken from the resource strings. |
| Animations | The slide transitions use the Angular animations based `IgxAngularAnimationService`; custom animations cannot be set through an input. |

## References

- [Carousel documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/carousel.html)
- [README](README.md)
- [WAI-ARIA carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)
