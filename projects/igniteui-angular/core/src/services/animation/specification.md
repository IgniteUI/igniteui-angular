# Animation service specification

- [Animation service specification](#animation-service-specification)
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
    - [Interfaces](#interfaces)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Events](#events)
  - [Accessibility](#accessibility)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0) |

## Overview

The animation service builds animation players from reusable Angular animations, such as the ones in `igniteui-angular/animations`, and runs them on a DOM element. It hides `AnimationBuilder` behind two interfaces, `AnimationService` and `AnimationPlayer`, so the components can start, finish, reset and track an animation and react when it starts and ends.

`IgxAngularAnimationService` is the implementation based on `@angular/animations`. It creates `IgxAngularAnimationPlayer` instances. The overlay service, the toggle animation base of the expansion panel and the carousel use it for their open, close and slide animations.

### Objectives

- Run an `AnimationReferenceMetadata` on an element without an Angular animation trigger.
- Give the components one player abstraction with start and end events and a readable and writable position.
- Complete the animations at once, and still emit the start and end events, when the application uses no-op animations.

### Acceptance criteria

1. `buildAnimation()` returns a player for the given animation and element, or `null` when no animation is given.
2. `play()` emits `animationStart` and then runs the animation.
3. `animationEnd` is emitted once per `play()`, when the animation completes or when `finish()` is called.
4. With `provideNoopAnimations()` (the `NoopAnimations` module type), `play()` finishes the animation at once.
5. After `reset()`, `hasStarted()` returns `false`.

## User stories

### End-user stories

None. The service has no user interface.

### Developer stories

- As a component developer, I want to build a player for an animation and an element, so that I can run open and close animations without a trigger in the template.
- As a component developer, I want to know when an animation starts and ends, so that I can attach and detach content or emit my own events at the right time.
- As a component developer, I want to read and set the position of a running animation, so that I can start the opposite animation from the same point.

## Functionality

### End-user experience

None.

### Developer experience

The service is provided in the root injector. The components inject it through the `AnimationService` interface:

```typescript
import { AnimationPlayer, AnimationService, IgxAngularAnimationService } from 'igniteui-angular/core';
import { fadeIn } from 'igniteui-angular/animations';

export class MyComponent {
    private animationService = inject<AnimationService>(IgxAngularAnimationService);
    private player: AnimationPlayer;

    public show(element: HTMLElement) {
        this.player = this.animationService.buildAnimation(fadeIn, element);
        this.player.animationEnd.subscribe(() => this.player.reset());
        this.player.init();
        this.player.play();
    }
}
```

Parameters are passed with `useAnimation(animation, { params })`, which returns the `AnimationReferenceMetadata` to build.

### Localization

None.

### Keyboard navigation

None.

## API

### Interfaces

| Name | Description |
|---|---|
| `AnimationService` | `buildAnimation(animationMetaData: AnimationReferenceMetadata, element: HTMLElement) => AnimationPlayer`: creates a player for the animation on the element. |
| `AnimationPlayer` | The player contract: the `animationStart` and `animationEnd` events, the `position` property, and the `init()`, `play()`, `finish()`, `reset()`, `destroy()` and `hasStarted()` methods. |

### Methods

`IgxAngularAnimationService`:

| Signature | Description |
|---|---|
| `buildAnimation(animationMetaData: AnimationReferenceMetadata, element: HTMLElement): AnimationPlayer` | Builds the animation with `AnimationBuilder`, creates an Angular player for the element and wraps it in an `IgxAngularAnimationPlayer`. Returns `null` when `animationMetaData` is not set. |

`IgxAngularAnimationPlayer` (implements `AnimationPlayer`):

| Signature | Description |
|---|---|
| `constructor(internalPlayer: AnimationPlayer, isNoop = false)` | Wraps an Angular `AnimationPlayer` (from `@angular/animations`, not the library `AnimationPlayer` interface). `isNoop` marks a player that must finish as soon as it plays. A player without an animation renderer is also treated as no-op. |
| `init(): void` | Initializes the Angular player. |
| `play(): void` | Emits `animationStart` and plays the animation. A no-op player finishes at once. |
| `finish(): void` | Moves the animation to its end state, which emits `animationEnd`. |
| `reset(): void` | Resets the animation to its initial state, so that `hasStarted()` returns `false` and the player can play again. |
| `destroy(): void` | Destroys the Angular player. |
| `hasStarted(): boolean` | Returns whether the animation has started. |

### Properties

`IgxAngularAnimationPlayer`:

| Name | Type | Description |
|---|---|---|
| `position` | `number` | The current position of the animation, from `0` to `1`. The getter reads the position from the renderer engine player, because the Angular wrapper player always reports `0`. The setter sets the position of the Angular player. |

### Events

`IgxAngularAnimationPlayer`:

| Name | Type | Description |
|---|---|---|
| `animationStart` | `EventEmitter<IBaseEventArgs>` | Emitted by `play()` before the animation runs. `owner` is the player. |
| `animationEnd` | `EventEmitter<IBaseEventArgs>` | Emitted when the animation completes or is finished, once per `play()`. `owner` is the player. |

## Accessibility

None. The service renders no markup.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Angular animations providers | The service injects `AnimationBuilder`, so the application must provide the Angular animations (`provideAnimations()` or `provideNoopAnimations()`). |
| No-op detection | The service detects no-op animations from the `ANIMATION_MODULE_TYPE` token, so it works with the renderer animation player as well. |
| Position workaround | The `position` getter reads private fields of the Angular animation renderer to work around [angular/angular#18891](https://github.com/angular/angular/issues/18891). It can break when Angular changes these internals. |
| Reduced motion | The service does not check `prefers-reduced-motion`. |

## References

- [Animations specification](../../../../animations/specification.md)
- [Angular `AnimationBuilder`](https://angular.dev/api/animations/AnimationBuilder)
