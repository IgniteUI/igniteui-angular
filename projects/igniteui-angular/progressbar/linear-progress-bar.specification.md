# Linear progress bar specification

- [Linear progress bar specification](#linear-progress-bar-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Linear-Progress-Bar-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-linear-bar` (`IgxLinearProgressBarComponent`) shows the progress of an operation as a horizontal bar. The filled part is the percentage of `value` relative to `max` (`100` by default). In indeterminate mode it shows a looping animation for operations whose duration is unknown. The bar is read-only: the end user cannot change it.

### Objectives

- Show determinate progress for an operation with a known size.
- Show indeterminate progress for an operation with an unknown duration.
- Provide a minimal API for the common cases and let developers style the bar to match the application.

### Acceptance criteria

1. The bar fills according to `value` and `max`, and the fill can increase and decrease.
2. `value` is kept between `0` and `max`.
3. The bar supports the `default`, `error`, `info`, `warning` and `success` types, each with its own fill color.
4. The bar shows the progress as a percentage, with up to two decimals.
5. The percentage can be replaced with custom text, hidden, aligned to the start, center or end, and placed above or below the bar.
6. The bar supports a solid and a striped style.
7. Value changes animate; the animation can be turned off and its duration changed.
8. The bar supports an indeterminate mode. Values set while indeterminate are shown when the bar becomes determinate again.

## User stories

### End-user stories

- As an end user, I want to see how much of a task is done, so that I know how long to wait.
- As an end user, I want an indication that a process with an unknown duration is running, for example while remote data loads, so that I know the application is working.
- As an end user, I want the progress bar to match the look of the application.

### Developer stories

- As a developer, I want to show the progress of an operation with a known size, so that users know how much is done.
- As a developer, I want to show a looping indicator for an operation with an unknown duration.
- As a developer, I want to choose the type and the striped style, so that the bar fits the application.
- As a developer, I want to show, hide, position and replace the progress text.
- As a developer, I want to be notified when the progress changes.

## Functionality

### End-user experience

- The track spans the full width of the container. The indicator fills it from the start edge.
- The percentage is shown below the bar at the start by default, for example `45%` or `45.5%`.
- Value changes animate over `animationDuration` (2000 ms by default).
- In indeterminate mode, the indicator slides along the track in a loop and the text is hidden.

### Developer experience

```html
<igx-linear-bar [value]="currentValue" [max]="200"></igx-linear-bar>

<igx-linear-bar
    type="warning"
    [striped]="true"
    [value]="currentValue"
    text="Uploading"
    textAlign="center"
    [textTop]="true"
    (progressChanged)="onProgress($event)">
</igx-linear-bar>

<igx-linear-bar [indeterminate]="true"></igx-linear-bar>
```

- Setting `text` replaces the percentage with the custom text.
- `textVisibility="false"` hides the text area.
- `value` above `max` is set to `max`; a negative `value` is set to `0`. A `NaN` value is ignored.
- Lowering `max` below the current value sets the value to the new `max`. A negative `max` is ignored.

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
| `striped` | `boolean` | `false` | Shows the indicator with stripes. Not applied in indeterminate mode. |
| `indeterminate` | `boolean` | `false` | Shows the looping indeterminate animation and hides the text. |
| `animate` | `boolean` | `true` | Animates value changes. |
| `animationDuration` | `number` | `2000` | The duration of the value change animation, in milliseconds. |
| `text` | `string` | `undefined` | Custom text shown instead of the percentage. |
| `textVisibility` | `boolean` | `true` | Shows the text area. |
| `textAlign` | `IgxTextAlign` | `'start'` | The text alignment: `'start'`, `'center'` or `'end'`. |
| `textTop` | `boolean` | `false` | Places the text above the bar. |
| `step` | `number` | `max * 0.01` | The update step. Values larger than `max` are ignored. |
| `role` | `string` | `'progressbar'` | The host `role` attribute. |
| `id` | `string` | `'igx-linear-bar-<n>'` | The host `id` attribute. |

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
| `valueMin` | `number` | The value of the host `aria-valuemin` attribute. Always `0`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-linear-bar` | Component selector | The linear progress bar. |
| `IGX_LINEAR_PROGRESS_BAR_DIRECTIVES` | Standalone import | Imports `IgxLinearProgressBarComponent` (and `IgxProgressBarGradientDirective`). |
| `IgxTextAlign` | Constant and type | `START`, `CENTER`, `END`. |
| `IgxProgressType` | Constant and type | `ERROR`, `INFO`, `WARNING`, `SUCCESS`. |

### Theming

Use the `progress-linear-theme()` Sass function. It accepts the track color, the fill colors for every type (`$fill-color-default`, `$fill-color-danger`, `$fill-color-warning`, `$fill-color-info`, `$fill-color-success`), `$stripes-color`, `$text-color`, `$track-border-radius`, `$track-height` and `$strip-size`. The `error` type uses the `danger` fill color. The parts are `igx-linear-bar__base`, `igx-linear-bar__indicator` and `igx-linear-bar__value`.

## Accessibility

### ARIA support

- The host has `role="progressbar"` (configurable through `role`).
- The host has `aria-valuemin="0"`, `aria-valuemax` set to `max` and `aria-valuenow` set to `value`.

### RTL support

The bar follows the document direction: the indicator fills from the right in RTL, the stripes change their angle, and the indeterminate animation runs in the opposite direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No accessible name input | Set `aria-label` or `aria-labelledby` on the host to name the bar. |
| `aria-valuenow` in indeterminate mode | `aria-valuenow` is still rendered while the bar is indeterminate. |
| `step` has no visible effect | `step` is stored and validated, but the bar does not use it to render progress. |
| Not culture-formatted | The percentage text uses CSS counters and is not localized. |

## References

- [Linear progress documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/linear-progress)
- [Circular progress bar specification](circular-progress-bar.specification.md)
- [WAI-ARIA progressbar role](https://www.w3.org/TR/wai-aria/#progressbar)
