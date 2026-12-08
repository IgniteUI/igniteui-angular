import { ElementRef, Injectable, inject } from '@angular/core';
import {
    IgxKeyBindingsService,
    IgxSingleTabStopService,
    arrowDown,
    arrowLeft,
    arrowRight,
    arrowUp,
    escapeKey,
    f2Key,
    getTabbableElements,
    isComposite,
    isFromArrowKeyControl,
    isLeftToRight
} from 'igniteui-angular/core';
import { eventNode } from './list.common';

const ARROW_KEYS = new Set<string>([arrowUp, arrowDown, arrowLeft, arrowRight]);

/** The keys that go back from a control to its row. */
const RETURN_KEYS: readonly string[] = [escapeKey, f2Key];

/**
 * @hidden
 * Whether a key goes back from a control to its row: Escape or F2.
 *
 * @param event - The key event.
 * @returns `true` for Escape and F2.
 *
 * @example
 * ```typescript
 * if (target === row) {
 *     return returnsToRow(event);
 * }
 * ```
 */
export function returnsToRow(event: KeyboardEvent): boolean {
    return RETURN_KEYS.includes(event.key);
}

/**
 * The configuration of an {@link IgxListGrid}.
 *
 * @hidden @internal
 */
export interface IgxListGridOptions {
    /** Whether the list runs the grid mode. */
    active: () => boolean;
    /** The own row that is `node` or holds it. The host of an empty list is the row of its message. */
    rowOf: (node: Node) => HTMLElement | undefined;
    /** Focuses a row, or a control at `entry`, the element that Tab enters it on. */
    focus: (control: HTMLElement, entry: HTMLElement) => void;
    /** The row that Tab and Shift+Tab enter the list on. */
    tabStop: () => HTMLElement;
}

/**
 * The grid mode of a list, the counterpart of `ListGrid` in `igc-list`: Right/Left move through
 * the controls of a row, Escape/F2 go back to it, and Tab leaves the list. A composite, such as
 * a toolbar or a nested list, is one control, entered at its own tab stop.
 *
 * @remarks
 * Unlike `igc-list`, it keeps the `tabindex` of the controls and handles Tab with
 * {@link IgxSingleTabStopService}. Provide it on the list and configure it after the roving focus.
 *
 * @hidden @internal
 */
@Injectable()
export class IgxListGrid {
    private readonly _host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly _keyBindings = inject(IgxKeyBindingsService, { self: true });
    private readonly _singleTabStop = inject(IgxSingleTabStopService, { self: true });

    private _options?: IgxListGridOptions;

    /**
     * Whether Tab is moving the focus on its way out of the list, so the list can ignore that focus.
     *
     * @returns `true` during the focus move.
     *
     * @example
     * ```typescript
     * if (this._grid.leaving) {
     *     return;
     * }
     * ```
     */
    public get leaving(): boolean {
        return this._singleTabStop.leaving;
    }

    /**
     * Binds the grid keys and the Tab handling. Call it once.
     *
     * @param options - The rows and the focus of the list.
     * @returns The grid, for chaining.
     *
     * @example
     * ```typescript
     * inject(IgxListGrid).configure({
     *     active: () => this.isGrid,
     *     rowOf: (node) => this.rowOf(node),
     *     focus: (control, entry) => entry.focus(),
     *     tabStop: () => this.tabStop
     * });
     * ```
     */
    public configure(options: IgxListGridOptions): this {
        if (this._options) {
            return this;
        }
        this._options = options;

        const grid = { when: options.active };
        // Right and Left on a row without controls keep their default, so a list around it can take them.
        const arrows = { ...grid, preventDefault: false };

        this._keyBindings
            .set(arrowLeft, (event) => this.moveInRow(event, -1), arrows)
            .set(arrowRight, (event) => this.moveInRow(event, 1), arrows);
        for (const key of RETURN_KEYS) {
            this._keyBindings.set(key, (event) => this.returnToRow(event), grid);
        }

        this._singleTabStop.configure({ when: options.active, tabStop: options.tabStop });
        return this;
    }

    /**
     * Whether a key on a control of `row` stays with the control: every key
     * but Escape, F2 and the arrows, and the arrows that the control keeps.
     *
     * @param event - The key event, during its dispatch.
     * @param row - The row of the control.
     * @returns `true` when the list leaves the key alone.
     *
     * @example
     * ```typescript
     * skip: (_, event) => target !== row && this._grid.leavesToControl(event, row)
     * ```
     */
    public leavesToControl(event: KeyboardEvent, row: HTMLElement): boolean {
        if (returnsToRow(event)) {
            return false;
        }
        return !ARROW_KEYS.has(event.key) || isFromArrowKeyControl(event, row);
    }

    /** The outermost composite between `element`, included, and `row`. */
    private outermostComposite(element: HTMLElement, row: HTMLElement): HTMLElement | null {
        let composite: HTMLElement | null = null;
        for (let node: HTMLElement | null = element; node && node !== row; node = node.parentElement) {
            if (isComposite(node)) {
                composite = node;
            }
        }
        return composite;
    }

    /** The controls of a row in order, each with the element that Tab enters it on. A composite counts as one. */
    private controlsOf(row: HTMLElement): Map<HTMLElement, HTMLElement> {
        const controls = new Map<HTMLElement, HTMLElement>();
        for (const element of getTabbableElements(row)) {
            const control = this.outermostComposite(element, row) ?? element;
            if (!controls.has(control)) {
                controls.set(control, element);
            }
        }
        return controls;
    }

    private rowOfEvent(event: KeyboardEvent): { target: Node; row: HTMLElement } | undefined {
        const target = eventNode(event);
        const row = target && this._options!.rowOf(target);
        return target && row ? { target, row } : undefined;
    }

    /** Moves between a row and its controls, around the ends. */
    private moveInRow(event: KeyboardEvent, delta: -1 | 1) {
        const found = this.rowOfEvent(event);
        const controls = found ? this.controlsOf(found.row) : null;
        if (!found || !controls?.size) {
            return;
        }
        event.preventDefault();
        // 0 is the row, also for a focused element outside the controls.
        const stops = [found.row, ...controls.keys()];
        const index = stops.findLastIndex(stop => stop.contains(found.target));
        const step = isLeftToRight(this._host) ? delta : -delta;
        const next = stops[(index + step + stops.length) % stops.length];
        this._options!.focus(next, controls.get(next) ?? next);
    }

    private returnToRow(event: KeyboardEvent) {
        this.rowOfEvent(event)?.row.focus();
    }
}
