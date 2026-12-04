# Stepper specification

- [Stepper specification](#stepper-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Stepper-Specification) and updated to the current implementation (22.4.0) |

## Overview

The stepper (`igx-stepper`) shows the progress through a sequence of steps (`igx-step`), how much of a workflow is completed and how much is left. It is also known as a wizard. The steps are laid out horizontally or vertically, each with a header (indicator, title and subtitle) and content.

### Objectives

- Show the completed steps, the current step and the remaining steps.
- Show the direction of movement between the steps.
- Support any number of steps, numbered by default, with custom indicators.
- Support a horizontal layout (for example on desktop) and a vertical layout (for example on mobile).
- Support a linear (gated) mode, in which the user cannot move past an invalid step.

### Acceptance criteria

1. The stepper renders its `igx-step` children as a sequence of step headers, numbered by default.
2. Exactly one step is active, and only its content is rendered (except while its collapse animation plays).
3. The stepper supports the `horizontal` and `vertical` orientations, the `full`, `indicator` and `title` step types, and four title positions.
4. Completed, invalid, disabled and optional steps are styled differently.
5. In linear mode, the steps after the first invalid step that is not `optional` or `disabled` cannot be reached until it is valid.
6. The active step can be changed by clicking a step header, with the keyboard and with the `navigateTo`, `next`, `prev` and `reset` methods.
7. `activeStepChanging` can cancel a change of the active step; `activeStepChanged` is emitted when the change completes.
8. The indicators of the active, invalid and completed steps can be re-templated.

## User stories

### End-user stories

As an end user, I want to:

- see clearly what each step is about, so that I know which ones are relevant to me;
- see which step I am at, so that I know how much is left;
- see which steps are completed and which are not, so that I can finish what is left;
- see which steps are optional, so that I can skip them;
- move between the steps with the keyboard, so that I can fill in a progressive form quickly;
- follow the progress of a multi-step process, such as the delivery of an order.

### Developer stories

As a developer, I want to:

- choose the stepper orientation, so that I can show a horizontal stepper on desktop and a vertical one on phones;
- mark steps as optional, so that their validity does not block the flow;
- put any layout in the content of a step, so that I can build progressive forms and onboarding flows;
- set the position of the step titles relative to the indicators;
- customize the step indicators, including the active, invalid and completed ones;
- make the stepper linear, so that the user cannot move forward before the current requirements are met;
- choose the animations that play when the active step changes.

## Functionality

### End-user experience

- Each step header shows an indicator (the step number by default) and the title and subtitle, as set by `stepType`.
- In a horizontal stepper the headers are in a row and the content of the active step is shown below them, or above them when `contentTop` is set. In a vertical stepper the content of the active step is shown under its header.
- Clicking a step header that is not disabled activates it. The previous content leaves and the new content enters with the configured animation.
- The active step is styled as current. A completed step is styled as completed, and the separator after it uses the completed separator style of the theme.
- A step that is not valid is styled as invalid once it was visited, while it is not active and not disabled.
- Disabled steps, and in linear mode the steps after the first invalid required step, are styled as disabled and cannot be activated by the user.
- Optional steps do not block a linear stepper when they are invalid.

Design hand-off: [Stepper Design Handoff (Figma)](https://www.figma.com/file/iBiSKAZJ56Z3Pd0zertjHb/Stepper-Design-Handoff?node-id=0%3A1)

### Developer experience

Import `IGX_STEPPER_DIRECTIVES` (standalone) or `IgxStepperModule`. Mark the step parts with directives:

```html
<igx-stepper [linear]="true" (activeStepChanging)="onChanging($event)">
    <igx-step [isValid]="form.valid">
        <igx-icon igxStepIndicator>home</igx-icon>
        <p igxStepTitle>Home</p>
        <p igxStepSubtitle>Home subtitle</p>
        <div igxStepContent>...</div>
    </igx-step>
    <igx-step [optional]="true">
        <div igxStepContent>...</div>
    </igx-step>
</igx-stepper>
```

Re-template the indicators of the active, invalid and completed steps on the stepper:

```html
<igx-stepper>
    <ng-template igxStepActiveIndicator><igx-icon>edit</igx-icon></ng-template>
    <ng-template igxStepInvalidIndicator><igx-icon>error</igx-icon></ng-template>
    <ng-template igxStepCompletedIndicator><igx-icon>check</igx-icon></ng-template>
    ...
</igx-stepper>
```

- The indicator of a step is the first that applies: the active indicator template (active step), the invalid indicator template (`isValid` is `false`), the completed indicator template (`completed` step), the step `igxStepIndicator`, the step number.
- When no step is active on init, the first step that is not disabled is activated and `activeStepChanged` is emitted.
- Steps can be added and removed at runtime. When the active step is removed, the first enabled step is activated.
- `navigateTo` and the user activate a step with animation and emit `activeStepChanging` and `activeStepChanged`. Setting `active` on a step activates it without animation and without these events; it emits `activeChange`.
- `navigateTo` and `active` do not check whether a step is disabled: they can activate a `disabled` step and a step that is disabled in linear mode. A step activated in linear mode is then not displayed as disabled.
- `reset` activates the first enabled step and clears the visited steps. It does not reset the step content.
- Changing `orientation`, `verticalAnimationType` or `horizontalAnimationType` finishes the running collapse animations.

### Localization

None. The stepper has no resource strings; the step numbers are rendered as numbers.

### Keyboard navigation

The keys work on a focused step header. Only steps that are not disabled can be focused with the arrow keys, `Home` and `End`; the arrow keys wrap around.

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves the focus in and out of the stepper. The active step header has `tabindex="0"`, the others `-1`. From the step header, `Tab` moves the focus to the content of the active step (see [Assumptions and limitations](#assumptions-and-limitations)). |
| `ArrowRight` / `ArrowLeft` | Focuses the next / previous step. In a horizontal stepper they follow the reading direction, so they are swapped in RTL. |
| `ArrowDown` / `ArrowUp` | Vertical stepper: focuses the next / previous step. Ignored in a horizontal stepper, where the browser default runs. |
| `Home` / `End` | Focuses the first / last step that is not disabled. |
| `Enter` / `Space` | Activates the focused step. |

The step prevents the default action of the keys it handles, and a held arrow key keeps moving the focus. The arrow keys, `Home`, `End`, `Enter` and `Space` combined with `Shift`, `Ctrl`, `Alt` or `Meta` are ignored: they do not move the focus or activate a step, and the browser default runs.

## API

### Inputs

`IgxStepperComponent` (`igx-stepper`)

| Name | Type | Default | Description |
|---|---|---|---|
| `orientation` | `IgxStepperOrientation` (`'horizontal' \| 'vertical'`) | `'horizontal'` | The layout of the steps. |
| `stepType` | `IgxStepType` (`'indicator' \| 'title' \| 'full'`) | `'full'` | Whether the step headers show the indicator, the title or both. |
| `titlePosition` | `IgxStepperTitlePosition` (`'bottom' \| 'top' \| 'end' \| 'start'`) | `null` | The position of the title relative to the indicator, when `stepType` is `full`. When not set: `bottom` for a horizontal stepper, `end` for a vertical one. |
| `linear` | `boolean` | `false` | Whether the steps after the first invalid step that is not `optional` or `disabled` are disabled. |
| `contentTop` | `boolean` | `false` | Whether a horizontal stepper shows the content above the step headers. |
| `verticalAnimationType` | `VerticalAnimationType` (`'grow' \| 'fade' \| 'none'`) | `'grow'` | The animation of a vertical stepper when the active step changes. |
| `horizontalAnimationType` | `HorizontalAnimationType` (`'slide' \| 'fade' \| 'none'`) | `'slide'` | The animation of a horizontal stepper when the active step changes. |
| `animationDuration` | `number` | `320` | The animation duration in milliseconds. Values that are not positive fall back to `320`. |

`IgxStepComponent` (`igx-step`)

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-step-<n>'` | The `id` of the step element. |
| `active` | `boolean` | `false` | Whether the step is active. Setting it to `true` activates the step without animation. Supports two-way binding with `activeChange`. |
| `disabled` | `boolean` | `false` | Whether the step cannot be activated by the user. |
| `completed` | `boolean` | `false` | Whether the step is completed. The separator after it uses the completed separator style. |
| `isValid` | `boolean` | `true` | Whether the step is valid. In linear mode, an invalid required step disables the steps after it. |
| `optional` | `boolean` | `false` | Whether the step is optional. Its validity does not block a linear stepper. |

`IgxStepContentDirective` (`[igxStepContent]`)

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | The step `id` with `step` replaced by `content` | The `id` of the content element, referenced by the step `aria-controls`. |
| `tabIndex` | `number` | `0` for the active step, `-1` otherwise | The `tabindex` of the content element. Set it to `-1` to skip the content in the tab order. |

### Outputs

`IgxStepperComponent`

| Name | Type | Description |
|---|---|---|
| `activeStepChanging` | `EventEmitter<IStepChangingEventArgs>` | Emitted before the active step changes through the UI, the keyboard or the methods. Arguments: `oldIndex` (`-1` when no step is active), `newIndex`, `owner`, `cancel`. Set `cancel` to `true` to prevent the change. |
| `activeStepChanged` | `EventEmitter<IStepChangedEventArgs>` | Emitted when the active step has changed, after its animation. Arguments: `index`, `owner`. |

`IgxStepComponent`

| Name | Type | Description |
|---|---|---|
| `activeChange` | `EventEmitter<boolean>` | Emitted when the `active` state of the step changes. |

### Methods

`IgxStepperComponent`

| Signature | Description |
|---|---|
| `navigateTo(index: number): void` | Activates the step at the index. |
| `next(): void` | Activates the next step that is not disabled, also in linear mode. Activates the first one when no step is active. |
| `prev(): void` | Activates the previous step that is not disabled, also in linear mode. |
| `reset(): void` | Activates the first step that is not disabled and clears the visited steps. The content is not reset. |

### Properties

`IgxStepperComponent`

| Name | Type | Description |
|---|---|---|
| `steps` | `IgxStepComponent[]` | The steps of the stepper (read-only). |

`IgxStepComponent`

| Name | Type | Description |
|---|---|---|
| `index` | `number` | The index of the step in the stepper (read-only). |
| `stepper` | `IgxStepper` | The stepper that owns the step. |
| `cdr` | `ChangeDetectorRef` | The change detector of the step. |
| `renderer` | `Renderer2` | The renderer of the step. |

`IgxStepContentDirective`

| Name | Type | Description |
|---|---|---|
| `elementRef` | `ElementRef<HTMLElement>` | The content element. |

Exported types: `IgxStepperOrientation`, `IgxStepType`, `IgxStepperTitlePosition`, `VerticalAnimationType`, `HorizontalAnimationType`, `IStepChangingEventArgs`, `IStepChangedEventArgs`, `IGX_STEPPER_DIRECTIVES`, `IgxStepperModule`.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-step` | None | A step. Only direct `igx-step` children of the stepper are steps. |
| `[igxStepIndicator]` | None | The custom indicator of a step. |
| `[igxStepTitle]` | None | The title of a step. Shown unless `stepType` is `indicator`. |
| `[igxStepSubtitle]` | None | The subtitle of a step. Shown unless `stepType` is `indicator`. |
| `[igxStepContent]` | None | The content of a step. Rendered only while the step is active or collapsing. |
| `ng-template[igxStepActiveIndicator]` | None | The indicator of the active step, set on the stepper. |
| `ng-template[igxStepInvalidIndicator]` | None | The indicator of invalid steps, set on the stepper. |
| `ng-template[igxStepCompletedIndicator]` | None | The indicator of completed steps, set on the stepper. |

### Theming

The stepper and its steps are styled with the `stepper-theme()` Sass function, which covers the step indicators, titles, subtitles and separators in their default, current, completed, invalid and disabled states. Title and subtitle elements opt out of the global typography classes.

## Accessibility

### ARIA support

- `igx-stepper` has `role="tablist"` and `aria-orientation` set to the `orientation`.
- Each `igx-step` has `role="tab"`, `aria-selected` (whether it is active), `aria-controls` (the `id` of its content), `aria-setsize` (the number of steps), `aria-posinset` (its 1-based position) and `tabindex` (`0` for the active step, `-1` for the others).
- Each `[igxStepContent]` has `role="tabpanel"`, `aria-labelledby` (the step `id`), an `id` and `tabindex` (`0` for the active step, `-1` otherwise, unless set).

### RTL support

In a horizontal stepper in an RTL context, `ArrowRight` focuses the previous step and `ArrowLeft` the next one. The layout follows the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Nesting steppers is not supported. | It results in a confusing user experience. |
| The content of the active step is in the tab order. | `Tab` on the step header moves the focus to the content container. Set `tabIndex` of `[igxStepContent]` to `-1` to skip it. |
| Disabled steps have no `aria-disabled`. | They are only styled as disabled and skipped by the keyboard navigation. |
| The style of the separator line cannot be set through the API. | It is set in the theme with the `step-separator-style` and `complete-step-separator-style` parameters of `stepper-theme()`, for example `dashed` or `solid`. |

## References

- [Stepper documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/stepper)
- [Stepper Design Handoff (Figma)](https://www.figma.com/file/iBiSKAZJ56Z3Pd0zertjHb/Stepper-Design-Handoff?node-id=0%3A1)
- [WAI-ARIA tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)
- [README](README.md)
