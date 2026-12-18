import { inject, Injectable, NgZone, OnDestroy } from '@angular/core';
import { columnFieldPath, ColumnType, compareMaps, DataUtil, DefaultMergeStrategy, IGridMergeStrategy, IGroupByRecord, PlatformUtil, resolveNestedPath } from 'igniteui-angular/core';
import { IActiveHighlightInfo, IBaseSearchInfo, IgxTextHighlightService } from 'igniteui-angular/directives';
import type { GridType } from './common/grid.interface';
import { IGridSearchResult, ISearchInfo, ISearchProgressEventArgs } from './common/events';
import { IgxGridCellComponent } from './cell.component';
import { DefaultGridSearchHooks, IGX_GRID_SEARCH_HOOKS } from './grid-search-hooks';

/** The `searchProgress` throttle, in ms. */
const SEARCH_PROGRESS_INTERVAL_MS = 100;
/** Shared by all matches; never modified. */
const PINNED_MATCH_METADATA = new Map<string, boolean>([['pinned', true]]);
const UNPINNED_MATCH_METADATA = new Map<string, boolean>([['pinned', false]]);

interface IMatchInfoCache {
    row: any;
    index: number;
    column: string;
    metadata: Map<string, boolean>;
}

interface ISearchColumn {
    field: string;
    value: (record: any) => unknown;
}

/**
 * The match to activate when it is found.
 * - `position`: an index, from the end when `fromEnd` is set (-1 is the last match).
 * - `restore`: the match active before a restart, moved by `delta` navigations; `fallback` is used if it is gone.
 */
type SearchTarget =
    { kind: 'position', position: number, fromEnd: boolean, scroll: boolean } |
    { kind: 'restore', match: IActiveHighlightInfo | null, fallback: number, delta: number, checked: number, scroll: boolean };

/** One search text with its options. Its promises survive restarts. */
interface ISearchSession {
    waiters: ((result: IGridSearchResult) => void)[];
    cancelled: boolean;
}

interface ISearchScan {
    data: any[];
    columns: ISearchColumn[];
    signature: string;
    mergeStrategy: IGridMergeStrategy | null;
    /** With merging: expanded rows are followed by a detail or child grid row, which starts a new merge. */
    expansionStates: Map<any, boolean> | null;
    text: string;
    caseSensitive: boolean;
    exactMatch: boolean;
    matches: IMatchInfoCache[];
    cursor: number;
    done: boolean;
    merge: SearchMergeState | null;
}

/** The tree grid's merge strategies compare tree records, not data records. */
function getMergeRecordMapper(grid: GridType): (record: any) => any {
    if (grid.type !== 'tree') {
        return record => record;
    }
    return record => {
        const id = grid.gridAPI.get_row_id(record);
        return grid.processedRecords?.get(id) ?? grid.records?.get(id) ?? record;
    };
}

/** The records in the active rows, which the grid does not merge, by area. */
interface IActiveRecords {
    pinned: Set<any>;
    body: Set<any>;
}

/** Whether an expanded record is followed by a detail or child grid row, which starts a new merge. */
function hasRowsAfterExpanded(grid: GridType): boolean {
    return grid.type === 'hierarchical' || (grid.type === 'flat' && grid.hasDetails);
}

/** The first record of each group: a group row is displayed before it, which starts a new merge. */
function getGroupStarts(grid: GridType): Set<any> | null {
    if (!grid.groupingExpressions?.length || !grid.groupsRecords?.length) {
        return null;
    }
    const starts = new Set<any>();
    const visit = (groups: IGroupByRecord[]) => {
        for (const group of groups) {
            if (group.groups?.length) {
                visit(group.groups);
            } else if (group.records.length) {
                starts.add(group.records[0]);
            }
        }
    };
    visit(grid.groupsRecords);
    return starts;
}

/**
 * Which cells are hidden by merged ranges, merged as the grid displays them: pinned rows apart, per page, a new
 * merge after group, detail and child grid rows, active rows not merged. Rows must be visited in order.
 */
class SearchMergeState {
    /** The fields hidden by a merge in the current row. */
    public readonly placeholders = new Set<string>();
    private readonly builtIn: boolean;
    private readonly pinnedLength: number;
    private readonly groupStarts: Set<any> | null;
    private readonly expandable: boolean;
    private prev: any = null;
    private prevGhost = false;
    private prevBlock = NaN;
    private chunkStart = 0;
    private chunkEnd = 0;
    private chunk: any[] | null = null;
    private toMergeRecord: (record: any) => any;

    constructor(
        private grid: GridType,
        private data: any[],
        private columns: ColumnType[],
        private strategy: IGridMergeStrategy,
        private active: IActiveRecords,
        private pageSize: number
    ) {
        this.builtIn = strategy.merge === DefaultMergeStrategy.prototype.merge;
        this.toMergeRecord = getMergeRecordMapper(grid);
        this.pinnedLength = this.getPinnedLength();
        this.groupStarts = getGroupStarts(grid);
        this.expandable = hasRowsAfterExpanded(grid);
    }

    public advance(rowIndex: number) {
        this.placeholders.clear();
        if (this.builtIn) {
            this.compareWithPrevious(rowIndex);
        } else {
            this.readMergedChunk(rowIndex);
        }
    }

    /** The built-in strategy: compare with the previous record, without `merge()`. */
    private compareWithPrevious(rowIndex: number) {
        const block = this.getBlock(rowIndex);
        if (block !== this.prevBlock || this.startsMerge(rowIndex, block)) {
            this.prev = null;
            this.prevBlock = block;
        }
        if (this.isActive(rowIndex, block)) {
            this.prev = null;
            return;
        }
        const record = this.toMergeRecord(this.data[rowIndex]);
        const ghost = this.isGhost(rowIndex);
        if (this.prev !== null && this.prevGhost === ghost) {
            for (const col of this.columns) {
                const comparer = (col.mergingComparer ?? this.strategy.comparer) as MergeComparer;
                if (comparer.call(this.strategy, this.prev, record, col.field, isDate(col), isTime(col))) {
                    this.placeholders.add(col.field);
                }
            }
        }
        this.prev = record;
        this.prevGhost = ghost;
    }

    /** A custom strategy: `merge()` the block or page of the row. */
    private readMergedChunk(rowIndex: number) {
        if (!this.chunk || rowIndex < this.chunkStart || rowIndex >= this.chunkEnd) {
            const block = this.getBlock(rowIndex);
            let end = rowIndex + 1;
            while (end < this.data.length && this.getBlock(end) === block && !this.startsMerge(end, block)) {
                end++;
            }
            const records = [];
            for (let i = rowIndex; i < end; i++) {
                const record = this.toMergeRecord(this.data[i]);
                records.push(this.isGhost(i) ? { recordRef: record, ghostRecord: true } : record);
            }
            const active: number[] = [];
            for (let i = rowIndex; i < end; i++) {
                if (this.isActive(i, block)) {
                    active.push(i - rowIndex);
                }
            }
            this.chunk = DataUtil.merge(records, this.columns, this.strategy, active, this.grid);
            this.chunkStart = rowIndex;
            this.chunkEnd = end;
        }
        const merged = this.chunk[rowIndex - this.chunkStart];
        for (const col of this.columns) {
            if (merged?.cellMergeMeta?.get(col.field)?.root) {
                this.placeholders.add(col.field);
            }
        }
    }

    /** A group, detail or child grid row is displayed before the row. */
    private startsMerge(rowIndex: number, block: number) {
        if (block === -1) {
            return false;
        }
        if (this.groupStarts?.has(this.data[rowIndex])) {
            return true;
        }
        return this.expandable && rowIndex > 0 && this.getBlock(rowIndex - 1) === block &&
            this.grid.gridAPI.get_row_expansion_state(this.data[rowIndex - 1]);
    }

    private isActive(rowIndex: number, block: number) {
        return (block === -1 ? this.active.pinned : this.active.body).has(this.data[rowIndex]);
    }

    /** -1 for pinned rows, otherwise the page (0 without paging). */
    private getBlock(rowIndex: number): number {
        const top = this.grid.isRowPinningToTop;
        const length = this.data.length;
        if (top ? rowIndex < this.pinnedLength : rowIndex >= length - this.pinnedLength) {
            return -1;
        }
        const bodyIndex = top ? rowIndex - this.pinnedLength : rowIndex;
        return this.pageSize ? Math.floor(bodyIndex / this.pageSize) : 0;
    }

    /** Ghost rows of pinned records do not merge. */
    private isGhost(rowIndex: number) {
        return this.grid.hasPinnedRecords && this.getBlock(rowIndex) !== -1 && this.grid.isRecordPinned(this.data[rowIndex]);
    }

    private getPinnedLength() {
        if (!this.grid.hasPinnedRecords) {
            return 0;
        }
        const length = this.data.length;
        const top = this.grid.isRowPinningToTop;
        let count = 0;
        while (count < length && this.grid.isRecordPinnedByIndex(top ? count : length - 1 - count)) {
            count++;
        }
        return count;
    }
}

type MergeComparer = (prevRecord: any, record: any, field: string, isDate?: boolean, isTime?: boolean) => boolean;

function isDate(col: ColumnType) {
    return col.dataType === 'date' || col.dataType === 'dateTime';
}

function isTime(col: ColumnType) {
    return col.dataType === 'time' || col.dataType === 'dateTime';
}

function createSearchInfo(searchText = '', caseSensitive = false, exactMatch = false): ISearchInfo {
    return {
        searchText,
        caseSensitive,
        exactMatch,
        activeMatchIndex: 0,
        matchInfoCache: [],
        matchCount: 0,
        content: '',
        complete: true
    };
}

function createCellSearchInfo(searchText = '', caseSensitive = false, exactMatch = false): IBaseSearchInfo {
    return { searchText, caseSensitive, exactMatch, matchCount: 0, content: '' };
}

/**
 * @hidden @internal
 * The grid search, in slices between frames. Each grid provides its own.
 */
@Injectable()
export class IgxGridSearchService implements OnDestroy {
    /** Set in the grid's `ngOnInit`. */
    public grid!: GridType;

    private zone = inject(NgZone);
    private textHighlightService = inject(IgxTextHighlightService);
    private hooks = inject(IGX_GRID_SEARCH_HOOKS, { optional: true }) ??
        new DefaultGridSearchHooks(this.zone, inject(PlatformUtil).isBrowser);

    private _info = createSearchInfo();
    private _cellInfo = createCellSearchInfo();
    private session: ISearchSession = { waiters: [], cancelled: false };
    private scan: ISearchScan | null = null;
    private target: SearchTarget | null = null;
    private lastProgress = -Infinity;
    private destroyed = false;
    private pendingRestart: { updateActiveInfo: boolean } | null = null;
    /**
     * Set by the deprecated synchronous methods: the search and its restarts search all records in the call, as
     * before the search was sliced. The asynchronous methods clear it.
     */
    private blocking = false;

    /** The public `lastSearchInfo`. */
    public get info(): ISearchInfo {
        return this._info;
    }

    /** What the cells bind: the text and options, without the matches. */
    public get cellInfo(): IBaseSearchInfo {
        return this._cellInfo;
    }

    /**
     * `findNext` (1) and `findPrev` (-1). With `blocking`, all records are searched in the call and the returned
     * promise is already resolved.
     */
    public find(text: string, increment: number, caseSensitive?: boolean, exactMatch?: boolean, blocking = false): Promise<IGridSearchResult> {
        const caseSensitiveResolved = !!caseSensitive;
        const exactMatchResolved = !!exactMatch;
        // the grid is not set before its ngOnInit
        if (!this.grid?.rowList) {
            return Promise.resolve(this.createResult(createSearchInfo(text ?? '', caseSensitiveResolved, exactMatchResolved), false));
        }

        this.blocking = blocking;
        this.grid.crudService.endEdit(false);

        if (!text) {
            this.grid.clearSearch();
            return Promise.resolve(this.createResult(this._info, false));
        }

        const info = this._info;
        const sameSearch = info.searchText === text && info.caseSensitive === caseSensitiveResolved && info.exactMatch === exactMatchResolved;
        const pendingRestart = this.pendingRestart;
        if (sameSearch && pendingRestart) {
            // navigate over the current data, not the scan the grid's change replaces
            this.restart(pendingRestart.updateActiveInfo);
        }
        if (!sameSearch || !this.scan) {
            this.cancel();
            this._info = createSearchInfo(text, caseSensitiveResolved, exactMatchResolved);
            this._cellInfo = createCellSearchInfo(text, caseSensitiveResolved, exactMatchResolved);
            this.session = { waiters: [], cancelled: false };
            this.target = { kind: 'position', position: 0, fromEnd: false, scroll: true };
            this.highlightRenderedCells(text, caseSensitiveResolved, exactMatchResolved);
            this.startScan(true);
        } else {
            if (blocking && !this.scan.done) {
                this.completeScan(this.scan);
            }
            this.navigate(increment);
        }

        return this.waitForResult();
    }

    /** `refreshSearch()`: always rescans. With `blocking`, in the call. */
    public refresh(updateActiveInfo?: boolean, endEdit = true, blocking = false): Promise<IGridSearchResult> {
        if (!this._info.searchText || !this.grid?.rowList) {
            return Promise.resolve(this.createResult(this._info, false));
        }
        this.blocking = blocking;
        if (endEdit) {
            this.grid.crudService.endEdit(false);
        }
        this.restart(!!updateActiveInfo);
        return this.waitForResult();
    }

    /** After a change made by the grid. With `rescan` false, restarts only if the data or the columns changed. */
    public update(updateActiveInfo?: boolean, endEdit = true, rescan = true) {
        if (!this._info.searchText || !this.grid.rowList) {
            return;
        }
        if (endEdit) {
            this.grid.crudService.endEdit(false);
        }
        if (this.blocking) {
            // as before the search was sliced: rescan in the call, also when nothing changed
            this.restart(!!updateActiveInfo);
            return;
        }
        const scan = this.scan;
        if (!rescan && scan && this.isSameScan(scan)) {
            if (scan.done && !this.target && this._info.matchCount > 0) {
                // the active cell may have been rendered again
                this.activate(this._info.activeMatchIndex, false);
            }
            return;
        }
        this.scheduleRestart(!!updateActiveInfo);
    }

    /** `clearSearch()`: its promises resolve as cancelled. */
    public clear() {
        this.pendingRestart = null;
        this.cancel();
        this.scan = null;
        this.target = null;
        this._info = createSearchInfo();
        this._cellInfo = createCellSearchInfo();
    }

    public ngOnDestroy() {
        this.clear();
        this.destroyed = true;
        this.hooks.dispose?.();
    }

    private navigate(increment: number) {
        const target = this.target;
        if (!target) {
            const position = this._info.activeMatchIndex + increment;
            this.target = position < 0 ?
                { kind: 'position', position: -1, fromEnd: true, scroll: true } :
                { kind: 'position', position, fromEnd: false, scroll: true };
        } else if (target.kind === 'restore') {
            target.delta += increment;
            target.scroll = true;
        } else {
            target.position += increment;
            target.scroll = true;
            if (!target.fromEnd && target.position < 0) {
                // findPrev from the first match: the last one
                target.fromEnd = true;
                target.position = -1;
            } else if (target.fromEnd && target.position >= 0) {
                // findNext from the last match: the first one
                target.fromEnd = false;
                target.position = 0;
            }
        }
        const scan = this.scan!;
        const index = this.pickTarget(scan);
        if (index !== undefined) {
            this.applyTarget(index);
        }
    }

    private scheduleRestart(updateActiveInfo: boolean) {
        const pending = this.pendingRestart;
        if (pending) {
            // one restart for several changes: restore the active match by its cell if any change asks for it
            pending.updateActiveInfo = pending.updateActiveInfo || updateActiveInfo;
            return;
        }
        this.pendingRestart = { updateActiveInfo };
        queueMicrotask(() => {
            const restart = this.pendingRestart;
            if (!restart || this.destroyed) {
                return;
            }
            this.pendingRestart = null;
            this.zone.run(() => {
                this.restart(restart.updateActiveInfo);
                this.grid.notifyChanges();
            });
        });
    }

    /**
     * Rescans, keeping the active match. A pending jump counts from the active match, so it moves as many matches
     * from the same cell in the new data; a jump to the last match goes to the last one in the new data.
     */
    private restart(updateActiveInfo: boolean) {
        const target = this.target;
        if (target?.kind === 'restore') {
            target.checked = 0;
        } else if (!target) {
            this.target = this.createRestoreTarget(updateActiveInfo, 0, false);
        } else if (!target.fromEnd) {
            const active = this.textHighlightService.highlightGroupsMap.get(this.grid.id);
            // without an active match, the jump is to the first match of a new search
            if (active && active.row !== undefined) {
                const delta = target.position - this._info.activeMatchIndex;
                this.target = this.createRestoreTarget(updateActiveInfo, delta, target.scroll);
            }
        }
        this.startScan(false);
    }

    /** The active match, by its cell when `updateActiveInfo`, otherwise by its index, moved by `delta` matches. */
    private createRestoreTarget(updateActiveInfo: boolean, delta: number, scroll: boolean): SearchTarget {
        const active = updateActiveInfo ? this.textHighlightService.highlightGroupsMap.get(this.grid.id) : null;
        return {
            kind: 'restore',
            match: active && active.row !== undefined ? active : null,
            fallback: this._info.activeMatchIndex,
            delta,
            checked: 0,
            scroll
        };
    }

    private startScan(newSearch: boolean) {
        this.pendingRestart = null;
        const info = this._info;
        const grid = this.grid;
        const data = grid.filteredSortedData ?? [];
        const columns = this.getColumns();
        const scan: ISearchScan = {
            data,
            columns,
            signature: this.getSignature(columns),
            mergeStrategy: grid.columnsToMerge.length ? grid.mergeStrategy : null,
            expansionStates: this.getMergeExpansionStates(),
            text: info.caseSensitive ? info.searchText : info.searchText.toLowerCase(),
            caseSensitive: info.caseSensitive,
            exactMatch: info.exactMatch,
            matches: [],
            cursor: 0,
            done: false,
            merge: grid.columnsToMerge.length ?
                new SearchMergeState(grid, data, grid.columnsToMerge, grid.mergeStrategy, this.getActiveRecords(), this.getMergePageSize()) :
                null
        };
        this.scan = scan;
        this.lastProgress = -Infinity;
        info.matchInfoCache = scan.matches;
        info.matchCount = 0;
        info.complete = false;

        this.runSlice(scan, this.blocking || !this.hooks.canSchedule);

        const index = this.pickTarget(scan);
        if (index !== undefined) {
            this.applyTarget(index);
        } else if (newSearch) {
            // the active match belongs to the previous search
            this.textHighlightService.clearActiveHighlight(grid.id);
        }
        if (scan.done) {
            this.finish();
        } else {
            this.reportProgress(false);
            this.scheduleSlice(scan);
        }
    }

    private scheduleSlice(scan: ISearchScan) {
        this.hooks.schedule(() => this.onSlice(scan));
    }

    private onSlice(scan: ISearchScan) {
        // done: a blocking call searched the rest of the records
        if (this.scan !== scan || scan.done || this.destroyed || this.pendingRestart) {
            return;
        }
        this.runSlice(scan, false);
        const index = this.pickTarget(scan);
        if (index !== undefined || scan.done) {
            this.zone.run(() => {
                if (index !== undefined) {
                    this.applyTarget(index);
                    this.grid.notifyChanges();
                }
                if (scan.done) {
                    this.finish();
                } else {
                    // a pending match was activated
                    this.reportProgress(true);
                }
            });
        } else {
            this.reportProgress(false);
        }
        if (!scan.done) {
            this.scheduleSlice(scan);
        }
    }

    /** Searches the rest of the records in the call. */
    private completeScan(scan: ISearchScan) {
        this.runSlice(scan, true);
        const index = this.pickTarget(scan);
        if (index !== undefined) {
            this.applyTarget(index);
        }
        this.finish();
    }

    private finish() {
        this._info.complete = true;
        this.reportProgress(true);
        this.settle(false);
    }

    /** Its promises resolve as cancelled. */
    private cancel() {
        this.session.cancelled = true;
        if (this.scan && !this.scan.done) {
            this.settle(true);
        }
        this.scan = null;
    }

    private settle(cancelled: boolean) {
        const waiters = this.session.waiters;
        if (!waiters.length) {
            return;
        }
        this.session.waiters = [];
        const result = this.createResult(this._info, cancelled);
        waiters.forEach(resolve => resolve(result));
    }

    private waitForResult(): Promise<IGridSearchResult> {
        if (!this.scan || this.scan.done) {
            return Promise.resolve(this.createResult(this._info, false));
        }
        return new Promise(resolve => this.session.waiters.push(resolve));
    }

    private createResult(info: ISearchInfo, cancelled: boolean): IGridSearchResult {
        return {
            searchText: info.searchText,
            caseSensitive: info.caseSensitive,
            exactMatch: info.exactMatch,
            matchCount: info.matchCount,
            activeMatchIndex: info.activeMatchIndex,
            cancelled
        };
    }

    /** In a microtask: a search can start during change detection (a sort, a lifecycle hook), causing NG0100. */
    private reportProgress(force: boolean) {
        const now = performance.now();
        if (!force && now - this.lastProgress < SEARCH_PROGRESS_INTERVAL_MS) {
            return;
        }
        this.lastProgress = now;
        const session = this.session;
        const info = this._info;
        const args: ISearchProgressEventArgs = {
            searchText: info.searchText,
            matchCount: info.matchCount,
            activeMatchIndex: info.activeMatchIndex,
            complete: !!info.complete
        };
        queueMicrotask(() => {
            if (session.cancelled || this.destroyed) {
                return;
            }
            if (NgZone.isInAngularZone()) {
                this.grid.searchProgress.emit(args);
            } else {
                this.zone.run(() => this.grid.searchProgress.emit(args));
            }
        });
    }

    /** The match index to activate, -1 for no matches, `undefined` while not found (or no target). */
    private pickTarget(scan: ISearchScan): number | undefined {
        let target = this.target;
        if (!target) {
            return undefined;
        }
        const matches = scan.matches;
        const count = matches.length;
        if (target.kind === 'restore') {
            let base: number | undefined;
            if (target.match) {
                const match = target.match;
                for (let i = target.checked; i < count; i++) {
                    const m = matches[i];
                    if (m.column === match.column && m.row === match.row && m.index === match.index &&
                        compareMaps(m.metadata, match.metadata!)) {
                        base = i;
                        break;
                    }
                }
                target.checked = count;
            } else if (target.fallback < count) {
                base = target.fallback;
            }
            if (base === undefined) {
                if (!scan.done) {
                    return undefined;
                }
                base = target.fallback < count ? target.fallback : 0;
            }
            const position = base + target.delta;
            target = position < 0 ?
                { kind: 'position', position, fromEnd: true, scroll: target.scroll } :
                { kind: 'position', position, fromEnd: false, scroll: target.scroll };
            this.target = target;
        }

        let index: number;
        if (!target.fromEnd && target.position < count) {
            index = target.position;
        } else if (!scan.done) {
            return undefined;
        } else if (!count) {
            index = -1;
        } else {
            // wrap around, as moving one match at a time does
            index = ((target.position % count) + count) % count;
        }
        return index;
    }

    private applyTarget(index: number) {
        const scroll = this.target?.scroll ?? false;
        this.target = null;
        if (index === -1) {
            this._info = { ...this._info, activeMatchIndex: 0 };
            this.textHighlightService.clearActiveHighlight(this.grid.id);
        } else {
            this.activate(index, scroll);
        }
    }

    private activate(index: number, scroll: boolean) {
        const match = this.scan!.matches[index];
        this._info = { ...this._info, activeMatchIndex: index };
        if (scroll) {
            this.grid.scrollToSearchMatch(match.row, match.column);
        }
        this.textHighlightService.setActiveHighlight(this.grid.id, {
            column: match.column,
            row: match.row,
            index: match.index,
            metadata: match.metadata
        });
    }

    /** Matches are ordered by row, column, occurrence. */
    private runSlice(scan: ISearchScan, unlimited: boolean) {
        const shouldStop = unlimited ? null : this.hooks.startSlice();
        const { data, columns, text, caseSensitive, exactMatch, matches, merge } = scan;
        const length = data.length;
        let searched = 0;
        while (scan.cursor < length) {
            const rowIndex = scan.cursor++;
            const record = data[rowIndex];
            merge?.advance(rowIndex);
            let metadata: Map<string, boolean> | null = null;
            for (const column of columns) {
                if (merge?.placeholders.has(column.field)) {
                    continue;
                }
                const value = column.value(record);
                if (value === undefined || value === null) {
                    continue;
                }
                const searchValue = caseSensitive ? String(value) : String(value).toLowerCase();
                if (exactMatch) {
                    if (searchValue === text) {
                        metadata ??= this.grid.isRecordPinnedByIndex(rowIndex) ? PINNED_MATCH_METADATA : UNPINNED_MATCH_METADATA;
                        matches.push({ row: record, column: column.field, index: 0, metadata });
                    }
                    continue;
                }
                let occurrence = 0;
                let position = searchValue.indexOf(text);
                while (position !== -1) {
                    metadata ??= this.grid.isRecordPinnedByIndex(rowIndex) ? PINNED_MATCH_METADATA : UNPINNED_MATCH_METADATA;
                    matches.push({ row: record, column: column.field, index: occurrence++, metadata });
                    position = searchValue.indexOf(text, position + text.length);
                }
            }
            searched++;
            if (shouldStop?.(searched)) {
                break;
            }
        }
        scan.done = scan.cursor >= length;
        this._info.matchCount = matches.length;
    }

    /** The visible searchable columns, in display order. */
    private getColumns(): ISearchColumn[] {
        const grid = this.grid;
        const locale = grid.locale;
        return grid.visibleColumns
            .filter(c => !c.columnGroup && c.searchable)
            .sort((c1, c2) => c1.visibleIndex - c2.visibleIndex)
            .map(c => {
                const path = columnFieldPath(c.field);
                const pipeArgs = c.pipeArgs;
                const formatter = c.formatter;
                let value: (record: any) => unknown;
                if (formatter) {
                    value = record => formatter(resolveNestedPath(record, path), record);
                } else if (c.dataType === 'number') {
                    value = record => grid.i18nFormatter.formatNumber(resolveNestedPath(record, path) as number, locale, pipeArgs.digitsInfo);
                } else if (c.dataType === 'date') {
                    value = record => grid.i18nFormatter.formatDate(resolveNestedPath(record, path) as string, pipeArgs.format!, locale, pipeArgs.timezone);
                } else {
                    value = record => resolveNestedPath(record, path);
                }
                return { field: c.field, value };
            });
    }

    private highlightRenderedCells(text: string, caseSensitive: boolean, exactMatch: boolean) {
        this.grid.rowList.forEach(row => {
            row.cells?.forEach(cell => (cell as IgxGridCellComponent).highlightText(text, caseSensitive, exactMatch));
        });
    }

    /**
     * The records in the active rows, which are not merged. The active row indexes count the displayed rows of the
     * page, group, detail and child grid rows included.
     */
    private getActiveRecords(): IActiveRecords {
        const grid = this.grid;
        const view = grid.dataView;
        const active: IActiveRecords = { pinned: new Set(), body: new Set() };
        for (const index of grid.activeRowIndexes) {
            const row = typeof index === 'number' ? view[index] : undefined;
            if (!row) {
                continue;
            }
            let record = grid.isRecordMerged(row) || grid.isGhostRecord(row) ? row.recordRef : row;
            if (grid.isGroupByRecord(record) || grid.isDetailRecord(record) || grid.isChildGridRecord?.(record) ||
                grid.isSummaryRow(record)) {
                continue;
            }
            if (grid.type === 'tree') {
                // the tree grid displays tree records; its filteredSortedData holds their data
                record = record.data;
            }
            (grid.isRecordPinnedByViewIndex(index) ? active.pinned : active.body).add(record);
        }
        return active;
    }

    /** What besides the data changes the matches. */
    private getSignature(columns: ISearchColumn[]) {
        const grid = this.grid;
        let signature = `${grid.pinnedRecordsCount}|${grid.isRowPinningToTop}|${grid.locale}|${columns.map(c => c.field).join(',')}`;
        if (grid.columnsToMerge.length) {
            signature += `|${grid.columnsToMerge.map(c => c.field).join(',')}|${grid.page}:${grid.activeRowIndexes.join(',')}|${this.getMergePageSize()}`;
        }
        return signature;
    }

    private isSameScan(scan: ISearchScan) {
        const grid = this.grid;
        return scan.data === (grid.filteredSortedData ?? []) &&
            scan.mergeStrategy === (grid.columnsToMerge.length ? grid.mergeStrategy : null) &&
            scan.expansionStates === this.getMergeExpansionStates() &&
            scan.signature === this.getSignature(this.getColumns());
    }

    /**
     * The expansion states, when expanding a row splits merged cells. The grid replaces the map on every change, so
     * a different map means the matches may have changed. The tree grid's expansion does not split them.
     */
    private getMergeExpansionStates() {
        const grid = this.grid;
        return grid.columnsToMerge.length && hasRowsAfterExpanded(grid) ? grid.expansionStates : null;
    }

    /**
     * The flat and the hierarchical grid merge per page. With grouping, or in the tree grid, pages count rows that are
     * not records (group rows, child records), so they merge as one block.
     */
    private getMergePageSize() {
        const grid = this.grid;
        const paged = grid.type === 'hierarchical' || (grid.type === 'flat' && !grid.groupingExpressions?.length);
        return grid.paginator && paged ? grid.perPage : 0;
    }
}
