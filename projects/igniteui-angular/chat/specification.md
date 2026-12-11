# Chat specification

- [Chat specification](#chat-specification)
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
    - [Templates and directives](#templates-and-directives)
    - [Theming](#theming)
  - [Accessibility](#accessibility)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0). The component behavior is specified in the web component specification. |

## Overview

`igx-chat` is an Angular wrapper around the `igc-chat` web component from [`igniteui-webcomponents`](https://github.com/IgniteUI/igniteui-webcomponents).

**The behavior, the end-user experience, the keyboard navigation and the accessibility of the chat are specified in the [web component Chat specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/chat/spec.md).** Change them there, not here.

This specification covers only what the Angular wrapper adds: signal inputs, Angular outputs, and Angular templates in place of the web component render functions.

### Objectives

- Use the chat in Angular with signal inputs, outputs and `ng-template` customization.
- Keep the behavior identical to `igc-chat`.

### Acceptance criteria

1. The wrapper registers `igc-chat` when it is initialized.
2. Each input is passed to the web component when it changes.
3. Each web component event except `igcNavigate`, `igcAttachmentAdded` and `igcAttachmentRemoved` is re-emitted as an Angular output with the event `detail`.
4. Each template in `templates` renders in place of the matching web component renderer, and its views are destroyed when the template is replaced or the wrapper is destroyed.

## User stories

### End-user stories

See the [web component Chat specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/chat/spec.md#end-user-stories).

### Developer stories

- As a developer, I want to bind messages, the draft message and the options with Angular inputs, so that the chat follows my component state.
- As a developer, I want to customize messages, attachments and the input area with `ng-template`, so that I don't write DOM render functions.
- As a developer, I want typed template contexts, so that my templates are checked by the compiler.

## Functionality

### End-user experience

See the [web component Chat specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/chat/spec.md#end-user-experience).

### Developer experience

```html
<igx-chat
    [messages]="messages"
    [draftMessage]="draft"
    [options]="options"
    [templates]="{ messageContent: messageTemplate }"
    (messageCreated)="onMessageCreated($event)">
</igx-chat>

<ng-template #messageTemplate igxChatMessageContext let-message>
    <p>{{ message.text }}</p>
</ng-template>
```

Content projected into `igx-chat` is passed to `igc-chat`, so the web component slots can be used. The `IgxChatOptions` type is `IgcChatOptions` without `renderers`: renderers are set through `templates`. `templates` supports every `ChatRenderers` key except `typingIndicator`.

### Localization

Provided by the web component. See the [web component Chat specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/chat/spec.md#localization).

### Keyboard navigation

Provided by the web component. See the [web component Chat specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/chat/spec.md#keyboard-interactions).

## API

### Inputs

All inputs are signal inputs.

| Name | Type | Default | Description |
|---|---|---|---|
| `messages` | `IgcChatMessage[]` | `[]` | The messages to show. |
| `draftMessage` | `{ text: string; attachments?: IgcChatMessageAttachment[] } \| undefined` | `{ text: '' }` | The message in the input area. |
| `options` | `IgxChatOptions` | `{}` | The chat options, without `renderers`. |
| `templates` | `IgxChatTemplates` | `{}` | Angular templates that replace the web component renderers. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `messageCreated` | `IgcChatMessage` | A message was sent. |
| `messageReact` | `IgcChatMessageReaction` | A user clicked an action button of a message, such as like or copy. |
| `attachmentClick` | `IgcChatMessageAttachment` | The header of a message attachment was clicked. |
| `attachmentDrag` | `void` | Files are dragged into the input area. |
| `attachmentDrop` | `void` | Files were dropped on the input area. |
| `typingChange` | `boolean` | The typing state changed. |
| `inputFocus` | `void` | The input got focus. |
| `inputBlur` | `void` | The input lost focus. |
| `inputChange` | `string` | The input value changed. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxChatMessageContext` | `$implicit: IgcChatMessage` | Types the context of a message template. |
| `igxChatAttachmentContext` | `$implicit: IgcChatMessageAttachment` | Types the context of an attachment template. |
| `igxChatInputContext` | `ChatInputContext` (`$implicit`: the input value, `attachments`) | Types the context of an input template. |

A template for a renderer that has no message, attachment or input context (`fileUploadButton`, `inputActions`, `inputActionsStart`, `inputActionsEnd`, `sendButton`, `suggestionPrefix`) gets `$implicit: { instance: IgcChatComponent }`.

### Theming

Provided by the web component and its themes. See the [web component Chat specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/chat/spec.md).

## Accessibility

Provided by the web component. See the [web component Chat specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/chat/spec.md).

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Behavior comes from `igniteui-webcomponents` | The wrapper adds no behavior. A behavior change belongs in the web component and its specification. |
| Outputs cannot cancel | The outputs emit the event `detail` only, so the cancelable web component events (such as `igcMessageCreated`) cannot be canceled through them. `igcNavigate`, `igcAttachmentAdded` and `igcAttachmentRemoved` have no output. |
| Peer dependency | Requires the `igniteui-webcomponents` version listed in the library `package.json`. |

## References

- [Web component Chat specification](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/src/components/chat/spec.md)
- [Chat README](README.md)
