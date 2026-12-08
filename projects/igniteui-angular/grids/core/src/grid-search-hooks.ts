import { InjectionToken, NgZone } from '@angular/core';

/**
 * @hidden @internal
 * Splits the grid search into slices.
 */
export interface IGridSearchHooks {
    /** When `false`, the whole search runs in the first call. */
    readonly canSchedule: boolean;
    /** Starts a slice. The returned function gets the records searched in it and returns `true` to stop. */
    startSlice(): (searched: number) => boolean;
    /** Runs the next slice later. */
    schedule(slice: () => void): void;
    dispose?(): void;
}

/**
 * @hidden @internal
 * Replaces the search hooks, in tests.
 */
export const IGX_GRID_SEARCH_HOOKS = /*@__PURE__*/new InjectionToken<IGridSearchHooks>('IGX_GRID_SEARCH_HOOKS');

const SEARCH_SLICE_MS = 8;
/** Records between two time checks. */
const SEARCH_SLICE_CHECK_RECORDS = 16;

/**
 * @hidden @internal
 * Each slice is started by a `MessageChannel` message.
 */
export class DefaultGridSearchHooks implements IGridSearchHooks {
    public readonly canSchedule: boolean;
    private channel: MessageChannel | null = null;
    private next: (() => void) | null = null;

    constructor(private zone: NgZone, isBrowser: boolean) {
        this.canSchedule = isBrowser && typeof MessageChannel !== 'undefined';
    }

    public startSlice() {
        const deadline = performance.now() + SEARCH_SLICE_MS;
        return (searched: number) => searched % SEARCH_SLICE_CHECK_RECORDS === 0 && performance.now() >= deadline;
    }

    public schedule(slice: () => void) {
        if (!this.channel) {
            const channel = new MessageChannel();
            // so that the slices do not run change detection
            this.zone.runOutsideAngular(() => {
                channel.port1.onmessage = () => {
                    const next = this.next;
                    this.next = null;
                    next?.();
                };
            });
            this.channel = channel;
        }
        this.next = slice;
        this.channel.port2.postMessage(null);
    }

    public dispose() {
        this.next = null;
        this.channel?.port1.close();
        this.channel?.port2.close();
        this.channel = null;
    }
}
