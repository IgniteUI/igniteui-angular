# Icon service specification

- [Icon service specification](#icon-service-specification)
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
    - [Icon references and themes](#icon-references-and-themes)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Events](#events)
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
| 1 | 2026-12-03 | Moved from the wiki (Icon-Service-Specification) and updated to the current implementation (22.4.0) |

## Overview

`IgxIconService` is a root-provided service that associates icon resources, such as an icon font or an SVG image, with a family and a name. The `igx-icon` component (see [the icon specification](specification.md)) uses the family and name to find and render the icon. The service also keeps icon references: names in a family that point to an icon in another family, which the library components use for their own icons and which applications can redirect.

Third-party icon fonts are consumed in one of two ways:

- Class-based fonts map each glyph to a CSS class, for example `<i class="fas fa-home"></i>`, where `fas` selects the font family and `fa-home` the glyph.
- Ligature fonts resolve the text content to a glyph, for example `<i class="material-icons">home</i>`.

The service records which kind a family is (its type) together with the CSS class of the family, so that `igx-icon` can render both kinds, and SVG icons, in the same way.

### Objectives

- Let applications add icon font families and SVG icons and use them through `igx-icon`.
- Let applications group icons from different families under one pseudo family with icon references.
- Let applications replace the icons the library components use.

### Acceptance criteria

1. `setFamily()` registers a font family with its class name, type and optional prefix.
2. `addSvgIcon()` and `addSvgIconFromText()` register an SVG icon by name and family, from a URL or from text.
3. `setIconRef()` and `addIconRef()` create a reference from a name and family to an icon in another family; `addIconRef()` does not overwrite an existing reference.
4. `getIconRef()` returns the resolved family, name, class name and type of an icon.
5. `iconLoaded` emits when an SVG icon is cached or an icon reference is set.
6. The references the library components use change with the theme, unless the application has set them.

## User stories

### End-user stories

None. The icon service is a service. End users see the icons rendered by `igx-icon`.

### Developer stories

1. As a developer, I want to add third-party font families, so that I can use their icons through `igx-icon` in a standard way.
2. As a developer, I want to add SVG images to families with names, from a URL or from text, so that I can use them through `igx-icon` like font icons.
3. As a developer, I want to group icons from different font and SVG families under one pseudo family, so that they are easier to reference.
4. As a developer, I want to get the original type, name, family and class name of an icon by its family and name.
5. As a developer, I want to replace the icons the library components use with my own icons.
6. As a developer, I want to give a family a prefix, so that I can use icon names without it; names that already include the prefix still work.

## Functionality

### End-user experience

None. The service has no user interface.

### Developer experience

Register font families:

```typescript
private iconService = inject(IgxIconService);

this.iconService.setFamily('material', { className: 'material-icons', type: 'liga' });
this.iconService.setFamily('fa-solid', { className: 'fas', type: 'font', prefix: 'fa-' });
```

```html
<igx-icon family="material" name="home"></igx-icon>
<igx-icon family="fa-solid" name="car"></igx-icon>
<igx-icon family="fa-solid" name="fa-car"></igx-icon>
```

The type tells `igx-icon` how to render the icon: `liga` renders the name as text, `font` adds the name as a class, and `svg` renders the cached SVG. The prefix is added in front of the name unless the name already contains it.

Register SVG icons:

```typescript
this.iconService.addSvgIcon('my-icon', '/assets/my-icon.svg', 'my-svgs');
this.iconService.addSvgIconFromText('my-other-icon', '<svg>...</svg>', 'my-svgs');
```

`addSvgIcon()` passes the URL through Angular's `DomSanitizer` as a resource URL, loads the file with `HttpClient`, and caches it when the response arrives. When the family is not registered, it is created with type `svg` and the family name as class name. An SVG can also be added to an existing font or ligature family. The `<svg>` element gets the `fit` attribute and `preserveAspectRatio="xMidYMid meet"`; with `stripMeta` set to `true`, its `<title>` and `<desc>` are removed. An icon that is already cached in the family is not added again.

Group icons under a pseudo family:

```typescript
this.iconService.setIconRef('home', 'my-family', { family: 'material', name: 'home' });
this.iconService.setIconRef('car', 'my-family', { family: 'fa-solid', name: 'car' });

const { family, className, name, type } = this.iconService.getIconRef('car', 'my-family');
// 'fa-solid', 'fas', 'fa-car', 'font'
```

```html
<igx-icon family="my-family" name="home"></igx-icon>
<igx-icon family="my-family" name="car"></igx-icon>
```

### Icon references and themes

The library components show their icons through references in the `default` family, for example `<igx-icon family="default" name="arrow_prev">`. When the service is created, it registers the built-in Indigo SVG icons in the `internal_indigo` family and sets the `default` references for the current theme from `THEME_TOKEN`. When the theme changes, it updates them.

A reference set by the application with `setIconRef()` or `addIconRef()` is not changed by a theme change. To replace a library icon, the application sets the reference in the `default` family:

```typescript
this.iconService.setFamily('line-awesome', { className: 'las', type: 'font', prefix: 'la-' });
this.iconService.setIconRef('arrow_prev', 'default', { family: 'line-awesome', name: 'arrow-left' });
```

### Localization

None. The service has no resource strings.

### Keyboard navigation

None. The service has no user interface.

## API

### Methods

| Signature | Description |
|---|---|
| `setFamily(name: string, meta: FamilyMeta): void` | Registers a family, or replaces its metadata. |
| `registerFamilyAlias(alias: string, className?: string, type?: IconType): this` | Registers a family with `className` (default `alias`) and `type` (default `'font'`). **Deprecated** since 18.1.0; use `setFamily`. |
| `familyClassName(alias: string): string` | Returns the class name of the family, or `alias` when the family is not registered. |
| `addIconRef(name: string, family: string, icon: IconMeta): void` | Sets an icon reference only when there is none for `name` in `family`. |
| `setIconRef(name: string, family: string, icon: IconMeta): void` | Sets an icon reference for `name` in `family`, replacing an existing one. When `icon.type` is not set, the type of `icon.family` is used. Emits `iconLoaded`. |
| `getIconRef(name: string, family: string): IconReference` | Resolves `name` and `family` through the references and returns the target `family`, `name` (with the family prefix), `className` and `type`. The type is `svg` when an SVG with that name is cached in the target family. When there is no reference, the given name and family are used. |
| `addSvgIcon(name: string, url: string, family?: string, stripMeta?: boolean): void` | Loads an SVG from `url` and caches it. `family` defaults to the default family name; `stripMeta` defaults to `false`. Throws when `name` or `url` is missing, or when the URL is not a trusted resource URL. |
| `addSvgIconFromText(name: string, iconText: string, family?: string, stripMeta?: boolean): void` | Caches an SVG from its text. `family` defaults to the default family name; `stripMeta` defaults to `false`. Throws when `name` or `iconText` is missing. |
| `isSvgIconCached(name: string, family: string): boolean` | Returns whether an SVG with that name is cached in the family. |
| `getSvgIcon(name: string, family: string): SafeHtml \| undefined` | Returns the cached SVG markup. |

### Properties

| Name | Type | Description |
|---|---|---|
| `defaultFamily` | `IconFamily` | The family `igx-icon` uses when `family` is not set. Default `{ name: 'material', meta: { className: 'material-icons', type: 'liga' } }`. Setting it also registers the family. |

### Events

| Name | Type | Description |
|---|---|---|
| `iconLoaded` | `Observable<IgxIconLoadedEvent>` | Emits when an SVG icon is cached (with `name`, `family` and `value`, the SVG markup) and when an icon reference is set (with `name` and `family`). `igx-icon` listens to it to update itself. |

### Types

| Name | Description |
|---|---|
| `IconType` | `'svg' \| 'font' \| 'liga'`. |
| `FamilyMeta` | `className: string`, `type: IconType`, `prefix?: string`. |
| `IconFamily` | `name: string`, `meta: FamilyMeta`. |
| `IconMeta` | `name: string`, `family: string`, `type?: IconType`. |
| `IconReference` | `IconMeta & FamilyMeta`, returned by `getIconRef()`. |
| `IgxIconLoadedEvent` | `name: string`, `family: string`, `value?: string`. |

### Templates and directives

None. Icons are rendered by `igx-icon`.

### Theming

None. The icon theme is part of `igx-icon`. The service changes the `default` icon references with the theme, as described in [Icon references and themes](#icon-references-and-themes).

## Accessibility

### ARIA support

None. With `stripMeta`, the `<title>` and `<desc>` elements of an SVG are removed. The ARIA attributes of the rendered icon are set by `igx-icon`.

### RTL support

None. The service does not mirror icons.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Fonts are loaded by the application | The application links the icon fonts and registers their families. |
| Last registration wins | Registering a family or an icon reference with an existing name replaces it. An SVG icon that is already cached in a family is not replaced. Use unique names. |
| Unknown icons | A family and name that are not registered are not reported; `igx-icon` renders nothing for them, or the name as text for a ligature family. |
| Prefix | The prefix is added to the name as is, so it must include any separator, for example `'fa-'`. A name that already contains the prefix is used unchanged. |
| `HttpClient` | `addSvgIcon()` needs `HttpClient` (`provideHttpClient()`). |
| Browser only | SVG icons are parsed and cached only in the browser, not during server-side rendering. |

## References

- [Icon service documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/icon-service)
- [Icon specification](specification.md)
- [Icon documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/icon)
