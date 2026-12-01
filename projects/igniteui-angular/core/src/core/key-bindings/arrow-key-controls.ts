/** The input types whose value or caret the arrow keys change. */
const ARROW_KEY_INPUT_TYPES = new Set([
    'text', 'search', 'email', 'url', 'tel', 'password', 'number',
    'date', 'datetime-local', 'month', 'time', 'week', 'range', 'radio'
]);

/** The roles of the controls that use every arrow key, such as a slider. */
const ARROW_KEY_ROLES = new Set(['textbox', 'searchbox', 'combobox', 'slider', 'spinbutton', 'radio']);

type Orientation = 'horizontal' | 'vertical';

/** The composite roles, by their orientation without `aria-orientation`, as in WAI-ARIA. */
const COMPOSITE_ROLES = new Map<string, Orientation | null>([
    ['grid', null],
    ['listbox', 'vertical'],
    ['menu', 'vertical'],
    ['menubar', 'horizontal'],
    ['radiogroup', null],
    ['tablist', 'horizontal'],
    ['toolbar', 'horizontal'],
    ['tree', 'vertical'],
    ['treegrid', null]
]);

const ORIENTATION_KEYS: Partial<Record<string, readonly string[]>> = {
    horizontal: ['ArrowLeft', 'ArrowRight'],
    vertical: ['ArrowUp', 'ArrowDown']
};

/** The role of `element`. Only the first token counts, as it is the role that assistive technology uses when it supports it. */
function roleOf(element: Element): string {
    return element.getAttribute('role')?.trim().split(/\s+/)[0] ?? '';
}

/**
 * Whether `element` uses every arrow key itself: a text-like input, a
 * textarea, a select, editable content, or an element with the role of such
 * a control, such as a slider.
 *
 * @remarks
 * A composite widget, such as a toolbar, does not count. See {@link isComposite}.
 *
 * @param element - The element to check.
 * @returns `true` when the element handles the arrow keys itself.
 *
 * @example
 * ```typescript
 * if (!usesArrowKeys(target)) {
 *     this.moveToNextItem();
 * }
 * ```
 *
 * @hidden @internal
 */
export function usesArrowKeys(element: Element): boolean {
    if (element instanceof HTMLInputElement) {
        return ARROW_KEY_INPUT_TYPES.has(element.type);
    }
    if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
        return true;
    }
    if (element instanceof HTMLElement && element.isContentEditable) {
        return true;
    }
    return ARROW_KEY_ROLES.has(roleOf(element));
}

/**
 * Whether `element` is a composite widget, such as a toolbar, tabs or a
 * listbox, which moves the focus among its own items.
 *
 * @remarks
 * A container that navigates with the arrow keys treats a composite as one
 * control: it enters the composite at its own tab stop, and leaves it the
 * arrow keys that it handles or that follow its `aria-orientation`.
 *
 * @param element - The element to check.
 * @returns `true` for the roles `grid`, `listbox`, `menu`, `menubar`, `radiogroup`, `tablist`, `toolbar`, `tree` and `treegrid`.
 *
 * @example
 * ```typescript
 * if (isComposite(element)) {
 *     controls.add(element);
 * }
 * ```
 *
 * @hidden @internal
 */
export function isComposite(element: Element): boolean {
    return COMPOSITE_ROLES.has(roleOf(element));
}

/** Whether `element` keeps the arrow `key`: a control that uses the arrow keys keeps all, a composite those of its orientation. */
function keepsArrowKey(element: Element, key: string): boolean {
    if (usesArrowKeys(element)) {
        return true;
    }
    const role = roleOf(element);
    if (!COMPOSITE_ROLES.has(role)) {
        return false;
    }
    const orientation = element.getAttribute('aria-orientation') ?? COMPOSITE_ROLES.get(role);
    return !!orientation && !!ORIENTATION_KEYS[orientation]?.includes(key);
}

/**
 * Whether an arrow key comes from a control that keeps it, so a container
 * that navigates with the arrow keys must leave the key to the control.
 *
 * @remarks
 * A control that uses the arrow keys, such as a text field, keeps all of
 * them. A composite, such as horizontal tabs, keeps those of its orientation,
 * and the container takes the others. A key that a control handled is left
 * to it too, which the container checks through `defaultPrevented`.
 *
 * Checks the elements between the target and `scope`, without `scope`
 * itself, along the composed path of the event, so a control in a shadow
 * root counts too. Call it while the event is dispatched, as the path is
 * empty afterwards.
 *
 * @param event - The keyboard event, during its dispatch.
 * @param scope - The container that handles the event, such as a list.
 * @returns `true` when an element on the path keeps the key.
 *
 * @example
 * ```typescript
 * keyBindings.configure({ skip: (_, event) => isFromArrowKeyControl(event, this.element) });
 * ```
 *
 * @hidden @internal
 */
export function isFromArrowKeyControl(event: KeyboardEvent, scope: Element): boolean {
    for (const node of event.composedPath()) {
        if (node === scope) {
            return false;
        }
        if (node instanceof Element && keepsArrowKey(node, event.key)) {
            return true;
        }
    }
    return false;
}
