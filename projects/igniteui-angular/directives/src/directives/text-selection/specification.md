# Text selection specification

- [Text selection specification](#text-selection-specification)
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
    - [Integration scenarios](#integration-scenarios)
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
| 1 | 2026-12-03 | Moved from the wiki (igxTextSelectionDirective-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igxTextSelection` directive selects the whole text of an input element when the element gets the focus.

```html
<input type="text" igxTextSelection />
```

### Objectives

- Select the text of an input when it is focused, so that the user can replace it by typing.
- Let the developer turn the selection on and off, and select the text on demand.

### Acceptance criteria

1. Focusing an input with text selects all of its text.
2. No text is selected when `igxTextSelection` is `false`.
3. Nothing happens when the input is empty.
4. `trigger()` selects the text on demand.
5. The selection works when the host element has other `focus` handlers.

## User stories

### End-user stories

- As an end user, I want the text of an input to be selected when I focus it, so that I can replace the value by typing.

### Developer stories

- As a developer, I want to select the text of an input whenever it is focused.
- As a developer, I want to turn the selection off conditionally.
- As a developer, I want to select the text from code.

## Functionality

### End-user experience

When the input gets the focus, by click, by keyboard or from code, its whole text is selected in the next animation frame. The delay lets other `focus` handlers on the element run first.

### Developer experience

```html
<input type="text" igxTextSelection [value]="name" />
<input type="text" [igxTextSelection]="selectOnFocus" [value]="name" />
<input #selection="igxTextSelection" type="text" [igxTextSelection]="false" />
```

```typescript
@ViewChild('selection', { read: IgxTextSelectionDirective })
public selection: IgxTextSelectionDirective;

public selectAll() {
    this.selection.selected = true;
    this.selection.trigger();
}
```

The directive is exported as `igxTextSelection` and can be imported as the standalone `IgxTextSelectionDirective` or through `IgxTextSelectionModule`.

### Integration scenarios

The grid cell editors use the directive to select the cell value when the cell enters edit mode.

### Localization

None.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Tab` / `Shift + Tab` | Focusing the input with the keyboard selects its text. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxTextSelection` (`selected`) | `boolean` | `true` | Whether the text is selected when the element is focused or `trigger()` is called. An empty attribute is `true`. |

### Outputs

None.

### Methods

| Signature | Description |
|---|---|
| `trigger(): void` | Selects the whole text of the element in the next animation frame, when `selected` is `true` and the value is not empty. |

### Properties

| Name | Type | Description |
|---|---|---|
| `selected` | `boolean` | Whether the directive selects the text (the value of `igxTextSelection`). It does not report whether text is selected. |
| `nativeElement` | `any` | The host element. Read-only. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxTextSelection]` | `input` or `textarea` element | The text selection directive. Template reference: `#ref="igxTextSelection"`. |

### Theming

None.

## Accessibility

### ARIA support

None. The directive adds no roles or attributes.

### RTL support

The whole text is selected regardless of its direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Elements with `value` and `select()` | The host must have a `value` string and a `select()` method, such as `input` or `textarea`. |
| Input types | `select()` works for the `text`, `search`, `password`, `tel`, `url` and `number` input types. It has no effect on `date`, `datetime-local`, `email`, `month`, `time` and `week` inputs. |
| Asynchronous selection | The text is selected in a `requestAnimationFrame` callback, so it is not selected yet when `trigger()` returns. |

## References

- [Text selection README](README.md)
- [Focus specification](../focus/specification.md)
