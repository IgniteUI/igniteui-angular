import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { IgxGridComponent } from './public_api';
import { BasicGridSearchComponent } from '../../../test-utils/grid-base-components.spec';
import { SampleTestData } from '../../../test-utils/sample-test-data.spec';
import { GridWithAvatarComponent, GroupableGridSearchComponent, ScrollableGridSearchComponent } from '../../../test-utils/grid-samples.spec';
import { IForOfState } from 'igniteui-angular/directives';
import { wait, UIInteractions } from '../../../test-utils/ui-interactions.spec';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { clearGridSubs, setupGridScrollDetection } from '../../../test-utils/helper-utils.spec';
import { IgxTextHighlightDirective } from 'igniteui-angular/directives';
import { GridFunctions } from '../../../test-utils/grid-functions.spec';
import { firstValueFrom } from 'rxjs';
import { DefaultSortingStrategy, GridColumnDataType, IgxStringFilteringOperand, SortingDirection } from 'igniteui-angular/core';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('IgxGrid - search API #grid', () => {
    const CELL_CSS_CLASS = '.igx-grid__td';
    const HIGHLIGHT_CSS_CLASS = '.igx-highlight';
    const HIGHLIGHT_ACTIVE_CSS_CLASS = '.igx-highlight__active';
    let fix: ComponentFixture<any>;
    let component;
    let grid: IgxGridComponent;
    let fixNativeElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                BasicGridSearchComponent,
                GridWithAvatarComponent,
                GroupableGridSearchComponent,
                ScrollableGridSearchComponent
            ]
        }).compileComponents();
    });

    describe('BasicGrid - ', () => {
        beforeEach(() => {
            fix = TestBed.createComponent(BasicGridSearchComponent);
            fix.componentInstance.data = SampleTestData.personJobDataFull();
            fix.detectChanges();
            component = fix.componentInstance;
            grid = component.grid;
            fixNativeElement = fix.debugElement.nativeElement;
        });

        it('Should clear all highlights', async () => {
            const count = (await grid.findNextAsync('software')).matchCount;
            let spans = getSpans();
            expect(spans.length).toBe(5);
            expect(count).toBe(5);

            grid.clearSearch();
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(0);
        });

        it('findNext highlights the correct cells', async () => {
            const count = (await grid.findNextAsync('developer')).matchCount;
            fix.detectChanges();
            const spans = getSpans();
            expect(spans.length).toBe(4);
            expect(count).toBe(4);
            verifyActiveSpan(0);

            await grid.findNextAsync('developer');
            fix.detectChanges();
            verifyActiveSpan(1);

            await grid.findNextAsync('developer');
            fix.detectChanges();
            verifyActiveSpan(2);

            await grid.findNextAsync('developer');
            fix.detectChanges();
            verifyActiveSpan(3);

            await grid.findNextAsync('developer');
            fix.detectChanges();
            verifyActiveSpan(0);
        });

        it('findPrev highlights the correct cells', async () => {
            const count = (await grid.findNextAsync('developer')).matchCount;
            const spans = getSpans();
            expect(spans.length).toBe(4);
            expect(count).toBe(4);
            verifyActiveSpan(0);

            await grid.findPrevAsync('developer');
            verifyActiveSpan(3);

            await grid.findPrevAsync('developer');
            verifyActiveSpan(2);

            await grid.findPrevAsync('developer');
            verifyActiveSpan(1);

            await grid.findPrevAsync('developer');
            verifyActiveSpan(0);
        });

        it('findPrev and findNext work properly for case sensitive searches', async () => {
            grid.gridAPI.get_cell_by_index(4, 'JobTitle').update('Senior Software DEVELOPER');
            fix.detectChanges();

            let count = (await grid.findNextAsync('Developer', true)).matchCount;
            fix.detectChanges();
            let spans = getSpans();
            expect(spans.length).toBe(3);
            expect(count).toBe(3);
            verifyActiveSpan(0);

            await grid.findPrevAsync('Developer', true);
            fix.detectChanges();
            verifyActiveSpan(2);

            await grid.findNextAsync('Developer', true);
            fix.detectChanges();
            verifyActiveSpan(0);

            await grid.findNextAsync('Developer', true);
            fix.detectChanges();
            verifyActiveSpan(1);

            count = (await grid.findPrevAsync('developer', true)).matchCount;
            fix.detectChanges();
            spans = getSpans();
            const activeSpan = getActiveSpan();
            expect(activeSpan).toBe(null);
            expect(count).toBe(0);
            expect(spans.length).toBe(0);
        });

        it('findNext and findPrev highlight nothing when there is no exact match, regardless of case sensitivity.', async () => {
            let count = (await grid.findNextAsync('Developer', false, true)).matchCount;
            let spans = getSpans();
            expect(spans.length).toBe(0);
            expect(count).toBe(0);

            count = (await grid.findNextAsync('Developer', true, true)).matchCount;
            spans = getSpans();
            expect(spans.length).toBe(0);
            expect(count).toBe(0);

            count = (await grid.findPrevAsync('Developer', false, true)).matchCount;
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(0);
            expect(count).toBe(0);

            count = (await grid.findPrevAsync('Developer', true, true)).matchCount;
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(0);
            expect(count).toBe(0);
        });

        it('findNext and findPrev highlight only exact matches when searching by exact match', async () => {
            let count = (await grid.findNextAsync('Software Developer', false, false)).matchCount;
            fix.detectChanges();
            let spans = getSpans();
            expect(spans.length).toBe(4);
            expect(count).toBe(4);

            count = (await grid.findNextAsync('Software Developer', false, true)).matchCount;
            fix.detectChanges();
            verifyActiveSpan(0);
            spans = getSpans();
            expect(spans.length).toBe(1);
            expect(count).toBe(1);

            count = (await grid.findPrevAsync('Software Developer', false, false)).matchCount;
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(4);
            expect(count).toBe(4);

            count = (await grid.findPrevAsync('Software Developer', false, true)).matchCount;
            fix.detectChanges();
            verifyActiveSpan(0);
            spans = getSpans();
            expect(spans.length).toBe(1);
            expect(count).toBe(1);
        });

        it('findNext and findPrev highlight only exact matches by respecting case sensitivity', async () => {
            grid.gridAPI.get_cell_by_index(5, 'JobTitle').update('director of Dev operations');
            fix.detectChanges();

            // Case INsensitive and exact match
            let count = (await grid.findNextAsync('director', false, true)).matchCount;
            fix.detectChanges();
            let spans = getSpans();
            verifyActiveSpan(0);
            expect(spans.length).toBe(2);
            expect(count).toBe(2);

            count = (await grid.findPrevAsync('director', false, true)).matchCount;
            verifyActiveSpan(1);
            expect(spans.length).toBe(2);
            expect(count).toBe(2);

            // Case sensitive and exact match
            count = (await grid.findNextAsync('director', true, true)).matchCount;
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(0);
            expect(count).toBe(0);

            count = (await grid.findPrevAsync('director', true, true)).matchCount;
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(0);
            expect(count).toBe(0);
        });

        it('Should update exact match highlights when filtering.', async () => {
            await grid.findNextAsync('Software Developer', false, true);
            let activeHighlight = getActiveHighlight();
            let highlights = getHighlights();
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);

            grid.filter('JobTitle', 'Associate', IgxStringFilteringOperand.instance().condition('contains'));
            fix.detectChanges();
            activeHighlight = getActiveHighlight();
            highlights = getHighlights();
            expect(highlights.length).toBe(0);
            expect(activeHighlight).toBeNull();

            grid.clearFilter('JobTitle');
            fix.detectChanges();
        });

        it('Should update exact match highlights when clearing filter.', async () => {
            grid.filter('JobTitle', 'Associate', IgxStringFilteringOperand.instance().condition('contains'));
            await wait(16);
            fix.detectChanges();

            await grid.findNextAsync('Software Developer', false, true);
            let activeHighlight = getActiveHighlight();
            let highlights = getHighlights();
            expect(highlights.length).toBe(0);
            expect(activeHighlight).toBeNull();

            grid.clearFilter('JobTitle');
            await wait(16);
            fix.detectChanges();
            // the search restarts after change detection
            await wait();
            fix.detectChanges();
            activeHighlight = getActiveHighlight();
            highlights = getHighlights();
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);
        });

        it('Should update the active highlight when sorting', async () => {
            const allCells = fix.debugElement.queryAll(By.css(CELL_CSS_CLASS));
            const rv = allCells[6].nativeElement;
            const cell = grid.gridAPI.get_cell_by_index(0, 'JobTitle');
            const searchString = 'assoc';
            let activeHighlight = rv.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(activeHighlight !== null).toBeFalsy();

            cell.column.sortable = true;
            await grid.findNextAsync(searchString);
            await grid.findNextAsync(searchString);

            grid.sort({ fieldName: 'JobTitle', dir: SortingDirection.Asc, ignoreCase: true });
            fix.detectChanges();
            activeHighlight = rv.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            let highlights = rv.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);

            grid.sort({ fieldName: 'JobTitle', dir: SortingDirection.Desc, ignoreCase: true });
            fix.detectChanges();
            const scrolledCell = grid.gridAPI.get_cell_by_index(grid.data.length - 1, 'JobTitle').nativeElement;
            activeHighlight = scrolledCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            highlights = scrolledCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);
        });

        it('Should scroll properly when using paging', async () => {
            fix.componentInstance.paging = true;
            fix.detectChanges();
            grid.height = '240px';
            // Apply the height before changing the page size; both request a grid refresh in the same cycle
            // and the later request without repaint would otherwise replace the pending repaint.
            fix.detectChanges();
            grid.paginator.perPage = 7;
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            // 'assoc' matches the records with ID 7 (page 0, index 6) and ID 9 (page 1, index 1).
            // With a 240px height the 7th row of the first page is outside the viewport initially.
            const searchString = 'assoc';
            const tbody: HTMLElement = grid.tbody.nativeElement;
            const verifyActiveMatch = async (step: string, page: number, rowIndex: number, rowID: number) => {
                await vi.waitFor(() => {
                    fix.detectChanges();
                    expect(grid.paginator.page).toBe(page);
                    const cell = grid.gridAPI.get_cell_by_index(rowIndex, 'JobTitle');
                    expect(cell, `${step}: row ${rowIndex} on page ${page} should be rendered`).toBeDefined();
                    expect(cell.row.data.ID).toBe(rowID);
                    const activeHighlight = getActiveHighlight();
                    expect(activeHighlight).not.toBeNull();
                    expect(cell.nativeElement.contains(activeHighlight)).toBe(true);
                    // the matched cell is scrolled into the visible part of the grid body
                    const cellRect = cell.nativeElement.getBoundingClientRect();
                    const bodyRect = tbody.getBoundingClientRect();
                    expect(cellRect.top, `${step}: cell top`).toBeGreaterThanOrEqual(bodyRect.top - 1);
                    expect(cellRect.bottom, `${step}: cell bottom`).toBeLessThanOrEqual(bodyRect.bottom + 1);
                }, { timeout: 2000, interval: 16 });
                // only one match is present on each page
                expect(getHighlights().length).toBe(1);
            };

            expect(grid.gridAPI.get_cell_by_index(6, 'JobTitle')?.nativeElement.getBoundingClientRect().top ?? Infinity)
                .toBeGreaterThan(tbody.getBoundingClientRect().bottom);

            await grid.findNextAsync(searchString);
            await verifyActiveMatch('findNext #1', 0, 6, 7);

            await grid.findNextAsync(searchString);
            await verifyActiveMatch('findNext #2', 1, 1, 9);

            await grid.findPrevAsync(searchString);
            await verifyActiveMatch('findPrev', 0, 6, 7);
        });

        it('Hidden columns shouldn\'t be part of the search', async () => {
            grid.columnList.get(1).hidden = true;
            fix.detectChanges();

            await grid.findNextAsync('casey');
            const activeHighlight = getActiveHighlight();
            const highlights = getHighlights();
            expect(highlights.length).toBe(0);
            expect(activeHighlight).toBe(null);
        });

        it('Search should honor the visible columns order', async () => {
            grid.columnList.get(3).pinned = true;
            const cell = grid.gridAPI.get_cell_by_index(0, 'HireDate').nativeElement;

            await grid.findNextAsync('1');
            const highlights = cell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(5);
            verifyActiveHighlight(0);
        });

        it('Active highlight should be updated when a column is pinned/unpinned', async () => {
            let cellName = grid.gridAPI.get_cell_by_index(0, 'Name').nativeElement;
            let highlights: NodeListOf<Element>;

            await grid.findNextAsync('casey');
            cellName = grid.gridAPI.get_cell_by_index(0, 'Name').nativeElement;
            highlights = cellName.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);

            grid.columnList.get(1).pinned = true;
            fix.detectChanges();
            cellName = grid.gridAPI.get_cell_by_index(0, 'Name').nativeElement;
            highlights = cellName.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);

            grid.columnList.get(1).pinned = false;
            fix.detectChanges();
            cellName = grid.gridAPI.get_cell_by_index(0, 'Name').nativeElement;
            highlights = cellName.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);
        });

        it('Active highlight should be updated when a column is hidden/shown', async () => {
            let cellName = grid.gridAPI.get_cell_by_index(0, 'Name').nativeElement;
            let highlights: NodeListOf<Element>;

            await grid.findNextAsync('casey');
            highlights = cellName.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);

            grid.columnList.get(0).hidden = true;
            fix.detectChanges();
            cellName = grid.gridAPI.get_cell_by_index(0, 'Name').nativeElement;
            highlights = cellName.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);

            grid.columnList.get(0).hidden = false;
            fix.detectChanges();
            cellName = grid.gridAPI.get_cell_by_index(0, 'Name').nativeElement;
            highlights = cellName.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);
        });

        it('Highlights should be updated after a column is hidden and another column is already hidden', async () => {
            grid.columnList.get(0).hidden = true;
            fix.detectChanges();

            await grid.findNextAsync('an');
            fix.detectChanges();
            let highlights = getHighlights();
            expect(highlights.length).toBe(3);
            verifyActiveHighlight(0);
            expect(grid.lastSearchInfo.matchCount).toBe(3);
            expect(grid.lastSearchInfo.activeMatchIndex).toBe(0);

            grid.columnList.get(1).hidden = true;
            fix.detectChanges();
            // the search restarts after change detection
            await wait();
            fix.detectChanges();
            highlights = getHighlights();
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);
            expect(grid.lastSearchInfo.matchCount).toBe(1);
            expect(grid.lastSearchInfo.activeMatchIndex).toBe(0);
        });

        it('Highlight should be updated when a column is hidden/shown and columns have different data types', async () => {
            grid.columnList.get(0).dataType = GridColumnDataType.Number;
            fix.detectChanges();

            let cell = grid.gridAPI.get_cell_by_index(0, 'ID').nativeElement;
            await grid.findNextAsync('1');
            let highlights = cell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);

            grid.columnList.get(0).hidden = true;
            fix.detectChanges();

            grid.columnList.get(0).hidden = false;
            fix.detectChanges();
            cell = grid.gridAPI.get_cell_by_index(0, 'ID').nativeElement;
            highlights = cell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(cell.innerText).toBe('1');
        });

        it('Highlight should be updated when a column is hidden and there are other hidden columns', async () => {
            grid.columnList.get(1).hidden = true;
            fix.detectChanges();

            let finds = (await grid.findNextAsync('Director')).matchCount;
            expect(finds).toEqual(2);

            grid.columnList.get(2).hidden = true;
            fix.detectChanges();

            finds = (await grid.findNextAsync('Director')).matchCount;
            expect(finds).toEqual(0);
        });

        it('Clear filter properly updates the highlights', async () => {
            let gilbertoDirectorCell = grid.gridAPI.get_cell_by_index(1, 'JobTitle').nativeElement;
            let tanyaDirectorCell = grid.gridAPI.get_cell_by_index(2, 'JobTitle').nativeElement;

            await grid.findNextAsync('director');
            fix.detectChanges();
            gilbertoDirectorCell = grid.gridAPI.get_cell_by_index(1, 'JobTitle').nativeElement;
            let activeHighlight = gilbertoDirectorCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            let highlights = gilbertoDirectorCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);

            grid.filter('Name', 'Tanya', IgxStringFilteringOperand.instance().condition('contains'));
            fix.detectChanges();
            // the search restarts after change detection
            await wait();
            fix.detectChanges();
            tanyaDirectorCell = grid.gridAPI.get_cell_by_index(0, 'JobTitle').nativeElement;
            activeHighlight = tanyaDirectorCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            highlights = tanyaDirectorCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);

            grid.clearFilter();
            fix.detectChanges();
            tanyaDirectorCell = grid.gridAPI.get_cell_by_index(2, 'JobTitle').nativeElement;
            activeHighlight = tanyaDirectorCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            highlights = tanyaDirectorCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);

            await grid.findNextAsync('Director');
            fix.detectChanges();
            gilbertoDirectorCell = grid.gridAPI.get_cell_by_index(1, 'JobTitle').nativeElement;
            activeHighlight = gilbertoDirectorCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            highlights = gilbertoDirectorCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);
        });

        it('Unsearchable column should not interfere with active highlight for other columns on its right', async () => {
            grid.columnList.get(1).searchable = false;
            grid.columnList.get(3).searchable = false;
            fix.detectChanges();

            const count = (await grid.findNextAsync('Software')).matchCount;
            const spans = getSpans();
            expect(spans.length).toBe(5);
            expect(count).toBe(5);
            verifyActiveSpan(0);

            await grid.findNextAsync('Software');
            verifyActiveSpan(1);
        });

        it('Highlights should be properly updated when a row is deleted', async () => {
            // Specify primaryKey so record deletion is allowed.
            grid.primaryKey = 'ID';
            let jackSoftwareCell = grid.gridAPI.get_cell_by_index(3, 'JobTitle').nativeElement;
            let celiaSoftwareCell = grid.gridAPI.get_cell_by_index(4, 'JobTitle').nativeElement;
            let leslieSoftwareCell = grid.gridAPI.get_cell_by_index(8, 'JobTitle').nativeElement;

            await grid.findNextAsync('software');
            jackSoftwareCell = grid.gridAPI.get_cell_by_index(3, 'JobTitle').nativeElement;
            let activeHighlight = jackSoftwareCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            let highlights = jackSoftwareCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);

            grid.deleteRow(4);
            fix.detectChanges();
            // the search restarts after change detection
            await wait();
            fix.detectChanges();
            celiaSoftwareCell = grid.gridAPI.get_cell_by_index(3, 'JobTitle').nativeElement;
            activeHighlight = celiaSoftwareCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            highlights = celiaSoftwareCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);

            await grid.findPrevAsync('software');
            leslieSoftwareCell = grid.gridAPI.get_cell_by_index(7, 'JobTitle').nativeElement;
            activeHighlight = leslieSoftwareCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            highlights = leslieSoftwareCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);
        });

        it('Highlights should be properly updated when a row is added', async () => {
            const tanyaDirectorCell = grid.gridAPI.get_cell_by_index(2, 'JobTitle').nativeElement;

            await grid.findNextAsync('director');
            await grid.findNextAsync('director');
            let activeHighlight = tanyaDirectorCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            let highlights = tanyaDirectorCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);

            grid.addRow({
                ID: 11,
                Name: 'John Doe',
                JobTitle: 'Director',
                HireDate: new Date()
            });
            fix.detectChanges();
            activeHighlight = tanyaDirectorCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            highlights = tanyaDirectorCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);

            await grid.findNextAsync('director');
            const johnDirectorCell = grid.gridAPI.get_cell_by_index(grid.rowList.length - 1, 'JobTitle').nativeElement;
            activeHighlight = johnDirectorCell.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            highlights = johnDirectorCell.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);
        });

        it('Active highlight should be updated when filtering is applied', async () => {
            await grid.findNextAsync('developer');

            grid.filter('JobTitle', 'Associate', IgxStringFilteringOperand.instance().condition('contains'));
            fix.detectChanges();
            // the search restarts after change detection
            await wait();
            fix.detectChanges();
            const highlights = getHighlights();
            expect(highlights.length).toBe(2);
            verifyActiveHighlight(0);
        });

        it('Active highlight should be preserved when all rows are filtered out', async () => {
            grid.height = '500px';
            fix.detectChanges();

            await grid.findNextAsync('casey');
            let highlights = getHighlights();
            expect(highlights.length).toBe(1);

            grid.filter('Name', 'zxxz', IgxStringFilteringOperand.instance().condition('contains'));
            fix.detectChanges();
            let activeHighlight = getActiveHighlight();
            highlights = getHighlights();
            expect(highlights.length).toBe(0);
            expect(activeHighlight).toBeNull();

            grid.clearFilter('Name');
            fix.detectChanges();
            activeHighlight = getActiveHighlight();
            highlights = getHighlights();
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);
        });

        it('Active highlight should be preserved when a column is moved', async () => {
            await grid.findNextAsync('casey');

            const columns = grid.columnList.toArray();
            grid.moveColumn(columns[0], columns[1]);
            fix.detectChanges();

            const highlights = getHighlights();
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);
        });

        it('Should exit edit mode and search a cell', async () => {
            const cell = grid.getCellByColumn(0, 'Name');
            cell.column.editable = true;
            fix.detectChanges();
            cell.editMode = true;
            fix.detectChanges();
            expect(cell.editMode).toBeTruthy();

            await grid.findNextAsync('casey');
            //grid.gridAPI.get_cell_by_index(0, 'Name').cdr.detectChanges();
            grid.gridAPI.get_cell_by_index(0, 'Name');
            grid.cdr.detectChanges();
            const highlights = grid.gridAPI.get_cell_by_index(0, 'Name').nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(cell.editMode).toBeFalsy();
            expect(highlights.length).toBe(1);
            verifyActiveHighlight(0);

            const nextCell = grid.gridAPI.get_cell_by_index(0, 'JobTitle').nativeElement;
            nextCell.dispatchEvent(new Event('click'));
            fix.detectChanges();
            expect(grid.gridAPI.get_cell_by_index(0, 'Name').nativeElement.innerText.trim()).toBe('Casey Houston');
        });

        it('Search should not change the cell\'s value', async () => {
            await grid.findNextAsync('12');
            const rowIndexes = [1, 3, 4, 5];

            rowIndexes.forEach((ind) => {
                const cell = grid.gridAPI.get_cell_by_index(ind, 'HireDate');
                const highlights = cell.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
                const activeHighlight = cell.nativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
                const cellChildren = cell.nativeElement.children as HTMLCollection;

                // Check whether search does not change the cell's value
                expect(cellChildren.length).toBe(2);
                expect(cell.nativeElement.innerText.trim()).toBe(cell.value);
                expect((cellChildren[0] as HTMLElement).hidden).toBeTruthy();
                expect((cellChildren[1] as HTMLElement).hidden).toBeFalsy();

                expect(highlights.length).toBe(1);
                if (ind === 1) {
                    verifyActiveHighlight(0);
                } else {
                    expect(activeHighlight).toBeNull();
                }
                expect((highlights[0] as HTMLElement).innerText).toEqual('12');
            });
        });

        it('Search should close row edit mode', async () => {
            grid.primaryKey = 'ID';
            grid.rowEditable = true;
            grid.getColumnByName('Name').editable = true;
            grid.cdr.detectChanges();
            fix.detectChanges();
            const row = grid.getRowByIndex(0);
            const cell = grid.gridAPI.get_cell_by_index(0, 'Name');

            await grid.findNextAsync('Casey');
            grid.cdr.detectChanges();
            fix.detectChanges();
            let highlights = cell.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(row.inEditMode).toBe(false);
            cell.nativeElement.dispatchEvent(new Event('dblclick'));
            fix.detectChanges();
            expect(row.inEditMode).toBe(true);

            let cellInput = null;
            cellInput = cell.nativeElement.querySelector('[igxinput]');
            cellInput.value = 'newCellValue';
            cellInput.dispatchEvent(new Event('input'));
            fix.detectChanges();

            await grid.findNextAsync('Casey');
            grid.cdr.detectChanges();
            fix.detectChanges();
            highlights = cell.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(row.inEditMode).toBe(false);
        });

        it('Should keep edit mode when tabbing, after search is applied', async () => {
            grid.primaryKey = 'ID';
            grid.getColumnByName('Name').editable = true;
            grid.getColumnByName('JobTitle').editable = true;
            fix.detectChanges();
            const cell = grid.gridAPI.get_cell_by_index(1, 'Name');
            const caseyCell = grid.gridAPI.get_cell_by_index(0, 'Name');
            const newVal = 'newCellValue';

            await grid.findNextAsync('Casey');
            fix.detectChanges();
            let highlights = caseyCell.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);

            UIInteractions.simulateDoubleClickAndSelectEvent(cell.nativeElement);
            fix.detectChanges();

            expect(cell.editMode).toBeTruthy();
            highlights = caseyCell.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);

            let cellInput = null;
            cellInput = cell.nativeElement.querySelector('[igxinput]');
            UIInteractions.setInputElementValue(cellInput, newVal);

            // press tab on edited cell
            GridFunctions.simulateGridContentKeydown(fix, 'tab');
            fix.detectChanges();

            expect(cell.value).toBe(newVal);
            expect(cell.editMode).toBeFalsy();
            highlights = caseyCell.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);

            const nextCell = grid.gridAPI.get_cell_by_index(1, 'JobTitle');
            expect(nextCell.editMode).toBeTruthy();
            expect(highlights.length).toBe(1);
        });
    });

    describe('ScrollableGrid - ', () => {
        beforeEach(() => {
            fix = TestBed.createComponent(ScrollableGridSearchComponent);
            component = fix.componentInstance;
            grid = component.grid;
            setupGridScrollDetection(fix, grid);
            fix.detectChanges();

            grid.data[29].HireDate = '1887-11-28T11:23:17.714Z';
            grid.width = '500px';
            grid.height = '600px';
            fixNativeElement = fix.debugElement.nativeElement;
            fix.detectChanges();
        });

        afterEach(() => {
            clearGridSubs();
        });

        it('findNext scrolls to cells out of view', async () => {
            await grid.findNextAsync('30');
            await wait(100);
            fix.detectChanges();
            expect(isInView(29, grid.virtualizationState)).toBeTruthy();

            await grid.findNextAsync('1887');
            await wait(100);
            fix.detectChanges();
            expect(isInView(3, grid.rowList.first.virtDirRow.state)).toBeTruthy();
        });

        it('findPrev scrolls to cells out of view', async () => {
            await grid.findPrevAsync('30');
            await wait(100);
            fix.detectChanges();
            expect(isInView(29, grid.virtualizationState)).toBeTruthy();

            await grid.findPrevAsync('1887');
            await wait(100);
            fix.detectChanges();
            expect(isInView(3, grid.rowList.first.virtDirRow.state)).toBeTruthy();
        });

        it('should keep the active highlight when active cell enters and exits edit mode', async () => {
            const rv = fix.debugElement.query(By.css(CELL_CSS_CLASS)).nativeElement;
            const cell = grid.getCellByColumn(0, 'ID');
            const initialValue = rv.textContent.trim();
            let activeHighlight = rv.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(activeHighlight).toBeNull();

            cell.column.editable = true;
            await grid.findNextAsync('1');
            fix.detectChanges();
            activeHighlight = rv.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(activeHighlight).not.toBeNull();

            cell.editMode = true;
            fix.detectChanges();
            expect(cell.editMode).toBe(true);
            activeHighlight = rv.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(activeHighlight).toBeNull();

            cell.editMode = false;
            fix.detectChanges();
            expect(rv.innerText).toBe(initialValue);
            expect(rv.querySelectorAll(HIGHLIGHT_CSS_CLASS).length).toBe(1);
            activeHighlight = rv.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(activeHighlight).not.toBeNull();
        });

        it('should update highlights when a new value is entered', async () => {
            const rv = fix.debugElement.query(By.css(CELL_CSS_CLASS));
            const cell = grid.getCellByColumn(0, 'ID');
            cell.column.editable = true;
            fix.detectChanges();
            let activeHighlight = rv.nativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(activeHighlight).toBeNull();

            await grid.findNextAsync('1');
            fix.detectChanges();
            activeHighlight = rv.nativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(activeHighlight).not.toBeNull();

            cell.editMode = true;
            fix.detectChanges();
            expect(cell.editMode).toBe(true);

            const inputElem: HTMLInputElement = rv.nativeElement.querySelector('input') as HTMLInputElement;
            inputElem.value = '11';
            fix.detectChanges();
            cell.update(inputElem.value);
            fix.detectChanges();
            expect(rv.nativeElement.innerText).toBe('11');
            activeHighlight = rv.nativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            const highlights = rv.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(2);
            verifyActiveHighlight(0);
        });

        it('should update highlights when the cell value is cleared', async () => {
            const rv = fix.debugElement.queryAll(By.css(CELL_CSS_CLASS))[1].nativeElement;
            const rv2 = fix.debugElement.queryAll(By.css(CELL_CSS_CLASS))[2].nativeElement;
            const cell = grid.getCellByColumn(0, 'Name');
            let activeHighlight = rv.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(activeHighlight).toBeNull();

            cell.column.editable = true;
            await grid.findNextAsync('c');
            fix.detectChanges();
            activeHighlight = rv.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(activeHighlight).not.toBeNull();

            cell.editMode = true;
            fix.detectChanges();
            expect(cell.editMode).toBe(true);

            const inputElem: HTMLInputElement = rv.querySelector('input') as HTMLInputElement;
            inputElem.value = '';
            cell.update(inputElem.value);
            fix.detectChanges();
            // the search restarts after change detection
            await wait();
            fix.detectChanges();
            activeHighlight = rv.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            let highlights = rv.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(0);
            expect(activeHighlight).toBeNull();

            activeHighlight = rv2.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            highlights = rv2.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(highlights.length).toBe(1);
            expect(activeHighlight).toBe(highlights[0]);
        });

        it('Should update highlight when setting perPage option', async () => {
            fix.componentInstance.paging = true;
            fix.detectChanges();

            const searchString = 'casey';
            await grid.findNextAsync(searchString);
            await grid.findNextAsync(searchString);
            fix.detectChanges();
            let activeHighlight = getActiveHighlight();
            expect(activeHighlight).not.toBeNull();
            expect(grid.paginator.page).toBe(0);

            grid.paginator.perPage = 9;
            fix.detectChanges();
            activeHighlight = getActiveHighlight();
            expect(activeHighlight).toBeNull();
            expect(grid.page).toBe(0);

            grid.paginator.page = 1;
            fix.detectChanges();
            activeHighlight = getActiveHighlight();
            expect(activeHighlight).not.toBeNull();
        });
    });

    describe('Groupable Grid', () => {
        beforeEach(() => {
            fix = TestBed.createComponent(GroupableGridSearchComponent);
            fix.detectChanges();

            component = fix.componentInstance;
            grid = component.grid;
            fixNativeElement = fix.debugElement.nativeElement;
        });

        it('Should be able to navigate through highlights with grouping enabled', async () => {
            grid.groupBy({
                fieldName: 'JobTitle',
                dir: SortingDirection.Asc,
                ignoreCase: true,
                strategy: DefaultSortingStrategy.instance()
            });
            fix.detectChanges();
            await grid.findNextAsync('Software');
            fix.detectChanges();
            let spans = getSpans();
            expect(spans.length).toBe(5);
            verifyActiveHighlight(0);

            await grid.findNextAsync('Software');
            await grid.findNextAsync('Software');
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(5);
            verifyActiveHighlight(2);

            await grid.findPrevAsync('Software');
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(5);
            verifyActiveHighlight(1);

            await grid.findPrevAsync('Software');
            await grid.findPrevAsync('Software');
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(5);
            verifyActiveHighlight(4);
        });

        it('Should be able to react to changes in grouping', async () => {
            grid.groupBy({
                fieldName: 'JobTitle',
                dir: SortingDirection.Asc,
                ignoreCase: true,
                strategy: DefaultSortingStrategy.instance()
            });
            fix.detectChanges();

            let cell = grid.gridAPI.get_cell_by_index(1, 'JobTitle');
            await grid.findNextAsync('software');
            fix.detectChanges();
            let highlight = cell.nativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(highlight !== null).toBeTruthy();

            grid.clearGrouping();
            fix.detectChanges();
            cell = grid.gridAPI.get_cell_by_index(6, 'JobTitle');
            highlight = cell.nativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(highlight !== null).toBeTruthy();

            grid.groupBy([{
                    fieldName: 'JobTitle',
                    dir: SortingDirection.Asc,
                    ignoreCase: true,
                    strategy: DefaultSortingStrategy.instance()
                }, {
                    fieldName: 'Company',
                    dir: SortingDirection.Desc,
                    ignoreCase: true,
                    strategy: DefaultSortingStrategy.instance()
                }]);
            fix.detectChanges();
            cell = grid.gridAPI.get_cell_by_index(4, 'JobTitle');
            highlight = cell.nativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(highlight !== null).toBeTruthy();

            grid.groupBy({
                fieldName: 'JobTitle',
                dir: SortingDirection.Desc,
                ignoreCase: true,
                strategy: DefaultSortingStrategy.instance()
            });
            fix.detectChanges();
            await grid.findNextAsync('software');
            fix.detectChanges();
            cell = grid.gridAPI.get_cell_by_index(5, 'JobTitle');
            highlight = cell.nativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);
            expect(highlight !== null).toBeTruthy();
        });

        it('Should be able to navigate through highlights with grouping and paging enabled', async () => {
            grid.groupBy({
                fieldName: 'JobTitle',
                dir: SortingDirection.Asc,
                ignoreCase: true,
                strategy: DefaultSortingStrategy.instance()
            });
            fix.componentInstance.paging = true;
            fix.detectChanges();
            grid.paginator.perPage = 6;
            fix.detectChanges();

            await grid.findNextAsync('Software');
            fix.detectChanges();
            let spans = getSpans();
            expect(spans.length).toBe(2);
            verifyActiveSpan(0);
            expect(grid.paginator.page).toBe(0);

            await grid.findPrevAsync('Software');
            fix.detectChanges();
            spans = getSpans();
            verifyActiveSpan(1);
            expect(spans.length).toBe(2);
            expect(grid.paginator.page).toBe(2);

            await grid.findPrevAsync('Software');
            await grid.findPrevAsync('Software');
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(1);
            verifyActiveSpan(0);
            expect(grid.paginator.page).toBe(1);
        });

        it('Should be able to properly handle perPage changes with grouping and paging', async () => {
            fix.componentInstance.paging = true;
            fix.detectChanges();
            grid.groupBy({
                fieldName: 'JobTitle',
                dir: SortingDirection.Asc,
                ignoreCase: true,
                strategy: DefaultSortingStrategy.instance()
            });
            grid.paginator.perPage = 16;
            grid.cdr.detectChanges();
            fix.detectChanges();

            await grid.findNextAsync('Software');
            await grid.findNextAsync('Software');
            await grid.findNextAsync('Software');
            fix.detectChanges();
            let spans = getSpans();
            verifyActiveSpan(2);
            expect(spans.length).toBe(5);
            expect(grid.paginator.page).toBe(0);

            grid.paginator.perPage = 8;
            fix.detectChanges();
            spans = getSpans();
            const activeSpan = getActiveSpan();
            expect(spans.length).toBe(2);
            expect(activeSpan).toBeNull();
            expect(grid.page).toBe(0);

            grid.paginator.page = 1;
            fix.detectChanges();
            spans = getSpans();
            verifyActiveSpan(0);
            expect(spans.length).toBe(3);
            expect(grid.page).toBe(1);
        });

        it('Should be able to properly handle navigating through collapsed rows', async () => {
            grid.groupBy({
                fieldName: 'JobTitle',
                dir: SortingDirection.Asc,
                ignoreCase: true,
                strategy: DefaultSortingStrategy.instance()
            });
            fix.detectChanges();

            await grid.findNextAsync('software');
            await grid.findNextAsync('software');
            await grid.findNextAsync('software');
            fix.detectChanges();

            grid.toggleGroup(grid.groupsRecords[0]);
            fix.detectChanges();
            let spans = getSpans();
            expect(spans.length).toBe(3);
            verifyActiveSpan(0);

            await grid.findNextAsync('software');
            await grid.findNextAsync('software');
            await grid.findNextAsync('software');
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(5);
            verifyActiveSpan(0);
            expect(grid.isExpandedGroup(grid.groupsRecords[0])).toBeTruthy();
        });

        it('Should be able to navigate through highlights when scrolling with grouping enabled', async () => {
            fix.autoDetectChanges();
            grid.height = '500px';
            fix.detectChanges();

            grid.groupBy({
                fieldName: 'JobTitle',
                dir: SortingDirection.Asc,
                ignoreCase: true,
                strategy: DefaultSortingStrategy.instance()
            });
            fix.detectChanges();
            await grid.findNextAsync('a');
            await wait();
            fix.detectChanges();

            (grid as any).scrollTo(9, 0);
            await firstValueFrom(grid.verticalScrollContainer.chunkLoad);
            fix.detectChanges();
            const row = grid.gridAPI.get_row_by_index(9);
            const spans = row.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(spans.length).toBe(5);
        });

        it('Should be able to search when grouping is enabled', async () => {
            grid.height = '400px';
            fix.detectChanges();

            grid.groupBy({
                fieldName: 'JobTitle',
                dir: SortingDirection.Asc,
                ignoreCase: true,
                strategy: DefaultSortingStrategy.instance()
            });
            fix.detectChanges();
            await grid.findNextAsync('Casey');
            await wait(100);
            fix.detectChanges();
            let row = grid.gridAPI.get_row_by_index(17);
            let spans = row.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(spans.length).toBe(1);

            grid.toggleAllGroupRows();
            fix.detectChanges();
            (grid as any).scrollTo(0, 0);
            await wait(100);
            fix.detectChanges();
            grid.toggleGroup(grid.groupsRecords[0]);
            fix.detectChanges();
            grid.toggleGroup(grid.groupsRecords[1]);
            fix.detectChanges();

            await grid.findNextAsync('Casey');
            await wait(100);
            fix.detectChanges();
            row = grid.gridAPI.get_row_by_index(11);
            spans = row.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);
            expect(spans.length).toBe(1);
        });

        it('Should be able to properly handle navigating through collapsed rows with paging', async () => {
            grid.groupBy({
                fieldName: 'JobTitle',
                dir: SortingDirection.Asc,
                ignoreCase: true,
                strategy: DefaultSortingStrategy.instance()
            });
            fix.componentInstance.paging = true;
            fix.detectChanges();
            grid.paginator.perPage = 8;
            fix.detectChanges();
            await grid.findNextAsync('software');
            await grid.findNextAsync('software');
            fix.detectChanges();
            grid.toggleGroup(grid.groupsRecords[0]);
            await grid.findNextAsync('software');
            fix.detectChanges();
            let spans = getSpans();
            expect(spans.length).toBe(3);
            verifyActiveSpan(0);
            expect(grid.paginator.page).toBe(1);

            await grid.findNextAsync('software');
            await grid.findNextAsync('software');
            await grid.findNextAsync('software');
            fix.detectChanges();
            spans = getSpans();
            expect(spans.length).toBe(2);
            verifyActiveSpan(0);
            expect(grid.isExpandedGroup(grid.groupsRecords[0])).toBeTruthy();
            expect(grid.paginator.page).toBe(0);
        });

        it('Should highlight search results in pinned and unpinned row areas separately', async () => {
            grid.getRowByIndex(2).pin();
            fix.detectChanges();

            await grid.findNextAsync('Tanya Bennett');
            fix.detectChanges();

            const spans = getSpans();
            expect(spans.length).toBe(2);
            verifyActiveSpan(0);

            await grid.findNextAsync('Tanya Bennett');
            fix.detectChanges();
            verifyActiveSpan(1);
        });

        it('Should differentiate IgxHighlightDirective\'s metadata of pinned and unpinned rows', async () => {
            grid.getRowByIndex(2).pin();
            fix.detectChanges();

            await grid.findNextAsync('Tanya Bennett');
            fix.detectChanges();

            const highlightDirectives = fix.debugElement.queryAll(By.css('div[igxtexthighlight]')).filter((el) => {
                return el.nativeElement.innerText.trim() === 'Tanya Bennett';
            });
            const firstHighlight = highlightDirectives[0].injector.get(IgxTextHighlightDirective);
            const secondHighlight = highlightDirectives[1].injector.get(IgxTextHighlightDirective);

            expect(firstHighlight.metadata.get('pinned')).toBe(true);
            expect(secondHighlight.metadata.get('pinned')).toBe(false);
        });
    });

    describe('Grid with Avatar - ', () => {
        beforeEach(() => {
            fix = TestBed.createComponent(GridWithAvatarComponent);
            grid = fix.componentInstance.grid;
            fix.detectChanges();
        });

        it('Cells with no text should be excluded from the search', async () => {
            const matches = (await grid.findNextAsync('https')).matchCount;
            expect(matches).toBe(0);
        });

        it('Cells with custom template should be excluded from search when pin/unpin', async () => {
            grid.columnList.get(1).pinned = true;
            fix.detectChanges();
            const matches = (await grid.findNextAsync('https')).matchCount;
            expect(matches).toBe(0);
            let cell = grid.gridAPI.get_cell_by_index(0, 'Avatar').nativeElement;
            expect(cell.children.length).toBe(1);
            let image = cell.querySelector('.cell__inner, .avatar-cell') as HTMLElement;
            expect(image.hidden).toBeFalsy();

            grid.columnList.get(1).pinned = false;
            fix.detectChanges();
            cell = grid.gridAPI.get_cell_by_index(0, 'Avatar').nativeElement;
            expect(cell.children.length).toBe(1);
            image = cell.querySelector('.cell__inner, .avatar-cell');
            expect(image.hidden).toBeFalsy();
        });
    });

    const isInView = (index, state: IForOfState): boolean => index > state.startIndex && index <= state.startIndex + state.chunkSize;

    const getSpans = () => fixNativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);

    const getActiveSpan = () => fixNativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);

    const verifyActiveSpan = (expectedActiveSpanIndex: number) => {
        const spans = getSpans();
        const activeSpan = getActiveSpan();
        expect(activeSpan).toBe(spans[expectedActiveSpanIndex]);
    };

    const getActiveHighlight = () => grid.nativeElement.querySelector(HIGHLIGHT_ACTIVE_CSS_CLASS);

    const getHighlights = () => grid.nativeElement.querySelectorAll(HIGHLIGHT_CSS_CLASS);

    const verifyActiveHighlight = (expectedActiveHighlightIndex: number) => {
        const highlights = getHighlights();
        const activeHighlight = getActiveHighlight();
        expect(activeHighlight).toBe(highlights[expectedActiveHighlightIndex]);
    };
});
