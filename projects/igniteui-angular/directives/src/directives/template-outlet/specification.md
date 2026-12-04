# Template outlet directive specification

- [Template outlet directive specification](#template-outlet-directive-specification)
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
    - [Context keys](#context-keys)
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

`IgxTemplateOutletDirective` (`[igxTemplateOutlet]`) is an internal directive (`@hidden`) that works like Angular's `ngTemplateOutlet`, with three additions that the grids use to render rows:

- it updates the context of the existing view in place instead of re-creating the view when only context values change;
- it caches one view per template id and swaps a cached view back in when the template changes, instead of creating a new one;
- it can take over a view created by another outlet (`moveView`), for example to move a row's view between outlets.

The grid, tree grid, hierarchical grid and pivot grid render their rows through it. It is exported from `igniteui-angular/directives`, but it is not part of the documented public API.

### Objectives

- Reuse embedded views across template and context changes, so virtualized rows are not re-created on every scroll.
- Notify the host when a view is created, moved, restored from the cache or detached.

### Acceptance criteria

1. The first change creates an embedded view from `igxTemplateOutlet` with `igxTemplateOutletContext` and emits `viewCreated`.
2. A context change that keeps the same set of keys, without a template change, assigns the new values to the context of the existing view.
3. A template change, or a context change that adds, removes or renames keys, re-creates the view: the current view is detached (`beforeViewDetach`) and a new one is created (`viewCreated`).
4. When the view is re-created and the context has a `templateID` for which a view is cached, the cached view is inserted instead, its context is updated and `cachedViewLoaded` is emitted.
5. A newly created view with a `templateID` that has no cached view is added to the cache.
6. When the context has a `moveView`, that view is detached from its `owner` outlet, inserted in this outlet, its context is updated and `viewMoved` is emitted.
7. `cleanCache()` destroys every cached view and clears the cache; `cleanView()` destroys and removes one.

## User stories

### End-user stories

- As an end user, I want a grid to scroll smoothly, so that I can browse large data sets.

### Developer stories

- As a library developer, I want to reuse the view of a row when its template or data changes, so that scrolling a virtualized grid does not create and destroy views.
- As a library developer, I want to be notified when a view is created, moved, restored or detached, so that I can keep track of the rendered rows.

## Functionality

### End-user experience

None. The directive renders the templates it receives.

### Developer experience

```html
<ng-template
    [igxTemplateOutlet]="getRowTemplate(rowData)"
    [igxTemplateOutletContext]="getContext(rowData, rowIndex)"
    (cachedViewLoaded)="cachedViewLoaded($event)"
    (viewCreated)="viewCreatedHandler($event)"
    (beforeViewDetach)="viewDetachHandler($event)"
    (viewMoved)="viewMovedHandler($event)">
</ng-template>
```

On each change, the directive decides on one action, in this order:

1. **Move**: the context has `moveView`.
2. **Use cached view**: the template or the shape of the context changed, and the cache has a view for the context's `templateID`.
3. **Create**: there is no view yet, or the template or the shape of the context changed.
4. **Update context**: otherwise, the new context values are assigned to the context of the current view with `Object.assign`.

### Localization

None.

### Keyboard navigation

None.

## API

The selector is `[igxTemplateOutlet]`.

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxTemplateOutlet` | `TemplateRef<any>` | `undefined` | The template to render. |
| `igxTemplateOutletContext` | `any` | `undefined` | The context of the view. Can carry the [context keys](#context-keys) below. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `viewCreated` | `EventEmitter<IViewChangeEventArgs>` | Emitted after a new embedded view is created. |
| `viewMoved` | `EventEmitter<IViewChangeEventArgs>` | Emitted after the view from `moveView` is inserted in this outlet. |
| `cachedViewLoaded` | `EventEmitter<ICachedViewLoadedEventArgs>` | Emitted after a cached view is inserted and its context is updated. `oldContext` is a copy of the cached view's context before the update. |
| `beforeViewDetach` | `EventEmitter<IViewChangeEventArgs>` | Emitted before the current view is detached from the outlet. |

`IViewChangeEventArgs` has `owner` (the directive), `view` (the `EmbeddedViewRef`) and `context`. `ICachedViewLoadedEventArgs` adds `oldContext`.

### Methods

| Signature | Description |
|---|---|
| `cleanCache(): void` | Destroys every cached view that is not destroyed yet and clears the cache. |
| `cleanView(templateId: { type: string; id: any }): void` | Destroys the cached view for the template id and removes it from the cache. |

### Context keys

| Key | Type | Description |
|---|---|---|
| `templateID` | `{ type: string; id: any }` | Identifies the template. Views are cached by `type` and then by `id`. |
| `moveView` | `EmbeddedViewRef<any>` | A view to take over from another outlet. |
| `owner` | `IgxTemplateOutletDirective` | The outlet that holds `moveView`. Required with `moveView`. |

### Theming

None.

## Accessibility

### ARIA support

None. The directive renders no markup of its own.

### RTL support

Not applicable.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Internal directive | Marked `@hidden`. Its API can change without a deprecation. |
| A context is required | The directive reads `moveView` and `templateID` from `igxTemplateOutletContext` on every change, so the context must be an object. |
| Detached views are not destroyed | Views that are detached when the view is re-created or moved stay in memory. Cached views are destroyed only by `cleanCache()` and `cleanView()`. |
| One cached view per template id | The first view created for a `templateID` is cached; later views for the same id do not replace it. |
| Shape change | The view is re-created only when the set of context keys changes, not when only their values change. |

## References

- [Angular `NgTemplateOutlet`](https://angular.dev/api/common/NgTemplateOutlet)
