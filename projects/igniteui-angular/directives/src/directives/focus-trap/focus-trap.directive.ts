import { DestroyRef, Directive, ElementRef, Injector, Input, booleanAttribute, inject } from '@angular/core';
import { IgxKeyBindingsService, altKey, getTabbableElements, shiftKey, tabKey } from 'igniteui-angular/core';

@Directive({
    selector: '[igxFocusTrap]'
})
export class IgxFocusTrapDirective {
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    /**
     * The focus trap has its own key bindings instance. The trap can be placed on the host of a component that
     * provides and configures the element's instance (e.g. `<igx-calendar igxFocusTrap>`), and the two must not
     * share a configuration or bindings. The child injector resolves the element, the change detector and the
     * rest from the directive's injector.
     */
    private readonly _keyBindingsInjector = Injector.create({
        providers: [IgxKeyBindingsService],
        parent: inject(Injector)
    });
    private readonly _keyBindings = this._keyBindingsInjector.get(IgxKeyBindingsService);

    /** @hidden */
    public get element(): HTMLElement {
        return this.elementRef.nativeElement;
    }

    /**
     * Sets whether the Tab key focus is trapped within the element.
     *
     * @example
     * ```html
     * <div igxFocusTrap="true"></div>
     * ```
     */
    @Input({ alias: 'igxFocusTrap', transform: booleanAttribute })
    public focusTrap = true;

    constructor() {
        // The service removes its listeners when its injector is destroyed, which is not the directive's.
        inject(DestroyRef).onDestroy(() => this._keyBindingsInjector.destroy());

        const moveFocus = (event: KeyboardEvent) => this.moveFocus(event.shiftKey);

        this._keyBindings
            .configure({ skip: () => !this.focusTrap, bindingDefaults: { repeat: true } })
            .set(tabKey, moveFocus)
            .set([shiftKey, tabKey], moveFocus)
            .set([altKey, tabKey], moveFocus)
            .set([altKey, shiftKey, tabKey], moveFocus);
    }

    private moveFocus(backwards: boolean): void {
        const elements = getTabbableElements(this.element);
        const next = elements.length ? this.getNextElement(elements, backwards) : this.element;
        next.focus();
    }

    /**
     * Returns the element after (or before, when moving backwards) the focused element in DOM order,
     * wrapping around at the boundaries of the focus trap.
     */
    private getNextElement(elements: HTMLElement[], backwards: boolean): HTMLElement {
        // The active element of the trap's root is either the focused element or the shadow host containing it
        const root = this.element.getRootNode() as Document | ShadowRoot;
        const focused = root.activeElement ?? this.element;

        if (backwards) {
            return elements.findLast(element => focused.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING)
                ?? elements[elements.length - 1];
        }
        return elements.find(element => focused.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
            ?? elements[0];
    }
}
