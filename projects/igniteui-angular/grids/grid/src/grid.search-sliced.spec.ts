import { AfterViewInit, ChangeDetectionStrategy, Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { DefaultMergeStrategy, DefaultSortingStrategy, IGridMergeStrategy, IgxStringFilteringOperand, SortingDirection } from 'igniteui-angular/core';
import { IActiveHighlightInfo, IgxTextHighlightService } from 'igniteui-angular/directives';
import { IgxColumnComponent, IGridSearchResult, ISearchProgressEventArgs } from 'igniteui-angular/grids/core';
import { IgxPaginatorComponent } from 'igniteui-angular/paginator';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { IgxGridComponent } from './grid.component';
import { IGX_GRID_SEARCH_HOOKS, IGridSearchHooks } from '../../core/src/grid-search-hooks';
import { ManualGridSearchHooks } from '../../../test-utils/grid-search-hooks.spec';

/** Records searched per slice in these specs: the 20 records need 7 slices. */
const RECORDS_PER_SLICE = 3;

const searchData = () => [
    { ID: 1, Name: 'Anna', City: 'Berlin' },
    { ID: 2, Name: 'Brian', City: 'Sofia' },
    { ID: 3, Name: 'Carl', City: 'Paris' },
    { ID: 4, Name: 'Diana', City: 'Rome' },
    { ID: 5, Name: 'Ethan', City: 'Madrid' },
    { ID: 6, Name: 'Fiona', City: 'Athens' },
    { ID: 7, Name: 'Grant', City: 'Oslo' },
    { ID: 8, Name: 'Hannah', City: 'Milan' },
    { ID: 9, Name: 'Ivan', City: 'Lisbon' },
    { ID: 10, Name: 'Jack', City: 'Vienna' },
    { ID: 11, Name: 'Karen', City: 'Prague' },
    { ID: 12, Name: 'Liam', City: 'Dublin' },
    { ID: 13, Name: 'Morgan', City: 'Warsaw' },
    { ID: 14, Name: 'Nathan', City: 'Bern' },
    { ID: 15, Name: 'Olga', City: 'Riga' },
    { ID: 16, Name: 'Paul', City: 'Tallinn' },
    { ID: 17, Name: 'Quinn', City: 'Zagreb' },
    { ID: 18, Name: 'Ryan', City: 'Vilnius' },
    { ID: 19, Name: 'Sara', City: 'Bucharest' },
    { ID: 20, Name: 'Tom', City: 'Copenhagen' }
];

@Component({
    template: `
        <!-- before the grid, so that a change made by the grid's pipes would throw NG0100 -->
        @if (showSearchInfo) {
            <span class="search-info">{{ grid.lastSearchInfo.activeMatchIndex }} of {{ grid.lastSearchInfo.matchCount }}{{ grid.lastSearchInfo.complete ? '' : '+' }}</span>
        }
        <igx-grid #grid [data]="data" primaryKey="ID" width="600px" height="300px" [cellMergeMode]="'always'"
            [mergeStrategy]="mergeStrategy" (searchProgress)="onSearchProgress($event)">
            <igx-column field="ID" dataType="number"></igx-column>
            <igx-column field="Name"></igx-column>
            <igx-column field="City" [sortable]="true" [filterable]="true" [merge]="mergeCity"></igx-column>
            @if (paging) {
                <igx-paginator [perPage]="perPage"></igx-paginator>
            }
        </igx-grid>
        <span class="search-status">{{ status }}</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, IgxPaginatorComponent]
})
class SlicedSearchComponent {
    @ViewChild('grid', { static: true }) public grid: IgxGridComponent;
    public data = searchData();
    public paging = false;
    public perPage = 5;
    public mergeCity = false;
    public showSearchInfo = true;
    public mergeStrategy: IGridMergeStrategy = new DefaultMergeStrategy();
    public progress: ISearchProgressEventArgs[] = [];
    /** Bound in the template, so that a listener that runs during change detection would throw NG0100. */
    public status = '';

    public onSearchProgress(args: ISearchProgressEventArgs) {
        this.progress.push(args);
        // the number of events, so that every event changes the bound value
        this.status = `${this.progress.length}: ${args.matchCount}${args.complete ? '' : '+'}`;
    }
}

/** Searches in `ngAfterViewInit`, while the view is checked. */
@Component({
    template: `
        <igx-grid #grid [data]="data" primaryKey="ID" width="600px" height="300px" (searchProgress)="onSearchProgress($event)">
            <igx-column field="ID" dataType="number"></igx-column>
            <igx-column field="Name"></igx-column>
            <igx-column field="City"></igx-column>
        </igx-grid>
        <span class="search-status">{{ status }}</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent]
})
class SearchOnInitComponent extends SlicedSearchComponent implements AfterViewInit {
    public result: Promise<IGridSearchResult>;

    public ngAfterViewInit() {
        this.result = this.grid.findNextAsync('an');
    }
}

/** A custom strategy: `merge()` is overridden, so the search calls it instead of comparing records itself. */
class CustomMergeStrategy extends DefaultMergeStrategy {
    public calls = 0;

    public override merge(data: any[], field: string, comparer: any, result: any[], activeRowIndexes: number[],
        isDate = false, isTime = false, grid?: any): any[] {
        this.calls++;
        return super.merge(data, field, comparer, result, activeRowIndexes, isDate, isTime, grid);
    }
}

describe('IgxGrid - sliced search #grid', () => {
    let fix: ComponentFixture<SlicedSearchComponent>;
    let grid: IgxGridComponent;
    let hooks: ManualGridSearchHooks;
    let highlight: IgxTextHighlightService;

    beforeEach(async () => {
        hooks = new ManualGridSearchHooks(RECORDS_PER_SLICE);
        await TestBed.configureTestingModule({
            imports: [NoopAnimationsModule, SlicedSearchComponent, SearchOnInitComponent],
            providers: [{ provide: IGX_GRID_SEARCH_HOOKS, useValue: hooks }]
        }).compileComponents();
        highlight = TestBed.inject(IgxTextHighlightService);
    });

    function create(setup?: (component: SlicedSearchComponent) => void) {
        fix = TestBed.createComponent(SlicedSearchComponent);
        setup?.(fix.componentInstance);
        fix.detectChanges();
        grid = fix.componentInstance.grid;
    }

    /** The active match in the highlight service: the record's ID, the column and the occurrence. */
    function activeMatch(): string {
        const active = highlight.highlightGroupsMap.get(grid.id) as IActiveHighlightInfo;
        return active?.row ? `${active.row.ID}/${active.column}/${active.index}` : 'none';
    }

    /** Settles the microtasks: the promises and the `searchProgress` events. */
    async function flush() {
        await new Promise<void>(resolve => setTimeout(resolve));
    }

    type Step = 'next' | 'prev';

    /**
     * Runs the steps with all records searched in the first slice (the blocking search), and returns the active
     * match, its index and the count. The grid's search is cleared after it.
     */
    async function blockingResult(text: string, steps: Step[]) {
        hooks.recordsPerSlice = Infinity;
        for (const step of steps) {
            await (step === 'next' ? grid.findNextAsync(text) : grid.findPrevAsync(text));
        }
        const result = { match: activeMatch(), index: grid.lastSearchInfo.activeMatchIndex, count: grid.lastSearchInfo.matchCount };
        grid.clearSearch();
        hooks.recordsPerSlice = RECORDS_PER_SLICE;
        return result;
    }

    function slicedResult() {
        return { match: activeMatch(), index: grid.lastSearchInfo.activeMatchIndex, count: grid.lastSearchInfo.matchCount };
    }

    describe('Results', () => {
        beforeEach(() => create());

        it('should resolve with the final count, the same as the blocking search', async () => {
            const expected = await blockingResult('an', ['next']);

            const result = grid.findNextAsync('an');
            expect(grid.lastSearchInfo.complete).toBe(false);
            expect(grid.lastSearchInfo.matchCount).toBeLessThan(expected.count);
            expect(hooks.pendingSlices).toBe(1);

            hooks.runAllSlices();
            await expect(result).resolves.toEqual({
                searchText: 'an', caseSensitive: false, exactMatch: false,
                matchCount: expected.count, activeMatchIndex: 0, cancelled: false
            });
            expect(grid.lastSearchInfo.complete).toBe(true);
            expect(grid.lastSearchInfo.matchCount).toBe(expected.count);
            expect(grid.lastSearchInfo.matchInfoCache.length).toBe(expected.count);
        });

        it('should activate the first match synchronously, in the call', () => {
            grid.findNextAsync('an');

            expect(grid.lastSearchInfo.complete).toBe(false);
            expect(grid.lastSearchInfo.activeMatchIndex).toBe(0);
            expect(activeMatch()).toBe('1/Name/0');
        });

        it('should resolve right away with 0 for calls that do not search', async () => {
            await expect(grid.findNextAsync('')).resolves.toMatchObject({ matchCount: 0, cancelled: false });
            await expect(grid.refreshSearchAsync()).resolves.toMatchObject({ matchCount: 0, cancelled: false });
            expect(hooks.pendingSlices).toBe(0);
        });

        it('should resolve with 0 when the grid has not rendered its rows yet', async () => {
            fix = TestBed.createComponent(SlicedSearchComponent);
            const notRendered = fix.componentInstance.grid;

            await expect(notRendered.findNextAsync('an')).resolves.toMatchObject({ searchText: 'an', matchCount: 0, cancelled: false });
        });

        it('should complete in the call when slices cannot be scheduled (SSR)', async () => {
            const noScheduler: IGridSearchHooks = {
                canSchedule: false,
                startSlice: () => () => true,
                schedule: () => {
                    throw new Error('no scheduler');
                }
            };
            TestBed.resetTestingModule();
            await TestBed.configureTestingModule({
                imports: [NoopAnimationsModule, SlicedSearchComponent],
                providers: [{ provide: IGX_GRID_SEARCH_HOOKS, useValue: noScheduler }]
            }).compileComponents();
            highlight = TestBed.inject(IgxTextHighlightService);
            create();
            const expected = searchData().filter(r => /an/i.test(r.Name)).length +
                searchData().filter(r => /an/i.test(r.City)).length;

            const result = grid.findNextAsync('an');

            expect(grid.lastSearchInfo.complete).toBe(true);
            expect(grid.lastSearchInfo.matchCount).toBe(expected);
            await expect(result).resolves.toMatchObject({ matchCount: expected });
        });
    });

    describe('Deprecated synchronous methods', () => {
        // they search again inside the grid's pipes, as before the search was sliced, which throws NG0100 for a
        // binding before the grid
        beforeEach(() => create(component => component.showSearchInfo = false));

        const sortByCity = () => {
            grid.sort({ fieldName: 'City', dir: SortingDirection.Desc, ignoreCase: true, strategy: DefaultSortingStrategy.instance() });
            fix.detectChanges();
        };

        it('should search all records in the call and return the count', async () => {
            const expected = await blockingResult('an', ['next', 'next', 'prev', 'prev']);

            expect(grid.findNext('an')).toBe(expected.count);
            expect(grid.lastSearchInfo.complete).toBe(true);
            expect(hooks.pendingSlices).toBe(0);
            grid.findNext('an');
            grid.findPrev('an');
            expect(grid.findPrev('an')).toBe(expected.count);

            expect(slicedResult()).toEqual(expected);
        });

        it('should search all records again in the call when the data is sorted', () => {
            const count = grid.findNext('an');
            grid.findNext('an');
            expect(activeMatch()).toBe('2/Name/0');

            sortByCity();

            expect(hooks.pendingSlices).toBe(0);
            expect(grid.lastSearchInfo.complete).toBe(true);
            expect(grid.lastSearchInfo.matchCount).toBe(count);
            expect(activeMatch()).toBe('2/Name/0');
            expect(grid.lastSearchInfo.matchInfoCache[grid.lastSearchInfo.activeMatchIndex].row.ID).toBe(2);
        });

        it('should search all records again on the grid\'s repaint, as before the search was sliced', () => {
            expect(grid.findNext('Tom')).toBe(1);

            grid.data[0].Name = 'Tommy';
            grid.notifyChanges(true);
            fix.detectChanges();

            expect(grid.lastSearchInfo.matchCount).toBe(2);
            expect(hooks.pendingSlices).toBe(0);
        });

        it('should return the count of refreshSearch in the call', () => {
            expect(grid.refreshSearch()).toBe(0);
            grid.findNext('Tom');

            grid.data[0].Name = 'Tommy';
            expect(grid.refreshSearch()).toBe(2);
            expect(hooks.pendingSlices).toBe(0);
        });
    });

    describe('Navigation while the count is not final', () => {
        beforeEach(() => create());

        it('should activate a match past the found ones when a slice finds it', async () => {
            const expected = await blockingResult('an', ['next', 'next', 'next', 'next']);

            grid.findNextAsync('an');
            grid.findNextAsync('an');
            grid.findNextAsync('an');
            grid.findNextAsync('an');
            expect(grid.lastSearchInfo.activeMatchIndex).toBeLessThan(expected.index);

            while (grid.lastSearchInfo.activeMatchIndex !== expected.index && hooks.pendingSlices) {
                hooks.runNextSlice();
            }
            expect(grid.lastSearchInfo.complete).toBe(false);
            expect(slicedResult().match).toBe(expected.match);

            hooks.runAllSlices();
            await flush();
            expect(slicedResult()).toEqual(expected);
        });

        it('should end on the same match as the blocking search when findNext is pressed several times past the searched part', async () => {
            const steps: Step[] = ['next', 'next', 'next', 'next', 'next', 'next', 'next'];
            const expected = await blockingResult('an', steps);

            steps.forEach(() => grid.findNextAsync('an'));
            hooks.runAllSlices();
            await flush();

            expect(slicedResult()).toEqual(expected);
        });

        it('should end on the same match as the blocking search for findNext past the searched part, then findPrev', async () => {
            const steps: Step[] = ['next', 'next', 'next', 'next', 'next', 'prev'];
            const expected = await blockingResult('an', steps);

            steps.forEach(step => step === 'next' ? grid.findNextAsync('an') : grid.findPrevAsync('an'));
            hooks.runAllSlices();
            await flush();

            expect(slicedResult()).toEqual(expected);
        });

        it('should activate the last match after the search completes for findPrev from the first match', async () => {
            const expected = await blockingResult('an', ['next', 'prev']);

            grid.findNextAsync('an');
            const result = grid.findPrevAsync('an');
            expect(activeMatch()).toBe('1/Name/0');

            hooks.runNextSlice();
            expect(activeMatch()).toBe('1/Name/0');

            hooks.runAllSlices();
            await expect(result).resolves.toMatchObject({ activeMatchIndex: expected.count - 1, matchCount: expected.count });
            expect(slicedResult()).toEqual(expected);
        });

        it('should end on the first match for findPrev wrapping to the end, then findNext', async () => {
            const steps: Step[] = ['next', 'prev', 'prev', 'next', 'next'];
            const expected = await blockingResult('an', steps);

            steps.forEach(step => step === 'next' ? grid.findNextAsync('an') : grid.findPrevAsync('an'));
            hooks.runAllSlices();
            await flush();

            expect(slicedResult()).toEqual(expected);
            expect(expected.index).toBe(0);
        });

        it('should end on the same match as the blocking search for findPrev and findNext sequences', async () => {
            const sequences: Step[][] = [
                ['prev', 'prev', 'prev'],
                ['next', 'prev', 'next', 'prev', 'prev'],
                ['prev', 'next', 'next', 'next', 'prev'],
                ['next', 'next', 'prev', 'prev', 'prev', 'prev']
            ];
            for (const steps of sequences) {
                const expected = await blockingResult('an', steps);

                steps.forEach(step => step === 'next' ? grid.findNextAsync('an') : grid.findPrevAsync('an'));
                hooks.runAllSlices();
                await flush();

                expect(slicedResult(), steps.join(',')).toEqual(expected);
                grid.clearSearch();
            }
        });

        it('should navigate through the found matches synchronously while the search runs', () => {
            grid.findNextAsync('an');
            hooks.runNextSlice();
            hooks.runNextSlice();

            grid.findNextAsync('an');
            expect(grid.lastSearchInfo.activeMatchIndex).toBe(1);
            expect(activeMatch()).toBe('2/Name/0');

            grid.findPrevAsync('an');
            expect(grid.lastSearchInfo.activeMatchIndex).toBe(0);
            expect(activeMatch()).toBe('1/Name/0');
        });

        it('should clear the previous active highlight when the first slice of a new text finds no match', async () => {
            const previous = grid.findNextAsync('Anna');
            hooks.runAllSlices();
            await previous;
            expect(activeMatch()).toBe('1/Name/0');

            grid.findNextAsync('Tom');
            expect(highlight.highlightGroupsMap.get(grid.id).index).toBe(-1);
            expect(activeMatch()).toBe('none');

            hooks.runAllSlices();
            await flush();
            expect(activeMatch()).toBe('20/Name/0');
        });

        it('should scroll to a match activated later, even after the grid was scrolled', async () => {
            const scrollSpy = vi.spyOn(grid, 'scrollToSearchMatch');
            grid.findNextAsync('Tom');
            expect(scrollSpy).not.toHaveBeenCalled();

            grid.navigateTo(0);
            hooks.runAllSlices();
            await flush();

            expect(scrollSpy).toHaveBeenCalledTimes(1);
            expect(scrollSpy).toHaveBeenCalledWith(grid.data[19], 'Name');
        });

        it('should navigate to a match on another page', async () => {
            fix.destroy();
            create(component => component.paging = true);

            const result = grid.findNextAsync('Tom');
            hooks.runAllSlices();
            await result;
            fix.detectChanges();

            expect(grid.page).toBe(3);
            expect(activeMatch()).toBe('20/Name/0');
        });
    });

    describe('Grouping', () => {
        beforeEach(() => create());

        it('should expand the collapsed group of a match that a later slice finds', async () => {
            grid.groupsExpanded = false;
            grid.groupBy({ fieldName: 'City', dir: SortingDirection.Asc, ignoreCase: true, strategy: DefaultSortingStrategy.instance() });
            fix.detectChanges();
            const expected = await blockingResult('an', ['next', 'prev']);
            // collapse the groups the blocking search expanded
            grid.groupingExpansionState = [];
            fix.detectChanges();
            expect(grid.groupsRecords.every(g => !grid.isExpandedGroup(g))).toBe(true);

            grid.findNextAsync('an');
            const result = grid.findPrevAsync('an');
            hooks.runAllSlices();

            await expect(result).resolves.toMatchObject({ matchCount: expected.count, activeMatchIndex: expected.index });
            fix.detectChanges();
            expect(activeMatch()).toBe(expected.match);
            const group = grid.groupsRecords.find(g => g.records.some(r => r.ID === Number(expected.match.split('/')[0])));
            expect(grid.isExpandedGroup(group)).toBe(true);
        });
    });

    describe('Cancellation', () => {
        beforeEach(() => create());

        it('should resolve the promise as cancelled when a new text replaces the search', async () => {
            const first = grid.findNextAsync('an');
            const second = grid.findNextAsync('a');

            await expect(first).resolves.toMatchObject({ searchText: 'an', cancelled: true });
            hooks.runAllSlices();
            await expect(second).resolves.toMatchObject({ searchText: 'a', cancelled: false });
        });

        it('should resolve the promise as cancelled on clearSearch', async () => {
            const result = grid.findNextAsync('an');
            grid.clearSearch();

            await expect(result).resolves.toMatchObject({ searchText: 'an', cancelled: true });
            expect(hooks.pendingSlices).toBe(1);
            hooks.runAllSlices();
            expect(grid.lastSearchInfo.matchCount).toBe(0);
        });

        it('should resolve the promise as cancelled when the grid is destroyed', async () => {
            const result = grid.findNextAsync('an');
            fix.destroy();

            await expect(result).resolves.toMatchObject({ searchText: 'an', cancelled: true });
            hooks.runAllSlices();
        });

        it('should settle the promises in call order', async () => {
            const order: string[] = [];
            grid.findNextAsync('a').then(r => order.push(r.searchText));
            grid.findNextAsync('an').then(r => order.push(r.searchText));
            const last = grid.findNextAsync('ann').then(r => order.push(r.searchText));
            hooks.runAllSlices();
            await last;

            expect(order).toEqual(['a', 'an', 'ann']);
        });

        it('should not emit progress for a cancelled search', async () => {
            const progress = fix.componentInstance.progress;
            grid.findNextAsync('an');
            grid.findNextAsync('Tom');
            hooks.runAllSlices();
            await flush();

            expect(progress.filter(p => p.searchText === 'an')).toEqual([]);
            expect(progress.at(-1)).toMatchObject({ searchText: 'Tom', complete: true });
        });

        it('should not emit progress after clearSearch for a search that completed', async () => {
            hooks.recordsPerSlice = Infinity;
            grid.findNextAsync('an');
            expect(grid.lastSearchInfo.complete).toBe(true);
            grid.clearSearch();
            await flush();

            expect(fix.componentInstance.progress).toEqual([]);
        });

        it('should not emit progress for a completed search that a new text replaced', async () => {
            hooks.recordsPerSlice = Infinity;
            grid.findNextAsync('an');
            grid.findNextAsync('Tom');
            await flush();

            const progress = fix.componentInstance.progress;
            expect(progress.filter(p => p.searchText === 'an')).toEqual([]);
            expect(progress.at(-1)).toMatchObject({ searchText: 'Tom', complete: true });
        });
    });

    describe('Data and layout changes', () => {
        beforeEach(() => create());

        it('should restart on sorting during the search and keep the active match', async () => {
            grid.findNextAsync('an');
            grid.findNextAsync('an');
            expect(activeMatch()).toBe('2/Name/0');

            grid.sort({ fieldName: 'City', dir: SortingDirection.Desc, ignoreCase: true, strategy: DefaultSortingStrategy.instance() });
            fix.detectChanges();
            // the restart runs after change detection
            await flush();
            hooks.runAllSlices();
            await flush();

            expect(activeMatch()).toBe('2/Name/0');
            expect(grid.lastSearchInfo.matchInfoCache[grid.lastSearchInfo.activeMatchIndex].row.ID).toBe(2);
        });

        it('should move a pending findNext from the active match when sorting restarts the search', async () => {
            grid.findNextAsync('an');
            grid.findNextAsync('an');
            grid.findNextAsync('an');
            grid.findNextAsync('an');
            // the fourth match is not found yet: the jump waits, 3 matches after the active one
            const active = activeMatch();
            const steps = 3 - grid.lastSearchInfo.activeMatchIndex;
            expect(steps).toBeGreaterThan(0);

            grid.sort({ fieldName: 'City', dir: SortingDirection.Desc, ignoreCase: true, strategy: DefaultSortingStrategy.instance() });
            fix.detectChanges();
            await flush();
            hooks.runAllSlices();
            await flush();

            const matches = grid.lastSearchInfo.matchInfoCache;
            const from = matches.findIndex(m => `${m.row.ID}/${m.column}/${m.index}` === active);
            expect(grid.lastSearchInfo.activeMatchIndex).toBe((from + steps) % matches.length);
        });

        it('should activate the last match in the sorted data for a pending findPrev to the last match', async () => {
            grid.findNextAsync('an');
            // the last match is not found yet
            grid.findPrevAsync('an');

            grid.sort({ fieldName: 'City', dir: SortingDirection.Desc, ignoreCase: true, strategy: DefaultSortingStrategy.instance() });
            fix.detectChanges();
            await flush();
            hooks.runAllSlices();
            await flush();

            expect(grid.lastSearchInfo.activeMatchIndex).toBe(grid.lastSearchInfo.matchCount - 1);
            // Berlin is the last city in descending order
            expect(activeMatch()).toBe('1/Name/0');
        });

        it('should scroll after change detection when sorting restarts the search while a jump to a match is pending', async () => {
            fix.destroy();
            create(component => component.paging = true);
            const scrollSpy = vi.spyOn(grid, 'scrollToSearchMatch');
            grid.findNextAsync('Tom');
            expect(scrollSpy).not.toHaveBeenCalled();

            // the restart searches all records in its first slice
            hooks.recordsPerSlice = Infinity;
            grid.sort({ fieldName: 'City', dir: SortingDirection.Desc, ignoreCase: true, strategy: DefaultSortingStrategy.instance() });
            // the sorting pipe requests the restart while the view is checked
            expect(() => fix.detectChanges()).not.toThrow();
            expect(scrollSpy).not.toHaveBeenCalled();

            await flush();
            fix.detectChanges();
            expect(scrollSpy).toHaveBeenCalledTimes(1);
            expect(activeMatch()).toBe('20/Name/0');
            // Copenhagen is the 16th city in descending order
            expect(grid.page).toBe(3);
        });

        it('should restart on filtering during the search and keep the active match', async () => {
            const result = grid.findNextAsync('an');
            grid.findNextAsync('an');

            grid.filter('City', 'i', IgxStringFilteringOperand.instance().condition('contains'), true);
            fix.detectChanges();
            // the restart runs after change detection
            await flush();
            hooks.runAllSlices();

            const filtered = searchData().filter(r => /i/i.test(r.City));
            const expected = filtered.filter(r => /an/i.test(r.Name)).length + filtered.filter(r => /an/i.test(r.City)).length;
            await expect(result).resolves.toMatchObject({ matchCount: expected, cancelled: false });
            expect(activeMatch()).toBe('2/Name/0');
        });

        it('should restart when a column is hidden during the search', async () => {
            const result = grid.findNextAsync('an');
            hooks.runNextSlice();

            grid.getColumnByName('City').hidden = true;
            fix.detectChanges();
            // the restart runs after change detection
            await flush();
            hooks.runAllSlices();

            await expect(result).resolves.toMatchObject({ matchCount: searchData().filter(r => /an/i.test(r.Name)).length });
        });

        it('should restart when a row is pinned during the search', async () => {
            const result = grid.findNextAsync('Tom');
            grid.pinRow(20);
            fix.detectChanges();
            // the restart runs after change detection
            await flush();
            hooks.runAllSlices();

            // the pinned row is found in the pinned area and again in the unpinned rows
            await expect(result).resolves.toMatchObject({ matchCount: 2 });
        });

        it('should not restart on the grid\'s repaint when the data did not change, while refreshSearch does', async () => {
            const result = grid.findNextAsync('an');
            hooks.runAllSlices();
            await result;
            const matches = grid.lastSearchInfo.matchInfoCache;

            grid.notifyChanges(true);
            fix.detectChanges();
            expect(grid.lastSearchInfo.matchInfoCache).toBe(matches);
            expect(hooks.pendingSlices).toBe(0);

            const refreshed = grid.refreshSearchAsync();
            expect(grid.lastSearchInfo.matchInfoCache).not.toBe(matches);
            hooks.runAllSlices();
            await expect(refreshed).resolves.toMatchObject({ matchCount: matches.length });
        });

        it('should search again on refreshSearch when the data was changed in place', async () => {
            const result = grid.findNextAsync('Tom');
            hooks.runAllSlices();
            await expect(result).resolves.toMatchObject({ matchCount: 1 });

            grid.data[0].Name = 'Tommy';
            const refreshed = grid.refreshSearchAsync();
            hooks.runAllSlices();

            await expect(refreshed).resolves.toMatchObject({ matchCount: 2 });
        });

        it('should keep the promise waiting across a restart', async () => {
            const result = grid.findNextAsync('an');
            let settled = false;
            result.then(() => settled = true);

            grid.sort({ fieldName: 'City', dir: SortingDirection.Asc, ignoreCase: true, strategy: DefaultSortingStrategy.instance() });
            fix.detectChanges();
            await flush();
            expect(settled).toBe(false);

            hooks.runAllSlices();
            await expect(result).resolves.toMatchObject({ cancelled: false });
        });
    });

    describe('searchProgress', () => {
        it('should not be emitted synchronously when the search starts in ngAfterViewInit', async () => {
            const initFix = TestBed.createComponent(SearchOnInitComponent);
            // detectChanges() checks for changes after the first pass, which throws NG0100 on a synchronous emit
            expect(() => initFix.detectChanges()).not.toThrow();
            expect(initFix.componentInstance.progress).toEqual([]);

            await flush();
            initFix.detectChanges();
            expect(initFix.componentInstance.progress.length).toBe(1);
            expect(initFix.nativeElement.querySelector('.search-status').textContent).toBe(initFix.componentInstance.status);
            initFix.destroy();
        });

        it('should not be emitted synchronously when a search that completes in its first slice starts in ngAfterViewInit', async () => {
            hooks.recordsPerSlice = Infinity;
            const initFix = TestBed.createComponent(SearchOnInitComponent);
            expect(() => initFix.detectChanges()).not.toThrow();

            await flush();
            expect(initFix.componentInstance.progress).toEqual([
                { searchText: 'an', matchCount: (await initFix.componentInstance.result).matchCount, activeMatchIndex: 0, complete: true }
            ]);
            initFix.destroy();
        });

        it('should not be emitted synchronously when sorting restarts the search', async () => {
            create();
            grid.findNextAsync('an');
            await flush();

            const matches = grid.lastSearchInfo.matchInfoCache;
            grid.sort({ fieldName: 'City', dir: SortingDirection.Desc, ignoreCase: true, strategy: DefaultSortingStrategy.instance() });
            // the sorting pipe requests the restart during change detection, and it runs after it
            expect(() => fix.detectChanges()).not.toThrow();
            expect(grid.lastSearchInfo.matchInfoCache).toBe(matches);
            expect(fix.componentInstance.progress.length).toBe(1);

            await flush();
            expect(grid.lastSearchInfo.matchInfoCache).not.toBe(matches);
            expect(fix.componentInstance.progress.length).toBe(2);
            hooks.runAllSlices();
        });

        it('should be throttled while the search runs, and the last event should be complete', async () => {
            create();
            const result = grid.findNextAsync('an');
            hooks.runAllSlices();
            const { matchCount } = await result;
            await flush();

            // the slices ran within the throttle interval: one event at the start and one on completion
            expect(fix.componentInstance.progress).toEqual([
                { searchText: 'an', matchCount: 2, activeMatchIndex: 0, complete: false },
                { searchText: 'an', matchCount, activeMatchIndex: 0, complete: true }
            ]);
        });

        it('should be emitted when a pending match is activated', async () => {
            create();
            const expected = await blockingResult('an', ['next', 'next', 'next', 'next']);
            await flush();
            const progress = fix.componentInstance.progress;
            progress.length = 0;

            grid.findNextAsync('an');
            grid.findNextAsync('an');
            grid.findNextAsync('an');
            grid.findNextAsync('an');
            await flush();
            progress.length = 0;
            while (grid.lastSearchInfo.activeMatchIndex !== expected.index && hooks.pendingSlices) {
                hooks.runNextSlice();
            }
            await flush();

            expect(progress).toEqual([
                { searchText: 'an', matchCount: grid.lastSearchInfo.matchCount, activeMatchIndex: expected.index, complete: false }
            ]);
            hooks.runAllSlices();
        });
    });

    describe('Cells', () => {
        beforeEach(() => create());

        it('should give the cells the search text and options without the matches', async () => {
            const result = grid.findNextAsync('an');
            fix.detectChanges();
            const cellInfo = grid.cellSearchInfo;
            const cell = grid.gridAPI.get_cell_by_index(0, 'Name') as any;

            expect(cellInfo).toEqual({ searchText: 'an', caseSensitive: false, exactMatch: false, matchCount: 0, content: '' });
            expect(cell._lastSearchInfo).toBe(cellInfo);

            hooks.runAllSlices();
            await result;
            await grid.findNextAsync('an');
            fix.detectChanges();
            expect(grid.cellSearchInfo).toBe(cellInfo);
            expect(cell._lastSearchInfo).toBe(cellInfo);

            // a cell that is not checked again keeps its input, which holds no matches to keep alive
            grid.clearSearch();
            fix.detectChanges();
            expect(grid.cellSearchInfo).not.toBe(cellInfo);
            expect(grid.cellSearchInfo.searchText).toBe('');
            expect('matchInfoCache' in cell._lastSearchInfo).toBe(false);
        });
    });

    describe('Merged cells', () => {
        /** `X` in the City of rows 3 to 6, so that the merged range crosses the first page boundary (5 per page). */
        function mergeData() {
            const data = searchData();
            for (let i = 2; i <= 5; i++) {
                data[i].City = 'X';
            }
            return data;
        }

        it('should find the merged value shown at the top of the next page', async () => {
            create(component => {
                component.data = mergeData();
                component.mergeCity = true;
                component.paging = true;
            });

            const result = grid.findNextAsync('X', false, true);
            hooks.runAllSlices();
            // page 0 shows one merged X (rows 3 to 5), page 1 shows the X of row 6 again
            await expect(result).resolves.toMatchObject({ matchCount: 2 });

            await grid.findNextAsync('X', false, true);
            fix.detectChanges();
            expect(grid.page).toBe(1);
            expect(activeMatch()).toBe('6/City/0');
        });

        it('should merge the records across slices without paging', async () => {
            create(component => {
                component.data = mergeData();
                component.mergeCity = true;
            });

            const result = grid.findNextAsync('X', false, true);
            expect(hooks.pendingSlices).toBe(1);
            hooks.runAllSlices();

            await expect(result).resolves.toMatchObject({ matchCount: 1 });
            expect(activeMatch()).toBe('3/City/0');
        });

        it('should use the merge() of a custom strategy, one page at a time', async () => {
            const strategy = new CustomMergeStrategy();
            create(component => {
                component.data = mergeData();
                component.mergeCity = true;
                component.paging = true;
                component.mergeStrategy = strategy;
            });
            const rendered = strategy.calls;

            const result = grid.findNextAsync('X', false, true);
            hooks.runAllSlices();

            await expect(result).resolves.toMatchObject({ matchCount: 2 });
            // one call per page that the search reached (4 pages, one merged column)
            expect(strategy.calls - rendered).toBe(4);
        });

        it('should use the merge() of a custom strategy without paging', async () => {
            create(component => {
                component.data = mergeData();
                component.mergeCity = true;
                component.mergeStrategy = new CustomMergeStrategy();
            });

            const result = grid.findNextAsync('X', false, true);
            hooks.runAllSlices();

            await expect(result).resolves.toMatchObject({ matchCount: 1 });
        });
    });
});
