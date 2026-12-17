# igxMask

The **igxMask** directive is intended to provide means for controlling user input and formatting the visible value based on a configurable mask rules.

The following built-in mask rules should be supported:

    0: requires a digit (0-9).
    9: requires a digit (0-9) or a space.
    #: requires a digit (0-9), plus (+), or minus (-) sign.
    L: requires a letter (a-Z).
    ?: Requires a letter (a-Z) or a space.
    A: requires an alphanumeric (0-9, a-Z).
    a: requires an alphanumeric (0-9, a-Z) or a space.
    &: any keyboard character (excluding space).
    C: any keyboard character.

Static symbols (literals) in the mask pattern are also supported. A literal is told by its position in the mask, so the same character can be typed in an editable position: with the mask `+1 (000) 000-0000`, the typed `5551234567` is shown as `+1 (555) 123-4567` and the raw value is `5551234567`.

A value set from code is read as a text with the mask when it has the length of the mask and each literal in its place, such as `+1 (555) 123-4567`. Any other value is read as the raw value and fills the editable positions in order.

The rules that take a digit (`0`, `9`, `#`, `A` and `a`) also take the digits of other numbering systems, for example `٣` (Arabic-Indic), `३` (Devanagari) or `３` (full-width). The mask converts them to the digits 0-9 in typed text, in pasted text and in a value set from code. With the mask `000`, the text `٣٤٥` becomes `345`.

The converted numbering systems are Arabic-Indic, Extended Arabic-Indic, Devanagari, Bengali, Gurmukhi, Gujarati, Oriya, Telugu, Kannada, Malayalam, Thai, Lao, Tibetan, Myanmar, Khmer, Mongolian and full-width. The same rules take other Unicode numbers too, such as `²` or `½`, and keep them as they are.

A literal of the mask and the prompt character are not converted. With the mask `٣00`, the first position stays `٣`.

Each mask position holds one UTF-16 code unit. No position accepts a character that takes two code units, such as most emoji.

# Usage
```typescript
import { IgxMaskModule } from "igniteui-angular";
```

Use the `igxMask` input property on an input element to apply a mask. The **igxMask** directive is fully supported only on an input element of type **text**.
```html
<input type="text" igxInput [(ngModel)]="1234567890" [igxMask]="'(000) 0000-000'"/>
```

Use the `includeLiterals` input property to include/exclude the mask literals from the raw value.
```typescript
public myValue = "1234567890";
public myMask = "(000) 0000-000";
public includeLiterals = true;
```
```html
<input type="text" igxInput [(ngModel)]="myValue" [igxMask]="myMask" [includeLiterals]="includeLiterals"/>
```

Attach to the `valueChanged` event to implement custom logic when the value changes. Both, raw and formatted value, are accessible through the event payload.
```typescript
let raw: string;
let formatted: string;

handleValueChanged(event) {
  this.raw = event.rawValue;
  this.formatted = event.formattedValue;
}
```
```html
<input type="text" igxInput [(ngModel)]="1234567890" [igxMask]="'(000) 0000-000'" (valueChanged)="handleValueChanged($event)"/>
```

Use the `placeholder` input property to specify the placeholder attribute of the host input element that the `igxMask` is applied on.
```typescript
placeholder = 'hello';
```
```html
<input type="text" igxInput [igxMask]="'CCCCCC'" [placeholder]="placeholder"/>
```

Use the `focusedValuePipe` and `displayValuePipe` input properties to additionally transform the value on focus and blur.
```typescript
@Pipe({ name: "displayFormat" })
export class DisplayFormatPipe implements PipeTransform {
     transform(value: any): string {
        return value.toLowerCase();
    }
}

displayFormat = new DisplayFormatPipe();
```
```html
<input type="text" igxInput [igxMask]="'CCCCCC'" [displayValuePipe]="displayFormat"/>
```

### Validation
In a form, with `ngModel` or a form control, the directive validates the text against the mask. The control has the `mask` error while a position of a `0`, `#`, `L`, `A` or `&` rule is unfilled or holds a character that does not fit the rule. With the mask `(000) 000-0000`, the text `(555) 12_-____` is not valid and `(555) 123-4567` is valid.

```html
<igx-input-group>
    <input type="text" igxInput #phone="ngModel" [(ngModel)]="value" [igxMask]="'(000) 000-0000'"/>
    @if (phone.hasError('mask')) {
        <igx-hint>Enter the whole phone number</igx-hint>
    }
</igx-input-group>
```

- The positions of the `9`, `?`, `a` and `C` rules can stay unfilled.
- The text with no character in it is valid, also when the input shows the mask with only prompt characters. Add the `required` validator to reject it. The bound value of such a text is empty, also with `includeLiterals`, so the `required` validator sees no value.
- The validated text is the one with the mask, also while the input shows the result of `displayValuePipe`.
- The validation runs when the value changes and again when `mask` or `promptChar` changes. A value set from code is validated too, and one with no character that fits the mask, such as `abc` in the mask `000`, is not valid.
- `igx-input-group` shows the invalid state as for any other validator of the control.
- `isValidMaskPattern()` returns the same result from code. Without a form the directive sets no invalid state, and the method checks the text of the input.

### Undo and redo
The directive writes the value of the input on each edit, which clears the undo history of the browser. It keeps its own history instead.

| Key combination | Effect |
|--|--|
| `CTRL/COMMAND` + `Z` | Undoes the last edit step. |
| `CTRL` + `Y` or `CTRL/COMMAND` + `SHIFT` + `Z` | Redoes the last undone step. |

The Undo and Redo commands of the context menu, the Edit menu and software keyboards are handled the same way.

- A run of typed characters is a single step, and so is a run of deletes in the same direction. Moving the caret starts a new step.
- Paste, drop, cut and a committed IME composition are one step each.
- An edit that the mask rejects is not recorded.
- A restored step updates the bound value, emits `valueChanged` and puts the caret where the undone edit began.
- The history is dropped when the value is set from outside (`writeValue`) and when `mask` or `promptChar` changes. It is kept while the input loses and regains the focus.
- Nothing is undone while the input is readonly or during an IME composition.

### API

### Inputs
| Name       |      Type      |  Description |
|:----------:|:-------------|:------|
| `mask`| `String` | Represents the current mask. |
| `promptChar`| `String` | Character representing a fillable spot in the mask. Only the first character is used. A mask rule character (`0`, `9`, `#`, `L`, `?`, `A`, `a`, `&`, `C`) and a character that takes two UTF-16 code units, such as most emoji, are rejected, and the previous prompt character, `_` by default, stays in effect. When it changes, the positions with no character in the input show the new one, also in a text that an input with no form control has from the start. |
| `includeLiterals`| `Boolean` | Include or exclude literals in the raw value. The value is empty while the input has no character, also with the literals included. |
| `placeholder`| `string` | Specifies a short hint that describes the expected value. |
| `displayValuePipe`| `PipeTransform` | A pipe to transform the input value on blur. |
| `focusedValuePipe`| `PipeTransform` | A pipe to transform the input value on focus. |

### Outputs
| Name | Return Type | Description |
|:--:|:---|:---|
| `valueChanged` | `void` | Fires each time the value changes. |

### Methods
| Name | Return Type | Description |
|:--:|:---|:---|
| `isValidMaskPattern` | `boolean` | Returns whether each position of a `0`, `#`, `L`, `A` or `&` rule holds a character that fits it. Returns `true` for the text with no character in it. |
