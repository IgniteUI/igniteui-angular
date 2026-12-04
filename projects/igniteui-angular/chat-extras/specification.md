# Chat extras specification

- [Chat extras specification](#chat-extras-specification)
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
    - [Pipes](#pipes)
    - [Services](#services)
  - [Accessibility](#accessibility)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0) |

## Overview

The `igniteui-angular/chat-extras` entry point adds Markdown rendering to the chat. Its `fromMarkdown` pipe converts message text from Markdown to HTML, with syntax highlighting for code blocks, so that a message template of `igx-chat` can display formatted messages.

The pipe uses the Markdown renderer of `igniteui-webcomponents/extras`. The chat itself is specified in the [Chat specification](../chat/specification.md).

### Objectives

- Render Markdown chat messages as HTML in an `igx-chat` message template.
- Highlight the code blocks of a message.
- Load the Markdown renderer only when a message is rendered, and reuse it for the next messages.

### Acceptance criteria

1. `text | fromMarkdown | async` renders the HTML of the Markdown text.
2. Bold, italic, headings, lists, links, block quotes, inline code and code blocks are converted to HTML.
3. Code blocks in JavaScript, TypeScript, HTML or CSS are highlighted with Shiki, with the `github-light` and `github-dark` themes.
4. The HTML is sanitized with DOMPurify. An `http` or `https` link to another origin opens in a new tab, with `target="_blank"` and `rel="noopener noreferrer"`; other links open in the same tab.
5. An `undefined` text renders as an empty string.

## User stories

### End-user stories

- As an end user, I want chat messages to show formatting, links and highlighted code, so that long or technical answers are easy to read.

### Developer stories

- As a developer, I want to render Markdown messages with a pipe, so that I don't add and configure a Markdown library myself.
- As a developer, I want to use the pipe in my own message template, so that I keep control of the rest of the message markup.

## Functionality

### End-user experience

The message shows the formatted text. Code blocks use the colors of the light or dark Shiki theme; the `--shiki-*` CSS custom properties can replace the token, foreground and background colors. Links to another site open in a new browser tab.

### Developer experience

```typescript
import { AsyncPipe } from '@angular/common';
import { IgxChatComponent, IgxChatMessageContextDirective } from 'igniteui-angular/chat';
import { MarkdownPipe } from 'igniteui-angular/chat-extras';

@Component({
    imports: [IgxChatComponent, IgxChatMessageContextDirective, MarkdownPipe, AsyncPipe],
    template: `
        <igx-chat [messages]="messages" [templates]="{ messageContent: content }"></igx-chat>
        <ng-template #content igxChatMessageContext let-message>
            <div [innerHTML]="message.text | fromMarkdown | async"></div>
        </ng-template>
    `
})
export class MyChatComponent {}
```

The pipe returns a `Promise`, so it must be followed by the `async` pipe.

### Localization

None. The pipe adds no text of its own.

### Keyboard navigation

None. Keyboard navigation inside the chat is specified in the [Chat specification](../chat/specification.md).

## API

### Pipes

| Name | Class | Signature | Description |
|---|---|---|---|
| `fromMarkdown` | `MarkdownPipe` | `transform(text?: string): Promise<SafeHtml>` | Converts the Markdown text to HTML and marks it as trusted with `DomSanitizer.bypassSecurityTrustHtml()`. An `undefined` text is treated as an empty string. |

`MarkdownPipe` is a standalone pure pipe.

### Services

`IgxChatMarkdownService` is provided in the root injector and is used by the pipe. It is not exported from the entry point.

| Signature | Description |
|---|---|
| `parse(text: string): Promise<string>` | Converts the Markdown text to HTML. On the first call it creates the renderer with `setupMarkdownRenderer()` from `igniteui-webcomponents/extras`, and it reuses that renderer on the calls made after the renderer is ready. |

## Accessibility

None beyond the semantic HTML elements (headings, lists, links, block quotes, code) that the renderer produces from the Markdown.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| `igniteui-webcomponents` | The renderer comes from `igniteui-webcomponents/extras`. `igniteui-webcomponents` is an optional peer dependency and must be installed to use the entry point. |
| No Angular sanitization | The pipe bypasses the Angular sanitizer and trusts the HTML that the renderer returns, so the inline styles of the highlighted code are kept. The renderer sanitizes the HTML with DOMPurify instead. |
| Asynchronous | The HTML is available after the renderer loads and parses the text. The first message can render later than the next ones. |
| Renderer options | The renderer options, such as the Shiki themes and the link handling, are fixed and cannot be configured through the pipe. |

## References

- [Chat specification](../chat/specification.md)
- [Chat README: Chat Extras](../chat/README.md#chat-extras)
