# Dialog specification

- [Dialog specification](#dialog-specification)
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
| 1 | 2026-12-02 | Moved from the wiki (Dialog-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `igx-dialog` component shows a window centered on top of the application content. It is used for alerts (a title, a message and one button), confirmation dialogs (two buttons) and custom dialogs (any projected content, such as a sign-in form). The dialog is rendered in the overlay and is modal by default.

### Objectives

- Let developers add a simple alert or confirmation dialog with minimal markup.
- Let developers replace the message, the title and the action area with their own content.
- Keep the user's focus inside the dialog until it is dismissed.

### Acceptance criteria

1. The developer can add a dialog and open, close and toggle it from code or with two-way binding to `isOpen`.
2. The developer can set a title and a message.
3. The developer can show one or two built-in buttons and handle their click events.
4. The developer can project custom content, a custom title and custom actions.
5. A modal dialog blocks interaction with the rest of the application.
6. The end user can interact with the dialog content and scroll it when it overflows.
7. The end user can close the dialog with `Escape` and, when enabled, by clicking outside of it.
8. The dialog renders the ARIA role and label that match its content.

## User stories

### End-user stories

1. As an end user, I want to see a dialog on top of the application, so that I am notified of important information.
2. As an end user, I want the dialog to have a title, so that I know what it is about.
3. As an end user, I want the dialog to have a message, so that I can read more details.
4. As an end user, I want the dialog to contain more content, so that I can complete a task or change settings.
5. As an end user, I want to close the dialog with the keyboard or by choosing an action.

### Developer stories

1. As a developer, I want to add a dialog to my application, so that I can inform or ask the end user.
2. As a developer, I want to set a message, so that the dialog explains itself.
3. As a developer, I want at least one button, so that the end user can confirm they were notified.
4. As a developer, I want a second button, so that the end user can make a choice.
5. As a developer, I want the dialog to be modal, so that the end user must act before returning to the application.
6. As a developer, I want to project my own content, title and actions, so that the dialog suits my application.
7. As a developer, I want to change the position and the animations of the dialog.

## Functionality

### End-user experience

The dialog window has three areas:

1. Title (optional): a short description of the dialog.
2. Content: a text message or projected content, such as form controls.
3. Actions (optional): the built-in left and right buttons, or projected actions.

The dialog opens centered in the viewport with a fade-in animation and closes with a fade-out animation. When it is modal, the overlay shows a backdrop and the rest of the application cannot be used. While open, `Tab` focus stays inside the dialog (focus trap). When the built-in buttons are shown, a button receives focus on open; otherwise the dialog container receives focus.

### Developer experience

Alert:

```html
<igx-dialog #alert
    title="Alert"
    message="Your email has been sent successfully!"
    leftButtonLabel="OK"
    (leftButtonSelect)="alert.close()">
</igx-dialog>
```

Confirmation dialog:

```html
<igx-dialog #dialog
    title="Confirmation"
    message="Are you sure you want to delete the file?"
    leftButtonLabel="Cancel"
    (leftButtonSelect)="dialog.close()"
    rightButtonLabel="OK"
    (rightButtonSelect)="onDialogOKSelected($event)">
</igx-dialog>
```

Custom dialog. When `message` is not set, the dialog projects its content. When `title` is not set, it projects `igx-dialog-title`. When neither button label is set, it projects `igx-dialog-actions`:

```html
<igx-dialog #form [closeOnOutsideSelect]="true">
    <igx-dialog-title>Sign In</igx-dialog-title>
    <igx-input-group>
        <input igxInput type="text" />
        <label igxLabel>Username</label>
    </igx-input-group>
    <igx-dialog-actions>
        <button igxButton (click)="form.close()">Cancel</button>
        <button igxButton="contained" (click)="signIn()">Sign In</button>
    </igx-dialog-actions>
</igx-dialog>
```

Position and animations are set with `positionSettings`, or by passing `OverlaySettings` to `open()`:

```typescript
this.dialog.positionSettings = {
    openAnimation: useAnimation(slideInTop, { params: { duration: '2000ms' } }),
    closeAnimation: useAnimation(slideOutBottom, { params: { duration: '2000ms' } }),
    horizontalDirection: HorizontalAlignment.Left,
    verticalDirection: VerticalAlignment.Middle,
    horizontalStartPoint: HorizontalAlignment.Left,
    verticalStartPoint: VerticalAlignment.Middle
};
```

The dialog registers itself in `IgxNavigationService` by its `id` when the service is provided, so it can be toggled by `igxToggleAction`.

### Localization

None. The dialog has no resource strings; all texts are set by the developer.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Tab` | Moves focus to the next focusable element in the dialog. When `focusTrap` is `true`, focus wraps from the last to the first element. |
| `Shift` + `Tab` | Moves focus to the previous focusable element. When `focusTrap` is `true`, focus wraps from the first to the last element. |
| `Escape` | Closes the dialog when `closeOnEscape` is `true`. |

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `igx-dialog-{n}` | The `id` attribute of the host. Also the key under which the dialog is registered in `IgxNavigationService`. |
| `isModal` | `boolean` | `true` | Whether the dialog is modal (shows a backdrop and blocks the application). |
| `closeOnEscape` | `boolean` | `true` | Whether `Escape` closes the dialog. |
| `focusTrap` | `boolean` | `true` | Whether `Tab` focus is trapped within the dialog when it is open. |
| `title` | `string` | `''` | The title text. When empty, `igx-dialog-title` content is projected instead. |
| `message` | `string` | `''` | The message text. When empty, the dialog content is projected instead. |
| `leftButtonLabel` | `string` | `''` | The label of the left button. The button is shown only when it is set. |
| `leftButtonType` | `IgxButtonType` | `'flat'` | The type of the left button: `'flat' \| 'contained' \| 'outlined' \| 'fab'`. |
| `leftButtonRipple` | `string` | `''` | The ripple color of the left button. |
| `rightButtonLabel` | `string` | `''` | The label of the right button. The button is shown only when it is set. |
| `rightButtonType` | `IgxButtonType` | `'flat'` | The type of the right button: `'flat' \| 'contained' \| 'outlined' \| 'fab'`. |
| `rightButtonRipple` | `string` | `''` | The ripple color of the right button. |
| `closeOnOutsideSelect` | `boolean` | `false` | Whether a click outside the dialog window closes the dialog. |
| `positionSettings` | `PositionSettings` | `{ openAnimation: fadeIn, closeAnimation: fadeOut }` | The position and animation settings, applied through a `GlobalPositionStrategy`. |
| `isOpen` | `boolean` | `false` | Opens or closes the dialog. Supports two-way binding (`[(isOpen)]`). |

### Outputs

| Name | Type | Description |
|---|---|---|
| `opening` | `EventEmitter<IDialogCancellableEventArgs>` | Emitted before the dialog opens. Set `cancel` to `true` to prevent opening. |
| `opened` | `EventEmitter<IDialogEventArgs>` | Emitted after the dialog opens. |
| `closing` | `EventEmitter<IDialogCancellableEventArgs>` | Emitted before the dialog closes. Set `cancel` to `true` to prevent closing. |
| `closed` | `EventEmitter<IDialogEventArgs>` | Emitted after the dialog closes. |
| `leftButtonSelect` | `EventEmitter<IDialogEventArgs>` | Emitted when the left button is clicked. |
| `rightButtonSelect` | `EventEmitter<IDialogEventArgs>` | Emitted when the right button is clicked. |
| `isOpenChange` | `EventEmitter<boolean>` | Emitted when the open state changes; used for two-way binding of `isOpen`. |

`IDialogEventArgs` has `dialog: IgxDialogComponent`, `event?: Event` and `owner`. `IDialogCancellableEventArgs` adds `cancel: boolean`.

### Methods

| Signature | Description |
|---|---|
| `open(overlaySettings?: OverlaySettings): void` | Opens the dialog. The given settings are merged over the default overlay settings. |
| `close(): void` | Closes the dialog. |
| `toggle(): void` | Opens the dialog when it is closed and closes it when it is open. |

### Properties

| Name | Type | Description |
|---|---|---|
| `state` | `string` | `'open'` or `'close'`. Read-only. |
| `isCollapsed` | `boolean` | Whether the dialog is closed. Read-only. |
| `role` | `string` | `'dialog'` when both buttons are set, `'alertdialog'` when one is set, `'alert'` when none is set. Read-only. |
| `titleId` | `string` | The id of the built-in title element, used for `aria-labelledby`. Read-only. |
| `toggleRef` | `IgxToggleDirective` | The toggle directive that shows the dialog in the overlay. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-dialog-title`, `[igxDialogTitle]` | Content projection | Custom title area. Projected only when `title` is empty. |
| `igx-dialog-actions`, `[igxDialogActions]` | Content projection | Custom actions area. Projected only when both button labels are empty. |
| Default content | Content projection | Custom dialog content. Projected only when `message` is empty. |

`IGX_DIALOG_DIRECTIVES` contains the component and both directives. `IgxDialogModule` is kept for backward compatibility.

### Theming

The dialog is styled with `dialog-theme()` and applied with the `tokens()` mixin. The theme controls the background, the title and message colors, the border, the border radius and the elevation. The window has a minimum width and per-theme paddings for the title, message and actions areas.

## Accessibility

### ARIA support

- The dialog window has `role` set to `dialog`, `alertdialog` or `alert`, depending on the number of built-in buttons (see `role`).
- The dialog window has `aria-labelledby` set to `titleId`; the built-in title element has that `id`.
- The host has `tabindex="-1"` and the dialog container has `tabindex="0"`.

### RTL support

The dialog has no direction-specific behavior; projected content and the actions area follow the document direction.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Built-in content and projected content are exclusive | `message`, `title` and the button labels each replace the matching projected content. |
| `aria-labelledby` with a custom title | The `igx-dialog-title` directive does not set the `id` referenced by `aria-labelledby`. |
| Removed button color inputs | `leftButtonColor`, `leftButtonBackgroundColor`, `rightButtonColor` and `rightButtonBackgroundColor` were removed; use theming instead. |

## References

- [Dialog documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/dialog.html)
- [WAI-ARIA dialog role](https://www.w3.org/TR/wai-aria/#dialog)
- [WAI-ARIA alertdialog role](https://www.w3.org/TR/wai-aria/#alertdialog)
