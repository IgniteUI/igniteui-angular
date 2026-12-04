# Drag and drop directives specification

- [Drag and drop directives specification](#drag-and-drop-directives-specification)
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
    - [Drop strategies](#drop-strategies)
    - [Canceling a drag](#canceling-a-drag)
    - [Animations](#animations)
    - [Event order](#event-order)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Templates and directives](#templates-and-directives)
    - [Event arguments and types](#event-arguments-and-types)
    - [Theming](#theming)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Moved from the wiki (Drag&Drop-Directives-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igxDrag` makes any element draggable with the mouse, touch or pen. `igxDrop` marks an element as an area where an `igxDrag` element can be dropped. Together they move an element from one place to another. `igxDragHandle` limits dragging to parts of the draggable element, and `igxDragIgnore` keeps child elements interactive. Drop strategies (`IgxDefaultDropStrategy`, `IgxAppendDropStrategy`, `IgxPrependDropStrategy`, `IgxInsertDropStrategy`) define what `igxDrop` does with a dropped element.

The directives are in the `igniteui-angular/directives` entry point. `IGX_DRAG_DROP_DIRECTIVES` holds the four directives for standalone imports, and `IgxDragDropModule` is kept for `NgModule` apps.

### Objectives

- Drag any element, either by moving a ghost copy of it or by moving the element itself.
- Detect drop areas under the pointer and notify both the drag and the drop directives.
- Link drag elements to drop areas through channels.
- Provide built-in drop strategies and let the developer cancel them or write their own.
- Animate the dragged element back to its origin or to a target location.
- Cancel a drag in progress from code or with `Escape`.

### Acceptance criteria

1. The drag starts only after the pointer moves more than `dragTolerance` pixels from where it was pressed, so a click does not start a drag.
2. By default a ghost is rendered under the pointer and the base element stays in place; with `ghost` set to `false` the base element itself moves.
3. `igxDrop` emits `enter`, `over`, `leave` and `dropped` for linked drag elements, and applies its drop strategy unless `dropped` is canceled.
4. `dragStart`, `dragMove`, `ghostCreate`, `ghostDestroy` and `dropped` can be canceled.
5. A canceled drag performs no drop and reports `cancelled: true` in `dragEnd` and `transitioned`.
6. The directives work with pointer events, touch events and mouse events, and find drop areas in open shadow roots.

## User stories

### End-user stories

- As an end user, I want to drag an element and have it keep its new position when I release it.
- As an end user, I want to drag an element and see a copy of it under the pointer, while the original stays in place.
- As an end user, I want to drag an element from one area to another.
- As an end user, I want to drag with the mouse, touch or a pen.
- As an end user, I want to click a draggable element without starting a drag, with a small tolerance for pointer movement.
- As an end user, I want the page or the container to scroll when I drag an element to its edge.
- As an end user, I want to press `Escape` to cancel a drag, where the app supports it.
- As an end user, I want smooth animations when a dragged element returns to its origin or moves to a new place.

### Developer stories

- As a developer, I want to make any element draggable with a directive.
- As a developer, I want to make any element a drop area with a directive.
- As a developer, I want to choose whether a ghost is rendered or the element itself is moved.
- As a developer, I want to provide a custom ghost template, class and styles, and choose the element the ghost is appended to.
- As a developer, I want to define drag handles and child elements that do not start a drag.
- As a developer, I want to store data in the drag and drop directives, so that I can tell elements apart in the event handlers.
- As a developer, I want to link drag elements to specific drop areas through channels.
- As a developer, I want events for the drag start, move, end, click, ghost creation and destruction, and the end of the movement.
- As a developer, I want events when a drag element enters, moves over, leaves or is dropped on a drop area.
- As a developer, I want built-in drop strategies that append, prepend or insert the dropped element, and to cancel them.
- As a developer, I want to animate the element to its origin or to another location.
- As a developer, I want to restrict dragging to one axis or change the next position in `dragMove`.
- As a developer, I want to cancel a drag in progress, from code or with `Escape`.

## Functionality

### End-user experience

- Pressing the primary pointer button on a draggable element and moving the pointer more than `dragTolerance` (5px by default) on either axis starts the drag. Other mouse buttons do not start a drag.
- With `ghost` set to `true` (the default), a ghost element is rendered at the same position relative to the pointer, or at `ghostOffsetX` / `ghostOffsetY` from it, and follows the pointer. The base element stays in place. The ghost is removed when the drag ends, after any return animation.
- With `ghost` set to `false`, the base element follows the pointer through a `translate3d` transform and stays where it is released.
- `dragDirection` limits the movement to the horizontal or the vertical axis.
- When the dragged element comes within 25px of an edge of the window, or of `scrollContainer` when set, the window or the container scrolls in that direction, 5px every 10ms, until the element moves away from the edge or the scroll reaches its end.
- When the pointer is released without moving beyond the tolerance, `dragClick` is emitted.
- Text selection is disabled on the whole element when it has no drag handles, and on the handles when it has them.
- A drop area under the pointer gets the `dragOver` class while a linked drag element is over it.

### Developer experience

Data can be stored in the directive through the `igxDrag` input:

```html
<div [igxDrag]="myData">Drag me!</div>
```

A custom ghost:

```html
<div [igxDrag]="'Dolphin'" [ghostTemplate]="customGhost">Drag me!</div>
<ng-template #customGhost>
    <div>I can fly!</div>
</ng-template>
```

The base element stays rendered while its ghost is dragged. Hide it or change its content with bindings that react to `dragStart` and `dragEnd`:

```html
<div igxDrag [style.visibility]="dragged ? 'hidden' : 'visible'"
    (dragStart)="dragged = true" (dragEnd)="dragged = false">
    Drag me!
</div>
```

Drag handles and ignored children:

```html
<div igxDrag>
    <div igxDragHandle>X</div>
    <span>Drag me!</span>
    <igx-icon igxDragIgnore (click)="remove()">delete</igx-icon>
</div>
```

Channels link drag elements to drop areas. A single value and each value of an array are compared with strict equality, and a drag element and a drop area are linked when any of their values match:

```html
<div igxDrag [dragChannel]="['Mammals', 'Land']">Human</div>
<div igxDrag [dragChannel]="['Mammals', 'Water']">Dolphin</div>
<div igxDrag [dragChannel]="['Insects', 'Air']">Butterfly</div>
<div igxDrag [dragChannel]="['Insects', 'Land']">Ant</div>

<div igxDrop [dropChannel]="['Mammals']">Mammals</div>
<div igxDrop [dropChannel]="['Insects']">Insects</div>
<div igxDrop [dropChannel]="['Land']">Land</div>
```

Only Human and Dolphin can be dropped in Mammals, Butterfly and Ant in Insects, and Human and Ant in Land.

### Drop strategies

`dropStrategy` takes a class, not an instance; `igxDrop` creates the instance and passes it its `Renderer2`:

```typescript
public insertStrategy = IgxInsertDropStrategy;
```

```html
<div igxDrop [dropStrategy]="insertStrategy"></div>
```

| Strategy | Behavior |
|---|---|
| `IgxDefaultDropStrategy` | The default. Does nothing. |
| `IgxAppendDropStrategy` | Moves the dragged element to be the last child of the drop area. |
| `IgxPrependDropStrategy` | Moves the dragged element to be the first child of the drop area. |
| `IgxInsertDropStrategy` | Inserts the dragged element at the index of the drop area child under the pointer, or appends it when no child is under the pointer. Does nothing when the element is already a child of the drop area and no child is under the pointer. |

The strategy runs after `dropped` is emitted. Setting `cancel` to `true` in the `dropped` handler skips it. A custom strategy implements `IDropStrategy` and takes the `Renderer2` in its constructor.

### Canceling a drag

`cancelDrag()`, or `Escape` when `cancelOnEscape` is `true`, cancels a drag in progress:

- No drop is performed. A drop area under the dragged element receives only a `leave` event.
- `dragEnd` is emitted with `cancelled: true`. Its `originalEvent` is the `KeyboardEvent` for `Escape` and `null` for `cancelDrag()`.
- The ghost is removed, or, with `ghost` set to `false`, the base element returns to the transform it had before the drag. Calling `transitionToOrigin()` in the `dragEnd` handler animates it back instead.
- `transitioned` follows with `cancelled: true`.
- Later pointer moves and the release are ignored until a new drag starts. A new drag cannot start while a canceled drag is still animating back.
- `cancelDrag()` does nothing when no drag is in progress, including while the pointer is pressed but has not moved beyond `dragTolerance`. It can be called from the `dragStart`, `dragMove`, `ghostCreate`, `enter` and `leave` handlers.

`Escape` is listened for on the document in the capture phase only while a drag is in progress, because focus is usually not on the dragged element. When it cancels a drag, the event is prevented and stopped, so it does not also close a dialog or an overlay. `cancelOnEscape` is read when the key is pressed, so changing it during the drag takes effect.

```typescript
public onDragEnd(event: IDragBaseEventArgs) {
    if (event.cancelled) {
        event.owner.transitionToOrigin();
    }
}
```

### Animations

No animation runs while the element is dragged. The transitions of the base element are turned off (`transition-duration: 0s`) only while it is dragged and restored after.

- `transitionToOrigin()` animates the ghost, or the base element when `ghost` is `false`, back to the position of the base element.
- `transitionTo()` animates it to an `IgxDragLocation` (page coordinates) or to the position of an element.
- When no ghost is rendered and `ghost` is `true`, `transitionTo()` creates a ghost and animates it. `transitionToOrigin()` creates one only when it gets a start location; without one it does nothing and emits no `transitioned`.
- Both take optional `IDragCustomTransitionArgs` (`duration` and `delay` in seconds, `timingFunction`) and an optional start location. The default duration is 0.5s.
- When the transition of `left`, `top` or `transform` on the moved element ends, the ghost is removed (unless `ghostDestroy` is canceled) and `transitioned` is emitted. When nothing would move, `transitioned` is emitted right away. Transitions of other properties and transitions that bubble from descendants are ignored.

```typescript
public onDragEnd(event: IDragBaseEventArgs) {
    event.owner.transitionToOrigin();
}

public onDropped(event: IDropDroppedEventArgs) {
    event.drag.transitionTo(event.owner.element);
}
```

Other animations can be applied with Angular animations or CSS to the base element, or to a custom ghost.

### Event order

1. Pointer down: nothing is emitted.
2. Movement beyond `dragTolerance`: `dragStart`; when not canceled, `ghostCreate` (with `ghost` set to `true`).
3. Each animation frame of movement: `dragMove`; then, when not canceled, `leave` on the previous drop area, `enter` on the new one, and `over` on the drop area under the pointer.
4. Release over a drop area: `dropped`, the drop strategy, then `leave`.
5. Release: `dragEnd`. When no animation was started in a handler, `ghostDestroy` and `transitioned` follow right away; otherwise they follow when the animation ends.
6. Release without a drag: `dragClick`.

When the pointer capture is lost during a drag, for example after a context menu, the drag ends with `dragEnd` without a drop.

### Localization

None. The directives have no resource strings.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Escape` | Cancels the drag in progress when `cancelOnEscape` is `true`. |

Dragging is a pointer interaction; the directives provide no keyboard dragging.

## API

### Inputs

`IgxDragDirective` (`[igxDrag]`, exported as `drag`):

| Name | Type | Default | Description |
|---|---|---|---|
| `igxDrag` (`data`) | `any` | `undefined` | Data stored in the directive. |
| `dragTolerance` | `number` | `5` | Distance in pixels the pointer must move on either axis before the drag starts. |
| `dragDirection` | `DragDirection` | `DragDirection.BOTH` | Axes the element can be dragged along: `VERTICAL`, `HORIZONTAL` or `BOTH`. |
| `dragChannel` | `number \| string \| number[] \| string[]` | `undefined` | Channel or channels that link the element to `igxDrop` areas. |
| `ghost` | `boolean` | `true` | Whether a ghost is dragged instead of the base element. |
| `ghostClass` | `string` | `''` | Class added to the ghost element. |
| `ghostStyle` | `object` | `{}` | Styles set on the ghost element, as `{ name: value }`. |
| `ghostTemplate` | `TemplateRef<any>` | `undefined` | Template for the ghost. Its first root node is the ghost. By default the ghost is a deep clone of the base element. |
| `ghostHost` | `any` | `undefined` | Element the ghost is appended to. By default it is `document.body`. |
| `ghostOffsetX` | `number` | offset at drag start | Horizontal offset in pixels of the ghost, or of the base element when `ghost` is `false`, from the pointer. By default the offset the pointer had from the element when the drag started is kept. |
| `ghostOffsetY` | `number` | offset at drag start | Vertical offset, as `ghostOffsetX`. |
| `scrollContainer` | `HTMLElement` | `null` | Element scrolled when the dragged element reaches its edges. By default the window is scrolled. |
| `cancelOnEscape` | `boolean` | `false` | Whether `Escape` cancels the drag in progress. |

`IgxDropDirective` (`[igxDrop]`, exported as `drop`):

| Name | Type | Default | Description |
|---|---|---|---|
| `igxDrop` (`data`) | `any` | `undefined` | Data stored in the directive. |
| `dropChannel` | `number \| string \| number[] \| string[]` | `undefined` | Channel or channels that link the area to `igxDrag` elements. |
| `dropStrategy` | class implementing `IDropStrategy` | `IgxDefaultDropStrategy` | Strategy applied when an element is dropped. Takes the class; the getter returns the created instance. |

### Outputs

`IgxDragDirective`:

| Name | Type | Description |
|---|---|---|
| `dragStart` | `IDragStartEventArgs` | Emitted when the pointer moves beyond `dragTolerance`. Cancelable: when canceled the drag does not start. |
| `dragMove` | `IDragMoveEventArgs` | Emitted for each animation frame of movement. Cancelable: when canceled the element does not move in that frame. `nextPageX` and `nextPageY` can be changed to adjust the movement. |
| `dragEnd` | `IDragBaseEventArgs` | Emitted when the dragged element is released, the pointer capture is lost, or the drag is canceled (`cancelled: true`). Emitted before any animation and after `dropped`. |
| `dragClick` | `IDragBaseEventArgs` | Emitted when the pointer is released without starting a drag. |
| `ghostCreate` | `IDragGhostBaseEventArgs` | Emitted after the ghost is created and before it is added to the DOM. Cancelable: when canceled no ghost is rendered. |
| `ghostDestroy` | `IDragGhostBaseEventArgs` | Emitted before the ghost is removed. Cancelable: when canceled the ghost stays. |
| `transitioned` | `IDragBaseEventArgs` | Emitted after the movement and any animation end, after the ghost is removed. `cancelled` is `true` for a canceled drag. |

`IgxDropDirective`:

| Name | Type | Description |
|---|---|---|
| `enter` | `IDropBaseEventArgs` | Emitted when a linked drag element enters the area. |
| `over` | `IDropBaseEventArgs` | Emitted when a drag element moves over the area. |
| `leave` | `IDropBaseEventArgs` | Emitted when a linked drag element leaves the area, including after a drop and when the drag is canceled over the area. |
| `dropped` | `IDropDroppedEventArgs` | Emitted when a linked drag element is released over the area. Cancelable: when canceled the drop strategy is not applied. |

### Methods

`IgxDragDirective`:

| Signature | Description |
|---|---|
| `cancelDrag(): void` | Cancels the drag in progress without dropping. See [Canceling a drag](#canceling-a-drag). |
| `setLocation(newLocation: IgxDragLocation): void` | Moves the ghost, when rendered, or the base element, when `ghost` is `false`, to the location relative to the document. Does nothing when `ghost` is `true` and no ghost is rendered. |
| `transitionToOrigin(customAnimArgs?: IDragCustomTransitionArgs, startLocation?: IgxDragLocation): void` | Animates the ghost or the base element to the position of the base element. See [Animations](#animations). |
| `transitionTo(target: IgxDragLocation \| ElementRef, customAnimArgs?: IDragCustomTransitionArgs, startLocation?: IgxDragLocation): void` | Animates the ghost or the base element to a page location or to the position of an element. |

`IDropStrategy`:

| Signature | Description |
|---|---|
| `dropAction(drag: IgxDragDirective, drop: IgxDropDirective, atIndex: number): void` | Called with the index of the drop area child under the pointer (`-1` when there is none). |

### Properties

`IgxDragDirective`:

| Name | Type | Description |
|---|---|---|
| `data` | `any` | The stored data. |
| `location` | `IgxDragLocation` | The current page location of the top-left corner of the ghost when one is rendered, or of the base element. |
| `originLocation` | `IgxDragLocation` | The location of the base element without the transform applied by dragging. |
| `element` | `ElementRef` | The host element. |
| `cdr`, `viewContainer`, `zone`, `renderer` | `ChangeDetectorRef`, `ViewContainerRef`, `NgZone`, `Renderer2` | The injected services of the directive. |

`IgxDropDirective`:

| Name | Type | Description |
|---|---|---|
| `data` | `any` | The stored data. |
| `dropStrategy` | `IDropStrategy` | The strategy instance. |
| `element` | `ElementRef` | The host element. |

`IgxDragHandleDirective` and `IgxDragIgnoreDirective`:

| Name | Type | Description |
|---|---|---|
| `element` | `ElementRef` | The host element. |
| `baseClass` | `boolean` | Binds the `igx-drag__handle` or `igx-drag__ignore` class. Always `true`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxDrag]` | Any element | Makes the element draggable. |
| `[igxDrop]` | Any element | Makes the element a drop area. Sets `droppable="true"` on it. |
| `[igxDragHandle]` | Descendant of an `igxDrag` element | Only the handles start the drag when at least one is present. |
| `[igxDragIgnore]` | Descendant of an `igxDrag` element | Pressing the pointer on the element does not start a drag, so it receives the pointer events. |
| `ghostTemplate` | `TemplateRef<any>`, no context | Custom ghost content. A root node with `display: contents` is changed to `display: block`. |
| `IGX_DRAG_DROP_DIRECTIVES` | Standalone `imports` | `IgxDragDirective`, `IgxDropDirective`, `IgxDragHandleDirective`, `IgxDragIgnoreDirective`. |

### Event arguments and types

| Type | Members |
|---|---|
| `IDragBaseEventArgs` | `owner: IgxDragDirective`; `originalEvent: PointerEvent \| MouseEvent \| TouchEvent \| TransitionEvent \| KeyboardEvent \| null`; `startX`, `startY` (page position of the pointer when the drag started); `pageX`, `pageY` (current page position); `cancelled?: boolean` (only for `dragEnd` and `transitioned`). |
| `IDragStartEventArgs` | `IDragBaseEventArgs` and `cancel: boolean`. |
| `IDragMoveEventArgs` | `IDragStartEventArgs` and `nextPageX`, `nextPageY`: the pointer position the element moves to; `pageX` and `pageY` are the previous position. |
| `IDragGhostBaseEventArgs` | `owner: IgxDragDirective`; `ghostElement: any`; `cancel: boolean`. |
| `IDropBaseEventArgs` | `owner: IgxDropDirective`; `originalEvent: any`; `drag: IgxDragDirective`; `dragData: any`; `startX`, `startY`, `pageX`, `pageY`; `offsetX`, `offsetY` (pointer position relative to the drop area). |
| `IDropDroppedEventArgs` | `IDropBaseEventArgs` and `cancel: boolean`. |
| `IDragCustomTransitionArgs` | `duration?: number` (seconds); `timingFunction?: string`; `delay?: number` (seconds). |
| `IgxDragLocation` | Class with `pageX` and `pageY`, created as `new IgxDragLocation(pageX, pageY)`. |
| `IgxDragCustomEventDetails` | `detail` of the `igxDragEnter`, `igxDragOver`, `igxDragLeave` and `igxDrop` DOM events that `igxDrag` dispatches on drop areas. |
| `DragDirection` | Enum: `VERTICAL`, `HORIZONTAL`, `BOTH`. |
| `IDropStrategy` | Interface of the drop strategies. |

### Theming

The directives have no theme function. Structural styles: `igx-drag` sets `touch-action: none`, and `igx-drag--select-disabled` and `igx-drag__handle` set `user-select: none`. The ghost is positioned absolutely; style it with `ghostClass`, `ghostStyle` or `ghostTemplate`. Style the drop area under a drag with the `dragOver` class.

## Accessibility

### ARIA support

The directives render no ARIA roles or attributes. Drag and drop is a pointer interaction; apps that need a keyboard or screen reader alternative must provide it.

### RTL support

No direction-specific behavior. Positions, offsets and `dragDirection` use page coordinates.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Ignored elements are matched by the pressed element | `igxDragIgnore` applies only when the pointer is pressed on the element itself, not on its descendants. |
| `over` and channels | `over` is emitted for any drag element over the area; it does not check the channels. `enter`, `leave` and `dropped` do. |
| Unset channels | A drag element and a drop area without channels are linked. One with a channel and one without are not. |
| Drop area detection | The topmost element with `droppable="true"` under the pointer, other than the dragged element and its ghost, is the drop area. Open shadow roots are searched. |
| Touch scrolling | On touch devices without pointer events, page scrolling is prevented while dragging. |

## References

- [Drag and Drop topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/drag-drop)
- [`README.md`](README.md)
