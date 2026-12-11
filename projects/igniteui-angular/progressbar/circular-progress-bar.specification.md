# Circular progress bar specification

- [Circular progress bar specification](#circular-progress-bar-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Circular-Progress-Bar-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-circular-bar` (`IgxCircularProgressBarComponent`) shows the progress of an operation as a ring drawn with SVG. The filled part of the ring is the percentage of `value` relative to `max` (`100` by default), and the percentage is shown in the middle. In indeterminate mode it shows a looping animation for operations whose duration is unknown. The bar is read-only: the end user cannot change it.

### Objectives

- Show determinate progress in a compact, round indicator.
- Show indeterminate progress for an operation with an unknown duration.
- Let developers customize the text and the gradient of the ring.

### Acceptance criteria

1. The ring fills clockwise from the 12 o'clock position according to `value` and `max`.
2. `value` is kept between `0` and `max`.
3. The percentage is shown in the middle, with up to two decimals, and can be hidden or replaced with custom text or a template.
4. Value changes animate; the animation can be turned off and its duration changed.
5. The bar supports the `default`, `error`, `info`, `warning` and `success` types.
6. The default ring color can be replaced with a custom SVG gradient.
7. The bar supports an indeterminate mode. Values set while indeterminate are shown when the bar becomes determinate again.

## User stories

### End-user stories

- As an end user, I want to see how much of a task is done, so that I know its state.
- As an end user, I want an indication that a process with an unknown duration is running, so that I know the application is working.
- As an end user, I want the progress indicator to match the look of the application.

### Developer stories

- As a developer, I want to show the progress of an operation in a round indicator that starts at 12 o'clock and fills clockwise.
- As a developer, I want to show a looping indicator for an operation with an unknown duration.
- As a developer, I want to hide or customize the text in the middle of the ring.
- As a developer, I want to provide my own gradient for the ring.
- As a developer, I want to be notified when the progress changes.

## Functionality

### End-user experience

- A track circle is drawn under the progress circle. The progress circle starts at the top and fills clockwise.
- The percentage is shown in the center, for example `45%` or `45.5%`.
- Value changes animate over `animationDuration` (2000 ms by default).
- In indeterminate mode, the ring animates in a loop and the text is hidden.

### Developer experience

```html
<igx-circular-bar [value]="currentValue" (progressChanged)="onProgress($event)"></igx-circular-bar>

<igx-circular-bar [indeterminate]="true" [textVisibility]="false"></igx-circular-bar>
```

Custom text template. The context exposes `value`, `valueInPercent` and `max`:

```html
<igx-circular-bar [value]="currentValue">
    <ng-template igxProgressBarText let-process>
        <span>{{ process.value }} of {{ process.max }}</span>
    </ng-template>
</igx-circular-bar>
```

Custom gradient. The context is the id the ring references:

```html
<igx-circular-bar [value]="77">
    <ng-template igxProgressBarGradient let-id>
        <svg:linearGradient [id]="id" gradientTransform="rotate(90)">
            <stop offset="0%" stop-color="#ff9a40" />
            <stop offset="50%" stop-color="#1eccd4" />
            <stop offset="100%" stop-color="#ff0079" />
        </svg:linearGradient>
    </ng-template>
</igx-circular-bar>
```

- `value` above `max` is set to `max`; a negative `value` is set to `0`. A `NaN` value is ignored.
- Lowering `max` below the current value sets the value to the new `max`. A negative `max` is ignored.
- The gradient is used only when `type` is `'default'`; the other types use a solid color.

### Localization

The bar has no resource strings. The percentage is rendered with CSS counters as `<integer>%` or `<integer>.<fraction>%` and is not culture-formatted.

### Keyboard navigation

None. The bar is not focusable and has no keyboard interaction.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `value` | `number` | `0` | The current progress, kept between `0` and `max`. |
| `max` | `number` | `100` | The maximum value. Negative values are ignored. |
| `type` | `string` | `'default'` | The type: `'default'`, `'error'`, `'info'`, `'warning'` or `'success'` (see `IgxProgressType`). |
| `indeterminate` | `boolean` | `false` | Shows the looping indeterminate animation and hides the text. |
| `animate` | `boolean` | `true` | Animates value changes. |
| `animationDuration` | `number` | `2000` | The duration of the value change animation, in milliseconds. |
| `text` | `string` | `undefined` | Custom text shown instead of the percentage. |
| `textVisibility` | `boolean` | `true` | Shows the text in the center. |
| `step` | `number` | `max * 0.01` | The update step. Values larger than `max` are ignored. |
| `id` | `string` | `'igx-circular-bar-<n>'` | The host `id` attribute. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `progressChanged` | `EventEmitter<IChangeProgressEventArgs>` | Emitted when `value` changes, also in indeterminate mode. The arguments have `previousValue` and `currentValue`. |

### Methods

None.

### Properties

| Name | Type | Description |
|---|---|---|
| `valueInPercent` | `number` | Read-only. `value` as a percentage of `max`, rounded to two decimals. `0` when `max` is `0`. |
| `textTemplate` | `IgxProgressBarTextTemplateDirective` | The projected `igxProgressBarText` template, if any. |
| `gradientTemplate` | `IgxProgressBarGradientDirective` | The projected `igxProgressBarGradient` template, if any. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-circular-bar` | Component selector | The circular progress bar. |
| `igxProgressBarText` | `$implicit`: `{ value, valueInPercent, max }` | A template rendered in the center instead of `text`. |
| `igxProgressBarGradient` | `$implicit`: the gradient id | A template rendered in the SVG `defs`. Give the gradient the provided id. |
| `IGX_CIRCULAR_PROGRESS_BAR_DIRECTIVES` | Standalone import | Imports the component and both template directives. |
| `IgxProgressType` | Constant and type | `ERROR`, `INFO`, `WARNING`, `SUCCESS`. |

### Theming

Use the `progress-circular-theme()` Sass function. It accepts `$track-color`, the fill colors for every type (`$fill-color-default`, `$fill-color-danger`, `$fill-color-warning`, `$fill-color-info`, `$fill-color-success`), `$text-color` and `$diameter`. The `error` type uses the `danger` fill color. The default gradient uses `fill-color-default` for both stops; set `--ig-circular-bar-fill-color-default-start` and `--ig-circular-bar-fill-color-default-end` for a two-color gradient.

## Accessibility

### ARIA support

- The inner `svg` has `role="progressbar"`, `aria-valuemin="0"`, `aria-valuemax` set to `max` and `aria-valuenow` set to `value`.
- The host also has `aria-valuemax` and `aria-valuenow`, without a role.

### RTL support

The indeterminate animation runs in the opposite direction in RTL.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No accessible name input | Set an accessible name on the host; the `progressbar` role is on the inner `svg`. |
| `aria-valuenow` in indeterminate mode | `aria-valuenow` is still rendered while the bar is indeterminate. |
| Text template and counter | The percentage counter is hidden only when `text` is set. With `igxProgressBarText` alone, the counter is shown before the template content. |
| `step` has no visible effect | `step` is stored and validated, but the bar does not use it to render progress. |
| Not culture-formatted | The percentage text uses CSS counters and is not localized. |

## References

- [Circular progress documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/circular-progress)
- [Linear progress bar specification](linear-progress-bar.specification.md)
- [WAI-ARIA progressbar role](https://www.w3.org/TR/wai-aria/#progressbar)
