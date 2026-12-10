import { IGridSearchHooks } from '../grids/core/src/grid-search-hooks';

/**
 * Grid search hooks for tests: a slice searches a fixed number of records, and the next slice runs only when the test
 * calls `runNextSlice()` or `runAllSlices()`. With the default (no limit) the whole search runs in the first slice,
 * inside the call, so a spec that does not await the search stays synchronous.
 */
export class ManualGridSearchHooks implements IGridSearchHooks {
    public readonly canSchedule = true;
    private queue: (() => void)[] = [];

    constructor(public recordsPerSlice = Infinity) { }

    /** The number of slices waiting to run. */
    public get pendingSlices() {
        return this.queue.length;
    }

    public startSlice() {
        const limit = this.recordsPerSlice;
        return (searched: number) => searched >= limit;
    }

    public schedule(slice: () => void) {
        this.queue.push(slice);
    }

    public runNextSlice() {
        this.queue.shift()?.();
    }

    public runAllSlices() {
        while (this.queue.length) {
            this.runNextSlice();
        }
    }
}
