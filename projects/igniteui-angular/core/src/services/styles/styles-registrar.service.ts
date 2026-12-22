import { ApplicationRef, ComponentRef, createComponent, EnvironmentInjector, inject, Injectable, Type } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { PlatformUtil } from '../../core/utils';

/**
 * A shared service that registers component stylesheets exactly once per Angular injector,
 * using `document.adoptedStyleSheets` in the browser and a `<style>` tag injection in SSR.
 * A component in a shadow root passes its element, so that the stylesheet is also adopted
 * by that shadow root.
 *
 * @example
 * ```typescript
 * // 1. Declare a unique symbol and import the generated CSS string at module level.
 * const STYLES_ID = Symbol('igx-my-component');
 *
 * // 2. Call register() once the element is attached, for example in ngOnInit.
 * export class IgxMyComponent implements OnInit {
 *     private readonly styles = inject(IgxStylesRegistrar);
 *     private readonly element = inject(ElementRef);
 *
 *     public ngOnInit(): void {
 *         this.styles.register(STYLES_ID, MY_COMPONENT_CSS, this.element.nativeElement);
 *     }
 * }
 * ```
 */
/**
 * Tracks registered stylesheet ids per `Document`. Registered stylesheets live on
 * the document, which can be shared by multiple injectors, so the registry is keyed
 * by document rather than per service instance to avoid registering a stylesheet
 * more than once.
 */
const _registries = new WeakMap<Document, Map<symbol, CSSStyleSheet | null>>();

/** Keyed by application, as Angular shares component styles per application. */
const _retained = new WeakMap<ApplicationRef, Map<Type<unknown>, ComponentRef<unknown>>>();

@Injectable({ providedIn: 'root' })
export class IgxStylesRegistrar {
    private readonly _document = inject(DOCUMENT);
    private readonly _platform = inject(PlatformUtil);
    private readonly _injector = inject(EnvironmentInjector);

    /**
     * Registers a stylesheet identified by `id`. Subsequent calls with the same
     * `id` (against the same document) are no-ops, so it is safe to call from every
     * component instance.
     *
     * The stylesheet is adopted by the document. When `host` is in a shadow root, the
     * same stylesheet is also adopted by that shadow root, since styles of the document
     * do not apply inside a shadow tree.
     *
     * @param id    - A module-level `Symbol` that uniquely identifies the stylesheet.
     * @param css   - The CSS string to register (typically a generated `*.styles.ts` export).
     * @param host  - The element that uses the styles. Pass it once the element is attached,
     *                for example in `ngOnInit`, so that its shadow root can be found.
     *
     * @example
     * ```typescript
     * public ngOnInit(): void {
     *     inject(IgxStylesRegistrar).register(STYLES_ID, MY_COMPONENT_CSS, this.elementRef.nativeElement);
     * }
     * ```
     */
    public register(id: symbol, css: string, host?: Node): void {
        let registry = _registries.get(this._document);

        if (!registry) {
            registry = new Map<symbol, CSSStyleSheet | null>();
            _registries.set(this._document, registry);
        }

        if (!registry.has(id)) {
            if (this._platform.isBrowser) {
                const sheet = new CSSStyleSheet();
                sheet.replaceSync(css);
                registry.set(id, sheet);
                this._document.adoptedStyleSheets = [...this._document.adoptedStyleSheets, sheet];
            } else {
                registry.set(id, null);
                const style = this._document.createElement('style');
                style.textContent = css;
                this._document.head?.appendChild(style);
            }
        }

        const sheet = registry.get(id);

        // Only the browser has a stylesheet to adopt. The DOM of the server does not implement `getRootNode`.
        if (!sheet || !host) {
            return;
        }

        const root = host.getRootNode();

        if (root instanceof ShadowRoot && !root.adoptedStyleSheets.includes(sheet)) {
            root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        }
    }

    /**
     * Keeps the components' styles in the document for the application's lifetime, through a
     * detached instance of each. Otherwise Angular removes them with the last instance and
     * re-inserts them with the next one, restyling the page each time.
     *
     * @param components - The components whose styles to retain.
     *
     * @example
     * ```typescript
     * inject(IgxStylesRegistrar).retain(IgxBadgeComponent, IgxChipComponent);
     * ```
     */
    public retain(...components: Type<unknown>[]): void {
        const appRef = this._injector.get(ApplicationRef);
        let refs = _retained.get(appRef);

        if (!refs) {
            refs = new Map();
            _retained.set(appRef, refs);
            appRef.onDestroy(() => {
                _retained.get(appRef)?.forEach(ref => ref.destroy());
                _retained.delete(appRef);
            });
        }

        for (const type of components) {
            if (!refs.has(type)) {
                refs.set(type, createComponent(type, { environmentInjector: this._injector }));
            }
        }
    }
}
