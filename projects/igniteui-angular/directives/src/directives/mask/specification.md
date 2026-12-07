# Mask directive specification

- [Mask directive specification](#mask-directive-specification)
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
    - [Mask rules](#mask-rules)
    - [Undo and redo](#undo-and-redo)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Types](#types)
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
| 1 | 2026-12-03 | Moved from the wiki (Mask-Directive-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igxMask` directive controls the user input of a text `<input>` and formats its visible value by a configurable mask. The mask is made of rule characters, which accept a class of characters, and literals, which are shown as they are. The directive is a `ControlValueAccessor`, so it works with `ngModel` and reactive forms.

### Objectives

- Restrict the user input to a predetermined pattern.
- Show the unfilled positions with a prompt character.
- Let the developer bind either the raw value or the value with the literals.
- Notify the developer when the value changes, with the raw and the formatted value.

### Acceptance criteria

1. The directive applies the mask to a text input and accepts only characters that match the rule at each position.
2. All built-in mask rules and literals, including escaped rule characters, are supported.
3. The prompt character is configurable.
4. The bound value includes or excludes the literals depending on `includeLiterals`.
5. `valueChanged` is emitted on each value change with the raw and the formatted value.
6. Typing, pasting, deleting, dropping and IME composition keep the value formatted.
7. The edits can be undone and redone with the keyboard shortcuts and the native Undo and Redo commands.
8. The digit rules accept the digits of other numbering systems and convert them to the digits 0-9.

## User stories

### End-user stories

- As an end user, I want to see the expected format of the value while I type, so that I enter it correctly.
- As an end user, I want the value to stay formatted when I type, paste, delete or drop text.
- As an end user, I want to undo and redo my edits.
- As an end user, I want to type the digits of my own numbering system.

### Developer stories

- As a developer, I want to apply a mask to an input, so that the user can type only a predetermined pattern.
- As a developer, I want to use the built-in mask rules and static literals in the mask.
- As a developer, I want to set the character that shows the unfilled positions.
- As a developer, I want to choose whether the bound value includes the mask literals.
- As a developer, I want to run custom logic when the value changes.
- As a developer, I want to transform the shown value when the input gains or loses focus.

## Functionality

### End-user experience

When the input gets focus, the mask is shown with the prompt character in each unfilled position and the literals in their positions. Typed or pasted characters fill the positions from the caret; a character that does not match the rule of its position is rejected. Typing the same character as the next literal moves past the literal. `Backspace` and `Delete` replace the characters with the prompt character and keep the literals. When the input loses focus and nothing was entered, the input is cleared so that the placeholder shows. When the input is not focused, dragging text over an empty input shows the mask, and leaving it shows the display value again.

### Developer experience

Import `IgxMaskDirective` (or `IgxMaskModule`) from `igniteui-angular/directives`.

```html
<input type="text" igxInput [(ngModel)]="phone" [igxMask]="'(000) 0000-000'" />
```

Include the literals in the bound value and handle value changes:

```html
<input type="text" igxInput [(ngModel)]="phone" [igxMask]="'(000) 0000-000'"
    [includeLiterals]="true" (valueChanged)="onValueChanged($event)" />
```

```typescript
public onValueChanged(event: IMaskEventArgs) {
    this.raw = event.rawValue;
    this.formatted = event.formattedValue;
}
```

Transform the value on focus and blur:

```html
<input type="text" igxInput [igxMask]="'CCCCCC'" [displayValuePipe]="displayFormat" [focusedValuePipe]="inputFormat" />
```

- Without a mask, the default mask `CCCCCCCCCC` is used.
- Only the first character of `promptChar` is used, and `promptChar` returns that character. A mask rule character (`0`, `9`, `#`, `L`, `?`, `A`, `a`, `&`, `C`), a character that takes two UTF-16 code units (such as most emoji) and an empty value are rejected: the previous prompt character, `_` by default, stays in effect. A rule character can't be told apart from typed input.
- When the input has no `placeholder`, or its `placeholder` equals the mask, the directive sets the `placeholder` to the mask (without the escape characters).
- When the model value is written, the mask is applied to it (an empty value leaves the input empty), `displayValuePipe` is applied when set, and `valueChanged` is emitted.
- On user input, the model gets the raw value, or the formatted value when `includeLiterals` is `true`, and `valueChanged` is emitted.
- On focus, the input shows the masked value, or the result of `focusedValuePipe` when it is set. A `readonly` input does not show the mask.
- On blur, the input shows the result of `displayValuePipe` when it is set; otherwise it is cleared when it contains only the empty mask. The touched callback is called.
- When the mask changes, the raw value is kept and formatted with the new mask. An empty input stays empty, and an input that is not focused and has `displayValuePipe` is not updated.
- The decimal digits of other numbering systems are converted to the digits 0-9 in typed text, in pasted text and in a value written from the model: Arabic-Indic, Extended Arabic-Indic, Devanagari, Bengali, Gurmukhi, Gujarati, Oriya, Telugu, Kannada, Malayalam, Thai, Lao, Tibetan, Myanmar, Khmer, Mongolian and full-width. With the mask `000`, the Arabic-Indic digits three, four and five (U+0663, U+0664, U+0665) become `345`. A literal of the mask and the prompt character are not converted.

### Mask rules

| Character | Accepts |
|---|---|
| `0` | A number (Unicode number). |
| `9` | A number or a space. |
| `#` | A number, a plus (`+`) or a minus (`-`) sign. |
| `L` | A letter (Unicode letter). |
| `?` | A letter or a space. |
| `A` | A letter or a number. |
| `a` | A letter, a number or a space. |
| `&` | Any character except a space (Unicode separator). |
| `C` | Any character. |
| `\` followed by a rule character | The rule character as a literal, for example `\0`. |

Any other character is a literal. A digit of a converted numbering system is stored as its digit 0-9. A number that has no digit 0-9, such as superscript two (U+00B2) or one half (U+00BD), is kept as it is.

### Undo and redo

The directive writes the value of the input on each edit, which clears the undo history of the browser, so it keeps its own history (up to 100 steps).

- A run of typed characters is one step, and so is a run of deletes in the same direction. Moving the caret with the navigation keys or the pointer, or replacing a selection, starts a new step.
- Paste, drop, cut and a committed IME composition are one step each.
- An edit that the mask rejects is not recorded.
- A restored step puts back the text and the selection that the edit replaced, updates the bound value and emits `valueChanged`.
- The Undo and Redo commands of the context menu, the Edit menu and software keyboards (`beforeinput` with `historyUndo` or `historyRedo`) step this history as well.
- The history is dropped when the model value is written (`writeValue`), when the text is changed from outside, and when `mask` or `promptChar` changes. It is kept while the input loses and regains the focus with the same text.
- Nothing is undone or redone while the input is `readonly` or during an IME composition.

### Localization

None. The directive has no resource strings. The letter rules match Unicode letters, so they accept letters of any language, and the number rules match Unicode numbers (see [Mask rules](#mask-rules)). IME composition is supported: the composed text is applied to the mask when the composition ends.

### Keyboard navigation

| Keys | Description |
|---|---|
| Printable characters | Fill the positions from the caret, skipping literals. Characters that do not match the rule are rejected. |
| `Backspace` | Replaces the selection, or the character before the caret, with the prompt character and keeps the literals. |
| `Delete` | Replaces the selection, or the character after the caret, with the prompt character and keeps the literals. |
| `Ctrl` + `Z`, `Meta` + `Z` | Undoes the last step (see [Undo and redo](#undo-and-redo)). A held key repeats it. |
| `Ctrl` + `Y`, `Ctrl` + `Shift` + `Z`, `Meta` + `Shift` + `Z` | Redoes the last undone step. A held key repeats it. |

The undo and redo combinations are prevented, also when there is nothing to undo or redo, except while the input is `readonly`. Other modifiers, such as `Alt`, are not handled.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `igxMask` (`mask`) | `string` | `'CCCCCCCCCC'` | The mask. |
| `promptChar` | `string` | `'_'` | The character shown in the unfilled positions. Only the first character is used. A mask rule character, a character of two UTF-16 code units and an empty value are rejected, and the previous prompt character stays in effect. |
| `includeLiterals` | `boolean` | `undefined` | When `true`, the bound value includes the literals. |
| `displayValuePipe` | `PipeTransform` | `undefined` | A pipe that transforms the value on blur and when the model value is written. |
| `focusedValuePipe` | `PipeTransform` | `undefined` | A pipe that transforms the value on focus, instead of applying the mask. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `valueChanged` | `EventEmitter<IMaskEventArgs>` | Emitted when the value changes, by user input or when the model value is written. |

### Methods

None. The `ControlValueAccessor` methods and the host listeners are internal.

### Properties

None.

### Types

| Name | Members |
|---|---|
| `IMaskEventArgs` | `rawValue: string` (the value without literals and prompt characters), `formattedValue: string` (the value in the input), `owner?` (from `IBaseEventArgs`). |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxMask]` | None | `IgxMaskDirective`. Exported as `igxMask`. Provides `NG_VALUE_ACCESSOR`. |
| `IgxMaskModule` | None | `NgModule` that exports the directive, kept for backwards compatibility. |

### Theming

None. The directive has no styles; it is styled by the input it is applied to, for example `igxInput` in an `igx-input-group`.

## Accessibility

### ARIA support

The directive sets no ARIA attributes. It sets the `placeholder` of the input to the mask when the input has no placeholder of its own.

### RTL support

The directive has no direction-dependent behavior. Positions are filled in the order of the mask characters.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The directive is fully supported only on `<input type="text">`. | |
| Each position holds one UTF-16 code unit. | Characters that take two code units, such as most emoji, are rejected. |
| The undo history is the directive's own. | It holds up to 100 steps, and is dropped when the value is written from the model or changed from outside, or the mask or the prompt character changes. `Meta` + `Y` is not bound. |
| Only the listed numbering systems are converted. | A decimal digit of another system, and a number with no digit 0-9, such as superscript two, is kept as it is and is not a digit 0-9 in the raw value. |
| Dropping text with `igxTextSelection` on the same input. | In Chromium, the dropped text is always put at the start of the mask, because `igxTextSelection` selects the text on the focus that follows the drop and changes `selectionStart` and `selectionEnd`. Firefox, and inputs without `igxTextSelection`, are not affected. |
| `focusedValuePipe` is not checked against the mask. | Its result should match the mask format. |
| Literal characters are removed from the raw value wherever they appear. | A raw character that equals a literal of the mask is removed as well. |

## References

- [Mask README](README.md)
- [Mask documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/mask)
- [Date time editor specification](../date-time-editor/specification.md)
