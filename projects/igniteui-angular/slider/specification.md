# Slider specification

- [Slider specification](#slider-specification)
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
    - [Forms integration](#forms-integration)
    - [Ticks](#ticks)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Types and interfaces](#types-and-interfaces)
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
| 1 | 2026-12-02 | Moved from the wiki (Slider-Specification) and updated to the current implementation (22.4.0) |

## Overview

`igx-slider` (`IgxSliderComponent`) lets users select a value, or a range of values, by moving a thumb along a horizontal track. Changes are applied immediately. The slider is a form control: it implements `ControlValueAccessor` and works with template-driven and reactive forms.

The slider has two types:

- **Slider** (`IgxSliderType.SLIDER`, default) - one thumb that selects a single value.
- **Range** (`IgxSliderType.RANGE`) - two thumbs that select a lower and an upper value.

It can be:

- **Discrete** (default) - the thumb shows a value label while the user interacts with it, and step marks are drawn on the track when `step` is greater than `1`.
- **Continuous** (`continuous`) - no value label and no step marks.

When `labels` is set to an array with more than one item, the slider works in **labels view**: every item is a position on the track and its text is shown as the thumb label.

### Objectives

- Provide an alternative to `<input type="range">` with single and range selection.
- Support discrete and continuous selection, steps, bounds and labels.
- Support primary and secondary ticks with labels.
- Integrate with Angular forms.

### Acceptance criteria

1. A slider can be created with only `minValue` and `maxValue`.
2. A slider has one thumb (`slider` type) or two thumbs (`range` type).
3. `lowerBound` and `upperBound` limit the values a user can select.
4. The value snaps to `step`.
5. The slider can be discrete or continuous.
6. The thumb labels can be customized with templates.
7. Ticks can be shown with primary and secondary marks, labels, orientation and label rotation.
8. The slider can be changed with the mouse, touch and the keyboard, and can be disabled.
9. The slider works with `ngModel` and reactive forms.

## User stories

### End-user stories

- As an end user, I want to see the range available for selection.
- As an end user, I want to drag a thumb to select a value.
- As an end user, I want to click on the track to move the nearest thumb there.
- As an end user, I want to focus a thumb and change its value with the arrow keys.
- As an end user, I want to see the selected value in a label above the thumb while I interact with it.
- As an end user, I want a discrete slider to snap to the allowed values, and to see these values as marks.
- As an end user, I want to see the selected range highlighted when I use a range slider.
- As an end user, I want the thumbs to stop at the allowed bounds.
- As an end user, I want to see primary and secondary ticks with labels, so that I can read the scale.

### Developer stories

- As a developer, I want to choose between a single value and a range slider.
- As a developer, I want to choose between a discrete and a continuous slider, and set the step.
- As a developer, I want to set the minimum and maximum values and the bounds of the selectable values.
- As a developer, I want to enable or disable the slider.
- As a developer, I want to bind the slider with `[(ngModel)]`, a `FormControl`, `[(lowerValue)]` and `[(upperValue)]`.
- As a developer, I want to provide a list of primitive values to use as positions and labels.
- As a developer, I want to customize the thumb labels and the tick labels with templates.
- As a developer, I want to show primary and secondary ticks, show or hide their labels, and change their orientation and rotation.
- As a developer, I want to be notified when the value changes and when a drag ends.
- As a developer, I want to style every part of the slider with a theme.

## Functionality

### End-user experience

Design hand-off: [Indigo.Design](https://cloud.indigo.design/share/k6jrh8gvvwbk).

![Anatomy](https://i.ibb.co/ckbDHNk/Anatomy.png)

- The slider has an inactive track, a filled track, step marks, one or two thumbs with value labels, and optional ticks above, below or on both sides of the track.
- For a `slider` type, the filled track goes from the start of the track to the thumb. For a `range` type, it goes between the two thumbs.
- Pressing on the slider moves the nearest thumb (the only thumb for a `slider` type) to the pointer, rounded to the step, and focuses it. Dragging keeps moving it.
- In a range slider, the lower thumb cannot pass the upper thumb: when it reaches it, it pushes the upper thumb, and the other way around.
- In a discrete slider, the value labels of the thumbs are shown while a thumb is hovered or the slider is dragged, and when an arrow key changes the value. They are hidden `thumbLabelVisibilityDuration` milliseconds (750 by default) after the interaction ends. Focusing a thumb does not show them.
- A disabled slider does not react to the pointer or the keyboard, and its thumbs are removed from the tab order.

### Developer experience

```html
<igx-slider [minValue]="0" [maxValue]="50" [lowerBound]="20" [value]="30"></igx-slider>

<igx-slider [type]="'range'" [(lowerValue)]="model.lower" [(upperValue)]="model.upper"
            [minValue]="0" [maxValue]="100" [step]="5">
</igx-slider>

<igx-slider [continuous]="true" [(ngModel)]="volume"></igx-slider>
```

Labels view:

```html
<igx-slider [type]="'range'" [labels]="['spring', 'summer', 'autumn', 'winter']">
    <ng-template igxSliderThumbFrom let-value let-labels="labels">
        <span>{{ labels[value.lower] }}</span>
    </ng-template>
    <ng-template igxSliderThumbTo let-value let-labels="labels">
        <span>{{ labels[value.upper] }}</span>
    </ng-template>
</igx-slider>
```

Value rules:

- `value` is a `number` for the `slider` type and an `IRangeSliderValue` (`{ lower, upper }`) for the `range` type.
- Values are rounded down to a multiple of `step` and kept between `lowerBound` and `upperBound`.
- When no value is set, a `slider` takes `lowerBound`; a `range` takes `lowerBound` and `upperBound`.
- A range value with `upper` lower than `lower` is swapped.
- `minValue` is ignored when it is greater than or equal to `maxValue`, and `maxValue` is ignored when it is less than or equal to `minValue`.
- `lowerBound` is ignored when it is greater than or equal to `upperBound`, and `upperBound` is ignored when it is less than or equal to `lowerBound`. Bounds are kept between `minValue` and `maxValue`.
- In labels view, `minValue` is `0`, `maxValue` is `labels.length - 1`, `step` is `1`, and the values are indexes in `labels`.
- Switching `type` to `slider` resets `lowerValue`.

### Forms integration

- The slider is a `ControlValueAccessor`. `[(ngModel)]` and form controls receive a `number` for the `slider` type and an `IRangeSliderValue` for the `range` type.
- For the `range` type, the slider writes to the model on every change, but it updates from the model only when the whole range object is replaced. Use `[(lowerValue)]` and `[(upperValue)]` for two-way binding of the range.
- The control is marked as touched when a thumb loses focus.

### Ticks

- Ticks are shown when `showTicks` is `true`.
- `primaryTicks` sets the number of primary (tall) ticks; values `<= 1` are ignored. `secondaryTicks` sets the number of secondary (short) ticks between two primary ticks; values `< 1` are ignored. In labels view, the number of primary ticks is `labels.length`.
- Tick labels show the tick value with two decimals, or the item of `labels` in labels view. Secondary ticks in labels view have empty labels. `primaryTickLabels` and `secondaryTickLabels` hide the labels.
- `ticksOrientation` places the ticks `bottom` (default), `top` or on both sides (`mirror`). When ticks with labels are on top (`top` or `mirror`), the thumb value labels are not shown.
- `tickLabelsOrientation` rotates the tick labels: `horizontal` (default), `toptobottom` (90 degrees) or `bottomtotop` (-90 degrees).
- Tick labels can be customized with an `igxSliderTickLabel` template.

![Tick types](https://i.ibb.co/fvMxtyb/Tick-Types.png)

![Tick orientation](https://i.ibb.co/t2G7P5J/Tick-Orientation.png)

![Rotated tick labels](https://i.ibb.co/7R31jVB/rotated-labels.png)

### Localization

The slider has no resource strings. The thumbs have a fixed English `aria-label` (`Slider thumb from` / `Slider thumb to`). Tick values are formatted with `toFixed(2)` and are not culture-formatted.

### Keyboard navigation

Keyboard interaction is handled by the focused thumb. Each thumb is a focusable element with `tabindex="0"` (`-1` when disabled).

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves focus to the next or previous thumb. A range slider has two tab stops. |
| `ArrowRight` | Increases the value of the focused thumb by `step` (decreases it in RTL). |
| `ArrowLeft` | Decreases the value of the focused thumb by `step` (increases it in RTL). |

The arrow keys prevent their default action when they move a thumb, so they do not also scroll the page or a scrollable container. A held arrow key keeps moving the thumb. The arrow keys combined with `Shift`, `Ctrl`, `Alt` or `Meta` do not move a thumb, and the browser default runs. The legacy `Left` and `Right` key values are not handled. A disabled slider handles no keys.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `'igx-slider-<n>'` | The host `id` attribute. |
| `type` | `IgxSliderType` | `'slider'` | `'slider'` for one thumb, `'range'` for two thumbs. |
| `value` | `number \| IRangeSliderValue` | `lowerBound`, or `{ lower: lowerBound, upper: upperBound }` | The value of the slider. |
| `lowerValue` | `number` | `lowerBound` | The lower value of a range slider. Supports two-way binding. |
| `upperValue` | `number` | `upperBound` (range), `lowerBound` (slider) | The upper value of a range slider, or the value of a single slider. Supports two-way binding. |
| `minValue` | `number` | `0` | The start of the track. |
| `maxValue` | `number` | `100` | The end of the track. |
| `lowerBound` | `number` | `minValue` | The lowest value the user can select. |
| `upperBound` | `number` | `maxValue` | The highest value the user can select. |
| `step` | `number` | `1` | The step of the value. Must be greater than `0`. |
| `continuous` | `boolean` | `false` | Hides the thumb value labels and the step marks. |
| `disabled` | `boolean` | `false` | Disables the slider. |
| `labels` | `Array<number \| string \| boolean \| null \| undefined>` | `[]` | Enables labels view when it has more than one item. |
| `thumbLabelVisibilityDuration` | `number` | `750` | The time, in milliseconds, the thumb labels stay visible after an interaction. |
| `showTicks` | `boolean` | `false` | Shows the ticks. |
| `primaryTicks` | `number` | `0` | The number of primary ticks. |
| `secondaryTicks` | `number` | `0` | The number of secondary ticks between two primary ticks. |
| `primaryTickLabels` | `boolean` | `true` | Shows the labels of the primary ticks. |
| `secondaryTickLabels` | `boolean` | `true` | Shows the labels of the secondary ticks. |
| `ticksOrientation` | `TicksOrientation` | `'bottom'` | `'bottom'`, `'top'` or `'mirror'`. |
| `tickLabelsOrientation` | `TickLabelsOrientation` | `'horizontal'` | `'horizontal'`, `'toptobottom'` or `'bottomtotop'`. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `valueChange` | `EventEmitter<ISliderValueChangeEventArgs>` | Emitted when the user changes the value with the pointer or the keyboard. Not emitted for changes made through the API. |
| `lowerValueChange` | `EventEmitter<number>` | Emitted when `lowerValue` changes. |
| `upperValueChange` | `EventEmitter<number>` | Emitted when `upperValue` changes. |
| `dragFinished` | `EventEmitter<number \| IRangeSliderValue>` | Emitted with the current value when the pointer is released. |

### Methods

| Signature | Description |
|---|---|
| `setValue(value: number \| IRangeSliderValue, triggerChange: boolean): void` | Sets the value. A `slider` value is rounded down to `step`; a range value is swapped when `upper` is lower than `lower` and kept between the bounds. Does not move the thumbs or emit `valueChange`. When `triggerChange` is `true`, notifies the form control. |

### Properties

| Name | Type | Description |
|---|---|---|
| `isRange` | `boolean` | Read-only. `true` when `type` is `'range'`. |
| `lowerLabel` | `number \| string \| boolean \| null \| undefined` | Read-only. The lower value, or its item in `labels` in labels view. |
| `upperLabel` | `number \| string \| boolean \| null \| undefined` | Read-only. The upper value, or its item in `labels` in labels view. |
| `labelsViewEnabled` | `boolean` | Read-only. `true` when `labels` has more than one item. |
| `context` | `{ $implicit, labels }` | Read-only. The context of the thumb label templates: the value and the labels. |

### Types and interfaces

| Name | Description |
|---|---|
| `IgxSliderType` | `SLIDER` (`'slider'`), `RANGE` (`'range'`). |
| `TicksOrientation` | `Top` (`'top'`), `Bottom` (`'bottom'`), `Mirror` (`'mirror'`). |
| `TickLabelsOrientation` | `Horizontal` (`'horizontal'`), `TopToBottom` (`'toptobottom'`), `BottomToTop` (`'bottomtotop'`). |
| `IRangeSliderValue` | `{ lower: number; upper: number }`. In labels view, the values are indexes in `labels`. |
| `ISliderValueChangeEventArgs` | `{ oldValue: number \| IRangeSliderValue; value: number \| IRangeSliderValue }`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-slider` | Component selector | The slider. |
| `igxSliderThumbFrom` | `$implicit`: the slider value; `labels`: the labels | The label template of the lower thumb of a range slider. |
| `igxSliderThumbTo` | `$implicit`: the slider value; `labels`: the labels | The label template of the single thumb, or of the upper thumb of a range slider. |
| `igxSliderTickLabel` | `$implicit`: the tick label; `isPrimary`; `labels`; `index` | The template of the tick labels. |
| `IGX_SLIDER_DIRECTIVES` | Standalone import | Imports the slider and the three template directives. |

### Theming

Use the `slider-theme()` Sass function. It accepts colors for the track (`$track-color`, `$track-hover-color`, `$base-track-color`, `$base-track-hover-color`, `$track-step-color`, `$track-step-size`), the thumb (`$thumb-color`, `$thumb-focus-color`, `$thumb-border-color`, `$thumb-border-hover-color`, `$thumb-border-focus-color`), the disabled state (`$disabled-thumb-color`, `$thumb-disabled-border-color`, `$disabled-base-track-color`, `$disabled-fill-track-color`), the thumb label (`$label-background-color`, `$label-text-color`) and the ticks (`$tick-color`, `$tick-label-color`).

## Accessibility

### ARIA support

Each thumb has:

- `role="slider"` and `aria-orientation="horizontal"`.
- `aria-valuemin` and `aria-valuemax` set to `minValue` and `maxValue`.
- `aria-valuenow` and `aria-valuetext` set to the thumb value. In labels view, both are the item of `labels` (not its index).
- `aria-label` set to `Slider thumb from` or `Slider thumb to`.
- `aria-disabled` set to the `disabled` state.

### RTL support

The slider supports RTL. The track starts on the right, the thumbs and the filled track are positioned from the right, pointer movement is mirrored, and `ArrowLeft` increases while `ArrowRight` decreases the value.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Horizontal only | The slider has no vertical orientation. |
| Arrow keys only | `Home`, `End`, `PageUp`, `PageDown`, `ArrowUp` and `ArrowDown` are not handled. |
| Range and `ngModel` | A range slider updates from the model only when the whole range object is replaced. |
| ARIA bounds | `aria-valuemin` and `aria-valuemax` use `minValue` and `maxValue`, not `lowerBound` and `upperBound`, and are the same for both thumbs of a range slider. |
| Thumb `aria-label` | The thumb `aria-label` is a fixed English string and cannot be changed through the API. |
| No thumb swap | In a range slider, the thumbs push each other instead of swapping. |

## References

- [Slider documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/slider/slider)
- [WAI-ARIA slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/)
