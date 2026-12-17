# Accordion specification

- [Accordion specification](#accordion-specification)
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
    - [Event arguments](#event-arguments)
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
| 1 | 2026-12-02 | Moved from the wiki (Accordion-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-accordion` is a container that stacks a collection of `igx-expansion-panel` components vertically. It gives the end user an overview of the content and lets them reveal the details of each item on demand (progressive disclosure), so the page stays compact. Every item is an `igx-expansion-panel`, so it supports the panel's templating and styling out of the box. The accordion adds keyboard navigation between the panels and an API to control their expansion state.

### Objectives

- Combine a collection of `igx-expansion-panel` components in a vertical layout.
- Support two expansion modes:
  - Single branch expand: only one panel can be expanded at a time. Expanding a panel collapses the panel that is currently expanded.
  - Multiple expand (default): any number of panels can be expanded together; only an explicit user interaction or an API call changes the state of a panel.
- Provide keyboard navigation between the panels and shortcuts to expand or collapse one or all panels.
- Re-emit the expansion events of the panels from the accordion.

### Acceptance criteria

1. The accordion renders the projected `igx-expansion-panel` components and nothing else.
2. When `singleBranchExpand` is `true`, at most one enabled panel is expanded at a time.
3. When `singleBranchExpand` is `false`, panels expand and collapse independently.
4. `expandAll()` and `collapseAll()` change the expansion state of the panels.
5. The accordion re-emits the expanding, expanded, collapsing and collapsed events of its panels, and canceling an `-ing` event cancels the operation.
6. The end user can move between the panels and expand or collapse them with the keyboard.
7. Accordions can be nested inside the body of an expansion panel.

## User stories

### End-user stories

- As an end user, I want to expand an accordion panel, so that I can read more details about it.
- As an end user, I want to collapse an accordion panel, so that I can hide its details and focus on another one.
- As an end user, I want to collapse all accordion panels at once, so that I can move on to the next section of the page.
- As an end user, I want to navigate the accordion and its panels with the keyboard, so that I can work faster and use a screen reader.

### Developer stories

- As a developer, I want to create an accordion declaratively, with a title shown when a panel is collapsed and a text paragraph shown when it is expanded, so that I can display a compact FAQ section.
- As a developer, I want to choose whether one or several panels can be expanded at the same time, so that I can control how the accordion behaves.
- As a developer, I want to template each expansion panel individually, so that I can add a call-to-action button or a hyperlink where needed.
- As a developer, I want each expansion panel in an accordion to support the same customization and styling as a standalone panel.
- As a developer, I want the panels to take their width from the accordion, so that they size responsively.
- As a developer, I want the accordion to be accessible and to support keyboard navigation out of the box.
- As a developer, I want to place an accordion in another component, such as a side panel, a navigation drawer or a dock manager pane, so that I can build more complex UIs.
- As a developer, I want to disable some panels at initialization or at runtime.
- As a developer, I want to override the expand and collapse animations of all panels from one place.

## Functionality

### End-user experience

The accordion shows a vertical stack of expansion panels. The end user clicks a panel header, or presses `Enter` or `Space` on it, to toggle the panel. Accordions are often used for FAQ sections with text content, but the panel bodies can also hold actions and other elements. An accordion can appear in the body of an expansion panel to show shallow nested structures, or in a side panel, for example to render filter options.

The two expansion modes are shown in these prototypes:

1. [Single expand prototype](https://xd.adobe.com/view/900f6429-f9c0-403e-b5ca-0e4ff3b2afc2-c55c/)
2. [Multiple expand prototype](https://xd.adobe.com/view/e5e990bd-432a-4115-8ebd-d19063ea0193-b0ba/)

The accordion uses the styling of the expansion panel. The panels take the width of the accordion. An expanded panel inside an accordion has a vertical margin (`expanded-margin`, `8px` by default) above and below it, except above the first panel and below the last one. Inside an accordion, the panel header title wraps to up to four lines instead of being truncated to one line.

![Nested accordion](https://i.ibb.co/vzp2R6k/Artboard-9.png)

![Accordion in a side panel](https://i.ibb.co/z7Zj9rJ/Artboard-8.png)

![Expanded panel margins](https://i.ibb.co/qp9SQw9/Artboard-7.png)

### Developer experience

Import `IGX_ACCORDION_DIRECTIVES` (or `IgxAccordionModule`) from `igniteui-angular/accordion`. The collection also contains the expansion panel components and directives.

```html
<igx-accordion [singleBranchExpand]="true" (panelExpanded)="onExpanded($event)">
    @for (item of faq; track item.id) {
        <igx-expansion-panel [collapsed]="true">
            <igx-expansion-panel-header [disabled]="item.disabled">
                <igx-expansion-panel-title>{{ item.question }}</igx-expansion-panel-title>
            </igx-expansion-panel-header>
            <igx-expansion-panel-body>{{ item.answer }}</igx-expansion-panel-body>
        </igx-expansion-panel>
    }
</igx-accordion>
```

```typescript
this.accordion.animationSettings = { openAnimation: growVerIn, closeAnimation: growVerOut };
this.accordion.collapseAll();
```

- Only `igx-expansion-panel` elements are projected; other content is not rendered.
- A panel is disabled through its header: `<igx-expansion-panel-header [disabled]="true">`. Disabled panels are skipped by the arrow, `Home` and `End` navigation and by the keyboard expand and collapse all shortcuts.
- When `singleBranchExpand` becomes `true` (at initialization or at runtime), all expanded enabled panels except the last one are collapsed.
- When `singleBranchExpand` is `true`, `expandAll()` collapses all panels except the last one and expands the last one.
- Setting `animationSettings` overrides the `animationSettings` of every panel in the accordion.
- Panels that are added or removed at runtime, for example with `@for`, are handled: the accordion re-emits their events and includes them in the keyboard navigation.

### Localization

The accordion has no resource strings. The text in the panels is provided by the developer.

### Keyboard navigation

The keys work when a panel header has focus; keys pressed elsewhere in a panel, for example in its body, are not handled by the accordion. The arrow, `Home` and `End` keys act only on the direct child panels of the accordion that are not disabled, including panels added at runtime.

| Keys | Description |
|---|---|
| `Tab` | Moves the focus to the next focusable element; the panel headers are in the tab sequence. |
| `Shift` + `Tab` | Moves the focus to the previous focusable element. |
| `Enter` / `Space` | Toggles the focused panel (handled by the expansion panel header). |
| `ArrowDown` | Moves the focus to the next panel. Does nothing on the last panel. |
| `ArrowUp` | Moves the focus to the previous panel. Does nothing on the first panel. |
| `Alt` + `ArrowDown` | Expands the focused panel (handled by the expansion panel header). |
| `Alt` + `ArrowUp` | Collapses the focused panel (handled by the expansion panel header). |
| `Alt` + `Shift` + `ArrowDown` | Expands all enabled panels. When `singleBranchExpand` is `true`, expands only the last enabled panel and collapses the others. |
| `Alt` + `Shift` + `ArrowUp` | Collapses all enabled panels. |
| `Home` | Moves the focus to the first panel. |
| `End` | Moves the focus to the last panel. |

The accordion prevents the default action of the keys it handles and matches the modifiers exactly: the arrow keys, `Home` and `End` combined with `Ctrl`, `Shift` or `Meta`, and `Home` and `End` combined with `Alt`, are not handled, and the browser default runs. A held `ArrowDown` or `ArrowUp` keeps moving the focus. The legacy `Up` and `Down` key values are not handled.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-accordion-${n}` | The id of the accordion, bound to the `id` attribute of the host element. |
| `singleBranchExpand` | `boolean` | `false` | When `true`, only one panel can be expanded at a time. |
| `animationSettings` | `ToggleAnimationSettings` | `undefined` | Open and close animations that override the animations of all panels in the accordion. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `panelExpanding` | `EventEmitter<IAccordionCancelableEventArgs>` | Emitted before a panel is expanded. Re-emits `IgxExpansionPanelComponent.contentExpanding`. Cancelable. Not emitted when the panel's own `contentExpanding` handler canceled the expansion. |
| `panelExpanded` | `EventEmitter<IAccordionEventArgs>` | Emitted after a panel is expanded. Re-emits `IgxExpansionPanelComponent.contentExpanded`. |
| `panelCollapsing` | `EventEmitter<IAccordionCancelableEventArgs>` | Emitted before a panel is collapsed. Re-emits `IgxExpansionPanelComponent.contentCollapsing`. Cancelable. |
| `panelCollapsed` | `EventEmitter<IAccordionEventArgs>` | Emitted after a panel is collapsed. Re-emits `IgxExpansionPanelComponent.contentCollapsed`. |

### Methods

| Signature | Description |
|---|---|
| `expandAll(): void` | Expands all panels. When `singleBranchExpand` is `true`, collapses all panels except the last one and expands the last one. |
| `collapseAll(): void` | Collapses all panels. |

### Properties

| Name | Type | Description |
|---|---|---|
| `panels` | `IgxExpansionPanelComponent[]` | Read-only. The expansion panels projected in the accordion. |

### Event arguments

| Name | Members | Description |
|---|---|---|
| `IAccordionEventArgs` | `owner: IgxAccordionComponent`, `panel: IgxExpansionPanelBase`, `event: Event` | Extends `IExpansionPanelEventArgs`. `panel` is the panel that was expanded or collapsed. |
| `IAccordionCancelableEventArgs` | `owner: IgxAccordionComponent`, `panel: IgxExpansionPanelBase`, `event: Event`, `cancel: boolean` | Extends `IExpansionPanelCancelableEventArgs`. Set `cancel` to `true` to stop the operation. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-accordion` | None | The accordion component (`IgxAccordionComponent`). |
| `igx-expansion-panel` | None | A panel of the accordion. The only content the accordion projects. |
| `IGX_ACCORDION_DIRECTIVES` | None | Collection of the accordion and the expansion panel components and directives (`IgxExpansionPanelComponent`, `IgxExpansionPanelHeaderComponent`, `IgxExpansionPanelBodyComponent`, `IgxExpansionPanelTitleDirective`, `IgxExpansionPanelDescriptionDirective`, `IgxExpansionPanelIconDirective`) for standalone imports. |
| `IgxAccordionModule` | None | `NgModule` that exports `IGX_ACCORDION_DIRECTIVES`, kept for backwards compatibility. |

### Theming

The accordion has no theme function of its own. The panels are styled with `expansion-panel-theme()`; its `expanded-margin` property sets the vertical margin of an expanded panel inside an accordion. The accordion is registered as the `igx-accordion` theme component, which depends on `igx-expansion-panel`, and can be left out with the `$exclude` option of the `theme()` mixin.

## Accessibility

### ARIA support

The accordion host renders no role. The ARIA attributes come from the expansion panels:

- The `igx-expansion-panel` host has `aria-expanded`.
- The `igx-expansion-panel-header` host has `role="heading"` and `aria-level` (`3` by default, set with the header's `lv` input).
- The inner element of the header has `role="button"`, `tabindex="0"` (removed when the header is disabled), `aria-expanded`, `aria-disabled` and `aria-controls` (the id of the panel body).
- The `igx-expansion-panel-body` host has `role="region"`, `aria-label` and `aria-labelledby`.

### RTL support

The accordion has no RTL-specific behavior. The panels use logical CSS properties, so their layout follows the document direction. The keyboard navigation does not change in RTL.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Only `igx-expansion-panel` elements are rendered. | Other projected content is ignored. |
| Keyboard navigation covers only the direct child panels. | In nested accordions, the arrow, `Home` and `End` keys stay within the accordion that owns the focused panel. |
| Disabled panels are skipped. | Disabled panels are excluded from the keyboard navigation and from the keyboard expand and collapse all shortcuts. |
| `expandAll()` and `collapseAll()` do not skip disabled panels. | The methods call `expand()` or `collapse()` on every panel. |
| The accordion is not data bound. | The panels are declared in the template. |

## References

- [Accordion documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/accordion)
- [Expansion panel specification](../expansion-panel/specification.md)
- [WAI-ARIA accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/)
