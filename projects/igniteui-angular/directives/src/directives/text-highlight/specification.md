# Text highlight specification

- [Text highlight specification](#text-highlight-specification)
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
    - [IgxTextHighlightService](#igxtexthighlightservice)
    - [Types](#types)
    - [Theming](#theming)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Moved from the wiki (IgxTextHighlight-Directive) and updated to the current implementation (22.4.0) |

## Overview

The `igxTextHighlight` directive highlights all occurrences of a search text in the value of an element and marks one of them as the active highlight. The `IgxTextHighlightService` keeps the active highlight of each highlight group, so that many elements, such as the cells of a grid, can share one search with one active match.

```html
<div igxTextHighlight [value]="text" [groupName]="'search'" [row]="0" [column]="0">
    {{ text }}
</div>
```

### Objectives

- Highlight parts of the text of an element, with optional case-sensitive and exact matching.
- Let the developer customize how the highlights and the active highlight look.
- Keep one active highlight per group across many elements.

### Acceptance criteria

1. `highlight()` highlights all occurrences of the search text and returns their count.
2. The search can be case sensitive and can require an exact match of the whole value.
3. `clearHighlight()` removes all highlights and restores the original content.
4. The highlights update when `value` changes.
5. The service activates the highlight at a given index for the element with the matching `row`, `column` and `metadata` in a group.
6. A `null`, `undefined` or empty search text clears the highlight.

## User stories

### End-user stories

- As an end user, I want the text I search for to stand out from the rest of the text.
- As an end user, I want the current match to look different from the other matches, so that I can follow it while I navigate between matches.

### Developer stories

- As a developer, I want to highlight parts of the text in an element.
- As a developer, I want to customize the look of the highlights and the active highlight.
- As a developer, I want several independent highlight groups, each with its own active highlight.

## Functionality

### End-user experience

While a search is applied, the host element is hidden and a `div` is added as the last child of the host's parent. The `div` holds the value as text, with every match wrapped in a `span` with the `igx-highlight` class and `cssClass`. The active match also has the `igx-highlight--active` class and `activeCssClass`. Clearing the search removes the `div` and shows the host element again.

### Developer experience

```html
<div #highlight="igxTextHighlight"
     igxTextHighlight
     [value]="text"
     [groupName]="'article'"
     [row]="0"
     [column]="0"
     [cssClass]="'my-highlight'"
     [activeCssClass]="'my-active-highlight'">
    {{ text }}
</div>
```

```typescript
private highlightService = inject(IgxTextHighlightService);

@ViewChild(IgxTextHighlightDirective, { static: true })
public highlight: IgxTextHighlightDirective;

public search(text: string) {
    const count = this.highlight.highlight(text, false, false);
    if (count > 0) {
        this.highlightService.setActiveHighlight('article', { row: 0, column: 0, index: 0 });
    }
}

public clear() {
    this.highlight.clearHighlight();
    this.highlightService.clearActiveHighlight('article');
}
```

- Matching is plain substring matching (`indexOf`); matches do not overlap. With `exactMatch`, the whole value must equal the search text.
- The comparison is case insensitive unless `caseSensitive` is `true`.
- When `value` changes, the last search is applied again to the new value and the active highlight is restored.
- When `row` or `column` changes without a change of `value`, the directive deactivates its active highlight and activates the group's active highlight if it now matches.
- A directive activates the group's active highlight only when its `row`, `column` and `metadata` equal those of the active highlight info.

The directive can be imported as the standalone `IgxTextHighlightDirective` or through `IgxTextHighlightModule`. `IgxTextHighlightService` is provided in `root`.

### Integration scenarios

The grid, tree grid and hierarchical grid cells use the directive for the grid search (`findNext()`, `findPrev()`).

### Localization

None.

### Keyboard navigation

None.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `value` | `any` | `''` | The value to search in. `null` and `undefined` become `''`. Non-string values are converted with `String()`. |
| `cssClass` | `string` | | A CSS class added to every highlight `span`, in addition to `igx-highlight`. |
| `activeCssClass` | `string` | | A CSS class added to the active highlight `span`, in addition to `igx-highlight--active`. |
| `groupName` | `string` | `''` | The highlight group of the element. Each group has its own active highlight. |
| `row` | `any` | | The row identifier of the element, compared with the active highlight info. |
| `column` | `any` | | The column identifier of the element, compared with the active highlight info. |
| `metadata` | `Map<string, any>` | | Additional conditions compared with the `metadata` of the active highlight info. |

### Outputs

None.

### Methods

| Signature | Description |
|---|---|
| `highlight(text: string, caseSensitive?: boolean, exactMatch?: boolean): number` | Clears the existing highlight and highlights `text`. Returns the number of matches. Does nothing and returns the last count when the search and the value have not changed. An empty, `null` or `undefined` text clears the highlight. |
| `clearHighlight(): void` | Removes all highlights and shows the original content. |
| `activateIfNecessary(): void` | Activates the group's active highlight when it belongs to this element (same `row`, `column` and `metadata`). |
| `observe(): void` | Watches the parent element with a `MutationObserver`. When the content element is removed and added again, the last search is applied again. Use it only when needed; many observers can slow the page down. |

### Properties

None beyond the inputs.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `[igxTextHighlight]` | An element that renders `value` as its only content | The text highlight directive. |

### IgxTextHighlightService

An injectable service provided in `root` that keeps the active highlight of each group.

| Member | Description |
|---|---|
| `setActiveHighlight(groupName: string, highlight: IActiveHighlightInfo): void` | Sets the active highlight of the group and notifies its directives. |
| `clearActiveHighlight(groupName: string): void` | Clears the active highlight of the group (sets its `index` to `-1`) and notifies its directives. |
| `destroyGroup(groupName: string): void` | Removes the group. |
| `highlightGroupsMap: Map<string, IActiveHighlightInfo>` | The active highlight info of each group. |
| `onActiveElementChanged: EventEmitter<string>` | Emits the group name when the active highlight of a group changes. |

### Types

| Name | Description |
|---|---|
| `IActiveHighlightInfo` | `{ row?: any; column?: any; index: number; metadata?: Map<string, any> }`. `index` is the index of the match to activate within the element. |
| `IBaseSearchInfo` | `{ searchText: string; caseSensitive: boolean; exactMatch: boolean; matchCount: number; content: string }`. |

### Theming

The `highlight-theme()` Sass function sets the `$resting-background`, `$resting-color`, `$active-background` and `$active-color` of the `igx-highlight` and `igx-highlight--active` classes. `cssClass` and `activeCssClass` add custom classes on top of the theme.

## Accessibility

### ARIA support

None. The highlight `span` elements carry no roles or attributes; screen readers read the text as before. The hidden host element is removed from the accessibility tree while a search is applied.

### RTL support

The highlighted content keeps the order and direction of the text.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Rendered content | The highlighted content is built from `value`, not from the host element's content. The host element should render `value` as its only content. |
| DOM structure | The highlight `div` is added to the host's parent. The parent should not depend on its children staying unchanged. |
| Formatting is lost | The highlighted content is built from the string value; formatting or markup of the original content is not kept while a search is applied. |
| Active highlight index | The `index` of the active highlight counts the matches within one element. Finding the element and index of the n-th match across elements is up to the caller. |

## References

- [Text highlight README](README.md)
- [Grid search documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/search)
