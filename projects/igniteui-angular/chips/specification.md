# Chip specification

- [Chip specification](#chip-specification)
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
    - [IgxChipComponent inputs](#igxchipcomponent-inputs)
    - [IgxChipComponent outputs](#igxchipcomponent-outputs)
    - [IgxChipComponent properties](#igxchipcomponent-properties)
    - [IgxChipsAreaComponent inputs](#igxchipsareacomponent-inputs)
    - [IgxChipsAreaComponent outputs](#igxchipsareacomponent-outputs)
    - [IgxChipsAreaComponent properties](#igxchipsareacomponent-properties)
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
| 1 | 2026-12-02 | Moved from the wiki (Chip Component) and updated to the current implementation (22.4.0) |

## Overview

A chip (`igx-chip`, `IgxChipComponent`) is a compact element that represents an input, an attribute or an action. A chip can be templated, selected, removed and dragged. The chips area (`igx-chips-area`, `IgxChipsAreaComponent`) is a container that manages the interactions between several chips: reordering by dragging or with the keyboard, keyboard navigation between chips, and selection tracking.

Neither the chip nor the chips area changes the DOM on its own. Removing and reordering only emit events; the application updates its data to apply them.

### Objectives

- Provide a single, templatable chip with a prefix, content, a suffix, a select icon and a remove button.
- Provide a chips area that manages any number of chips and reports selection and reorder requests.
- Support mouse, touch and keyboard interaction for selection, removal and reordering.

### Acceptance criteria

1. A chip renders its projected content, its `igxPrefix` content before the content and its `igxSuffix` content after it.
2. A `removable` chip renders a remove button and emits `remove` on click, on `Delete`, and on `Space` / `Enter` on the remove button.
3. A `selectable` chip toggles its selection on click and on `Space`, emits the cancelable `selectedChanging` and then `selectedChanged`, and shows the select icon while selected.
4. A `draggable` chip can be dragged; a chips area emits `reorder` when a dragged chip enters another chip, or on `Shift` + `ArrowLeft` / `ArrowRight`.
5. A `disabled` chip cannot be focused with `Tab`, selected or dragged, and hides its remove icon.
6. `IgxChipsAreaComponent` emits `selectionChange` for initially selected chips and on every selection change of a selectable chip.

## User stories

### End-user stories

- As an end user, I want an area with distinct chips that each carry a piece of information, so that I can scan them quickly.
- As an end user, I want to drag chips with the mouse or by touch, so that I can change their order.
- As an end user, I want a clear remove button on a chip, so that I know the chip can be removed and how.
- As an end user, I want to select one or several chips, so that I can act on them.
- As an end user, I want to move between chips, select them, reorder them and remove them with the keyboard, so that I do not need a pointer.

### Developer stories

- As a developer, I want a single chip component that I can template, so that it fits my content.
- As a developer, I want a chips area that manages as many chips as I need.
- As a developer, I want a templatable prefix and suffix that can hold an avatar, an icon or text, so that I can give visual clues about the chip.
- As a developer, I want to replace the select and the remove icons, so that they match my application.
- As a developer, I want to change the chip background color or use a predefined variant, so that it is consistent with my application.
- As a developer, I want to reorder chips with drag and drop without much custom code.
- As a developer, I want events when a chip is clicked, selected, removed, moved or dragged over, and when the chips should be reordered.

## Functionality

### End-user experience

A chip is made of, in order: the select icon (only while selected), the prefix, the content, the suffix and the remove button (only when `removable`).

- **Size**: the chip and its prefix and suffix content have a maximum width of `32ch`. Content that overflows is clipped with an ellipsis. The chip follows the `--ig-size` custom property (small, medium, large).
- **Variants**: `variant` applies one of the `primary`, `info`, `success`, `warning` or `danger` styles. `outlined` renders an outlined chip.
- **Selection**: a `selectable` chip toggles its selection when clicked or when `Space` is pressed while it is focused. The color change and the select icon are animated; the animations are enabled only after the first render, so the initial state does not animate.
- **Removing**: a `removable` chip shows a remove button at its end. Clicking it, pressing `Space` or `Enter` on it, or pressing `Delete` on the chip emits `remove`. A touch that starts on the remove button and moves does not emit `remove`.
- **Dragging**: a `draggable` chip starts dragging after the pointer moves 5px while pressed; a shorter interaction is a click. A ghost follows the pointer and, by default (`hideBaseOnDrag`), the chip in place is hidden. When the drag enters another chip in the same chips area, the area emits `reorder`. On release the ghost animates back to the chip position (`animateOnRelease`), and then `moveEnd` is emitted. A selected chip keeps its selection while dragged and regains focus after it is dropped.
- **Disabled**: a `disabled` chip has no tab stop, cannot be selected or dragged by the user, and hides its remove icon.

### Developer experience

The chip does not add or remove itself. Handle `remove` and `reorder` to update the data:

```html
<igx-chips-area (reorder)="onReorder($event)" (selectionChange)="onSelection($event)">
    @for (chip of chipList; track chip.id) {
        <igx-chip [id]="chip.id" [draggable]="true" [removable]="true" [selectable]="true"
                  (remove)="onRemove($event)">
            <igx-icon igxPrefix>label</igx-icon>
            {{ chip.text }}
        </igx-chip>
    }
</igx-chips-area>
```

```ts
public onRemove(event: IBaseChipEventArgs) {
    this.chipList = this.chipList.filter(c => c.id !== event.owner.id);
}

public onReorder(event: IChipsAreaReorderEventArgs) {
    this.chipList = event.chipsArray.map(chip => this.chipList.find(c => c.id === chip.id));
}
```

Custom select and remove icons are passed as templates:

```html
<igx-chip [selectable]="true" [selectIcon]="selectTpl" [removable]="true" [removeIcon]="removeTpl">Chip</igx-chip>
<ng-template #selectTpl><igx-icon>done_outline</igx-icon></ng-template>
<ng-template #removeTpl><igx-icon>delete</igx-icon></ng-template>
```

`IGX_CHIPS_DIRECTIVES` contains `IgxChipsAreaComponent`, `IgxChipComponent`, `IgxPrefixDirective` and `IgxSuffixDirective`. `IgxChipsModule` is also available.

### Localization

The chip uses `IChipResourceStrings` (`ChipResourceStringsEN`) for the `aria-label` of its default icons:

| Resource string | Used for |
|---|---|
| `igx_chip_select` | `aria-label` of the default select icon |
| `igx_chip_remove` | `aria-label` of the default remove icon |

The strings can be set per chip with the `resourceStrings` input, or globally with the library resource string API. The chip updates when the global resources change.

### Keyboard navigation

When a chip is focused:

| Keys | Description |
|---|---|
| `Tab` | Moves focus to the next chip, or to the remove button of the focused chip. |
| `ArrowLeft` | In a chips area, focuses the previous chip. |
| `ArrowRight` | In a chips area, focuses the next chip. |
| `Space` | Toggles the selection when the chip is `selectable` and not `disabled`. |
| `Delete` | Emits `remove` when the chip is `removable`. |
| `Shift` + `ArrowLeft` | In a chips area, emits `reorder` with the chip moved one position to the left; focus follows the chip when the order changes. |
| `Shift` + `ArrowRight` | In a chips area, emits `reorder` with the chip moved one position to the right. |

When the remove button is focused:

| Keys | Description |
|---|---|
| `Space`, `Enter` | Emits `remove`. |

The chip emits the cancelable `keyDown` event before it handles a key. Setting `cancel` to `true` skips the chip's own handling. The chip prevents the default action of every key except `Tab`. Keyboard reordering does not require `draggable`.

## API

### IgxChipComponent inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-chip-<n>` | The `id` attribute; generated when not set. Identifies the chip in reorder and remove handlers. |
| `variant` | `IgxChipTypeVariant \| null` | `undefined` | Predefined style: `'primary' \| 'info' \| 'success' \| 'warning' \| 'danger'`. A nullish value keeps the default style. |
| `tabIndex` | `number` | `0`, `null` when disabled | The `tabindex` of the chip and of its remove button. |
| `data` | `any` | `undefined` | Data stored with the chip. |
| `draggable` | `boolean` | `false` | Whether the chip can be dragged. |
| `animateOnRelease` | `boolean` | `true` | Whether a released chip animates back to its position. |
| `hideBaseOnDrag` | `boolean` | `true` | Whether the chip in place is hidden while its ghost is dragged. |
| `removable` | `boolean` | `false` | Whether the chip renders a remove button and emits `remove`. |
| `removeIcon` | `TemplateRef<any>` | `undefined` | Replaces the default remove icon. |
| `outlined` | `boolean` | `false` | Renders an outlined chip. |
| `selectable` | `boolean` | `false` | Whether the user can select the chip. |
| `selectIcon` | `TemplateRef<any>` | `undefined` | Replaces the default select icon. |
| `disabled` | `boolean` | `false` | Disables focusing, selection and dragging by the user. |
| `selected` | `boolean` | `false` | The selection state. Supports two-way binding with `[(selected)]`. Setting it emits `selectedChanging` and `selectedChanged` with a `null` `originalEvent`. |
| `color` | `string` | `''` | The background color of the chip (any CSS color). |
| `resourceStrings` | `IChipResourceStrings` | current global strings | Resource strings of the chip. |

### IgxChipComponent outputs

| Name | Type | Description |
|---|---|---|
| `moveStart` | `EventEmitter<IBaseChipEventArgs>` | A drag of the chip starts. Also emitted when the chip is not `draggable` or is `disabled`; the drag is then canceled. |
| `moveEnd` | `EventEmitter<IBaseChipEventArgs>` | The drag ends and the chip has returned to its position. `originalEvent.cancelled` is `true` when the drag was canceled. |
| `remove` | `EventEmitter<IBaseChipEventArgs>` | The user requests the chip removal. |
| `chipClick` | `EventEmitter<IChipClickEventArgs>` | The chip is clicked without being dragged. Cancel it to skip the selection toggle. |
| `selectedChanging` | `EventEmitter<IChipSelectEventArgs>` | The selection is about to change. Cancelable. |
| `selectedChanged` | `EventEmitter<IBaseChipEventArgs>` | The new selection state is applied (the animations may still run). |
| `keyDown` | `EventEmitter<IChipKeyDownEventArgs>` | A key is pressed on the chip. Cancelable. |
| `dragEnter` | `EventEmitter<IChipEnterDragAreaEventArgs>` | Another chip is dragged into this chip. |
| `dragLeave` | `EventEmitter<IChipEnterDragAreaEventArgs>` | Another chip is dragged out of this chip. |
| `dragOver` | `EventEmitter<IChipEnterDragAreaEventArgs>` | Another chip is dragged over this chip. |
| `dragDrop` | `EventEmitter<IChipEnterDragAreaEventArgs>` | Another chip is dropped on this chip. |

### IgxChipComponent properties

| Name | Type | Description |
|---|---|---|
| `role` | `string` | The `role` attribute, `'option'`. |
| `dragDirective` | `IgxDragDirective` | The drag directive that implements the dragging. |
| `cdr` | `ChangeDetectorRef` | The change detector of the chip. |
| `document` | `Document` | The document the chip is rendered in. |

### IgxChipsAreaComponent inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `width` | `number` | `undefined` | The width of the area in pixels, applied in `rem`. |
| `height` | `number` | `undefined` | The height of the area in pixels, applied in `rem`. |

### IgxChipsAreaComponent outputs

| Name | Type | Description |
|---|---|---|
| `reorder` | `EventEmitter<IChipsAreaReorderEventArgs>` | The chips should be reordered; `chipsArray` holds the chips in the new order. The application applies the order. |
| `selectionChange` | `EventEmitter<IChipsAreaSelectEventArgs>` | A selectable chip emits `selectedChanging`; `newSelection` holds the selected chips including the requested change. Also emitted after view init when chips are initially selected. |
| `moveStart` | `EventEmitter<IBaseChipsAreaEventArgs>` | A chip in the area starts moving. |
| `moveEnd` | `EventEmitter<IBaseChipsAreaEventArgs>` | A chip in the area stops moving. |

### IgxChipsAreaComponent properties

| Name | Type | Description |
|---|---|---|
| `role` | `string` | The `role` attribute, `'listbox'`. |
| `ariaLabel` | `string` | The `aria-label` attribute, `'chip area'`. |
| `chipsList` | `QueryList<IgxChipComponent>` | The chips in the area, including nested descendants. |
| `cdr` | `ChangeDetectorRef` | The change detector of the area. |
| `element` | `ElementRef` | The host element. |

### Event arguments

| Name | Members |
|---|---|
| `IBaseChipEventArgs` | `owner: IgxChipComponent`, `originalEvent` |
| `IChipClickEventArgs` | `IBaseChipEventArgs` + `cancel: boolean` |
| `IChipKeyDownEventArgs` | `IBaseChipEventArgs` + `originalEvent: KeyboardEvent`, `cancel: boolean` |
| `IChipSelectEventArgs` | `IBaseChipEventArgs` + `selected: boolean`, `cancel: boolean` |
| `IChipEnterDragAreaEventArgs` | `IBaseChipEventArgs` + `dragChip: IgxChipComponent` |
| `IBaseChipsAreaEventArgs` | `owner: IgxChipsAreaComponent`, `originalEvent` |
| `IChipsAreaReorderEventArgs` | `IBaseChipsAreaEventArgs` + `chipsArray: IgxChipComponent[]` |
| `IChipsAreaSelectEventArgs` | `IBaseChipsAreaEventArgs` + `newSelection: IgxChipComponent[]` |

`originalEvent` is the DOM event or the `igxDrag` / `igxDrop` event that triggered the chip event, or `null` for programmatic changes.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-prefix`, `[igxPrefix]` | None | Content rendered before the chip content. |
| `igx-suffix`, `[igxSuffix]` | None | Content rendered after the chip content, before the remove button. |
| `selectIcon` input | None | Template of the select icon. |
| `removeIcon` input | None | Template of the remove icon. |

### Theming

The chip is styled with the `chip-theme()` Sass function. It defines the text, background, border and shadow colors for the default, hover, focus, selected, disabled and remove-button states, and the border radius. The variant and `outlined` styles are applied with the `igx-chip--<variant>` and `igx-chip--outlined` classes. The chip size follows `--ig-size`.

## Accessibility

### ARIA support

- The chips area has `role="listbox"` and `aria-label="chip area"`.
- Each chip has `role="option"` and `aria-selected` that reflects `selected`.
- The default select and remove icons have an `aria-label` from the resource strings.
- The chip and its remove button share the chip `tabindex`; a disabled chip has no `tabindex`.

### RTL support

The chip layout follows the document direction through logical CSS properties. The keyboard navigation does not mirror: `ArrowLeft` and `Shift` + `ArrowLeft` always target the previous chip in the DOM order.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| The application applies removal and reordering. | `remove` and `reorder` only report the requested change. |
| Navigation and reordering need a chips area. | A standalone chip handles `Space` and `Delete` only. |
| Drag reordering works only between chips of the same area. | The area reacts to `dragEnter` of its own chips. |
| `selectionChange` of the area tracks chips that are `selectable` when they are added. | The area subscribes to `selectedChanging` only for chips that are selectable when they enter the area. |
| `selectionChange` does not check `cancel`. | The area emits `selectionChange` from the chip `selectedChanging` event, so it is also emitted when a handler cancels the selection change. |

## References

- [Chip topic](https://www.infragistics.com/products/ignite-ui-angular/angular/components/chip)
- [Material Design chips](https://m3.material.io/components/chips)
- [README](README.md)
