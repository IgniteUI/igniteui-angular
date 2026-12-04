# Theme token specification

- [Theme token specification](#theme-token-specification)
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
    - [Injection token](#injection-token)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Types](#types)
  - [Accessibility](#accessibility)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-03 | Created from the current implementation (22.4.0) |

## Overview

`THEME_TOKEN` is an injection token that tells the components which design theme is active: `material`, `fluent`, `bootstrap` or `indigo`. Its value is a `ThemeToken` that holds the current theme and notifies subscribers when it changes. Components use it for behavior and markup that differ between themes and that CSS alone cannot change.

By default the token reads the theme from the `--ig-theme` CSS custom property of the document body, which the Ignite UI themes set. An application can provide its own `ThemeToken` with a fixed theme, for the whole application or for a component subtree, and can change the theme at run time with `set()`.

The current consumers are:

- `IgxInputGroupComponent`: the theme classes and the theme-specific template parts.
- `IgxIconService`: the icon references registered per theme.
- `IgxDateRangePickerComponent`: the button types of the dialog actions in the `indigo` theme.

### Objectives

- Give the components one source for the active theme.
- Let an application set the theme for a part of the component tree.
- Let the components react to a theme change at run time.

### Acceptance criteria

1. Without a provider, `THEME_TOKEN` resolves to a root `ThemeToken` whose theme is the `--ig-theme` value of the document body, or `material` when it is empty or not available.
2. `new ThemeToken(theme)` uses the given theme and `preferToken` returns `true`.
3. `set(theme)` changes `theme` and notifies every `onChange()` subscriber.
4. `onChange()` calls the callback with the current theme at once and after each change.

## User stories

### End-user stories

- As an end user, I want the components to look and behave according to the theme of the application, so that the interface is consistent.

### Developer stories

- As a developer, I want the components to detect the theme from my Sass theme, so that I don't configure it twice.
- As a developer, I want to provide a theme for a component subtree, so that it can use a theme that differs from the rest of the page.
- As a developer, I want to switch the theme at run time, so that the components update without a reload.

## Functionality

### End-user experience

None directly. The components that use the token render the parts of the active theme.

### Developer experience

Provide a fixed theme for a component and its children:

```typescript
import { THEME_TOKEN, ThemeToken } from 'igniteui-angular/core';

@Component({
    providers: [{ provide: THEME_TOKEN, useFactory: () => new ThemeToken('indigo') }]
})
export class MyComponent {}
```

Change the theme at run time:

```typescript
export class ThemeSwitcherComponent {
    private themeToken = inject(THEME_TOKEN);

    public setTheme(theme: IgxTheme) {
        this.themeToken.set(theme);
    }
}
```

`IgxInputGroupComponent` also reads `--ig-theme` from its own element after each content check and uses it when it differs, unless the token was created with an explicit theme (`preferToken` is `true`).

### Localization

None.

### Keyboard navigation

None.

## API

### Injection token

| Name | Type | Description |
|---|---|---|
| `THEME_TOKEN` | `InjectionToken<ThemeToken>` | Provided in the root injector. Its factory returns `new ThemeToken()`. |

### Methods

`ThemeToken`:

| Signature | Description |
|---|---|
| `constructor(t?: IgxTheme)` | Creates the token with the given theme. Without a theme, reads `--ig-theme` from the computed style of `document.body`, and falls back to `material`. Must run in an injection context, because it injects `DOCUMENT`. |
| `onChange(callback: (theme: IgxTheme) => void): Subscription` | Calls `callback` with the current theme and with every new theme. Unsubscribe from the returned subscription to stop. |
| `set(theme: IgxTheme): void` | Sets the theme and notifies the subscribers. |

### Properties

`ThemeToken`:

| Name | Type | Description |
|---|---|---|
| `theme` | `IgxTheme` | The current theme. Read-only. |
| `preferToken` | `boolean` | `true` when the token was created with an explicit theme. Components then prefer the token over the `--ig-theme` value of their element. Read-only. |
| `subject` | `BehaviorSubject<IgxTheme>` | The subject that holds the theme. Use `onChange()` and `set()` instead. |

### Types

| Name | Definition | Description |
|---|---|---|
| `IgxTheme` | `'material' \| 'fluent' \| 'bootstrap' \| 'indigo'` | The supported themes. |

## Accessibility

None. The token renders no markup.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Theme detection time | The default token reads `--ig-theme` once, when it is created. A later change of the CSS does not update it; call `set()`. |
| Server-side rendering | Without `window`, the default token uses `material`. |
| No validation | The `--ig-theme` value is not checked against `IgxTheme`. |
| Theme styles | The token does not load or switch styles. The application includes the Sass or CSS theme. |

## References

- [Input group specification](../../../../input-group/specification.md)
- [Icon specification](../../../../icon/specification.md)
