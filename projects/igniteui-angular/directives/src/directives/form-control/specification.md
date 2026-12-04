# Form control directive specification

- [Form control directive specification](#form-control-directive-specification)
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
  - [Accessibility](#accessibility)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0). The rating and color picker are specified in the web component specifications. |

## Overview

`IgcFormControlDirective` is an Angular `ControlValueAccessor` for two web components from [`igniteui-webcomponents`](https://github.com/IgniteUI/igniteui-webcomponents) that have no Angular component of their own:

- `igc-rating`, specified in the [web component Rating specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/rating/spec.md);
- `igc-color-picker`, specified in the [web component Color Picker specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/color-picker/spec.md).

**The behavior, the end-user experience, the keyboard navigation and the accessibility of these components are specified in the web component specifications above.** Change them there, not here. This specification covers only the Angular forms integration.

### Objectives

- Bind `igc-rating` and `igc-color-picker` with `ngModel` and reactive forms.

### Acceptance criteria

1. The directive applies to `igc-rating` and `igc-color-picker` elements that have `ngModel` or `formControlName`.
2. A form value is written to the element's `value` property.
3. The element's `igcChange` event updates the form value with the event `detail`.
4. The element's `blur` event marks the control as touched.
5. Disabling the form control sets the element's `disabled` property.

## User stories

### End-user stories

See the web component specifications in the [Overview](#overview).

### Developer stories

- As a developer, I want to use `ngModel` or `formControlName` on `igc-rating` and `igc-color-picker`, so that they take part in my Angular forms.

## Functionality

### End-user experience

See the web component specifications in the [Overview](#overview).

### Developer experience

```html
<igc-rating [(ngModel)]="score"></igc-rating>
<igc-color-picker formControlName="color"></igc-color-picker>
```

Import `IgcFormControlDirective` and add `CUSTOM_ELEMENTS_SCHEMA` to the component. Register the web components from `igniteui-webcomponents` before use.

### Localization

Provided by the web components.

### Keyboard navigation

Provided by the web components.

## API

The selector is `igc-rating[ngModel], igc-rating[formControlName], igc-color-picker[ngModel], igc-color-picker[formControlName]`. The directive is provided as `NG_VALUE_ACCESSOR`.

### Inputs

None.

### Outputs

None.

## Accessibility

Provided by the web components. See the web component specifications in the [Overview](#overview).

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Behavior comes from `igniteui-webcomponents` | The directive adds no behavior beyond forms integration. |
| Falsy values are not written | `writeValue` ignores falsy values (`null`, `undefined`, `0`, `''`), so resetting the form does not clear the element. |
| `formControl` is not supported | The selector covers `ngModel` and `formControlName` only, not `[formControl]`. |

## References

- [Web component Rating specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/rating/spec.md)
- [Web component Color Picker specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/color-picker/spec.md)
