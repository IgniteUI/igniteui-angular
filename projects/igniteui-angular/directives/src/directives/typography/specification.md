# No typography directive specification

- [No typography directive specification](#no-typography-directive-specification)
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
    - [Theming](#theming)
  - [Accessibility](#accessibility)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0) |

## Overview

`IgxNoTypographyDirective` (`[igxNoTypography]`) is an internal directive (`@hidden @internal`) that adds the `data-no-typography` attribute to its host. The library's typography styles for the native `h1`-`h6` and `p` elements skip elements that have this attribute or are inside one. A component whose own classes set the text style with `type-style()` uses the directive, so its styles win over the global native element styles when a consumer puts a heading or paragraph in it, or applies its class to one.

It is exported from `igniteui-angular/directives`, but it is not part of the documented public API.

### Objectives

- Let components opt their host and its whole subtree out of the global `h1`-`h6` and `p` typography.

### Acceptance criteria

1. The host of the directive has the `data-no-typography` attribute.
2. The native `h1`-`h6` and `p` typography styles are not applied to the host or its descendants.

## User stories

### End-user stories

None.

### Developer stories

- As a library developer, I want to compose the directive on a component that styles its text with `type-style()`, so that a native heading or paragraph inside it keeps the component's text style.
- As a developer, I want a heading marked with `igxCardHeaderTitle` or `igxDialogTitle` to look like the component's title, so that I do not have to override the global heading styles.

## Functionality

### End-user experience

None.

### Developer experience

The directive is composed as a host directive:

```ts
@Directive({
    selector: '[igxCardHeaderTitle]',
    hostDirectives: [IgxNoTypographyDirective]
})
```

The library uses it on the bottom navigation, card, dialog, expansion panel, grid toolbar, list, navbar, navigation drawer, stepper, tabs and toast parts that hold projected text. Several component templates set the `data-no-typography` attribute directly on their own elements instead, for example the banner text, the calendar header, the chip, the snackbar message, the time picker header and the tree node content.

### Localization

None.

### Keyboard navigation

None.

## API

The selector is `[igxNoTypography]`. The host binding is `data-no-typography=""`.

### Inputs

None.

### Outputs

None.

### Theming

The exclusion is implemented by the `type-style-elements()` mixin of `igniteui-theming` with `$allow-exclusion: true`, which the library's `typography()` mixin uses. It wraps the native element styles in `:where(h1):not(:where([data-no-typography], [data-no-typography] *))`, so the selectors keep zero specificity.

## Accessibility

None. The attribute has no effect on accessibility.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Internal directive | Marked `@hidden @internal`. |
| Affects the whole subtree | Every native `h1`-`h6` and `p` inside the host loses the global typography, including the consumer's own content. |
| Only the library typography | The attribute has an effect only through the library's `typography()` styles. Application styles for `h1`-`h6` and `p` still apply. |

## References

- [Typography styles](../../../../core/src/core/styles/typography/README.md)
