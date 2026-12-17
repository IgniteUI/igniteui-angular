# Animations specification

- [Animations specification](#animations-specification)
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
    - [Animation catalog](#animation-catalog)
    - [Animation parameters](#animation-parameters)
    - [Easings](#easings)
    - [Methods](#methods)
  - [Accessibility](#accessibility)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0) |

## Overview

The `igniteui-angular/animations` entry point is a tree-shakeable library of reusable Angular animations. Each animation is an `AnimationReferenceMetadata` object created with the Angular `animation()` function. Its default parameters can be overridden with `useAnimation()`. The entry point also exports three sets of easing curves, the `IAnimationParams` interface for the parameters, and `AnimationUtil`, which knows the opposite and the axis of each animation.

The components use these animations as their default open and close animations, for example in the overlay position strategies, the expansion panel and the carousel.

### Objectives

- Provide a catalog of ready-made enter, leave and attention animations, grouped as fade, flip, grow, misc, rotate, scale, slide and swing.
- Let developers change the duration, the delay, the easing and the animated values of any animation through parameters.
- Provide named easing curves to use as the `easing` parameter.
- Let the overlay flip an animation when it repositions an element to the opposite side of its target.

### Acceptance criteria

1. Every animation is exported from `igniteui-angular/animations` and can be used with `useAnimation()` in an Angular trigger or with `AnimationBuilder`.
2. Every animation has default values for all parameters it uses, so it runs without parameters.
3. Each parameter passed through `useAnimation(animation, { params })` overrides the default of the same name.
4. `AnimationUtil.instance().reverseAnimationResolver()` returns the opposite animation of a known directional animation, the same animation for a symmetrical one, and the passed animation when it is not in the catalog.
5. The entry point is tree-shakeable: unused animations are removed from the application bundle.

## User stories

### End-user stories

- As an end user, I want elements that appear, disappear or need my attention to move smoothly, so that I can follow what changed on the page.

### Developer stories

- As a developer, I want to apply a ready-made animation to an element or a component, so that I don't write keyframes myself.
- As a developer, I want to change the duration, the delay and the easing of an animation, so that it matches the design of my application.
- As a developer, I want to set the open and close animations of an overlay, a toggle or an expansion panel from the same catalog, so that my application animates consistently.

## Functionality

### End-user experience

The end user sees the elements fade, flip, grow, pulse, shake, rotate, scale, slide or swing in and out. The animations have no interactive part.

### Developer experience

Use an animation in a component trigger:

```typescript
import { transition, trigger, useAnimation } from '@angular/animations';
import { EaseOut, fadeIn, fadeOut } from 'igniteui-angular/animations';

@Component({
    animations: [
        trigger('fade', [
            transition(':enter', useAnimation(fadeIn, {
                params: { duration: '500ms', easing: EaseOut.Back }
            })),
            transition(':leave', useAnimation(fadeOut))
        ])
    ]
})
export class MyComponent {}
```

Use an animation as the open or close animation of a component:

```typescript
import { scaleInCenter, scaleOutCenter } from 'igniteui-angular/animations';

const overlaySettings: OverlaySettings = {
    positionStrategy: new ConnectedPositioningStrategy({
        openAnimation: scaleInCenter,
        closeAnimation: scaleOutCenter
    })
};
```

The animations require the Angular animations providers (`provideAnimations()` or `provideNoopAnimations()`).

### Localization

None. The animations have no text. They use physical directions (`top`, `right`, `bottom`, `left`) and do not change in right-to-left layouts.

### Keyboard navigation

None.

## API

### Animation catalog

All animations are constants of type `AnimationReferenceMetadata`. The duration, the easing and the parameters are the defaults that `useAnimation()` can override.

| Group | Animations | Default duration | Default easing | Parameters |
|---|---|---|---|---|
| Fade | `fadeIn`, `fadeOut` | `350ms` | `EaseOut.Sine` | `startOpacity`, `endOpacity` |
| Flip | `flipTop`, `flipRight`, `flipBottom`, `flipLeft`, `flipHorFwd`, `flipHorBck`, `flipVerFwd`, `flipVerBck` | `600ms` | `EaseOut.Quad` | `startAngle`, `endAngle`, `startDistance`, `endDistance`, `rotateX`, `rotateY`, `rotateZ` |
| Grow | `growVerIn`, `growVerOut` | `350ms` | `EaseOut.Quad` | `startOpacity`, `endOpacity`, `startHeight`, `endHeight`, `startPadding`, `endPadding` |
| Misc: blink | `blink` | `.8s` | `ease-in-out` | `fromScale`, `midScale`, `toScale` |
| Misc: heartbeat | `heartbeat` | `1.5s` | `ease-in-out` | None besides `delay`, `duration` and `easing` |
| Misc: pulsate | `pulsateFwd`, `pulsateBck` | `.5s` | `ease-in-out` | `fromScale`, `toScale` |
| Misc: shake | `shakeHor`, `shakeVer`, `shakeTop`, `shakeBottom`, `shakeRight`, `shakeLeft`, `shakeCenter`, `shakeTr`, `shakeBr`, `shakeBl`, `shakeTl` | `800ms` | `EaseInOut.Quad` | `direction`, `startAngle`, `endAngle`, `startDistance`, `endDistance`, `xPos`, `yPos` |
| Rotate | `rotateInCenter`, `rotateInTop`, `rotateInRight`, `rotateInBottom`, `rotateInLeft`, `rotateInTr`, `rotateInBr`, `rotateInBl`, `rotateInTl`, `rotateInDiagonal1`, `rotateInDiagonal2`, `rotateInHor`, `rotateInVer` and the matching `rotateOut*` animations | `600ms` | In: `EaseOut.Quad`; out: `EaseIn.Quad` | `startOpacity`, `endOpacity`, `startAngle`, `endAngle`, `rotateX`, `rotateY`, `rotateZ`, `xPos`, `yPos` |
| Scale | `scaleInTop`, `scaleInRight`, `scaleInBottom`, `scaleInLeft`, `scaleInCenter`, `scaleInTr`, `scaleInBr`, `scaleInBl`, `scaleInTl`, `scaleInVerTop`, `scaleInVerBottom`, `scaleInVerCenter`, `scaleInHorCenter`, `scaleInHorLeft`, `scaleInHorRight` and the matching `scaleOut*` animations | `350ms` | In: `EaseOut.Quad`; out: `EaseOut.Sine` | `startOpacity`, `endOpacity`, `fromScale`, `toScale`, `direction`, `xPos`, `yPos` |
| Slide | `slideInTop`, `slideInRight`, `slideInBottom`, `slideInLeft`, `slideInTr`, `slideInBr`, `slideInBl`, `slideInTl` and the matching `slideOut*` animations | `350ms` | In: `EaseOut.Quad`; out: `EaseIn.Quad` | `startOpacity`, `endOpacity`, `fromPosition`, `toPosition` |
| Swing | `swingInTopFwd`, `swingInRightFwd`, `swingInBottomFwd`, `swingInLeftFwd`, `swingInTopBck`, `swingInRightBck`, `swingInBottomBck`, `swingInLeftBck`, `swingOutTopFwd`, `swingOutRightFwd`, `swingOutBottomFwd`, `swingOutLefttFwd`, `swingOutTopBck`, `swingOutRightBck`, `swingOutBottomBck`, `swingOutLeftBck` | In: `.5s` (Fwd), `.6s` (Bck); out: `.55s` (Fwd), `.45s` (Bck) | In: `EaseOut.Back`; out: `EaseIn.Back` | `startOpacity`, `endOpacity`, `startAngle`, `endAngle`, `direction`, `xPos`, `yPos` |

Every animation also takes `delay` (default `0s`), `duration` and `easing`. The `Tr`, `Br`, `Bl` and `Tl` suffixes mean top-right, bottom-right, bottom-left and top-left. `Fwd` and `Bck` mean towards and away from the viewer.

### Animation parameters

The `IAnimationParams` interface describes the parameters. Each animation uses only some of them, as the catalog lists.

| Name | Type | Description |
|---|---|---|
| `delay` | `string` | The delay before the animation starts, as a CSS time, for example `0s`. |
| `duration` | `string` | The duration of the animation, as a CSS time, for example `350ms`. |
| `easing` | `any` | The timing function: a member of `EaseIn`, `EaseOut` or `EaseInOut`, or any CSS timing function such as `ease-in-out`. |
| `startOpacity`, `endOpacity` | `number` | The opacity at the start and at the end. |
| `startAngle`, `endAngle` | `number` | The rotation angle, in degrees, at the start and at the end. Shake uses them as the amplitude of the rotation. |
| `startDistance`, `endDistance` | `string` | The `translateZ()` distance for flip, and the translate amplitude for shake. |
| `fromPosition`, `toPosition` | `string` | The CSS `transform` at the start and at the end of a slide, for example `translateY(-500px)`. |
| `fromScale`, `midScale`, `toScale` | `number` | The scale factors. |
| `xPos`, `yPos` | `string` | The horizontal and vertical `transform-origin`. |
| `direction` | `string` | The axis suffix: `X` or `Y` for shake and swing (`translateX`, `rotateY`, ...), and `''`, `X` or `Y` for scale. |
| `rotateX`, `rotateY`, `rotateZ` | `number` | The vector of `rotate3d()` for flip and rotate. |
| `startHeight`, `endHeight` | `string` | The height at the start and at the end of a grow animation. `*` means the computed height. |
| `startPadding`, `endPadding` | `string` | The `padding-block` at the start and at the end of a grow animation. `*` means the computed padding. |

### Easings

`EaseIn`, `EaseOut` and `EaseInOut` are `const enum` types. Each member is a `cubic-bezier()` string.

| Name | Members |
|---|---|
| `EaseIn` | `Quad`, `Cubic`, `Quart`, `Quint`, `Sine`, `Expo`, `Circ`, `Back` |
| `EaseOut` | `Quad`, `Cubic`, `Quart`, `Quint`, `Sine`, `Expo`, `Circ`, `Back` |
| `EaseInOut` | `Quad`, `Cubic`, `Quart`, `Quint`, `Sine`, `Expo`, `Circ`, `Back` |

### Methods

`AnimationUtil` is a singleton. Its constructor is private.

| Signature | Description |
|---|---|
| `static instance(): AnimationUtil` | Returns the single `AnimationUtil` instance and creates it on the first call. |
| `reverseAnimationResolver(animation: AnimationReferenceMetadata): AnimationReferenceMetadata` | Returns the opposite animation, for example `slideInBottom` for `slideInTop` and `scaleInBl` for `scaleInTr`. Symmetrical animations, such as `fadeIn`, `growVerIn`, `heartbeat` and `shakeHor`, return themselves. An animation that is not in the catalog is returned unchanged. |
| `isHorizontalAnimation(animation: AnimationReferenceMetadata): boolean` | Returns `true` when the animation moves along the horizontal axis, so it must be reversed when the element flips horizontally. The rotate, scale and slide corner animations (`Tr`, `Br`, `Bl`, `Tl`) are both horizontal and vertical; the shake animations are neither. |
| `isVerticalAnimation(animation: AnimationReferenceMetadata): boolean` | Returns `true` when the animation moves along the vertical axis, so it must be reversed when the element flips vertically. |

`AutoPositionStrategy` uses these methods to reverse the open and close animations when it moves the element to the opposite side of its target.

## Accessibility

None. The animations render no markup and set no ARIA attributes.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Angular animations | The animations are built on `@angular/animations` and need its providers in the application. With `provideNoopAnimations()` they complete at once. |
| 3D perspective | Some flip, rotate and swing animations rotate around the X or Y axis. They look flat unless the parent of the animated element has a CSS `perspective`. |
| Reduced motion | The animations do not check `prefers-reduced-motion`. The application decides whether to run them. |
| `swingOutLefttFwd` name | The export name has a double `t`. It is kept for backward compatibility. |
| Physical directions | The directions are physical and are not mirrored in right-to-left layouts. |

## References

- [Animations README](README.md)
- [Angular `animation()`](https://angular.dev/api/animations/animation) and [`useAnimation()`](https://angular.dev/api/animations/useAnimation)
- [Animation service specification](../core/src/services/animation/specification.md)
