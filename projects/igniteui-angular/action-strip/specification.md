# Action Strip specification

- [Action Strip specification](#action-strip-specification)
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
    - [Grid integration](#grid-integration)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Grid action components](#grid-action-components)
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
| 1 | 2026-12-02 | Moved from the wiki (Action-Strip-Component) and updated to the current implementation (22.4.0) |

## Overview

`igx-action-strip` is a template area for one or more actions. It overlays its parent container (or the element of a context component) and shows action buttons that apply to that container. Actions can be shown directly in the strip, collected in a drop-down menu opened from a "more" button, or both. The grids provide ready-made editing and pinning actions for their rows.

### Objectives

- Show contextual actions over an arbitrary element, such as a list item or a grid row.
- Let the developer show and hide the strip and move it to another context through an API.
- Show actions as menu items in a drop-down when there are too many to show inline.
- Provide predefined grid row actions for editing, adding, deleting and pinning.

### Acceptance criteria

1. The strip overlays its parent element, or the `element` of the context passed to `show()`.
2. The strip is hidden by default and is shown and hidden with `show()`, `hide()` or the `hidden` input.
3. The content of the strip stays interactive while the strip is shown.
4. Items marked with `*igxActionStripMenuItem`, and grid actions with `asMenuItems` set, are rendered in a drop-down menu opened from a "more" button. The button is rendered only when there are menu items.
5. Inside a grid, the strip is shown for the row the mouse enters and hidden when the mouse leaves the row or the grid.
6. The grid editing and pinning actions act on the row that is the current context.

## User stories

### End-user stories

- As an end user, I want to trigger contextual actions when I hover an element, such as a list item or a grid row.
- As an end user, I want to open a menu with more actions from a "more" button when there are too many actions to show.
- As an end user, I want a clear visual indication of the element the actions are shown for.

### Developer stories

- As a developer, I want to show contextual actions when the user hovers or selects an arbitrary element.
- As a developer, I want the padding of the strip to follow the component size.
- As a developer, I want to show a single action that opens a drop-down with all actions defined for the strip.
- As a developer, I want to combine primary actions shown as icons with secondary actions listed in a drop-down.
- As a developer, I want ready-made grid row actions for editing, adding, deleting and pinning rows.
- As a developer, I want to create my own grid action component.

## Functionality

### End-user experience

The action strip is a container that overlays its parent and shows action buttons that apply to it. The actions are aligned to the end of the strip.

![Action strip with icons in different sizes](https://i.ibb.co/4ZR3byP/icons-AS.png)

The strip can show a single "more" button that opens a drop-down with all actions.

![Action strip with a single button showing a menu](https://i.ibb.co/PZf8KxR/menu-AS.png)

The strip can also combine primary actions shown as icons with secondary actions listed in a drop-down opened from the "more" button (three vertical dots), which is the last action.

![Action strip with icons and more actions in a drop-down](https://i.ibb.co/Kb3tDx8/combined-AS.png)

Actions in the drop-down follow the size of the drop-down and its items.

![Action strip menu items](https://i.ibb.co/DgRCRFd/DropDown.png)

The default actions for a grid row:

![Default actions for a grid row](https://i.ibb.co/MSdWjSS/default-AS.png)

The inline padding of the strip depends on the component size (`--ig-size`): `12px` for small, `16px` for medium and `24px` for large. The strip covers its container (`position: absolute`, full width and height), but only the actions area receives pointer events, so the content below the strip stays interactive.

### Developer experience

Import `IGX_ACTION_STRIP_DIRECTIVES` (or `IgxActionStripModule`) from `igniteui-angular/action-strip`.

The strip is placed in the element it overlays. That element must be positioned (for example `position: relative`), because the strip is absolutely positioned.

```html
<div class="my-container" style="position: relative">
    <igx-action-strip #actionStrip>
        <button igxIconButton="flat" (click)="doSomeAction()">
            <igx-icon>edit</igx-icon>
        </button>
    </igx-action-strip>
</div>
```

```typescript
this.actionStrip.show();
this.actionStrip.hide();
```

The strip can be moved to another element with a context. The context must expose an `element` property (`ElementRef`); `show(context)` appends the strip to `context.element.nativeElement`. Use a context for components that do not accept content, for dynamic components, or to share one strip between several components. When `show()` is called with a different context, an open menu is closed. `hide()` closes the menu and moves the strip back to its original parent.

The `context` and `hidden` inputs can be bound directly, but binding `context` does not move the strip in the DOM; only `show(context)` does.

```html
<igx-action-strip [context]="cell" [hidden]="false"></igx-action-strip>
```

Menu items are declared with the `igxActionStripMenuItem` structural directive:

```html
<igx-action-strip #actionStrip>
    <span *igxActionStripMenuItem>Copy</span>
    <span *igxActionStripMenuItem>Paste</span>
    <igx-grid-pinning-actions [asMenuItems]="true"></igx-grid-pinning-actions>
    <igx-grid-editing-actions [asMenuItems]="true"></igx-grid-editing-actions>
</igx-action-strip>
```

### Grid integration

When the strip is declared inside `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` or `igx-row-island`, the grid uses it automatically:

- The strip is shown with the row as context when the mouse enters a row.
- The strip is hidden when the mouse leaves the row, unless its menu is open, and when the mouse leaves the grid.
- The strip is hidden when its row is destroyed or detached, and when the grid is scrolled vertically. It stays on a pinned row on scroll when no pinning actions are shown as menu items.

```html
<igx-grid [data]="data" [rowEditable]="true">
    <igx-column field="Name"></igx-column>
    <igx-action-strip #actionStrip>
        <igx-grid-pinning-actions></igx-grid-pinning-actions>
        <igx-grid-editing-actions [addRow]="true"></igx-grid-editing-actions>
    </igx-action-strip>
</igx-grid>
```

For other contexts (for example cells or headers) or other triggers (for example click), declare the strip outside the grid and call `show(context)` and `hide()` yourself.

The grid action components render their buttons only when the context of the strip is a grid row that is not in edit mode. Custom grid action components extend `IgxGridActionsBaseDirective` and provide `IgxActionStripActionsToken`.

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_action_strip_button_more_title` | `More` | The `title` of the "more" button. |

The strings are set with the `resourceStrings` input or the global resource API, and the strip updates when the global resources change. The grid action buttons use the grid resource strings `igx_grid_actions_edit_label`, `igx_grid_actions_add_label`, `igx_grid_actions_add_child_label`, `igx_grid_actions_delete_label`, `igx_grid_actions_pin_label`, `igx_grid_actions_unpin_label`, `igx_grid_actions_jumpUp_label` and `igx_grid_actions_jumpDown_label`.

### Keyboard navigation

The strip has no keyboard handling of its own. The actions are native buttons in the tab sequence. When the menu is open, the "more" button handles these keys:

| Keys | Description |
|---|---|
| `Tab` | Moves the focus to the next action; when the menu is open, closes it. |
| `Enter` / `Space` | On the "more" button, opens or closes the menu; when the menu is open, selects the focused menu item and closes the menu. A grid action item runs its action; an `*igxActionStripMenuItem` item only gets selected. |
| `Arrow Down` / `Arrow Up` | Focuses the next or previous menu item when the menu is open. |
| `Home` / `End` | Focuses the first or last menu item when the menu is open. |
| `Escape` | Closes the menu. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `hidden` | `boolean` | `true` | Whether the strip is hidden. The host gets `display: none` when `true` and `display: flex` when `false`. |
| `context` | `any` | `undefined` | The context of the strip, for example a grid row. `show(context)` appends the strip to `context.element.nativeElement`. |
| `resourceStrings` | `IActionStripResourceStrings` | Current global resources (EN) | Resource strings of the strip. |

### Outputs

None.

### Methods

| Signature | Description |
|---|---|
| `show(context?: any): void` | Shows the strip. When a context is passed, closes the menu if the context changed, sets `context`, and appends the strip to `context.element.nativeElement`. |
| `hide(): void` | Hides the strip, closes the menu, and moves the strip back to its original parent. |

### Properties

| Name | Type | Description |
|---|---|---|
| `cdr` | `ChangeDetectorRef` | The change detector of the strip. |

### Grid action components

`IgxGridActionsBaseDirective`, `IgxGridEditingActionsComponent` and `IgxGridPinningActionsComponent` are exported from `igniteui-angular/grids/core`.

| Member | Kind | Type | Default | Description |
|---|---|---|---|---|
| `asMenuItems` | Input (all) | `boolean` | `false` | Renders the actions as menu items with a text label in the strip menu. |
| `editRow` | Input (editing) | `boolean` | `true` | Shows the edit button. Hidden for disabled rows. |
| `deleteRow` | Input (editing) | `boolean` | `true` | Shows the delete button. Hidden for disabled rows. |
| `addRow` | Input (editing) | `boolean` | `false` | Shows the add row button for root rows. |
| `addChild` | Input (editing) | `boolean` | `false` | Shows the add child button for rows that can have children. |
| `hasChildren` | Property (editing) | `boolean` | | Whether the context row has children. |
| `startEdit(event?: MouseEvent): void` | Method (editing) | | | Enters edit mode on the first editable cell of the context row (row or cell editing, depending on `rowEditable`) and hides the strip. |
| `pin(event?: MouseEvent): void` | Method (pinning) | | | Pins the context row and hides the strip. |
| `unpin(event?: MouseEvent): void` | Method (pinning) | | | Unpins the context row and hides the strip. |
| `scrollToRow(event: MouseEvent): void` | Method (pinning) | | | Scrolls to the unpinned (disabled) copy of a pinned row. Hides the strip when the actions are menu items. |

The editing actions show edit, add row, add child and delete buttons. Delete calls `grid.deleteRow()`. Adding requires `rowEditable`; otherwise a warning is logged. The pinning actions show a pin or unpin button and, for a pinned row, a jump button that scrolls to its unpinned copy.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-action-strip` | None | The action strip component (`IgxActionStripComponent`). |
| `*igxActionStripMenuItem` | None | Renders the element as an item of the strip menu (`IgxActionStripMenuItemDirective`). |
| `igx-grid-editing-actions` | Grid row | Grid editing actions (`IgxGridEditingActionsComponent`). |
| `igx-grid-pinning-actions` | Grid row | Grid pinning actions (`IgxGridPinningActionsComponent`). |
| `IGX_ACTION_STRIP_DIRECTIVES` | None | `IgxActionStripComponent` and `IgxActionStripMenuItemDirective` for standalone imports. |
| `IgxActionStripModule` | None | `NgModule` that exports `IGX_ACTION_STRIP_DIRECTIVES`, kept for backwards compatibility. |

### Theming

The strip is styled with `action-strip-theme()`, which sets the strip `$background`, the `$actions-background`, the `$icon-color`, the `$delete-action` color and the `$actions-border-radius`. The icon color is derived from the actions background when not set. The strip and its icon buttons follow the component size (`--ig-size`).

## Accessibility

### ARIA support

The strip host renders no role. The actions are native `button` elements; the "more" button and the grid action buttons have a `title` (the resource string or the action label). The menu is an `igx-drop-down` and uses its ARIA attributes.

### RTL support

The strip uses logical CSS properties, so its padding and the alignment of the actions follow the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The parent or context element must be positioned. | The strip is absolutely positioned and covers its container. |
| Binding `context` does not move the strip. | Use `show(context)` to append the strip to the context element. |
| The context must have an `element` property. | `show(context)` appends the strip to `context.element.nativeElement`. |
| Grid action components need a grid row context. | They render nothing for any other context, and nothing for a row in edit mode. |
| Grid adding actions need row editing. | `addRow` and `addChild` require `rowEditable`. |
| The grid uses only the first action strip it contains. | |

## References

- [Action Strip documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/action-strip)
- [Action Strip issue #6941](https://github.com/IgniteUI/igniteui-angular/issues/6941)
- [Grid row pinning documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/row-pinning)
