import {
    AfterViewInit,
    ChangeDetectorRef,
    Component,
    ElementRef,
    Injectable,
    OnInit,
    ViewChild,
    TemplateRef,
    inject,
    ChangeDetectionStrategy,
    provideCheckNoChangesConfig,
    provideZonelessChangeDetection,
    signal,
    viewChild
} from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { BehaviorSubject, firstValueFrom, Observable } from 'rxjs';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { IgxGridComponent } from './grid.component';
import {
    IGridRowEventArgs,
    IgxColumnComponent,
    IgxColumnGroupComponent,
    IgxGridEmptyTemplateDirective,
    IgxGridFooterComponent,
    IgxGridLoadingTemplateDirective,
    IgxGridRow,
    IgxGroupByRow,
    IgxSummaryRow,
    GridSelectionMode,
    IgxCellTemplateDirective
} from 'igniteui-angular/grids/core';
import { IgxChipComponent } from 'igniteui-angular/chips';
import { IgxCheckboxComponent } from 'igniteui-angular/checkbox';
import { IForOfState } from 'igniteui-angular/directives';
import { GridTemplateStrings } from '../../../test-utils/template-strings.spec';
import { SampleTestData } from '../../../test-utils/sample-test-data.spec';
import { BasicGridComponent } from '../../../test-utils/grid-base-components.spec';
import { IgxGridInShadowRootComponent } from '../../../test-utils/grid-samples.spec';
import { UIInteractions, frames, nextFrame, wait } from '../../../test-utils/ui-interactions.spec';
import { IgxTabContentComponent, IgxTabHeaderComponent, IgxTabItemComponent, IgxTabsComponent } from 'igniteui-angular/tabs';
import { IgxGridRowComponent } from './grid-row.component';
import { GRID_SCROLL_CLASS, GridFunctions } from '../../../test-utils/grid-functions.spec';
import { AsyncPipe, registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { advance, setElementSize, useFakeClock, ymd } from '../../../test-utils/helper-utils.spec';
import {
    FilteringExpressionsTree,
    FilteringLogic,
    getComponentSize,
    GridColumnDataType,
    IgxNumberFilteringOperand,
    IgxStringFilteringOperand,
    ISortingExpression,
    ɵSize,
    SortingDirection,
    GridResourceStringsEN,
    changei18n,
    IgxOverlayService
} from 'igniteui-angular/core';
import { IgxPaginatorComponent, IgxPaginatorContentDirective } from 'igniteui-angular/paginator';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { IgxGridBaseDirective, SCROLL_THROTTLE_TIME_MULTIPLIER } from './../src/grid-base.directive';

/** Throttle of the grid's ResizeObserver handler (`throttleTime(40, ...)` in grid-base.directive.ts). */
const RESIZE_THROTTLE_TIME = 40;

/**
 * Waits for the grid's ResizeObserver to report (after the next frame's rAF callbacks), then advances the
 * fake clock past its throttle window, so a resize that lands inside the window is emitted on the trailing edge.
 */
const resizeObserved = async (fixture: ComponentFixture<unknown>) => {
    await frames(2);
    await advance(fixture, RESIZE_THROTTLE_TIME);
};

describe('IgxGrid Component Tests #grid', () => {
    const MIN_COL_WIDTH = '136px';
    const COLUMN_HEADER_CLASS = '.igx-grid-th';

    const TBODY_CLASS = '.igx-grid__tbody-content';
    const THEAD_CLASS = '.igx-grid-thead';

    describe('IgxGrid - input properties', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridTestComponent,
                    IgxGridMarkupDeclarationComponent,
                    IgxGridRemoteVirtualizationComponent,
                    IgxGridRemoteOnDemandComponent,
                    IgxGridEmptyMessage100PercentComponent
                ]
            })
                .compileComponents();
        });

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                providers: [{ provide: SCROLL_THROTTLE_TIME_MULTIPLIER, useValue: 0 }]
            }).compileComponents();
        });

        it('should initialize a grid with columns from markup', () => {
            const fix = TestBed.createComponent(IgxGridMarkupDeclarationComponent);
            fix.detectChanges();

            const grid = fix.componentInstance.instance;
            const domGrid = fix.debugElement.query(By.css('igx-grid')).nativeElement;

            expect(grid, 'Grid initializing through markup failed').toBeDefined();
            expect(grid.columnList.length, 'Invalid number of columns initialized').toEqual(2);
            expect(grid.rowList.length, 'Invalid number of rows initialized').toEqual(3);

            expect(grid.id).toContain('igx-grid-');
            expect(domGrid.id).toContain('igx-grid-');

            grid.id = 'customGridId';
            fix.detectChanges();

            expect(grid.id).toBe('customGridId');
            expect(domGrid.id).toBe('customGridId');
            expect(fix.componentInstance.columnEventCount).toEqual(2);
        });

        it('should initialize a grid with autogenerated columns', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.data = [
                { Number: 1, String: '1', Boolean: true, Date: new Date(Date.now()) }
            ];
            fix.componentInstance.columns = [];
            fix.componentInstance.autoGenerate = true;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const grid = fix.componentInstance.grid;

            expect(grid, 'Grid initializing through autoGenerate failed').toBeDefined();
            expect(grid.columns.length, 'Invalid number of columns initialized').toEqual(4);
            expect(grid.rowList.length, 'Invalid number of rows initialized').toEqual(1);
            expect(grid.columns[0].dataType, 'Invalid dataType set on column').toEqual(GridColumnDataType.Number);
            expect(grid.columns.find((col) => col.index === 1).dataType, 'Invalid dataType set on column').toEqual(GridColumnDataType.String);
            expect(grid.columns.find((col) => col.index === 2).dataType, 'Invalid dataType set on column').toEqual(GridColumnDataType.Boolean);
            expect(grid.columns[grid.columns.length - 1].dataType, 'Invalid dataType set on column').toEqual(GridColumnDataType.Date);
            expect(fix.componentInstance.columnEventCount).toEqual(4);
        });

        it('should initialize a grid with data and columns if autoGenerate is set after the data', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.data = [
                { Number: 1, String: '1', Boolean: true, Date: new Date(Date.now()) }
            ];
            fix.componentInstance.columns = [];
            fix.detectChanges();

            const grid = fix.componentInstance.grid;

            expect(grid.columns.length).toBe(0);

            fix.componentInstance.autoGenerate = true;
            fix.detectChanges();

            expect(grid.columns.length).toBe(4);
            expect(grid.rowList.length).toBe(1);
        });

        it('should initialize a grid and change column properties during initialization', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.columns = [];
            fix.componentInstance.autoGenerate = true;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const grid = fix.componentInstance.grid;

            grid.columnList.forEach((column) => {
                expect(column.filterable).toEqual(true);
                expect(column.sortable).toEqual(true);
            });
        });

        it('should skip properties from autoGenerateExclude when auto-generating columns', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.data = [
                { Number: 1, String: '1', Boolean: true, Date: new Date(Date.now()) }
            ];
            fix.componentInstance.autoGenerateExclude = ['Date', 'String'];
            fix.componentInstance.columns = [];
            fix.componentInstance.autoGenerate = true;
            fix.detectChanges();
            const grid = fix.componentInstance.grid;

            expect(grid.columns.map(col => col.field), 'Invalid columns after exclusion initialized').toEqual(['Number', 'Boolean']);
        });

        it('should initialize a grid and allow changing columns runtime with @for', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.detectChanges();
            // reverse order of @for bound collection
            fix.componentInstance.columns.reverse();
            fix.detectChanges();
            // check order
            const grid = fix.componentInstance.grid;
            expect(grid.columns[0].field).toBe('value');
            expect(grid.columns[1].field).toBe('index');
        });

        it('should preserve row ordering when the viewport grows at the bottom', async () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.data = Array.from({ length: 1000 }, (_, index) => ({ index, value: index }));
            fix.detectChanges();
            fix.detectChanges();

            const grid = fix.componentInstance.grid;
            const lastIndex = fix.componentInstance.data.length - 1;

            grid.verticalScrollContainer.scrollTo(lastIndex);
            await wait(100);

            grid.height = '200px';
            fix.detectChanges();
            await wait(100);

            grid.height = '600px';
            fix.detectChanges();
            await wait(100);

            grid.verticalScrollContainer.scrollTo(lastIndex);
            await wait(100);

            const renderedIndexes = grid.rowList.toArray().map(row => row.data.index);
            expect(renderedIndexes[renderedIndexes.length - 1]).toBe(lastIndex);
            renderedIndexes.forEach((index, position) => {
                if (position > 0) {
                    expect(index).toBe(renderedIndexes[position - 1] + 1);
                }
            });
            fix.destroy();
        });

        it('should initialize grid with remote virtualization', async () => {
            const fix = TestBed.createComponent(IgxGridRemoteVirtualizationComponent);
            fix.detectChanges();
            await nextFrame();
            let rows = fix.componentInstance.instance.rowList.toArray();
            expect(rows.length).toEqual(10);

            const verticalScroll = fix.componentInstance.instance.verticalScrollContainer;
            const elem = verticalScroll['scrollComponent'].elementRef.nativeElement;

            // scroll down
            expect(() => {
                elem.scrollTop = 1000;
                fix.detectChanges();
                fix.componentRef.hostView.detectChanges();
            }).not.toThrow();

            fix.detectChanges();
            fix.componentInstance.cdr.detectChanges();
            await nextFrame();
            rows = fix.componentInstance.instance.rowList.toArray();
            const data = fix.componentInstance.data.source.getValue();
            for (let i = fix.componentInstance.instance.virtualizationState.startIndex; i < rows.length; i++) {
                expect(rows[i].data['Col1'])
                    .toBe(data[i]['Col1']);
            }
        });

        it('should invoke the navigateTo callback once remote data for the target row is loaded', async () => {
            const fix = TestBed.createComponent(IgxGridRemoteVirtualizationComponent);
            fix.detectChanges();
            await nextFrame();
            const grid = fix.componentInstance.instance;
            // the sample service always returns 10 records per chunk, so keep them enough to fill the view
            grid.height = '300px';
            fix.detectChanges();
            await nextFrame();
            expect(grid.totalItemCount).toBe(1000);

            let args;
            grid.navigateTo(500, 0, (a) => args = a);
            await nextFrame();
            fix.detectChanges();
            await nextFrame();

            expect(args).toBeDefined();
            expect(args.targetType).toBe('dataCell');
            expect(args.target.row.index).toBe(500);
            expect(args.target.value).toBe(5000);
        });

        it('should not throw when navigating to a remote row that is not loaded in the current chunk', async () => {
            const fix = TestBed.createComponent(IgxGridRemoteVirtualizationComponent);
            fix.detectChanges();
            await nextFrame();
            const grid = fix.componentInstance.instance;
            // the sample service returns 10 records per chunk, which does not fill the 600px view,
            // so the target row stays outside of the loaded data after scrolling
            const cb = vi.fn();

            grid.navigateTo(500, 0, cb);
            await nextFrame();
            fix.detectChanges();
            await nextFrame();

            expect(grid.virtualizationState.startIndex).toBeGreaterThan(0);
            expect(grid.rowList.find(r => r.index === 500)).toBeUndefined();
            expect(cb).not.toHaveBeenCalled();
        });

        it('should return only the loaded rows with getRowByIndex when using remote virtualization', async () => {
            const fix = TestBed.createComponent(IgxGridRemoteVirtualizationComponent);
            fix.detectChanges();
            await nextFrame();
            const grid = fix.componentInstance.instance;
            grid.height = '300px';
            fix.detectChanges();
            await nextFrame();

            grid.navigateTo(500);
            await nextFrame();
            fix.detectChanges();
            await nextFrame();

            const startIndex = grid.virtualizationState.startIndex;
            expect(startIndex).toBeGreaterThan(0);
            expect(grid.dataView.length).toBeLessThan(startIndex + grid.virtualizationState.chunkSize);

            const row = grid.getRowByIndex(startIndex + 1);
            expect(row).toBeDefined();
            expect(row.index).toBe(startIndex + 1);
            expect(row.data.Col1).toBe((startIndex + 1) * 10);
            expect(grid.getRowByIndex(0)).toBeUndefined();
        });

        it('should remove all rows if data becomes null/undefined.', () => {
            const fix = TestBed.createComponent(IgxGridRemoteVirtualizationComponent);
            fix.detectChanges();
            const grid = fix.componentInstance.instance;
            expect(grid.rowList.length).toEqual(10);

            fix.componentInstance.nullData();
            fix.detectChanges();

            const noRecordsSpan = fix.debugElement.query(By.css('.igx-grid__tbody-message'));
            expect(grid.rowList.length).toEqual(0);
            expect(noRecordsSpan).toBeTruthy();
            expect(noRecordsSpan.nativeElement.innerText).toBe('Grid has no data.');
        });

        it('height/width should be calculated depending on number of records', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            fix.componentInstance.grid.height = null;
            fix.detectChanges();

            const gridBody = fix.debugElement.query(By.css(TBODY_CLASS));
            const gridHeader = fix.debugElement.query(By.css(THEAD_CLASS));
            const gridFooter = fix.debugElement.query(By.css('.igx-grid__tfoot'));
            const gridScroll = fix.debugElement.query(By.css(GRID_SCROLL_CLASS));
            let gridBodyHeight;

            expect(grid.rowList.length).toEqual(1);
            expect(window.getComputedStyle(gridBody.nativeElement).height).toMatch('51px');

            for (let i = 2; i <= 30; i++) {
                grid.addRow({ index: i, value: i });
            }

            fix.detectChanges();

            expect(grid.rowList.length).toEqual(30);
            expect(window.getComputedStyle(gridBody.nativeElement).height).toMatch('1530px');
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(false);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(false);

            grid.height = '200px';
            fix.detectChanges();

            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            // no horizontal scr, since columns have no width hence they should
            // distribute the available width between them
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(false);
            const verticalScrollHeight = fix.componentInstance.getVerticalScrollHeight();

            grid.width = '200px';
            fix.detectChanges();

            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.getVerticalScrollHeight()).toBeLessThan(verticalScrollHeight);
            gridBodyHeight = parseInt(window.getComputedStyle(grid.nativeElement).height, 10)
                - parseInt(window.getComputedStyle(gridHeader.nativeElement).height, 10)
                - parseInt(window.getComputedStyle(gridFooter.nativeElement).height, 10)
                - parseInt(window.getComputedStyle(gridScroll.nativeElement).height, 10);

            expect(window.getComputedStyle(grid.nativeElement).width).toMatch('200px');
            expect(window.getComputedStyle(grid.nativeElement).height).toMatch('200px');
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toEqual(gridBodyHeight);

            grid.height = '50%';
            fix.detectChanges();
            grid.width = '50%';
            fix.detectChanges();

            expect(window.getComputedStyle(grid.nativeElement).height).toMatch('300px');
            expect(window.getComputedStyle(grid.nativeElement).width).toMatch('400px');

            gridBodyHeight = parseInt(window.getComputedStyle(grid.nativeElement).height, 10)
                - parseInt(window.getComputedStyle(gridHeader.nativeElement).height, 10)
                - parseInt(window.getComputedStyle(gridFooter.nativeElement).height, 10);

            // The scrollbar is no longer visible
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toEqual(gridBodyHeight);
        });

        it('should not have column misalignment when no vertical scrollbar is shown', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const grid = fix.componentInstance.grid;
            const gridBody = fix.debugElement.query(By.css(TBODY_CLASS));
            const gridHeader = fix.debugElement.query(By.css(THEAD_CLASS));

            expect(window.getComputedStyle(gridBody.children[0].nativeElement).width).toEqual(window.getComputedStyle(gridHeader.children[0].nativeElement).width);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it('should change grid size runtime correctly', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            const grid = fixture.componentInstance.grid;
            fixture.componentInstance.columns[1].hasSummary = true;
            grid.summaryRowHeight = 0;
            // density with custom class #6931:
            grid.nativeElement.classList.add('custom');
            fixture.detectChanges();

            const headerHight = fixture.debugElement.query(By.css(THEAD_CLASS)).query(By.css('.igx-grid__tr')).nativeElement;
            const rowHeight = fixture.debugElement.query(By.css(TBODY_CLASS)).query(By.css('.igx-grid__tr')).nativeElement;
            const summaryItemHeight = fixture.debugElement.query(By.css('.igx-grid__tfoot'))
                .query(By.css('.igx-grid-summary__item')).nativeElement;
            const summaryRowHeight = fixture.debugElement.query(By.css('.igx-grid__tfoot')).nativeElement;
            // TODO: vitest-migration: Verify this matches strict array content (multiset equality). Vitest's arrayContaining is a subset check.


            expect(grid.nativeElement.classList).toHaveLength(2);


            expect(Array.from(grid.nativeElement.classList)).toEqual(expect.arrayContaining(['igx-grid', 'custom']));
            expect(getComponentSize(grid.nativeElement)).toEqual('3');
            expect(grid.defaultRowHeight).toBe(50);
            expect(headerHight.offsetHeight).toBe(grid.defaultRowHeight);
            expect(rowHeight.offsetHeight).toBe(51);
            expect(summaryItemHeight.offsetHeight).toBe(grid.defaultSummaryHeight - 1);
            expect(summaryRowHeight.offsetHeight).toBe(grid.defaultSummaryHeight);
            useFakeClock();
            setElementSize(grid.nativeElement, ɵSize.Medium);
            grid.summaryRowHeight = null;
            fixture.detectChanges();
            await resizeObserved(fixture);
            fixture.detectChanges();

            expect(getComponentSize(grid.nativeElement)).toEqual('2');
            expect(grid.defaultRowHeight).toBe(40);
            expect(headerHight.offsetHeight).toBe(grid.defaultRowHeight);
            expect(rowHeight.offsetHeight).toBe(41);
            expect(summaryItemHeight.offsetHeight).toBe(grid.defaultSummaryHeight - 1);
            expect(summaryRowHeight.offsetHeight).toBe(grid.defaultSummaryHeight);
            setElementSize(grid.nativeElement, ɵSize.Small);
            grid.summaryRowHeight = undefined;
            fixture.detectChanges();
            await resizeObserved(fixture);
            fixture.detectChanges();

            expect(getComponentSize(grid.nativeElement)).toEqual('1');
            expect(grid.defaultRowHeight).toBe(32);
            expect(headerHight.offsetHeight).toBe(grid.defaultRowHeight);
            expect(rowHeight.offsetHeight).toBe(33);
            expect(summaryItemHeight.offsetHeight).toBe(grid.defaultSummaryHeight - 1);
            expect(summaryRowHeight.offsetHeight).toBe(grid.defaultSummaryHeight);
        });

        it('checks if attributes are correctly assigned when grid has or does not have data', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            const grid = fixture.componentInstance.grid;

            fixture.componentInstance.generateData(30);
            fixture.detectChanges();
            await nextFrame();
            // With data, igx-grid__tbody-content is the rowgroup focus host
            const container = fixture.nativeElement.querySelectorAll('.igx-grid__tbody-content')[0];
            expect(container.getAttribute('role')).toBe('rowgroup');

            //Filter grid so no results are available and grid is empty
            grid.filter('index', '111', IgxStringFilteringOperand.instance().condition('contains'), true);
            grid.markForCheck();
            fixture.detectChanges();
            expect(container.getAttribute('role')).toMatch('row');

            // clear grid data and check if attribute is now 'row'
            grid.clearFilter();
            fixture.componentInstance.clearData();
            fixture.detectChanges();
            await nextFrame();

            expect(container.getAttribute('role')).toMatch('row');

        });

        it('should have correct ARIA role structure on tbody and tfoot', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            fixture.componentInstance.columns[0].hasSummary = true;

            fixture.componentInstance.generateData(30);
            fixture.detectChanges();
            await nextFrame();

            // Outer tbody wrapper is layout-only
            const tbodyWrapper = fixture.nativeElement.querySelector('.igx-grid__tbody');
            expect(tbodyWrapper.getAttribute('role')).toBe('presentation');

            // Inner focus host is the rowgroup
            const tbodyContent = fixture.nativeElement.querySelector('.igx-grid__tbody-content');
            expect(tbodyContent.getAttribute('role')).toBe('rowgroup');
            expect(tbodyContent.getAttribute('tabindex')).toBe('0');

            // Outer tfoot wrapper is layout-only
            const tfootWrapper = fixture.nativeElement.querySelector('.igx-grid__tfoot');
            expect(tfootWrapper.getAttribute('role')).toBe('presentation');

            // Inner tfoot div is the rowgroup focus host
            const tfootContent = fixture.nativeElement.querySelector('.igx-grid__tfoot > div');
            expect(tfootContent.getAttribute('role')).toBe('rowgroup');
            expect(tfootContent.getAttribute('tabindex')).toBe('0');
        });

        it('should render empty message', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            fixture.componentInstance.data = [];
            fixture.detectChanges();
            await nextFrame();

            const grid = fixture.componentInstance.grid;
            const gridBody = fixture.debugElement.query(By.css(TBODY_CLASS));
            const domGrid = fixture.debugElement.query(By.css('igx-grid')).nativeElement;

            // make sure default width/height are applied when there is no data
            expect(domGrid.style.height).toBe('100%');
            expect(domGrid.style.width).toBe('100%');

            // Check for loaded rows in grid's container
            fixture.componentInstance.generateData(30);
            fixture.detectChanges();
            await nextFrame();
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(549);

            // Check for empty filter grid message and body less than 100px
            const columns = fixture.componentInstance.grid.columnList;
            grid.filter(columns.get(0).field, 546000, IgxNumberFilteringOperand.instance().condition('equals'));
            fixture.detectChanges();
            await nextFrame();
            expect(gridBody.nativeElement.textContent).toEqual(grid.emptyFilteredGridMessage);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(549);

            // Clear filter and check if grid's body height is restored based on all loaded rows
            grid.clearFilter(columns.get(0).field);
            fixture.detectChanges();
            await nextFrame();
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(549);

            // Clearing grid's data and check for empty grid message
            fixture.componentInstance.clearData();
            fixture.detectChanges();
            await nextFrame();

            expect(gridBody.nativeElement.innerText).toMatch(grid.emptyGridMessage);
        });

        it('should render loading indicator when loading is enabled', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            fixture.componentInstance.data = [];
            fixture.componentInstance.grid.isLoading = true;
            fixture.detectChanges();
            await nextFrame();

            const grid = fixture.componentInstance.grid;
            const gridBody = fixture.debugElement.query(By.css(TBODY_CLASS));
            let loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            const domGrid = fixture.debugElement.query(By.css('igx-grid')).nativeElement;

            // make sure default width/height are applied when there is no data
            expect(domGrid.style.height).toBe('100%');
            expect(domGrid.style.width).toBe('100%');

            expect(loadingIndicator).not.toBeNull();
            expect(gridBody.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);

            // Check for loaded rows in grid's container
            fixture.componentInstance.generateData(30);
            fixture.detectChanges();
            await nextFrame();
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(549);

            loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            expect(loadingIndicator).toBeNull();

            // Check for empty filter grid message and body less than 100px
            const columns = fixture.componentInstance.grid.columnList;
            grid.filter(columns.get(0).field, 546000, IgxNumberFilteringOperand.instance().condition('equals'));
            fixture.detectChanges();
            await nextFrame();
            expect(gridBody.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(549);

            // Clear filter and check if grid's body height is restored based on all loaded rows
            grid.clearFilter(columns.get(0).field);
            fixture.detectChanges();
            await nextFrame();
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(549);

            // Clearing grid's data and check for empty grid message
            fixture.componentInstance.clearData();
            fixture.detectChanges();
            await nextFrame();

            loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            expect(loadingIndicator).not.toBeNull();
        });

        it('should render loading indicator when loading is enabled when there is height', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            fixture.componentInstance.data = [];
            fixture.componentInstance.grid.isLoading = true;
            fixture.componentInstance.grid.height = '400px';
            fixture.detectChanges();
            await nextFrame();

            const grid = fixture.componentInstance.grid;
            const gridElement = fixture.debugElement.query(By.css('.igx-grid'));
            const gridBodyContent = fixture.debugElement.query(By.css(TBODY_CLASS));
            let loadingIndicator = gridBodyContent.query(By.css('.igx-grid__loading'));

            expect(loadingIndicator).not.toBeNull();
            expect(gridBodyContent.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);

            // Check for loaded rows in grid's container
            fixture.componentInstance.generateData(30);
            fixture.detectChanges();
            await nextFrame();
            expect(parseInt(window.getComputedStyle(gridBodyContent.nativeElement).height, 10)).toBeGreaterThan(300);

            loadingIndicator = gridBodyContent.query(By.css('.igx-grid__loading'));
            expect(loadingIndicator).toBeNull();

            // the overlay should be shown and container should have the same dimensions as the grid's body
            loadingIndicator = gridElement.query(By.css('.igx-grid__loading-outlet'));
            const gridBody = fixture.debugElement.query(By.css('.igx-grid__tbody'));
            expect(loadingIndicator.nativeElement.offsetWidth).toBe(0);
            expect(loadingIndicator.nativeElement.offsetHeight).toBe(gridBody.nativeElement.offsetHeight);

            expect(loadingIndicator.nativeElement.children.length).not.toBeNull();

            // Check for empty filter grid message and body less than 100px
            const columns = fixture.componentInstance.grid.columnList;
            grid.filter(columns.get(0).field, 546000, IgxNumberFilteringOperand.instance().condition('equals'));
            fixture.detectChanges();
            await nextFrame();
            expect(gridBodyContent.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);

            // Clear filter and check if grid's body height is restored based on all loaded rows
            grid.clearFilter(columns.get(0).field);
            fixture.detectChanges();
            await nextFrame();
            expect(parseInt(window.getComputedStyle(gridBodyContent.nativeElement).height, 10)).toBeGreaterThan(300);

            // Clearing grid's data and check for empty grid message
            fixture.componentInstance.clearData();
            fixture.detectChanges();
            await nextFrame();

            loadingIndicator = gridBodyContent.query(By.css('.igx-grid__loading'));
            expect(loadingIndicator).not.toBeNull();

            // the overlay should be hidden and container should have the same dimensions as the grid's body
            loadingIndicator = gridElement.query(By.css('.igx-grid__loading-outlet'));
            expect(loadingIndicator.nativeElement.offsetWidth).toBe(0);
            expect(loadingIndicator.nativeElement.offsetHeight).toBe(gridBody.nativeElement.offsetHeight);
            expect(loadingIndicator.query(By.css('igx-circular-bar'))).toBeNull();
        });

        it('should not show a backdrop when isLoading is turned off in the same task it is turned on', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            fixture.detectChanges();
            await nextFrame();
            const grid = fixture.componentInstance.grid;

            grid.isLoading = true;
            const wrapper = grid.loadingOverlay.element.closest('[class*="igx-overlay__wrapper"]');
            grid.isLoading = false;
            await nextFrame();

            expect(wrapper.classList.contains('igx-overlay__wrapper--modal')).toBe(false);
        });

        it('should render loading indicator when loading is enabled and autoGenerate is enabled', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            fixture.componentInstance.data = [];
            fixture.componentInstance.grid.isLoading = true;
            fixture.componentInstance.columns = [];
            fixture.componentInstance.autoGenerate = true;
            fixture.detectChanges();
            await nextFrame();

            const grid = fixture.componentInstance.grid;
            const gridBody = fixture.debugElement.query(By.css(TBODY_CLASS));
            const gridHead = fixture.debugElement.query(By.css(THEAD_CLASS));
            let loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            let colHeaders = gridHead.queryAll(By.css('igx-grid-header'));

            expect(loadingIndicator).not.toBeNull();
            expect(colHeaders.length).toBe(0);
            expect(gridBody.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);

            // Check for loaded rows in grid's container
            fixture.componentInstance.data = [
                { Number: 1, String: '1', Boolean: true, Date: new Date(Date.now()) }
            ];
            fixture.detectChanges();
            await nextFrame();

            loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            colHeaders = gridHead.queryAll(By.css('igx-grid-header'));
            expect(colHeaders.length).toBeGreaterThan(0);
            expect(loadingIndicator).toBeNull();

            // Clearing grid's data and check for empty grid message
            fixture.componentInstance.clearData();
            fixture.detectChanges();
            await nextFrame();

            loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            expect(loadingIndicator).not.toBeNull();
        });

        it('should render loading indicator when loading is enabled and autoGenerate is enabled and async data', async () => {
            const fixture = TestBed.createComponent(IgxGridRemoteOnDemandComponent);
            fixture.detectChanges();
            await nextFrame();

            const grid = fixture.componentInstance.instance;
            const gridBody = fixture.debugElement.query(By.css(TBODY_CLASS));
            const gridHead = fixture.debugElement.query(By.css(THEAD_CLASS));
            let loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));

            expect(loadingIndicator).not.toBeNull();
            expect(gridBody.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);

            fixture.componentInstance.bind();

            const colHeaders = gridHead.queryAll(By.css('igx-grid-header'));
            loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            expect(colHeaders.length).toBeGreaterThan(0);
            expect(loadingIndicator).toBeNull();
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBeGreaterThan(500);
        });

        it('should render loading indicator when loading is enabled and the grid has empty filtering pre-applied', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            const grid = fixture.componentInstance.grid;
            grid.filteringExpressionsTree = new FilteringExpressionsTree(FilteringLogic.And);
            grid.filteringExpressionsTree.filteringOperands = [
                {
                    condition: IgxNumberFilteringOperand.instance().condition('equals'),
                    conditionName: 'equals',
                    fieldName: 'index',
                    searchVal: 0
                }
            ];
            grid.isLoading = true;
            fixture.detectChanges();
            await nextFrame();

            const gridBody = fixture.debugElement.query(By.css(TBODY_CLASS));
            const loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            const domGrid = fixture.debugElement.query(By.css('igx-grid')).nativeElement;

            // make sure default width/height are applied when there is no data
            expect(domGrid.style.height).toBe('100%');
            expect(domGrid.style.width).toBe('100%');

            expect(loadingIndicator).not.toBeNull();
            expect(gridBody.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);
        });

        it('should allow applying custom empty and loading indicator', async () => {
            const fixture = TestBed.createComponent(IgxGridRemoteOnDemandComponent);
            fixture.componentInstance.customLoading = true;
            fixture.detectChanges();
            await nextFrame();

            const grid = fixture.componentInstance.instance;
            const gridBody = fixture.debugElement.query(By.css(TBODY_CLASS));
            const gridHead = fixture.debugElement.query(By.css(THEAD_CLASS));

            grid.isLoading = false;
            await wait();
            fixture.detectChanges();
            expect(gridBody.nativeElement.textContent).toEqual('No Data 😢');
            grid.isLoading = true;
            await wait();
            fixture.detectChanges();
            expect(gridBody.nativeElement.textContent).toEqual('Loading 🔃');

            grid.loadingGridTemplate = fixture.componentInstance.customTemplate;
            grid.markForCheck();
            fixture.detectChanges();
            expect(gridBody.nativeElement.textContent).toEqual('Loading...');
            expect(gridBody.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);

            fixture.componentInstance.bind();

            const colHeaders = gridHead.queryAll(By.css('igx-grid-header'));
            expect(colHeaders.length).toBeGreaterThan(0);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBeGreaterThan(500);
        });

        it('should remove loading overlay when isLoading is set to false', async () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            fixture.componentInstance.data = [];
            fixture.componentInstance.grid.isLoading = true;
            fixture.detectChanges();
            await nextFrame();

            const grid = fixture.componentInstance.grid;
            const gridElement = fixture.debugElement.query(By.css('.igx-grid'));
            const gridBodyContent = fixture.debugElement.query(By.css(TBODY_CLASS));
            let loadingIndicator = gridBodyContent.query(By.css('.igx-grid__loading'));

            expect(loadingIndicator).not.toBeNull();
            expect(gridBodyContent.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);

            // Check for loaded rows in grid's container
            fixture.componentInstance.generateData(30);
            fixture.detectChanges();
            await nextFrame();
            expect(parseInt(window.getComputedStyle(gridBodyContent.nativeElement).height, 10)).toBe(549);

            loadingIndicator = gridBodyContent.query(By.css('.igx-grid__loading'));
            expect(loadingIndicator).toBeNull();

            // the overlay should be shown and container should have the same dimensions as the grid's body
            loadingIndicator = gridElement.query(By.css('.igx-grid__loading-outlet'));
            const gridBody = fixture.debugElement.query(By.css('.igx-grid__tbody'));
            expect(loadingIndicator.nativeElement.offsetWidth).toBe(0);
            expect(loadingIndicator.nativeElement.offsetHeight).toBe(gridBody.nativeElement.offsetHeight);
            expect(loadingIndicator.query(By.css('igx-circular-bar'))).not.toBeNull();

            grid.isLoading = false;
            await nextFrame();
            fixture.detectChanges();
            expect(loadingIndicator.query(By.css('igx-circular-bar'))).toBeNull();

            // Clearing grid's data and check for empty grid message
            fixture.componentInstance.clearData();
            fixture.detectChanges();
            await nextFrame();

            // isLoading is still false so the empty data message should show, not the loading indicator
            loadingIndicator = gridBodyContent.query(By.css('.igx-grid__loading'));
            expect(loadingIndicator).toBeNull();

            expect(gridBodyContent.nativeElement.textContent).toEqual(grid.emptyGridMessage);
        });

        it('should render empty message when grid height is 100%', async () => {
            const fixture = TestBed.createComponent(IgxGridEmptyMessage100PercentComponent);
            fixture.detectChanges();
            await nextFrame();

            const grid = fixture.componentInstance.grid;
            const gridBody = fixture.debugElement.query(By.css(TBODY_CLASS));
            const domGrid = fixture.debugElement.query(By.css('igx-grid')).nativeElement;

            // make sure default width/height are applied when there is no data
            expect(domGrid.style.height).toBe('100%');
            expect(domGrid.style.width).toBe('100%');

            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBeGreaterThan(0);
            expect(gridBody.nativeElement.innerText).toMatch(grid.emptyGridMessage);
        });

        it('should apply correct rowHeight when set as input', () => {
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            const grid = fixture.componentInstance.grid;
            grid.rowHeight = 75;
            fixture.detectChanges();

            const cell = fixture.debugElement.query(By.css(TBODY_CLASS)).query(By.css('.igx-grid__td')).nativeElement;
            const expectedCellHeight = 76; // rowHeight + 1px border
            expect(cell.offsetHeight).toEqual(expectedCellHeight);
        });

        it('should throw a warning when primaryKey is set to a non-existing data field', () => {
            const warnSpy = vi.spyOn(console, 'warn');
            const fixture = TestBed.createComponent(IgxGridTestComponent);
            const grid = fixture.componentInstance.grid;
            grid.primaryKey = 'testField';
            fixture.detectChanges();

            expect(console.warn).toHaveBeenCalledTimes(1);
            expect(console.warn).toHaveBeenCalledWith(`Field "${grid.primaryKey}" is not defined in the data. Set \`primaryKey\` to a valid field.`);
            warnSpy.mockClear();

            // update data to include the 'testField'
            fixture.componentInstance.data = [{ index: 1, value: 1, testField: 1 }];
            fixture.detectChanges();

            expect(console.warn).toHaveBeenCalledTimes(0);

            // remove the 'testField' runtime
            fixture.componentInstance.data = [{ index: 1, value: 1 }];
            fixture.componentInstance.columns = [...fixture.componentInstance.columns];
            fixture.detectChanges();

            expect(console.warn).toHaveBeenCalledTimes(1);
            expect(console.warn).toHaveBeenCalledWith(`Field "${grid.primaryKey}" is not defined in the data. Set \`primaryKey\` to a valid field.`);
        });
    });

    describe('IgxGrid - virtualization tests', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridTestComponent
                ]
            })
                .compileComponents();
        });

        it('should change chunk size for every record after enlarging the grid and the horizontal dirs are scrambled', async () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            for (let i = 2; i < 100; i++) {
                fix.componentInstance.data.push({ index: i, value: i, desc: i, detail: i });
            }
            fix.componentInstance.columns[0].width = '400px';
            fix.componentInstance.columns[1].width = '400px';
            fix.componentInstance.columns.push({ field: 'desc', header: 'desc', dataType: 'number', width: '400px', hasSummary: false }, { field: 'detail', header: 'detail', dataType: 'number', width: '400px', hasSummary: false });
            fix.detectChanges();
            fix.componentInstance.grid.verticalScrollContainer.getScroll().scrollTop = 100;
            await nextFrame();
            fix.detectChanges();
            fix.componentInstance.grid.verticalScrollContainer.getScroll().scrollTop = 250;
            await nextFrame();
            fix.detectChanges();
            fix.componentInstance.grid.width = '1300px';
            await nextFrame();
            fix.detectChanges();
            const rows = fix.componentInstance.grid.rowList.toArray();
            for (const row of rows) {
                expect(row.cells.length).toEqual(4);
            }
        });

        it('should not keep a cached-out template as master after column resizing', async () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            for (let i = 2; i < 100; i++) {
                fix.componentInstance.data.push({ index: i, value: i, desc: i, detail: i });
            }
            fix.componentInstance.columns[0].width = '400px';
            fix.componentInstance.columns[1].width = '400px';
            fix.componentInstance.columns.push({ field: 'desc', header: 'desc', dataType: 'number', width: '400px', hasSummary: false }, { field: 'detail', header: 'detail', dataType: 'number', width: '400px', hasSummary: false });
            fix.detectChanges();
            fix.componentInstance.grid.groupBy({ fieldName: 'value', dir: SortingDirection.Asc });
            fix.detectChanges();
            fix.componentInstance.grid.getColumnByName('index').width = '100px';
            fix.detectChanges();
            await nextFrame();
            const rows = fix.componentInstance.grid.dataRowList.toArray();
            for (const row of rows) {
                expect(row.cells.length).toEqual(4);
            }
        });

        it('Should scroll horizontally when press shift + mouse wheel over grid headers', async () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            for (let i = 2; i < 100; i++) {
                fix.componentInstance.data.push({ index: i, value: i, desc: i, detail: i });
            }
            fix.componentInstance.columns[0].width = '400px';
            fix.componentInstance.columns[1].width = '400px';
            fix.componentInstance.columns.push({ field: 'desc', header: 'desc', dataType: 'number', width: '400px', hasSummary: false }, { field: 'detail', header: 'detail', dataType: 'number', width: '400px', hasSummary: false });
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.headerContainer.dc.instance._scrollInertia.smoothingDuration = 0;
            const initialScroll = grid.verticalScrollContainer.getScroll().scrollTop;
            const initialHorScroll = grid.headerContainer.getScroll().scrollLeft;

            const displayContainer = grid.headerContainer.dc.instance._viewContainer.element.nativeElement;
            await UIInteractions.simulateWheelEvent(displayContainer, 0, -240, true);
            fix.detectChanges();
            await nextFrame();

            expect(grid.verticalScrollContainer.getScroll().scrollTop).toBe(initialScroll);
            expect(grid.headerContainer.getScroll().scrollLeft).toBeGreaterThan(initialHorScroll + 50);

            await UIInteractions.simulateWheelEvent(displayContainer, 0, 240, true);
            fix.detectChanges();
            await nextFrame();

            expect(grid.verticalScrollContainer.getScroll().scrollTop).toBe(initialScroll);
            expect(grid.headerContainer.getScroll().scrollLeft).toEqual(initialHorScroll);
        });


        it('Should scroll horizontally when press shift + mouse wheel over grid data row', async () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            for (let i = 2; i < 100; i++) {
                fix.componentInstance.data.push({ index: i, value: i, desc: i, detail: i });
            }
            fix.componentInstance.columns[0].width = '400px';
            fix.componentInstance.columns[1].width = '400px';
            fix.componentInstance.columns.push({ field: 'desc', header: 'desc', dataType: 'number', width: '400px', hasSummary: false }, { field: 'detail', header: 'detail', dataType: 'number', width: '400px', hasSummary: false });
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.rowList.first.virtDirRow.dc.instance._scrollInertia.smoothingDuration = 0;
            const initialScroll = grid.verticalScrollContainer.getScroll().scrollTop;
            const initialHorScroll = grid.rowList.first.virtDirRow.getScroll().scrollLeft;

            const cell = grid.gridAPI.get_cell_by_index(3, 'value');
            UIInteractions.simulateClickAndSelectEvent(cell);
            fix.detectChanges();

            const displayContainer = grid.rowList.first.virtDirRow.dc.instance._viewContainer.element.nativeElement;
            await UIInteractions.simulateWheelEvent(displayContainer, 0, -240, true);
            fix.detectChanges();
            await nextFrame();

            expect(grid.verticalScrollContainer.getScroll().scrollTop).toBe(initialScroll);
            expect(grid.headerContainer.getScroll().scrollLeft).toBeGreaterThan(initialHorScroll + 50);

            await UIInteractions.simulateWheelEvent(displayContainer, 0, -240, true);
            fix.detectChanges();
            await nextFrame();

            expect(grid.verticalScrollContainer.getScroll().scrollTop).toBe(initialScroll);
            expect(grid.headerContainer.getScroll().scrollLeft).toBeGreaterThanOrEqual(2 * (initialHorScroll + 50));
        });

        describe('scroll throttle trailing edge', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [NoopAnimationsModule, IgxGridScrollThrottleComponent],
                    providers: [{ provide: SCROLL_THROTTLE_TIME_MULTIPLIER, useValue: 0 }]
                }).compileComponents();
            });

            // Drive scrollNotify directly (not programmatic scrollTop, whose async native events would mask a dropped-trailing regression) to exercise the throttle window deterministically.
            // The grid reads the position from its scroll element when the throttled call runs, so stub scrollTop on the element instead of scrolling it.
            const stubScrollTop = (scrollEl: HTMLElement) => {
                let scrollTop = scrollEl.scrollTop;
                Object.defineProperty(scrollEl, 'scrollTop', {
                    configurable: true,
                    get: () => scrollTop,
                    set: (value: number) => scrollTop = value
                });
                return (grid: IgxGridComponent, value: number) => {
                    scrollTop = value;
                    grid.scrollNotify.next(new Event('scroll'));
                };
            };

            it('should settle at the top row after a fast momentum scroll back to scrollTop 0', async () => {
                const fix = TestBed.createComponent(IgxGridScrollThrottleComponent);
                fix.detectChanges();
                await nextFrame();
                fix.detectChanges();
                const grid = fix.componentInstance.grid;
                const virtDir = grid.verticalScrollContainer;
                const scrollEl = virtDir.getScroll();
                const hScroll = grid.headerContainer.getScroll();
                const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
                const scrollTo = stubScrollTop(scrollEl);

                // Guard the reproduction condition: the fixture must overflow horizontally.
                expect(hScroll.scrollWidth).toBeGreaterThan(hScroll.clientWidth);

                // Move away from the top so the first rows are virtualized out of view.
                scrollTo(grid, maxScroll);
                await nextFrame();
                fix.detectChanges();
                expect(virtDir.state.startIndex).toBeGreaterThan(0);

                // Momentum scroll back to top: intermediate on the leading edge, scrollTop = 0 settle only on the trailing edge.
                scrollTo(grid, Math.round(maxScroll / 2));
                scrollTo(grid, 0);
                await nextFrame();
                fix.detectChanges();

                // Without the trailing edge the settle is dropped and startIndex stays frozen mid-list.
                expect(virtDir.state.startIndex).toBe(0);
                expect(grid.gridAPI.get_row_by_index(0)).toBeDefined();
            });

            it('should settle at the last row after a fast momentum scroll to the bottom', async () => {
                const fix = TestBed.createComponent(IgxGridScrollThrottleComponent);
                fix.detectChanges();
                await nextFrame();
                fix.detectChanges();
                const grid = fix.componentInstance.grid;
                const virtDir = grid.verticalScrollContainer;
                const scrollEl = virtDir.getScroll();
                const hScroll = grid.headerContainer.getScroll();
                const maxScroll = scrollEl.scrollHeight - scrollEl.clientHeight;
                const lastIndex = fix.componentInstance.data.length - 1;
                const scrollTo = stubScrollTop(scrollEl);

                expect(hScroll.scrollWidth).toBeGreaterThan(hScroll.clientWidth);
                expect(virtDir.state.startIndex).toBe(0);

                // Momentum scroll top to bottom: intermediate on the leading edge, max-scroll settle only on the trailing edge.
                scrollTo(grid, Math.round(maxScroll / 2));
                scrollTo(grid, maxScroll);
                await nextFrame();
                fix.detectChanges();

                // Without the trailing edge the settle is dropped and the last row is never brought into view.
                expect((virtDir.state.startIndex ?? 0) + (virtDir.state.chunkSize ?? 0)).toBeGreaterThanOrEqual(lastIndex + 1);
                expect(grid.gridAPI.get_row_by_index(lastIndex)).toBeDefined();
            });
        });

        describe('in a shadow root', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [NoopAnimationsModule, IgxGridInShadowRootComponent]
                }).compileComponents();
            });

            it('should scroll to the last position of a throttled scroll', async () => {
                const fix = TestBed.createComponent(IgxGridInShadowRootComponent);
                fix.detectChanges();
                await nextFrame();
                fix.detectChanges();
                const grid = fix.componentInstance.grid;
                const scroll = grid.verticalScrollContainer.getScroll();
                expect(scroll.getRootNode()).toBe(fix.nativeElement.shadowRoot);
                // The grid throttles the vertical scroll by up to 60ms, depending on the number of rendered cells.
                (grid as any).throttleTime$.next(60);

                // The first scroll event is handled while it is dispatched, the second one when the throttle ends.
                // The browser clears the target of an event in a shadow tree when the dispatch ends.
                scroll.scrollTop = grid.renderedRowHeight * 10;
                await nextFrame();
                scroll.scrollTop = grid.renderedRowHeight * 50;
                await nextFrame();
                await wait(100);
                fix.detectChanges();

                expect(grid.verticalScrollContainer.state.startIndex).toBe(50);
            });
        });

        describe('transitions of the cell content', () => {
            const SCROLLING_CLASS = 'igx-display-container--scrolling';
            let fix: ComponentFixture<IgxGridCellTemplateTransitionsComponent>;
            let grid: IgxGridComponent;

            const runningTransitions = (selector: string) => Array.from(grid.tbody.nativeElement.querySelectorAll(selector) as NodeListOf<HTMLElement>)
                .flatMap(el => el.getAnimations({ subtree: true }))
                .filter(animation => animation instanceof CSSTransition && animation.playState === 'running');
            const firstChipSelected = () => grid.tbody.nativeElement.querySelector('igx-chip').getAttribute('aria-selected');
            const rowsContainer = (): HTMLElement => grid.verticalScrollContainer.dc.instance._viewContainer.element.nativeElement;

            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [NoopAnimationsModule, IgxGridCellTemplateTransitionsComponent],
                    // The select icon of a deselected chip is removed with `animate.leave`.
                    animationsEnabled: true
                }).compileComponents();

                fix = TestBed.createComponent(IgxGridCellTemplateTransitionsComponent);
                fix.detectChanges();
                grid = fix.componentInstance.grid;
                // The chips and checkboxes enable their transitions shortly after their initial render.
                await wait(200);
            });

            it('should not animate the cell content of the rows reused for other records while the grid scrolls', async () => {
                expect(firstChipSelected()).toBe('true');

                // Jump by more than the viewport and an odd number of rows, so that every row is
                // updated in place for a record with the opposite state.
                grid.verticalScrollContainer.getScroll().scrollTop = grid.renderedRowHeight * 101;
                await nextFrame();
                fix.detectChanges();

                expect(grid.verticalScrollContainer.state.startIndex).toBe(101);
                expect(firstChipSelected()).toBe('false');
                expect(rowsContainer().classList.contains(SCROLLING_CLASS)).toBe(true);
                expect(runningTransitions('igx-chip')).toEqual([]);
                expect(runningTransitions('igx-checkbox')).toEqual([]);

                // Nothing animates also after the next frames are rendered, and the select icons
                // of the deselected chips are removed right away.
                await wait(50);
                expect(runningTransitions('igx-chip')).toEqual([]);
                expect(runningTransitions('igx-checkbox')).toEqual([]);
                const selectedChips = grid.tbody.nativeElement.querySelectorAll('igx-chip[aria-selected="true"]').length;
                expect(grid.tbody.nativeElement.querySelectorAll('.igx-chip__select').length).toBe(selectedChips);

                // The transitions are enabled again once the scrolling ends.
                await vi.waitFor(() => expect(rowsContainer().classList.contains(SCROLLING_CLASS)).toBe(false));
            });

            it('should keep the transitions disabled for a whole scroll gesture also when the scroll is throttled', async () => {
                // The grid throttles the vertical scroll by up to 60ms, depending on the number of rendered cells.
                (grid as any).throttleTime$.next(60);
                const classList = rowsContainer().classList;
                const addSpy = vi.spyOn(classList, 'add');
                const removeSpy = vi.spyOn(classList, 'remove');
                const scroll = grid.verticalScrollContainer.getScroll();

                for (let i = 1; i <= 8; i++) {
                    scroll.scrollTop = grid.renderedRowHeight * i;
                    await wait(30);
                    fix.detectChanges();
                    // The transitions stay disabled while the grid keeps scrolling.
                    expect(classList.contains(SCROLLING_CLASS)).toBe(true);
                }

                await vi.waitFor(() => expect(classList.contains(SCROLLING_CLASS)).toBe(false));
                expect(addSpy.mock.calls.filter(([cls]) => cls === SCROLLING_CLASS).length).toBe(1);
                expect(removeSpy.mock.calls.filter(([cls]) => cls === SCROLLING_CLASS).length).toBe(1);
            });

            it('should disable the transitions in the rows while the grid scrolls horizontally', async () => {
                const rowContainers = () => Array.from(grid.tbody.nativeElement.querySelectorAll('igx-grid-row igx-display-container') as NodeListOf<HTMLElement>);
                expect(rowContainers().length).toBeGreaterThan(0);

                grid.headerContainer.getScroll().scrollLeft = 300;
                await nextFrame();
                fix.detectChanges();

                expect(rowContainers().every(el => el.classList.contains(SCROLLING_CLASS))).toBe(true);
                await vi.waitFor(() => expect(rowContainers().some(el => el.classList.contains(SCROLLING_CLASS))).toBe(false));
            });

            it('should animate the cell content when the visible records change on sorting', async () => {
                expect(firstChipSelected()).toBe('true');

                // The records 0, 1, 2... become 199, 198, 197..., so that every visible row gets the opposite state.
                grid.sort({ fieldName: 'ID', dir: SortingDirection.Desc, ignoreCase: false });
                fix.detectChanges();

                expect(firstChipSelected()).toBe('false');
                expect(runningTransitions('igx-chip').length).toBeGreaterThan(0);
                expect(runningTransitions('igx-checkbox').length).toBeGreaterThan(0);
            });
        });
    });

    describe('IgxGrid - default rendering for rows and columns', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridDefaultRenderingComponent,
                    IgxGridColumnPercentageWidthComponent,
                    IgxGridWrappedInContComponent,
                    IgxGridFormattingComponent,
                    IgxGridFixedContainerHeightComponent,
                    IgxGridInShadowRootComponent
                ]
            })
                .compileComponents();
        });

        it('should apply the structural styles to a grid in the shadow root of a component', () => {
            const fix = TestBed.createComponent(IgxGridInShadowRootComponent);
            fix.detectChanges();
            const root: ShadowRoot = fix.nativeElement.shadowRoot;
            const grid = fix.componentInstance.grid;
            expect(grid.nativeElement.getRootNode()).toBe(root);

            // The structural styles of the grid are an adopted stylesheet, which the document shares with the shadow root.
            expect(root.adoptedStyleSheets.some(sheet => document.adoptedStyleSheets.includes(sheet))).toBe(true);
            const cell = grid.nativeElement.querySelector('igx-grid-cell');
            expect(getComputedStyle(cell).display).toBe('flex');
        });

        it('should init columns with width >= 136px when 5 rows and 5 columns are rendered', () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(5, 5);
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const grid = fix.componentInstance.grid;

            expect(parseFloat(grid.columnList.get(0).width)).not.toBeLessThan(136);
            expect(parseFloat(grid.columnList.get(2).width)).not.toBeLessThan(136);
            expect(grid.width).toMatch('100%');
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it('should init columns with width >= 136px when 30 rows and 10 columns are rendered', () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(30, 10);
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const grid = fix.componentInstance.grid;

            expect(parseFloat(grid.columnList.get(0).width)).not.toBeLessThan(136);
            expect(parseFloat(grid.columnList.get(4).width)).not.toBeLessThan(136);
            expect(parseFloat(grid.columnList.get(6).width)).not.toBeLessThan(136);
            expect(grid.width).toMatch('100%');
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it(`should init columns with width >= 136px and a horizontal scrollbar
            when 1000 rows and 30 columns are rendered`, () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(1000, 30);
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const grid = fix.componentInstance.grid;

            expect(parseFloat(grid.columnList.get(0).width)).not.toBeLessThan(136);
            expect(parseFloat(grid.columnList.get(4).width)).not.toBeLessThan(136);
            expect(parseFloat(grid.columnList.get(14).width)).not.toBeLessThan(136);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
        });

        it(`should init columns with width >= 136px and a horizontal scrollbar
            when 200 rows and 150 columns are rendered`, () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(200, 150);
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const grid = fix.componentInstance.grid;

            expect(parseFloat(grid.columnList.get(0).width)).not.toBeLessThan(136);
            expect(parseFloat(grid.columnList.get(4).width)).not.toBeLessThan(136);
            expect(parseFloat(grid.columnList.get(100).width)).not.toBeLessThan(136);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it('should account for columns with set width when determining default column width when grid has 100% width', () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            const grid = fix.componentInstance.grid;
            fix.componentInstance.initColumnsRows(5, 5);
            fix.componentInstance.changeInitColumns = true;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            expect(grid.width).toEqual('100%');
            expect(grid.columnList.get(0).width).toEqual('100px');
            expect(grid.columnList.get(4).width).toEqual('100px');

            const actualGridWidth = grid.nativeElement.clientWidth;
            const expectedDefWidth = Math.max(Math.floor((actualGridWidth -
                parseInt(grid.columnList.get(0).width, 10) -
                parseInt(grid.columnList.get(4).width, 10)) / 3), parseInt(MIN_COL_WIDTH, 10));
            expect(parseInt(grid.columnWidth, 10)).toEqual(expectedDefWidth);

            expect(parseInt(grid.columnList.get(1).width, 10)).toEqual(expectedDefWidth);
            expect(parseInt(grid.columnList.get(2).width, 10)).toEqual(expectedDefWidth);
            expect(parseInt(grid.columnList.get(3).width, 10)).toEqual(expectedDefWidth);

            grid.columnList.forEach((column) => {
                const width = parseInt(column.width, 10);
                const minWidth = parseInt(grid.columnWidth, 10);
                if (column.index !== 0 && column.index !== 4) {
                    expect(width).toBeGreaterThanOrEqual(minWidth);
                }
            });

            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(false);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it('should account for columns with set width when determining default column width when grid has px width', () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            const grid = fix.componentInstance.grid;
            grid.width = '600px';
            fix.componentInstance.initColumnsRows(5, 5);
            fix.componentInstance.changeInitColumns = true;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            expect(grid.width).toEqual('600px');
            expect(grid.columnList.get(0).width).toEqual('100px');
            expect(grid.columnList.get(4).width).toEqual('100px');

            const actualGridWidth = grid.nativeElement.clientWidth;
            const expectedDefWidth = Math.max(Math.floor((actualGridWidth -
                parseInt(grid.columnList.get(0).width, 10) -
                parseInt(grid.columnList.get(4).width, 10)) / 3), parseInt(MIN_COL_WIDTH, 10));
            expect(parseInt(grid.columnWidth, 10)).toEqual(expectedDefWidth);

            expect(parseInt(grid.columnList.get(1).width, 10)).toEqual(expectedDefWidth);
            expect(parseInt(grid.columnList.get(2).width, 10)).toEqual(expectedDefWidth);
            expect(parseInt(grid.columnList.get(3).width, 10)).toEqual(expectedDefWidth);

            grid.columnList.forEach((column) => {
                const width = parseInt(column.width, 10);
                const minWidth = parseInt(grid.columnWidth, 10);
                if (column.index !== 0 && column.index !== 4) {
                    expect(width).toBeGreaterThanOrEqual(minWidth);
                }
            });

            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it(`should account for columns with set width when determining default column width when grid has 100% width
            and there are enough rows to cover the grid's height`, () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            const grid = fix.componentInstance.grid;
            fix.componentInstance.initColumnsRows(30, 5);
            fix.componentInstance.changeInitColumns = true;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            expect(grid.width).toEqual('100%');
            expect(grid.columnList.get(0).width).toEqual('100px');
            expect(grid.columnList.get(4).width).toEqual('100px');

            const actualGridWidth = grid.unpinnedWidth;

            const expectedDefWidth = Math.max(Math.floor((actualGridWidth -
                parseInt(grid.columnList.get(0).width, 10) -
                parseInt(grid.columnList.get(4).width, 10)) / 3), parseInt(MIN_COL_WIDTH, 10));
            expect(parseInt(grid.columnWidth, 10)).toEqual(expectedDefWidth);

            expect(parseInt(grid.columnList.get(1).width, 10)).toEqual(expectedDefWidth);
            expect(parseInt(grid.columnList.get(2).width, 10)).toEqual(expectedDefWidth);
            expect(parseInt(grid.columnList.get(3).width, 10)).toEqual(expectedDefWidth);

            grid.columnList.forEach((column) => {
                const width = parseInt(column.width, 10);
                const minWidth = parseInt(grid.columnWidth, 10);
                if (column.index !== 0 && column.index !== 4) {
                    expect(width).toBeGreaterThanOrEqual(minWidth);
                }
            });

            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(false);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it(`should account for columns with set width when determining default column width when grid has 100% width
            and there are enough rows to cover the grid's height and enough columns to cover the grid's width`, () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            const grid = fix.componentInstance.grid;
            fix.componentInstance.initColumnsRows(1000, 30);
            fix.componentInstance.changeInitColumns = true;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            expect(grid.width).toEqual('100%');
            expect(grid.columnList.get(0).width).toEqual('200px');
            expect(grid.columnList.get(3).width).toEqual('200px');
            expect(grid.columnList.get(5).width).toEqual('200px');
            expect(grid.columnList.get(10).width).toEqual('200px');
            expect(grid.columnList.get(25).width).toEqual('200px');

            const actualGridWidth = grid.nativeElement.clientWidth;

            const expectedDefWidth = Math.max(Math.floor((actualGridWidth - 5 * 200) / 25), parseInt(MIN_COL_WIDTH, 10));
            expect(parseInt(grid.columnWidth, 10)).toEqual(expectedDefWidth);
            expect(parseInt(grid.columnList.get(1).width, 10)).toEqual(expectedDefWidth);
            expect(parseInt(grid.columnList.get(2).width, 10)).toEqual(expectedDefWidth);
            expect(parseInt(grid.columnList.get(4).width, 10)).toEqual(expectedDefWidth);

            grid.columnList.forEach((column) => {
                const width = parseInt(column.width, 10);
                const minWidth = parseInt(grid.columnWidth, 10);
                if (column.index !== 0 && column.index !== 3 && column.index !== 5 &&
                    column.index !== 10 && column.index !== 25) {
                    expect(width).toEqual(minWidth);
                }
            });

            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it(`should account for columns with set width when determining default column width when grid has px width
            and there are enough rows to cover the grid's height and enough columns to cover the grid's width`, () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            const grid = fix.componentInstance.grid;
            grid.width = '800px';
            fix.componentInstance.initColumnsRows(1000, 30);
            fix.componentInstance.changeInitColumns = true;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            expect(grid.width).toEqual('800px');
            expect(grid.columnList.get(0).width).toEqual('200px');
            expect(grid.columnList.get(3).width).toEqual('200px');
            expect(grid.columnList.get(5).width).toEqual('200px');
            expect(grid.columnList.get(10).width).toEqual('200px');
            expect(grid.columnList.get(25).width).toEqual('200px');

            const actualGridWidth = grid.nativeElement.clientWidth;
            const expectedDefWidth = Math.max(Math.floor((actualGridWidth - 5 * 200) / 25), parseInt(MIN_COL_WIDTH, 10));
            expect(parseInt(grid.columnWidth, 10)).toEqual(expectedDefWidth);

            grid.columnList.forEach((column) => {
                const width = parseInt(column.width, 10);
                const minWidth = parseInt(grid.columnWidth, 10);
                if (column.index !== 0 && column.index !== 3 && column.index !== 5 &&
                    column.index !== 10 && column.index !== 25) {
                    expect(width).toEqual(minWidth);
                }
            });
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it(`should account for columns with set width when determining default column width when grid has 100% width
            and there are 10000 rows and 150 columns`, () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            const grid = fix.componentInstance.grid;
            fix.componentInstance.initColumnsRows(10000, 150);
            fix.componentInstance.changeInitColumns = true;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            expect(grid.width).toEqual('100%');
            expect(grid.columnList.get(0).width).toEqual('500px');
            expect(grid.columnList.get(3).width).toEqual('500px');
            expect(grid.columnList.get(5).width).toEqual('500px');
            expect(grid.columnList.get(10).width).toEqual('500px');
            expect(grid.columnList.get(50).width).toEqual('500px');

            grid.columnList.forEach((column) => {
                const width = parseInt(column.width, 10);
                const minWidth = parseInt(grid.columnWidth, 10);
                if (column.index !== 0 && column.index !== 3 && column.index !== 5 &&
                    column.index !== 10 && column.index !== 50) {
                    expect(width).toEqual(minWidth);
                }
            });

            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it(`should account for columns with set width when determining default column width when grid has px width
            and there are 10000 rows and 150 columns`, () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            const grid = fix.componentInstance.grid;
            grid.width = '800px';
            fix.componentInstance.initColumnsRows(10000, 150);
            fix.componentInstance.changeInitColumns = true;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            expect(grid.width).toEqual('800px');
            expect(grid.columnList.get(0).width).toEqual('500px');
            expect(grid.columnList.get(3).width).toEqual('500px');
            expect(grid.columnList.get(5).width).toEqual('500px');
            expect(grid.columnList.get(10).width).toEqual('500px');
            expect(grid.columnList.get(50).width).toEqual('500px');

            grid.columnList.forEach((column) => {
                const width = parseInt(column.width, 10);
                const minWidth = parseInt(grid.columnWidth, 10);
                if (column.index !== 0 && column.index !== 3 && column.index !== 5 &&
                    column.index !== 10 && column.index !== 50) {
                    expect(width).toEqual(minWidth);
                }
            });

            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it('should render all records if height is explicitly set to null.', () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            const grid = fix.componentInstance.grid;
            fix.componentInstance.initColumnsRows(20, 5);
            grid.height = null;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const recsCount = grid.data.length;

            // tbody should have height equal to all items * item height
            expect(grid.tbody.nativeElement.clientHeight).toEqual(recsCount * 51);
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it('should match width and height of parent container when width/height are set in %', () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            const grid = fix.componentInstance.grid;
            fix.componentInstance.data = fix.componentInstance.fullData;
            fix.componentInstance.outerWidth = 800;
            fix.componentInstance.outerHeight = 600;
            fix.componentInstance.grid.width = '50%';
            fix.componentInstance.grid.height = '50%';
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            expect(window.getComputedStyle(grid.nativeElement).height).toMatch('300px');
            expect(window.getComputedStyle(grid.nativeElement).width).toMatch('400px');
            expect(grid.rowList.length).toBeGreaterThan(0);
        });

        it(`should render 10 records if height is unset and parent container's height is unset`, () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.componentInstance.data = fix.componentInstance.fullData;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).not.toBeFalsy();
            expect(parseInt(defaultHeight, 10)).toBeGreaterThan(400);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBeTruthy();
            expect(fix.componentInstance.grid.rowList.length).toBeGreaterThanOrEqual(10);
        });

        it(`should render pixel height when one is set and parent container's height is unset`, () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.componentInstance.data = fix.componentInstance.fullData;
            fix.componentInstance.grid.height = '700px';
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();

            const defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).not.toBeFalsy();
            expect(parseInt(defaultHeight, 10)).toBeGreaterThan(400);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBeTruthy();
            expect(fix.componentInstance.grid.rowList.length).toBeGreaterThanOrEqual(10);
        });

        it(`should render all records exactly if height is 100% and parent container's height is unset and
            there are fewer than 10 records in the data view`, () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.componentInstance.grid.height = '100%';
            fix.componentInstance.data = fix.componentInstance.semiData;
            fix.detectChanges();
            // fakeAsync is not needed. Need a second change detection cycle for height changes to be applied.
            fix.detectChanges();
            const defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(fix.debugElement.query(By.css(TBODY_CLASS))
                .nativeElement.getBoundingClientRect().height).toBeGreaterThan(200);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBeFalsy();
            expect(fix.componentInstance.grid.rowList.length).toEqual(5);
        });

        it(`should render 10 records if height is 100% and parent container's height is unset and
            grid size is changed`, async () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.detectChanges();

            useFakeClock();
            fix.componentInstance.grid.height = '100%';
            fix.componentInstance.data = fix.componentInstance.fullData.slice(0, 10);
            fix.detectChanges();
            await frames(2); // the resize observer reports after the next frame's rAF callbacks
            fix.detectChanges();
            expect(fix.componentInstance.grid.rowList.length).toEqual(10);

            setElementSize(fix.componentInstance.grid.nativeElement, ɵSize.Small);
            fix.detectChanges();
            await resizeObserved(fix);
            fix.detectChanges();

            const defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            const defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(330);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBeFalsy();
            expect(fix.componentInstance.grid.rowList.length).toEqual(10);
        });

        it(`should render grid with correct height when parent container's height is set
            and the total row height is smaller than parent height #1861`, async () => {
            const fix = TestBed.createComponent(IgxGridFixedContainerHeightComponent);
            fix.componentInstance.grid.height = '100%';
            fix.componentInstance.paging = true;
            fix.componentInstance.data = fix.componentInstance.data.slice(0, 5);

            await wait();
            fix.detectChanges();
            const domGrid = fix.debugElement.query(By.css('igx-grid')).nativeElement;
            expect(parseInt(window.getComputedStyle(domGrid).height, 10)).toBe(300);
        });

        it(`should render grid with correct height when height is in percent and the
            sum height of all rows is lower than parent height #1858`, async () => {
            const fix = TestBed.createComponent(IgxGridFixedContainerHeightComponent);
            fix.componentInstance.grid.height = '100%';
            fix.componentInstance.data = fix.componentInstance.data.slice(0, 3);

            await wait();
            fix.detectChanges();
            const domGrid = fix.debugElement.query(By.css('igx-grid')).nativeElement;
            expect(parseInt(window.getComputedStyle(domGrid).height, 10)).toBe(300);
        });

        it('should account for CSS border widths in body height calculation when height is percent #16640', async () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.componentInstance.outerHeight = 600;
            fix.componentInstance.data = fix.componentInstance.fullData;
            await wait();
            fix.detectChanges();

            const grid = fix.componentInstance.grid;
            const calcHeightNoBorder = grid.calcHeight;
            expect(calcHeightNoBorder).not.toBeNull();

            // Apply a 2px border (top and bottom) to the grid's native element
            grid.nativeElement.style.borderTop = '2px solid black';
            grid.nativeElement.style.borderBottom = '2px solid black';

            // Trigger height recalculation
            grid.reflow();
            fix.detectChanges();

            // The fix ensures border widths are included in the rendered height calculation,
            // reducing the available body height accordingly and preventing continuous reflow growth
            expect(grid.calcHeight).toBe(calcHeightNoBorder - 4);
        });

        it('should keep auto-sizing if initial data is empty then set to a new array', async () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            await wait();
            fix.detectChanges();
            let defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy(); // initially body height is null in auto-sizing scenarios with empty data
            expect(fix.componentInstance.grid.calcHeight).toBeNull();
            fix.componentInstance.data = fix.componentInstance.fullData;
            await wait();
            fix.detectChanges();
            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            const defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(510);
            expect(fix.componentInstance.grid.calcHeight).toBe(510);
        });

        it('should keep auto-sizing if initial data is set to empty array that is then filled', () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.detectChanges();

            let defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy(); // initially body height is null in auto-sizing scenarios with empty data
            expect(fix.componentInstance.grid.calcHeight).toBeNull();

            fix.componentInstance.data = fix.componentInstance.fullData;
            fix.detectChanges();

            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            const defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(510);
            expect(fix.componentInstance.grid.calcHeight).toBe(510);
        });

        it(`should not render with calcHeight null at any point when loading data and
            auto-sizing is required and initial data is empty`, () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.detectChanges();

            let defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy(); // initially body height is null in auto-sizing scenarios with empty data
            expect(fix.componentInstance.grid.calcHeight).toBeNull();

            fix.componentInstance.data = Array.from({ length: 100000 }, (_, i) => ({ ID: i, CompanyName: 'CN' + i }));
            fix.detectChanges();

            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            const defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(510);
            expect(fix.componentInstance.grid.calcHeight).toBe(510);
        });

        it('should keep auto-sizing if initial data is set to small array that is then filled', () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.componentInstance.data = fix.componentInstance.semiData;
            fix.detectChanges();

            let defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(fix.componentInstance.grid.calcHeight).toBeNull();
            fix.componentInstance.data = fix.componentInstance.fullData;
            fix.componentInstance.cdr.detectChanges();
            fix.detectChanges();

            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            const defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(510);
            expect(fix.componentInstance.grid.calcHeight).toBe(510);
        });

        it(`should render with calcHeight null if initial data is small but then
            auto-size when it is filled`, async () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.componentInstance.data = fix.componentInstance.semiData;
            fix.detectChanges();
            let defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(fix.componentInstance.grid.calcHeight).toBeNull();
            fix.componentInstance.data = Array.from({ length: 100000 }, (_, i) => ({ ID: i, CompanyName: 'CN' + i }));
            fix.detectChanges();
            await nextFrame();
            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            const defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(510);
            expect(fix.componentInstance.grid.calcHeight).toBe(510);
        });

        it('should keep default height when filtering', async () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            await wait();
            fix.detectChanges();
            let defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy(); // initially body height is null in auto-sizing scenarios with empty data
            expect(fix.componentInstance.grid.calcHeight).toBeNull();
            fix.componentInstance.data = fix.componentInstance.fullData;
            await wait();
            fix.detectChanges();
            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            let defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(510);
            expect(fix.componentInstance.grid.calcHeight).toBe(510);
            fix.componentInstance.grid.filter('ID', 'ALFKI', IgxStringFilteringOperand.instance().condition('equals'));
            await wait();
            fix.detectChanges();
            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(510);
            expect(fix.componentInstance.grid.calcHeight).toBe(510);
        });

        it('should not keep default height when lower the amount of bound data', async () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.detectChanges();

            let defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy(); // initially body height is null in auto-sizing scenarios with empty data
            expect(fix.componentInstance.grid.calcHeight).toBeNull();

            fix.componentInstance.data = fix.componentInstance.fullData;
            fix.detectChanges();

            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            const defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(510);
            expect(fix.componentInstance.grid.calcHeight).toBe(510);

            fix.componentInstance.grid.data = fix.componentInstance.semiData;
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();

            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(fix.componentInstance.grid.calcHeight).toBeNull();
        });

        it('should not keep auto-sizing when changing height', () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.detectChanges();

            let defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy(); // initially body height is null in auto-sizing scenarios with empty data
            expect(fix.componentInstance.grid.calcHeight).toBeNull();

            fix.componentInstance.data = fix.componentInstance.fullData;
            fix.detectChanges();

            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            let defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBe(510);
            expect(fix.componentInstance.grid.calcHeight).toBe(510);

            fix.componentInstance.grid.height = '400px';
            fix.detectChanges();

            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBeLessThan(400);
            expect(defaultHeightNum).toBeGreaterThan(300);
            expect(fix.componentInstance.grid.calcHeight).toBeLessThan(400);
            expect(fix.componentInstance.grid.calcHeight).toBeGreaterThan(300);
        });

        it('should not auto-size when changing height is determinable', async () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            fix.componentInstance.outerHeight = 800;
            await wait();
            fix.detectChanges();
            let defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            let defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBeLessThan(800);
            expect(defaultHeightNum).toBeGreaterThan(700);
            expect(fix.componentInstance.grid.calcHeight).toBeLessThan(800);
            expect(fix.componentInstance.grid.calcHeight).toBeGreaterThan(700);
            fix.componentInstance.data = fix.componentInstance.fullData;
            await wait();
            fix.detectChanges();
            defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();
            expect(defaultHeightNum).toBeLessThan(800);
            expect(defaultHeightNum).toBeGreaterThan(700);
            expect(fix.componentInstance.grid.calcHeight).toBeLessThan(800);
            expect(fix.componentInstance.grid.calcHeight).toBeGreaterThan(700);
            fix.componentInstance.data = fix.componentInstance.fullData;
        });

        it('should not auto-size when container has display:contents and size is determinable ', async () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            // The display:contents wrapper has no box, so the grid's % height resolves against the fixture root.
            fix.nativeElement.style.height = '720px';
            fix.componentInstance.display = "contents";
            fix.componentInstance.data = fix.componentInstance.fullData;
            await wait();
            fix.detectChanges();
            const defaultHeight = fix.debugElement.query(By.css(TBODY_CLASS)).styles.height;
            const defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeight).not.toBeFalsy();

            expect(defaultHeightNum).toBeGreaterThan(fix.componentInstance.grid.renderedRowHeight * 10);
            expect(fix.componentInstance.grid.calcHeight).toBeGreaterThan(fix.componentInstance.grid.renderedRowHeight * 10);
        });

        it('should render correct columns if after scrolling right container size changes so that all columns become visible.', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.width = '500px';
            fix.componentInstance.initColumnsRows(5, 5);
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            const scrollbar = grid.headerContainer.getScroll();
            scrollbar.scrollLeft = 10000;
            grid.width = '1500px';

            fix.detectChanges();
            await nextFrame();
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(false);
            const headers = fix.debugElement.queryAll(By.css(COLUMN_HEADER_CLASS));
            expect(headers.length).toEqual(5);
            for (let i = 0; i < headers.length; i++) {
                expect(headers[i].context.column.field).toEqual(grid.columnList.get(i).field);
            }
        });

        it('Should render date and number values based on default formatting', async () => {
            const fixture = TestBed.createComponent(IgxGridFormattingComponent);
            fixture.detectChanges();
            await nextFrame();
            const grid = fixture.componentInstance.grid;
            const rows = grid.rowList.toArray();
            // verify default number formatting
            let expectedValue = '2,760';
            expect((rows[0].cells.toArray()[3] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = '1,098';
            expect((rows[5].cells.toArray()[3] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = '7,898';
            expect((rows[7].cells.toArray()[3] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            // verify formatter function formatting
            expectedValue = '2.76e+3';
            expect((rows[0].cells.toArray()[5] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = '1.098e+3';
            expect((rows[5].cells.toArray()[5] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = '7.898e+3';
            expect((rows[7].cells.toArray()[5] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            // verify date formatting
            expectedValue = 'Mar 21, 2005';
            expect((rows[0].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = 'Jan 15, 2008';
            expect((rows[1].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = 'Nov 20, 2010';
            expect((rows[2].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            // verify summaries formatting
            let avgValue;
            let earliestValue;
            const summaries = fixture.debugElement.queryAll(By.css('.igx-grid-summary'));
            summaries.forEach((summary) => {
                const avgLabel = summary.query(By.css('[title=\'Avg\']'));
                const earliest = summary.query(By.css('[title=\'Earliest\']'));
                if (avgLabel) {
                    avgValue = avgLabel.nativeElement.nextSibling.innerText;
                    expect(avgValue).toBe('3,900.4');
                }
                if (earliest) {
                    earliestValue = earliest.nativeElement.nextSibling.innerText;
                    expect(earliestValue).toBe('May 17, 1990');
                }
            });
        });

        it('Should properly handle dates in ISO 8601 format', () => {
            const fixture = TestBed.createComponent(IgxGridFormattingComponent);
            const grid = fixture.componentInstance.grid;
            grid.data = fixture.componentInstance.data.map(rec => {
                const newRec = rec as any as {
                    ProductID: number;
                    ProductName: string;
                    InStock: boolean;
                    UnitsInStock: number;
                    OrderDate: string;
                };
                newRec.OrderDate = rec.OrderDate.toISOString();
                return newRec;
            });
            fixture.detectChanges();

            // verify cells formatting
            const rows = grid.rowList.toArray();
            let expectedValue = 'Mar 21, 2005';
            expect((rows[0].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = 'Jan 15, 2008';
            expect((rows[1].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = 'Nov 20, 2010';
            expect((rows[2].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);

            // verify summaries formatting
            let avgValue;
            let earliestValue;
            const summaries = fixture.debugElement.queryAll(By.css('.igx-grid-summary'));
            summaries.forEach((summary) => {
                const avgLabel = summary.query(By.css('[title=\'Avg\']'));
                const earliest = summary.query(By.css('[title=\'Earliest\']'));
                if (avgLabel) {
                    avgValue = avgLabel.nativeElement.nextSibling.innerText;
                    expect(avgValue).toBe('3,900.4');
                }
                if (earliest) {
                    earliestValue = earliest.nativeElement.nextSibling.innerText;
                    expect(earliestValue).toBe('May 17, 1990');
                }
            });
        });

        it('Should properly handle dates represented as number of milliseconds', () => {
            const fixture = TestBed.createComponent(IgxGridFormattingComponent);
            const grid = fixture.componentInstance.grid;
            grid.data = fixture.componentInstance.data.map(rec => {
                const newRec = rec as any as {
                    ProductID: number;
                    ProductName: string;
                    InStock: boolean;
                    UnitsInStock: number;
                    OrderDate: number;
                };
                newRec.OrderDate = rec.OrderDate.getTime();
                return newRec;
            });
            fixture.detectChanges();

            // verify cells formatting
            const rows = grid.rowList.toArray();
            let expectedValue = 'Mar 21, 2005';
            expect((rows[0].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = 'Jan 15, 2008';
            expect((rows[1].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = 'Nov 20, 2010';
            expect((rows[2].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);

            // verify summaries formatting
            let avgValue;
            let earliestValue;
            const summaries = fixture.debugElement.queryAll(By.css('.igx-grid-summary'));
            summaries.forEach((summary) => {
                const avgLabel = summary.query(By.css('[title=\'Avg\']'));
                const earliest = summary.query(By.css('[title=\'Earliest\']'));
                if (avgLabel) {
                    avgValue = avgLabel.nativeElement.nextSibling.innerText;
                    expect(avgValue).toBe('3,900.4');
                }
                if (earliest) {
                    earliestValue = earliest.nativeElement.nextSibling.innerText;
                    expect(earliestValue).toBe('May 17, 1990');
                }
            });
        });

        it('Should change dates/number display based on locale #ivy', async () => {
            registerLocaleData(localeDe);
            const fixture = TestBed.createComponent(IgxGridFormattingComponent);
            const grid = fixture.componentInstance.grid;
            grid.data = fixture.componentInstance.data.map(rec => {
                const newRec = rec as any as {
                    ProductID: number;
                    ProductName: string;
                    InStock: boolean;
                    UnitsInStock: number;
                    OrderDate: number;
                };
                newRec.OrderDate = rec.OrderDate.getTime();
                return newRec;
            });
            fixture.detectChanges();

            let rows = grid.rowList.toArray();
            let expectedValue = 'Mar 21, 2005';
            expect((rows[0].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = 'Jan 15, 2008';
            expect((rows[1].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = 'Nov 20, 2010';
            expect((rows[2].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            // verify summaries formatting
            let avgValue;
            let earliestValue;
            let summaries = fixture.debugElement.queryAll(By.css('.igx-grid-summary'));
            summaries.forEach((summary) => {
                const avgLabel = summary.query(By.css('[title=\'Avg\']'));
                const earliest = summary.query(By.css('[title=\'Earliest\']'));
                if (avgLabel) {
                    avgValue = avgLabel.nativeElement.nextSibling.innerText;
                    expect(avgValue).toBe('3,900.4');
                }
                if (earliest) {
                    earliestValue = earliest.nativeElement.nextSibling.innerText;
                    expect(earliestValue).toBe('May 17, 1990');
                }
            });

            grid.locale = 'de-DE';
            grid.columnList.get(5).pipeArgs = {
                timezone: 'UTC',
                format: 'longDate',
                digitsInfo: '1.2-2'
            };
            grid.columnList.get(4).pipeArgs = {
                timezone: 'UTC',
                format: 'longDate',
                digitsInfo: '1.2-2'
            };
            grid.columnList.get(3).pipeArgs = {
                timezone: 'UTC',
                format: 'longDate',
                digitsInfo: '1.2-2'
            };
            await nextFrame();
            fixture.detectChanges();

            rows = grid.rowList.toArray();
            expectedValue = `${ymd('2005-03-21').getUTCDate()}. März 2005`;
            expect((rows[0].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = `${ymd('2005-01-15').getUTCDate()}. Januar 2008`;
            expect((rows[1].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);
            expectedValue = `${ymd('2005-11-20').getUTCDate()}. November 2010`;
            expect((rows[2].cells.toArray()[4] as any).element.nativeElement.textContent.trim()).toBe(expectedValue);

            // verify summaries formatting
            summaries = fixture.debugElement.queryAll(By.css('.igx-grid-summary'));
            summaries.forEach((summary) => {
                const avgLabel = summary.query(By.css('[title=\'Avg\']'));
                const earliest = summary.query(By.css('[title=\'Earliest\']'));
                if (avgLabel) {
                    avgValue = avgLabel.nativeElement.nextSibling.innerText;
                    expect(avgValue).toBe('3.900,40');
                }
                if (earliest) {
                    earliestValue = earliest.nativeElement.nextSibling.innerText;
                    expect(earliestValue).toBe(`${ymd('1990-05-17').getUTCDate()}. Mai 1990`);
                }
            });
        });

        it('Should calculate default column width when a column has width in %', async () => {
            const fix = TestBed.createComponent(IgxGridColumnPercentageWidthComponent);
            fix.componentInstance.initColumnsRows(5, 3);
            await nextFrame();
            fix.detectChanges();

            const grid = fix.componentInstance.grid;
            expect(grid.columnList.get(1).width).toEqual('150px');
            expect(grid.columnList.get(2).width).toEqual('150px');

            const hScroll = fix.debugElement.query(By.css(GRID_SCROLL_CLASS));
            expect(hScroll.nativeElement.hidden).toBe(true);

            grid.columnList.get(0).width = '70%';
            fix.detectChanges();
            await nextFrame();
            // check UI
            const header0 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[0];
            const header1 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[1];
            const header2 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[2];

            expect(header0.nativeElement.offsetWidth).toEqual(350);
            expect(header1.nativeElement.offsetWidth).toEqual(136);
            expect(header2.nativeElement.offsetWidth).toEqual(136);
            expect(hScroll.nativeElement.hidden).toBe(false);

            // check virtualization cache is valid
            const virtDir = grid.gridAPI.get_row_by_index(0).virtDirRow;
            expect(virtDir.getSizeAt(0)).toEqual(350);
            expect(virtDir.getSizeAt(1)).toEqual(136);
            expect(virtDir.getSizeAt(2)).toEqual(136);
        });
        it('Should re-calculate column width when a column has width in % and grid width changes.', async () => {
            const fix = TestBed.createComponent(IgxGridColumnPercentageWidthComponent);
            fix.componentInstance.initColumnsRows(5, 3);
            fix.detectChanges();
            await nextFrame();

            const grid = fix.componentInstance.grid;
            const hScroll = fix.debugElement.query(By.css(GRID_SCROLL_CLASS));
            expect(hScroll.nativeElement.hidden).toBe(true);
            grid.columnList.get(0).width = '70%';
            fix.detectChanges();
            await nextFrame();
            grid.width = '1000px';
            fix.detectChanges();
            await nextFrame();

            // check UI
            const header0 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[0];
            const header1 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[1];
            const header2 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[2];
            expect(header0.nativeElement.offsetWidth).toEqual(700);
            expect(header1.nativeElement.offsetWidth).toEqual(150);
            expect(header2.nativeElement.offsetWidth).toEqual(150);

            expect(hScroll.nativeElement.hidden).toBe(true);
            // check virtualization cache is valid
            const virtDir = grid.gridAPI.get_row_by_index(0).virtDirRow;
            expect(virtDir.getSizeAt(0)).toEqual(700);
            expect(virtDir.getSizeAt(1)).toEqual(150);
            expect(virtDir.getSizeAt(2)).toEqual(150);
        });
        it('Should calculate column width when a column has width in % and row selectors are enabled.', async () => {
            const fix = TestBed.createComponent(IgxGridColumnPercentageWidthComponent);
            fix.componentInstance.initColumnsRows(5, 3);
            await nextFrame();
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            const hScroll = fix.debugElement.query(By.css(GRID_SCROLL_CLASS));
            grid.rowSelection = GridSelectionMode.multiple;
            fix.detectChanges();
            grid.columnList.get(0).width = '70%';

            fix.detectChanges();
            await nextFrame();
            // check UI
            const rowSelectorHeader = grid.theadRow.nativeElement.querySelector('.igx-grid__cbx-selection') as HTMLElement;
            const header0 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[0];
            const header1 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[1];
            const header2 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[2];
            const expectedWidth = Math.round(0.7 * (grid.unpinnedWidth + rowSelectorHeader.offsetWidth));
            expect(header0.nativeElement.offsetWidth).toBeGreaterThanOrEqual(expectedWidth - 1);
            expect(header0.nativeElement.offsetWidth).toBeLessThanOrEqual(expectedWidth + 1);
            expect(header1.nativeElement.offsetWidth).toEqual(136);
            expect(header2.nativeElement.offsetWidth).toEqual(136);
            expect(hScroll.nativeElement.hidden).toBe(false);

            // check virtualization cache is valid
            const virtDir = grid.gridAPI.get_row_by_index(0).virtDirRow;
            expect(virtDir.getSizeAt(0)).toEqual(expectedWidth);
            expect(virtDir.getSizeAt(1)).toEqual(136);
            expect(virtDir.getSizeAt(2)).toEqual(136);

        });
        it('Should render correct column widths when having mixed width setting - px, %, null', async () => {
            const fix = TestBed.createComponent(IgxGridColumnPercentageWidthComponent);
            fix.componentInstance.initColumnsRows(5, 3);
            const grid = fix.componentInstance.grid;
            const hScroll = fix.debugElement.query(By.css(GRID_SCROLL_CLASS));
            fix.detectChanges();
            grid.columnList.get(0).width = '50%';
            grid.columnList.get(1).width = '100px';
            fix.detectChanges();
            await nextFrame();
            const header0 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[0];
            const header1 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[1];
            const header2 = fix.debugElement.queryAll(By.css('igx-grid-header-group'))[2];

            expect(header0.nativeElement.offsetWidth).toEqual(250);
            expect(header1.nativeElement.offsetWidth).toEqual(100);
            expect(header2.nativeElement.offsetWidth).toEqual(150);
            expect(hScroll.nativeElement.hidden).toBe(true);

            // check virtualization cache is valid
            const virtDir = grid.gridAPI.get_row_by_index(0).virtDirRow;
            expect(virtDir.getSizeAt(0)).toEqual(250);
            expect(virtDir.getSizeAt(1)).toEqual(100);
            expect(virtDir.getSizeAt(2)).toEqual(150);

        });

        it('cells and columns widths should be equal. column widths in percentages', () => {
            const fix = TestBed.createComponent(IgxGridColumnPercentageWidthComponent);
            fix.componentInstance.initColumnsRows(5, 6);
            const grid = fix.componentInstance.grid;
            fix.componentInstance.grid.height = "250px";
            fix.detectChanges();
            const hScroll = fix.debugElement.query(By.css(GRID_SCROLL_CLASS));
            fix.detectChanges();
            const percentageWidths = ['5%', '12%', '10%', '12%', '5%', '11%'];
            for (let i = 0; i < grid.columnList.length; i++) {
                grid.columnList.get(i).width = percentageWidths[i];
            }
            fix.detectChanges();
            expect(hScroll.nativeElement.hidden).toBe(true);

            for (let i = 0; i < grid.columnList.length; i++) {
                const header = fix.debugElement.queryAll(By.css('igx-grid-header'))[i];
                const cell = fix.debugElement.queryAll(By.css('igx-grid-cell'))[i];
                const headerStyle = document.defaultView.getComputedStyle(header.nativeElement);
                const paddingsAndBorders = parseFloat(headerStyle.paddingLeft) + parseFloat(headerStyle.paddingRight) +
                    parseFloat(headerStyle.borderRightWidth);
                expect(header.nativeElement.offsetWidth).toEqual(Math.max(cell.nativeElement.offsetWidth, paddingsAndBorders));
                expect(Number.isInteger(header.nativeElement.offsetWidth)).toBe(true);
            }
        });

        it('should render all columns if grid width is set to null.', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(5, 30);
            const grid = fix.componentInstance.grid;
            fix.detectChanges();

            grid.width = null;
            fix.detectChanges();
            await nextFrame();

            // grid should render all columns and all should be visible.
            const cells = grid.gridAPI.get_row_by_index(0).cells;
            expect(cells.length).toBe(30);
            expect(parseInt(grid.hostWidth, 10)).toBe(30 * 136);
        });

        it('should render grid and columns with correct width when all are in % and inside a hidden container.', () => {
            // in this case since the grid width is 0, the grid will use the sum of the columns
            // those should resolve to 136px, as per the docs
            const fix = TestBed.createComponent(IgxGridColumnHiddenPercentageWidthComponent);
            const grid = fix.componentInstance.grid;
            grid.width = '100%';
            // 4 cols - 10% width
            fix.componentInstance.initColumnsRows(5, 4);
            fix.detectChanges();

            expect(grid.calcWidth).toBe(136 * 4);
            expect(grid.columns[0].calcWidth).toBe(136);
            expect(grid.columns[1].calcWidth).toBe(136);
        });

        it('should retain column with in % after hiding/showing grid with 100% width', () => {
            const fix = TestBed.createComponent(IgxGridColumnPercentageWidthComponent);
            fix.componentInstance.initColumnsRows(5, 3);
            const grid = fix.componentInstance.grid;
            fix.detectChanges();
            grid.width = '100%';
            fix.detectChanges();
            grid.columnList.get(0).width = '50%';
            fix.detectChanges();

            // hide
            grid.nativeElement.style.display = 'none';
            // simulate resize observer reflow
            grid.reflow();

            expect(grid.columnList.get(0).width).toBe('50%');

            grid.nativeElement.style.display = '';
            // simulate resize observer reflow
            grid.reflow();

            expect(grid.columnList.get(0).width).toBe('50%');
        });

        it('should correctly autosize column headers when the grid container has no data and is initially hidden and then shown', async () => {
            const fix = TestBed.createComponent(IgxGridColumnHeaderAutoSizeComponent);
            const grid = fix.componentInstance.grid;

            //waiting for requestAnimationFrame to finish
            await nextFrame();
            fix.detectChanges();

            fix.componentInstance.gridContainerHidden = false;
            await nextFrame();
            fix.detectChanges();

            const calcWidth = parseInt(String(grid.columnList.first.calcWidth), 10);

            expect(calcWidth).not.toBe(80);
        });

        it('should correctly autosize column headers inside column groups.', async () => {
            const fix = TestBed.createComponent(IgxGridColumnHeaderInGroupAutoSizeComponent);
            const grid = fix.componentInstance.grid;
            grid.data = [{ field1: "Test" }];

            //waiting for requestAnimationFrame to finish
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();

            const calcWidth = parseInt(String(grid.getColumnByName("field1").calcWidth));
            expect(calcWidth).toBe(126);
        });

        it('should recreate columns when data changes and autoGenerate is true', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;

            grid.width = '500px';
            grid.height = '500px';
            grid.autoGenerate = true;
            fix.detectChanges();

            const initialData = [
                { id: 1, name: 'John' },
                { id: 2, name: 'Jane' }
            ];
            grid.data = initialData;
            await wait();
            fix.detectChanges();

            expect(grid.columns.length).toBe(2);
            expect(grid.columns[0].field).toBe('id');
            expect(grid.columns[1].field).toBe('name');

            const newData = [
                { id: 1, firstName: 'John', lastName: 'Doe' },
                { id: 2, firstName: 'Jane', lastName: 'Smith' }
            ];
            grid.data = newData;
            await wait();
            fix.detectChanges();

            expect(grid.columns.length).toBe(3);
            expect(grid.columns[0].field).toBe('id');
            expect(grid.columns[1].field).toBe('firstName');
            expect(grid.columns[2].field).toBe('lastName');
        });

        it('should set correct aria attributes related to total rows/cols count and indexes', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(80, 20);
            fix.autoDetectChanges();
            await fix.whenStable();

            const grid = fix.componentInstance.grid;
            const gridHeader = GridFunctions.getGridHeader(grid);
            const headerRowElement = gridHeader.nativeElement.querySelector('[role="row"]');

            grid.navigateTo(50, 16);
            await fix.whenStable();
            await vi.waitFor(() => expect(grid.gridAPI.get_cell_by_index(50, 'col16')).toBeDefined(), { interval: 5 });
            await fix.whenStable();

            expect(headerRowElement.getAttribute('aria-rowindex')).toBe('1');
            expect(grid.nativeElement.getAttribute('aria-rowcount')).toBe('81');
            expect(grid.nativeElement.getAttribute('aria-colcount')).toBe('20');

            const cell = grid.gridAPI.get_cell_by_index(50, 'col16');
            // The following attributes indicate to assistive technologies which portions
            // of the content are displayed in case not all are rendered,
            // such as with the built-in virtualization of the grid. 1-based index.
            expect(cell.nativeElement.getAttribute('aria-rowindex')).toBe('52');
            expect(cell.nativeElement.getAttribute('aria-colindex')).toBe('17');
        });

        describe('Zoneless rendering regressions', () => {
            beforeEach(() => {
                TestBed.configureTestingModule({
                    imports: [ZonelessTallGridComponent, ZonelessFinJsGridComponent],
                    providers: [
                        provideZonelessChangeDetection(),
                        { provide: SCROLL_THROTTLE_TIME_MULTIPLIER, useValue: 0 }
                    ]
                });
            });

            it('should fully display the last row after scrolling to the bottom', async () => {
                const fix = TestBed.createComponent(ZonelessTallGridComponent);
                fix.detectChanges();
                await fix.whenStable();
                const grid = fix.componentInstance.grid;
                const chunkLoad = firstValueFrom(grid.verticalScrollContainer.chunkLoad);

                grid.verticalScrollContainer.scrollTo(fix.componentInstance.data.length - 1);
                await chunkLoad;
                await fix.whenStable();

                const lastRow = grid.gridAPI.get_row_by_index(fix.componentInstance.data.length - 1);
                const rowRect = lastRow.nativeElement.getBoundingClientRect();
                const viewportRect = grid.tbody.nativeElement.getBoundingClientRect();
                expect(rowRect.bottom).toBeLessThanOrEqual(viewportRect.bottom + 1);
                expect(Math.abs(viewportRect.bottom - rowRect.bottom)).toBeLessThanOrEqual(1);
            });

            it('should stabilize aria-colcount when grouped columns are hidden', async () => {
                const fix = TestBed.createComponent(ZonelessFinJsGridComponent);
                fix.detectChanges();
                await fix.whenStable();
                const grid = fix.componentInstance.grid;

                expect(grid.nativeElement.getAttribute('aria-colcount')).toBe('48');
                expect(grid.columns.length).toBe(51);
                expect(grid.visibleColumns.length).toBe(48);
            });

            it('should update horizontal virtualization after a real scroll event', async () => {
                const fix = TestBed.createComponent(ZonelessFinJsGridComponent);
                fix.detectChanges();
                await fix.whenStable();
                const grid = fix.componentInstance.grid;
                const chunkLoad = firstValueFrom(grid.parentVirtDir.chunkLoad);
                const horizontalScroller = grid.headerContainer.getScroll();

                horizontalScroller.scrollLeft = horizontalScroller.scrollWidth;
                horizontalScroller.dispatchEvent(new Event('scroll'));
                await chunkLoad;
                await fix.whenStable();

                expect(grid.headerContainer.state.startIndex).toBeGreaterThan(0);
            });
        });
    });

    describe('IgxGrid - sizing after data and column replacement', () => {
        beforeEach(() => {
            TestBed.configureTestingModule({
                imports: [NoopAnimationsModule, PercentHeightDynamicColumnsGridComponent],
                providers: [provideZonelessChangeDetection(), provideCheckNoChangesConfig({ exhaustive: true })]
            });
        });

        for (const newFields of [false, true]) {
            it(`should not run a duplicate sizing pass when data and columns are replaced in a percentage-height grid (new fields: ${newFields})`, async () => {
                const fix = TestBed.createComponent(PercentHeightDynamicColumnsGridComponent);
                await fix.whenStable();
                const host = fix.componentInstance;
                const grid = host.grid();
                expectDynamicColumnsContent(grid, 0);
                if (newFields) {
                    grid.filter('f0', 'r1', IgxStringFilteringOperand.instance().condition('contains'));
                    await fix.whenStable();
                }
                const sizing = vi.spyOn(IgxGridBaseDirective.prototype as any, 'calculateGridSizes');

                host.data.set(makeDynamicData(1, newFields));
                host.columns.set(makeDynamicColumns(1, newFields));
                await fix.whenStable();

                const rendered = expectDynamicColumnsContent(grid, 1);
                expectDynamicColumnsGeometry(grid, 1, 1200, rendered);
                expect(sizing.mock.calls.length).toBeLessThanOrEqual(2);
            });
        }

        it('should size the grid when its data and column widths change in the same pass', async () => {
            const fix = TestBed.createComponent(PercentHeightDynamicColumnsGridComponent);
            fix.componentInstance.width.set(null);
            await fix.whenStable();
            const host = fix.componentInstance;
            const grid = host.grid();
            const hostWidth = grid.nativeElement.offsetWidth;

            host.data.set(makeDynamicData(1));
            host.columns.set(makeDynamicColumns(1).map((col, i) => ({ ...col, key: `g0c${i}` })));
            await fix.whenStable();

            expect(expectDynamicColumnsContent(grid, 1)).toBe(DYNAMIC_COLUMNS_COUNT);
            expect(grid.totalWidth).toBe(DYNAMIC_COLUMNS_COUNT * dynamicColumnWidth(1));
            expect(grid.nativeElement.offsetWidth).toBe(hostWidth + DYNAMIC_COLUMNS_COUNT * (dynamicColumnWidth(1) - dynamicColumnWidth(0)));
        });

        it('should size the grid when isLoading turns off together with a column width change', async () => {
            const fix = TestBed.createComponent(PercentHeightDynamicColumnsGridComponent);
            fix.componentInstance.width.set(null);
            fix.componentInstance.loading.set(true);
            await fix.whenStable();
            const host = fix.componentInstance;
            const grid = host.grid();
            const hostWidth = grid.nativeElement.offsetWidth;

            host.loading.set(false);
            host.data.set(makeDynamicData(1));
            host.columns.set(makeDynamicColumns(1).map((col, i) => ({ ...col, key: `g0c${i}` })));
            await fix.whenStable();

            expect(expectDynamicColumnsContent(grid, 1)).toBe(DYNAMIC_COLUMNS_COUNT);
            expect(grid.nativeElement.offsetWidth).toBe(hostWidth + DYNAMIC_COLUMNS_COUNT * (dynamicColumnWidth(1) - dynamicColumnWidth(0)));
        });
    });

    describe('IgxGrid - min/max width constraints rules', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridDefaultRenderingComponent
                ]
            }).compileComponents();
        });

        describe('min/max in px', () => {

            it('in column with no width should not go outside bounds.', async () => {
                const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
                // 4 cols
                fix.componentInstance.initColumnsRows(5, 4);
                fix.detectChanges();

                const grid = fix.componentInstance.grid;
                grid.width = "1500px";
                fix.detectChanges();
                const col1 = grid.columns[0];
                const col2 = grid.columns[1];
                const col3 = grid.columns[2];
                const col4 = grid.columns[3];

                // without constraint, they split width equally
                expect(col1.calcPixelWidth).toBe(grid.calcWidth / 4);
                expect(col2.calcPixelWidth).toBe(grid.calcWidth / 4);
                expect(col3.calcPixelWidth).toBe(grid.calcWidth / 4);
                expect(col4.calcPixelWidth).toBe(grid.calcWidth / 4);

                // set smaller max in px
                col1.maxWidth = '100px';
                fix.detectChanges();

                // first column takes new max
                expect(col1.calcPixelWidth).toBe(100);
                // the rest split the remaining width
                expect(col2.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col3.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col4.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);


                // set larger min in px
                col1.maxWidth = null;
                fix.detectChanges();

                col1.minWidth = '600px';
                fix.detectChanges();
                await nextFrame();
                fix.detectChanges();

                // first column takes new min
                expect(col1.calcPixelWidth).toBe(600);
                // the rest split the remaining width
                expect(col2.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col3.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col4.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
            });

            it('in column with pixel width should not go outside bounds.', async () => {
                const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
                // 4 cols
                fix.componentInstance.initColumnsRows(5, 4);
                fix.detectChanges();
                const grid = fix.componentInstance.grid;
                grid.width = "1500px";
                fix.detectChanges();

                const col1 = grid.columns[0];
                col1.width = "150px";
                fix.detectChanges();

                expect(col1.calcPixelWidth).toBe(150);

                // set smaller max in px
                col1.maxWidth = '100px';
                fix.detectChanges();

                // first column takes new max
                expect(col1.calcPixelWidth).toBe(100);

                // set larger min in px
                col1.maxWidth = null;
                fix.detectChanges();
                col1.minWidth = '500px';
                fix.detectChanges();
                await nextFrame();
                fix.detectChanges();

                // first column takes new min
                expect(col1.calcPixelWidth).toBe(500);
            });

            it('in column with auto width should not go outside bounds.', async () => {
                const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
                // 4 cols
                fix.componentInstance.initColumnsRows(5, 4);
                fix.componentInstance.columns[0].header = "Some longer text to auto-size";
                fix.componentInstance.columns[0].width = 'auto';
                fix.detectChanges();
                // wait for auto-sizing
                useFakeClock();
                await resizeObserved(fix);
                fix.detectChanges();

                const grid = fix.componentInstance.grid;
                grid.width = "1500px";
                fix.detectChanges();
                const col1 = grid.columns[0];

                // some autosize should be calculated
                expect(col1.autoSize).not.toBeUndefined();

                // set smaller max in px
                col1.maxWidth = '100px';
                fix.detectChanges();

                // first column takes new max
                expect(col1.calcPixelWidth).toBe(100);

                // set larger min in px
                col1.maxWidth = null;
                fix.detectChanges();
                col1.minWidth = '500px';
                fix.detectChanges();
                await resizeObserved(fix);
                fix.detectChanges();

                // first column takes new min
                expect(col1.calcPixelWidth).toBe(500);
            });

            it('in columns with no width and min-widths should recalculate and re-apply constraints to all cols.', () => {
                const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
                // 3 cols
                fix.componentInstance.initColumnsRows(5, 3);
                fix.detectChanges();

                const grid = fix.componentInstance.grid;
                grid.columns[0].minWidth = "80px";
                grid.columns[1].minWidth = "90px";
                grid.columns[2].minWidth = "130px";

                grid.width = "300px";
                fix.detectChanges();

                expect(grid.columns[0].calcWidth).toBe(80);
                expect(grid.columns[1].calcWidth).toBe(90);
                expect(grid.columns[2].calcWidth).toBe(130);

                expect(grid.hasHorizontalScroll()).toBe(false);
                expect(grid.isHorizontalScrollHidden).toBe(true);

                grid.width = "290px";
                fix.detectChanges();

                expect(grid.columns[0].calcWidth).toBe(80);
                expect(grid.columns[1].calcWidth).toBe(90);
                expect(grid.columns[2].calcWidth).toBe(130);

                expect(grid.hasHorizontalScroll()).toBe(true);
                expect(grid.isHorizontalScrollHidden).toBe(false);
            });
        });


        describe('min/max in %', () => {
            it('in column with no width should not go outside bounds.', async () => {
                const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
                // 4 cols
                fix.componentInstance.initColumnsRows(5, 4);
                fix.detectChanges();

                const grid = fix.componentInstance.grid;
                grid.width = "1500px";
                fix.detectChanges();
                const col1 = grid.columns[0];
                const col2 = grid.columns[1];
                const col3 = grid.columns[2];
                const col4 = grid.columns[3];

                // set smaller max in %
                col1.maxWidth = '10%';
                fix.detectChanges();

                // first column takes new max
                expect(col1.calcPixelWidth).toBe(grid.calcWidth * 0.1);
                // the rest split the remaining width
                expect(col2.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col3.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col4.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);

                // set larger min in px
                col1.maxWidth = null;
                fix.detectChanges();
                col1.minWidth = '50%';
                fix.detectChanges();
                await nextFrame();
                fix.detectChanges();

                // first column takes new min
                expect(col1.calcPixelWidth).toBe(grid.calcWidth * 0.5);
                // the rest split the remaining width
                expect(col2.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col3.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col4.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
            });

            it('in column with pixel width should not go outside bounds.', async () => {
                const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
                // 4 cols
                fix.componentInstance.initColumnsRows(5, 4);
                fix.componentInstance.columns[0].width = '400px';
                fix.detectChanges();

                const grid = fix.componentInstance.grid;
                grid.width = "1500px";
                fix.detectChanges();
                const col1 = grid.columns[0];
                const col2 = grid.columns[1];
                const col3 = grid.columns[2];
                const col4 = grid.columns[3];

                // set smaller max in %
                col1.maxWidth = '10%';
                fix.detectChanges();

                // first column takes new max
                expect(col1.calcPixelWidth).toBe(grid.calcWidth * 0.1);
                // the rest split the remaining width
                expect(col2.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col3.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col4.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);

                // set larger min in px
                col1.maxWidth = null;
                fix.detectChanges();
                col1.minWidth = '50%';
                fix.detectChanges();
                await nextFrame();
                fix.detectChanges();

                // first column takes new min
                expect(col1.calcPixelWidth).toBe(grid.calcWidth * 0.5);
                // the rest split the remaining width
                expect(col2.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col3.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
                expect(col4.calcPixelWidth).toBe((grid.calcWidth - col1.calcPixelWidth) / 3);
            });

            it('in column with auto width should not go outside bounds.', async () => {
                const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
                // 4 cols
                fix.componentInstance.initColumnsRows(5, 4);
                fix.componentInstance.columns[0].header = "Some longer text to auto-size";
                fix.componentInstance.columns[0].width = 'auto';
                fix.detectChanges();
                useFakeClock();
                await resizeObserved(fix);
                fix.detectChanges();


                const grid = fix.componentInstance.grid;
                grid.width = "1500px";
                fix.detectChanges();
                const col1 = grid.columns[0];

                // some autosize should be calculated
                expect(col1.autoSize).not.toBeUndefined();

                // set smaller max in px
                col1.maxWidth = '10%';
                fix.detectChanges();

                // first column takes new max
                expect(col1.calcPixelWidth).toBe(grid.calcWidth * 0.1);

                // set larger min in px
                col1.maxWidth = null;
                fix.detectChanges();
                col1.minWidth = '50%';
                fix.detectChanges();
                await resizeObserved(fix);
                fix.detectChanges();

                // first column takes new min
                expect(col1.calcPixelWidth).toBe(grid.calcWidth * 0.5);
            });
        });

    });

    describe('IgxGrid - API methods', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridDefaultRenderingComponent,
                    IgxGridWrappedInContComponent
                ]
            }).compileComponents();
        });

        it(`When edit a cell onto filtered data through grid method, the row should
            disappear and the new value should not persist onto the next row`, async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(5, 5);
            fix.detectChanges();
            await nextFrame();

            const grid = fix.componentInstance.grid;
            const cols = fix.componentInstance.columns;
            const editValue = 0;

            grid.filter(cols[1].key, 2, IgxNumberFilteringOperand.instance().condition('greaterThan'));
            fix.detectChanges();
            grid.getCellByColumn(0, cols[1].key).update(editValue);
            fix.detectChanges();
            const gridRows = fix.debugElement.queryAll(By.css('igx-grid-row'));
            expect(gridRows.length).toEqual(1);
            const firstRowCells = gridRows[0].queryAll(By.css('igx-grid-cell'));
            const firstCellInputValue = firstRowCells[1].nativeElement.textContent.trim();
            expect(firstCellInputValue).toEqual('4');
        });

        it(`GetNextCell: should return correctly next cell coordinates`, async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(15, 5);
            fix.detectChanges();
            await nextFrame();

            const grid = fix.componentInstance.grid;
            grid.height = '500px';
            await nextFrame();
            fix.detectChanges();

            grid.getColumnByName('col2').editable = true;
            fix.detectChanges();
            grid.getColumnByName('col4').editable = true;
            fix.detectChanges();
            // when the next cell is on the same row
            let nextCellCoords = grid.getNextCell(0, 0, (col) => col.editable);
            expect(nextCellCoords).toEqual({ rowIndex: 0, visibleColumnIndex: 2 });
            // when the next cell is on the next row
            nextCellCoords = grid.getNextCell(0, 4, (col) => col.editable);
            expect(nextCellCoords).toEqual({ rowIndex: 1, visibleColumnIndex: 2 });
            // when the next cell is not in the view
            nextCellCoords = grid.getNextCell(9, 4, (col) => col.editable);
            expect(nextCellCoords).toEqual({ rowIndex: 10, visibleColumnIndex: 2 });
            // when the current row and column index are not valid
            nextCellCoords = grid.getNextCell(-10, 14, (col) => col.editable);
            expect(nextCellCoords).toEqual({ rowIndex: -10, visibleColumnIndex: 14 });
            // when grid has no data
            grid.filter('col0', 2, IgxNumberFilteringOperand.instance().condition('greaterThan'));
            fix.detectChanges();

            nextCellCoords = grid.getNextCell(0, 0, (col) => col.editable);
            expect(nextCellCoords).toEqual({ rowIndex: 0, visibleColumnIndex: 0 });
        });

        it(`GetPreviousCell: should return correctly next cell coordinates`, async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(15, 5);
            fix.detectChanges();
            await nextFrame();

            const grid = fix.componentInstance.grid;
            grid.height = '500px';
            await nextFrame();
            fix.detectChanges();

            grid.getColumnByName('col2').editable = true;
            fix.detectChanges();
            grid.getColumnByName('col4').editable = true;
            fix.detectChanges();
            // when the previous cell is on the same row
            let prevCellCoords = grid.getPreviousCell(0, 4, (col) => col.editable);
            expect(prevCellCoords).toEqual({ rowIndex: 0, visibleColumnIndex: 2 });
            // when the previous cell is on the previous row
            prevCellCoords = grid.getPreviousCell(1, 2, (col) => col.editable);
            expect(prevCellCoords).toEqual({ rowIndex: 0, visibleColumnIndex: 4 });
            // when the current row and column index are not valid
            prevCellCoords = grid.getPreviousCell(-110, 2, (col) => col.editable);
            expect(prevCellCoords).toEqual({ rowIndex: -110, visibleColumnIndex: 2 });
            // when there is no previous cell
            prevCellCoords = grid.getPreviousCell(0, 2, (col) => col.editable);
            expect(prevCellCoords).toEqual({ rowIndex: 0, visibleColumnIndex: 2 });
            // when the filter function has no matching columns
            prevCellCoords = grid.getPreviousCell(0, 3, (col) => col.pinned);
            expect(prevCellCoords).toEqual({ rowIndex: 0, visibleColumnIndex: 3 });
            // when grid has no data
            grid.filter('col0', 2, IgxNumberFilteringOperand.instance().condition('greaterThan'));
            fix.detectChanges();

            prevCellCoords = grid.getPreviousCell(99, 0, (col) => col.editable);
            expect(prevCellCoords).toEqual({ rowIndex: 99, visibleColumnIndex: 0 });
        });

        it('should not reset vertical scroll position when calling navigateTo with only rowIndex specified', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(15, 5);
            fix.detectChanges();

            const grid = fix.componentInstance.grid;
            grid.height = '300px';
            grid.width = '500px';
            fix.detectChanges();

            grid.navigateTo(0);
            await wait();
            fix.detectChanges();

            grid.verticalScrollContainer.getScroll().scrollTop = 200;
            await wait();
            fix.detectChanges();
            expect(grid.verticalScrollContainer.getScroll().scrollTop).toEqual(200);

            grid.headerContainer.getScroll().scrollLeft = 100;
            await wait();
            fix.detectChanges();

            expect(grid.verticalScrollContainer.getScroll().scrollTop).toEqual(200);
        });

        it('should emit onScroll event when scrolling horizontally/vertically', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(30, 10);
            fix.detectChanges();

            const grid = fix.componentInstance.grid;
            grid.height = '300px';
            grid.width = '300px';
            fix.detectChanges();

            vi.spyOn(grid.gridScroll, 'emit');
            let verticalScrollEvent;
            let horizontalScrollEvent;
            grid.verticalScrollContainer.getScroll().addEventListener('scroll', (evt) => verticalScrollEvent = evt);
            grid.headerContainer.getScroll().addEventListener('scroll', (evt) => horizontalScrollEvent = evt);

            grid.navigateTo(20, 0);
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();

            expect(grid.gridScroll.emit).toHaveBeenCalledTimes(1);
            expect(grid.gridScroll.emit).toHaveBeenCalledWith({
                direction: 'vertical',
                scrollPosition: grid.verticalScrollContainer.getScrollForIndex(20, true),
                event: verticalScrollEvent
            });

            grid.navigateTo(20, 6);
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();

            expect(grid.gridScroll.emit).toHaveBeenCalledTimes(2);
            expect(grid.gridScroll.emit).toHaveBeenCalledWith({
                direction: 'horizontal',
                scrollPosition: grid.headerContainer.getScrollForIndex(6, true),
                event: horizontalScrollEvent
            });
        });

        it('Should emit rowClick when clicking anywhere on a row', () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(5, 5);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.groupBy({
                fieldName: 'col2',
                dir: SortingDirection.Desc,
                ignoreCase: false
            });
            fix.detectChanges();
            vi.spyOn(fix.componentInstance.grid.rowClick, 'emit');
            const event = new Event('click');
            const grow = grid.rowList.get(0);
            const row = grid.rowList.get(1);
            grow.nativeElement.dispatchEvent(event);
            row.nativeElement.dispatchEvent(event);
            const args: IGridRowEventArgs = {
                row: row,
                event
            };

            fix.detectChanges();
            expect(grid.rowClick.emit).toHaveBeenCalledTimes(2);
            expect(grid.rowClick.emit).toHaveBeenCalledWith(args);
        });

        it('Should emit contextMenu when clicking outside of the columns area', () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(5, 5);
            //fix.componentInstance.columns.forEach(c => c.width = '100px');
            fix.componentInstance.grid.width = '900px';
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.columnList.forEach(c => c.width = '100px');
            fix.detectChanges();
            const spy = vi.spyOn(grid.contextMenu, 'emit');
            const event = new Event('contextmenu', { bubbles: true });
            const row = grid.rowList.get(0);
            const cell = row.cells.get(0);
            cell.nativeElement.dispatchEvent(event);
            fix.detectChanges();
            expect(grid.contextMenu.emit).toHaveBeenCalledTimes(1);
            expect(grid.contextMenu.emit).toHaveBeenCalledWith(expect.objectContaining({
                cell: expect.anything()
            }));
            spy.mockClear();
            row.nativeElement.dispatchEvent(event);
            fix.detectChanges();
            expect(grid.contextMenu.emit).toHaveBeenCalledTimes(1);
            expect(grid.contextMenu.emit).toHaveBeenCalledWith(expect.objectContaining({
                row: expect.anything()
            }));
        });

        it(`Verify that getRowData returns correct data`, () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(5, 5);
            fix.detectChanges();

            const grid = fix.componentInstance.grid;
            const cols = fix.componentInstance.columns;

            const row = { col0: 0, col1: 4, col2: 8, col3: 12, col4: 16 };
            const secondRow = { col0: 0, col1: 1, col2: 2, col3: 3, col4: 4 };

            expect(grid.getRowData(row)).toEqual(row);

            grid.primaryKey = 'col1';
            fix.detectChanges();

            expect(grid.getRowData(4)).toEqual(row);

            grid.filter(cols[1].key, 2, IgxNumberFilteringOperand.instance().condition('greaterThan'));
            fix.detectChanges();

            expect(grid.getRowData(4)).toEqual(row);
            expect(grid.getRowData(1)).toEqual(secondRow);
            expect(grid.getRowData(7)).toEqual({});

            grid.sort({ fieldName: 'col2', dir: SortingDirection.Desc, ignoreCase: true });
            fix.detectChanges();

            expect(grid.getRowData(4)).toEqual(row);
            expect(grid.getRowData(1)).toEqual(secondRow);
            expect(grid.getRowData(7)).toEqual({});
        });

        // note: it leaks when grid.groupBy() is executed because template-outlet doesn't destroy the viewrefs
        // to be addressed in a separate PR
        it(`Verify that getRowByIndex and RowType API returns correct data`, () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(35, 5);
            fix.detectChanges();

            const grid = fix.componentInstance.grid;
            const virtRowsLength = grid.dataRowList.length;
            const indexToCompare = 32;

            let firstRow = grid.getRowByIndex(0);
            let secondRow = grid.getRowByIndex(1);
            let thirdRow = grid.getRowByIndex(2);

            expect(indexToCompare > virtRowsLength).toBe(true);
            // Check if the comparable row is within the virt container
            expect(grid.gridAPI.get_row_by_index(virtRowsLength - 1) instanceof IgxGridRowComponent).toBe(true);

            // Check if the comparable row is outside the virt container
            expect(grid.gridAPI.get_row_by_index(virtRowsLength + 1)).toEqual(undefined);

            // Get row with the new getRowByIndex method
            expect(grid.getRowByIndex(32) instanceof IgxGridRow).toBe(true);

            // GroupBy column and get the collapsed grouped row
            expect(firstRow instanceof IgxGridRow).toBe(true);

            // index
            expect(firstRow.index).toBe(0);
            expect(firstRow.viewIndex).toBe(0);
            expect(firstRow.parent).toBeUndefined();

            fix.detectChanges();
            grid.groupBy({ fieldName: 'col1', dir: SortingDirection.Asc });
            fix.detectChanges();

            firstRow = grid.getRowByIndex(0);
            secondRow = grid.getRowByIndex(1);
            thirdRow = grid.getRowByIndex(2);

            // First row is IgxGroupByRow second row is igxGridRow
            expect(firstRow instanceof IgxGroupByRow).toBe(true);
            expect(secondRow instanceof IgxGridRow).toBe(true);
            expect(secondRow.index).toBe(1);
            expect(secondRow.viewIndex).toBe(1);

            // expand/collapse first group row
            firstRow.expanded = true;
            fix.detectChanges();

            firstRow = grid.getRowByIndex(0);
            secondRow = grid.getRowByIndex(1);
            thirdRow = grid.getRowByIndex(2);

            expect(firstRow.expanded).toBe(true);
            firstRow = grid.getRowByIndex(0);
            secondRow = grid.getRowByIndex(1);
            thirdRow = grid.getRowByIndex(2);

            // index
            expect(secondRow.index).toBe(1);
            expect(secondRow.viewIndex).toBe(1);

            // select group row
            expect(firstRow.selected).toBe(false);
            expect(secondRow.selected).toBe(false);
            firstRow.children.forEach(row => {
                expect(row.selected).toBe(false);
            });
            firstRow.selected = !firstRow.selected;

            expect(firstRow.selected).toBe(true);
            expect(secondRow.selected).toBe(true);
            firstRow.children.forEach(row => {
                expect(row.selected).toBe(true);
            });

            firstRow.selected = !firstRow.selected;

            expect(firstRow.selected).toBe(false);
            expect(secondRow.selected).toBe(false);
            firstRow.children.forEach(row => {
                expect(row.selected).toBe(false);
            });

            (firstRow as IgxGroupByRow).toggle();
            fix.detectChanges();
            expect(firstRow.expanded).toBe(false);

            firstRow = grid.getRowByIndex(0);
            secondRow = grid.getRowByIndex(1);
            thirdRow = grid.getRowByIndex(2);

            // First row is still IgxGroupByRow and now the second row is as well IgxGroupByRow
            expect(firstRow instanceof IgxGroupByRow).toBe(true);
            expect(firstRow.key).toBeUndefined();
            expect(secondRow instanceof IgxGroupByRow).toBe(true);

            // Check hasChildren and other API members for igxGrid
            expect(thirdRow.hasChildren).toBe(false);
            expect(thirdRow.children).toBeUndefined();
            expect(thirdRow.parent instanceof IgxGroupByRow).toBe(true);
            expect(thirdRow.parent.parent).toBeUndefined();
            expect(thirdRow.index).toEqual(2);
            expect(secondRow.isSummaryRow).toBeUndefined();

            // GroupByRow check
            expect(thirdRow.isGroupByRow).toBeUndefined();
            expect(secondRow.isGroupByRow).toBe(true);
            expect(thirdRow.groupRow).toBeUndefined();
            expect(secondRow.groupRow).toBeTruthy();


            // key and rowData check - first with group row (index 1) and then with IgxGridRow (index 2)
            expect(secondRow.key).toBeUndefined();
            expect(secondRow.data).toBeUndefined();
            expect(secondRow.pinned).toBeUndefined();
            expect(secondRow.selected).toBe(false);
            expect(thirdRow.key).toBeTruthy();
            expect(thirdRow.data).toBeTruthy();
            expect(thirdRow.pinned).toBe(false);
            expect(thirdRow.selected).toBe(false);

            // Toggle selection
            thirdRow.selected = true;
            expect(thirdRow.selected).toBe(true);

            fix.componentInstance.paging = true;
            fix.detectChanges();
            grid.perPage = 4;
            grid.columnList.forEach(c => c.hasSummary = true);
            fix.detectChanges();

            firstRow = grid.getRowByIndex(0);
            const fourthRow = grid.getRowByIndex(3);

            expect(firstRow instanceof IgxGroupByRow).toBe(true);
            expect(firstRow.index).toEqual(0);
            expect(firstRow.viewIndex).toEqual(0);
            expect(fourthRow instanceof IgxSummaryRow).toBe(true);
            expect(fourthRow.index).toBe(3);
            expect(fourthRow.viewIndex).toBe(3);

            grid.page = 1;
            grid.cdr.detectChanges();
            fix.detectChanges();

            firstRow = grid.getRowByIndex(0);
            secondRow = grid.getRowByIndex(1);
            thirdRow = grid.getRowByIndex(2);

            expect(firstRow instanceof IgxGridRow).toBe(true);
            expect(firstRow.index).toEqual(0);
            expect(firstRow.viewIndex).toEqual(5);
            expect(secondRow instanceof IgxSummaryRow).toBe(true);
            expect(secondRow.index).toBe(1);
            expect(secondRow.viewIndex).toBe(6);
            expect(thirdRow instanceof IgxGroupByRow).toBe(true);
            expect(thirdRow.index).toBe(2);
            expect(thirdRow.viewIndex).toBe(7);
        });

        it('Verify that getRowByIndex returns correct data when paging is enabled', async () => {
            const fix = TestBed.createComponent(IgxGridWrappedInContComponent);
            const grid = fix.componentInstance.grid;
            fix.componentInstance.data = fix.componentInstance.fullData;
            fix.detectChanges();
            await nextFrame();
            fix.componentInstance.paging = true;
            fix.detectChanges();
            await nextFrame();
            grid.notifyChanges(true);
            fix.detectChanges();

            // Compare the result returned by both get_row_by_index and getRowByIndex
            expect(grid.gridAPI.get_row_by_index(fix.componentInstance.pageSize + 1)).toBeUndefined();
            expect(grid.getRowByIndex(fix.componentInstance.pageSize - 1) instanceof IgxGridRow).toBe(true);
            expect(grid.getRowByIndex(fix.componentInstance.pageSize) instanceof IgxGridRow).toBe(false);

            // Change page and check getRowByIndex
            grid.page = 1;
            fix.detectChanges();
            await wait();

            let firstRow = grid.getRowByIndex(0);
            // Return the first row after page change
            expect(firstRow instanceof IgxGridRow).toBe(true);
            expect(firstRow.index).toBe(0);
            expect(firstRow.viewIndex).toBe(5);

            // Change page and check getRowByIndex
            grid.page = 2;
            fix.detectChanges();
            await wait();

            firstRow = grid.getRowByIndex(0);
            const secondRow = grid.getRowByIndex(1);
            // Return the first row after page change
            expect(firstRow instanceof IgxGridRow).toBe(true);
            expect(firstRow.index).toBe(0);
            expect(firstRow.viewIndex).toBe(10);
            expect(secondRow.index).toBe(1);
            expect(secondRow.viewIndex).toBe(11);
        });
    });

    describe('IgxGrid - API edge cases', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridTestComponent,
                    IgxGridDefaultRenderingComponent
                ]
            }).compileComponents();
        });

        it('should render custom emptyGridMessage and emptyFilteredGridMessage', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.data = [];
            fix.detectChanges();
            const grid = fix.componentInstance.grid;

            grid.emptyGridMessage = 'Custom empty message';
            fix.detectChanges();
            let message = fix.debugElement.query(By.css('.igx-grid__tbody-message'));
            expect(grid.emptyGridMessage).toBe('Custom empty message');
            expect(message.nativeElement.textContent.trim()).toBe('Custom empty message');

            fix.componentInstance.data = [{ index: 1, value: 1 }, { index: 2, value: 2 }];
            fix.detectChanges();
            grid.emptyFilteredGridMessage = 'Custom filtered message';
            grid.filter('index', 100, IgxNumberFilteringOperand.instance().condition('equals'));
            fix.detectChanges();

            message = fix.debugElement.query(By.css('.igx-grid__tbody-message'));
            expect(grid.emptyFilteredGridMessage).toBe('Custom filtered message');
            expect(message.nativeElement.textContent.trim()).toBe('Custom filtered message');
        });

        it('should parse string values passed to rowHeight', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;

            grid.rowHeight = '60px';
            fix.detectChanges();

            expect(grid.rowHeight).toBe(60);
        });

        it('should ignore unsupported filterMode values', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;

            grid.filterMode = 'excelStyleFilter' as any;
            expect(grid.filterMode).toBe('excelStyleFilter');

            grid.filterMode = 'unsupported' as any;
            expect(grid.filterMode).toBe('excelStyleFilter');
        });

        it('should clear the row selection when selectedRows is set to null', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.data = [{ index: 1, value: 1 }, { index: 2, value: 2 }];
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.primaryKey = 'index';
            grid.rowSelection = GridSelectionMode.multiple;
            fix.detectChanges();

            grid.selectedRows = [1, 2];
            fix.detectChanges();
            expect(grid.selectedRows).toEqual([1, 2]);

            grid.selectedRows = null;
            fix.detectChanges();
            expect(grid.selectedRows).toEqual([]);
        });

        it('should deselect only the filtered rows with deselectAllRows by default', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.data = [{ index: 1, value: 1 }, { index: 2, value: 2 }, { index: 3, value: 3 }];
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.primaryKey = 'index';
            grid.rowSelection = GridSelectionMode.multiple;
            fix.detectChanges();

            grid.selectAllRows();
            fix.detectChanges();
            expect(grid.selectedRows).toEqual([1, 2, 3]);

            grid.filter('value', 2, IgxNumberFilteringOperand.instance().condition('greaterThanOrEqualTo'));
            fix.detectChanges();

            grid.deselectAllRows();
            fix.detectChanges();
            expect(grid.selectedRows).toEqual([1]);

            grid.deselectAllRows(false);
            fix.detectChanges();
            expect(grid.selectedRows).toEqual([]);
        });

        it('should toggle column visibility through toggleColumnVisibility and ignore unknown columns', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            const column = grid.getColumnByName('value');

            grid.toggleColumnVisibility({ column, newValue: true });
            fix.detectChanges();
            expect(column.hidden).toBe(true);
            expect(grid.visibleColumns.length).toBe(1);

            grid.toggleColumnVisibility({ column, newValue: false });
            fix.detectChanges();
            expect(column.hidden).toBe(false);

            expect(() => grid.toggleColumnVisibility({ column: null, newValue: true })).not.toThrow();
            expect(() => grid.toggleColumnVisibility({ column: {} as any, newValue: true })).not.toThrow();
            fix.detectChanges();
            expect(grid.visibleColumns.length).toBe(2);
        });

        it('should return undefined from getRowByIndex/getCellByColumn/getCellByKey for invalid arguments', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.data = [{ index: 1, value: 1 }, { index: 2, value: 2 }];
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.primaryKey = 'index';
            fix.detectChanges();

            expect(grid.getRowByIndex(-1)).toBeUndefined();
            expect(grid.getCellByColumn(0, 'missing')).toBeUndefined();
            expect(grid.getCellByColumn(10, 'value')).toBeUndefined();
            expect(grid.getCellByKey(100, 'value')).toBeUndefined();
            expect(grid.getCellByKey(1, 'missing')).toBeUndefined();
            expect(grid.getCellByKey(2, 'value').value).toBe(2);
        });

        it('should return the next cell position without a callback and when no column satisfies the callback', () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(5, 3);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;

            expect(grid.getNextCell(0, 0)).toEqual({ rowIndex: 0, visibleColumnIndex: 1 });
            expect(grid.getNextCell(0, 2)).toEqual({ rowIndex: 1, visibleColumnIndex: 0 });
            expect(grid.getNextCell(0, 0, () => false)).toEqual({ rowIndex: 0, visibleColumnIndex: 0 });
        });

        it('should not invoke the navigateTo callback for positions outside of the grid', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(5, 3);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            const cb = vi.fn();

            grid.navigateTo(-1, 0, cb);
            grid.navigateTo(10, 0, cb);
            grid.navigateTo(0, 10, cb);
            await nextFrame();
            fix.detectChanges();

            expect(cb).not.toHaveBeenCalled();
        });

        it('should scroll vertically and invoke the navigateTo callback with the target cell', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(100, 3);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.height = '300px';
            fix.detectChanges();
            await nextFrame();

            let args;
            grid.navigateTo(80, 1, (a) => args = a);
            await nextFrame();
            fix.detectChanges();

            expect(args).toBeDefined();
            expect(args.targetType).toBe('dataCell');
            expect(args.target.row.index).toBe(80);
            expect(args.target.column.field).toBe('col1');
        });

        it('should clear the search highlights when findNext is called with an empty string', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(5, 3);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;

            expect((await grid.findNextAsync('2')).matchCount).toBeGreaterThan(0);
            fix.detectChanges();
            expect(grid.lastSearchInfo.searchText).toBe('2');

            expect((await grid.findNextAsync('')).matchCount).toBe(0);
            fix.detectChanges();
            expect(grid.lastSearchInfo.searchText).toBe('');
            expect(grid.lastSearchInfo.matchCount).toBe(0);
        });

        it('should forward native body and header scroll offsets to the virtual scroll containers', () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(50, 10);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.height = '300px';
            grid.width = '400px';
            fix.detectChanges();

            const addScrollSpy = vi.spyOn(grid.verticalScrollContainer, 'addScroll').mockReturnValue(false);
            const bodyTarget = { scrollTop: 20, scrollLeft: 30 };
            fix.debugElement.query(By.css(TBODY_CLASS)).triggerEventHandler('scroll', { target: bodyTarget });
            expect(addScrollSpy).toHaveBeenCalledWith(20);
            expect(grid.headerContainer.getScroll().scrollLeft).toBe(30);
            expect(bodyTarget).toEqual({ scrollTop: 0, scrollLeft: 0 });

            const headerTarget = { scrollLeft: 15 };
            fix.debugElement.query(By.css(THEAD_CLASS)).triggerEventHandler('scroll', { target: headerTarget });
            expect(headerTarget.scrollLeft).toBe(0);
            expect(grid.headerContainer.getScroll().scrollLeft).toBe(15);
        });

        it('should scroll the grid with dragScroll', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(50, 10);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.height = '300px';
            grid.width = '400px';
            fix.detectChanges();
            await nextFrame();

            grid.dragScroll({ left: 2, top: 3 });
            await nextFrame();
            fix.detectChanges();

            expect(grid.headerContainer.getScroll().scrollLeft).toBe(20);
            expect(grid.verticalScrollContainer.getScroll().scrollTop).toBe(30);
        });

        it('should hide overlays attached to elements in the grid body when the grid is scrolled vertically', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(100, 3);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            grid.height = '300px';
            fix.detectChanges();
            await nextFrame();

            const overlay = TestBed.inject(IgxOverlayService);
            const content = document.createElement('div');
            const target = grid.gridAPI.get_cell_by_index(0, 'col0').nativeElement;
            const overlayId = overlay.attach(new ElementRef(content), { target, modal: false, closeOnOutsideClick: false });
            overlay.show(overlayId);
            await nextFrame();
            expect(overlay.getOverlayById(overlayId).visible).toBe(true);

            grid.verticalScrollContainer.getScroll().scrollTop = 200;
            await nextFrame();
            fix.detectChanges();

            expect(overlay.getOverlayById(overlayId).visible).toBe(false);
            expect(document.activeElement).toBe(grid.nativeElement);
            overlay.detach(overlayId);
        });

        it('should detach the overlays attached to elements in the grid body when the grid is destroyed', async () => {
            const fix = TestBed.createComponent(IgxGridDefaultRenderingComponent);
            fix.componentInstance.initColumnsRows(10, 3);
            fix.detectChanges();
            const grid = fix.componentInstance.grid;
            await nextFrame();

            const overlay = TestBed.inject(IgxOverlayService);
            const target = grid.gridAPI.get_cell_by_index(0, 'col0').nativeElement;
            const overlayId = overlay.attach(new ElementRef(document.createElement('div')), { target, modal: false, closeOnOutsideClick: false });
            overlay.show(overlayId);
            await nextFrame();
            expect(overlay.getOverlayById(overlayId)).toBeDefined();

            fix.destroy();

            expect(overlay.getOverlayById(overlayId)).toBeUndefined();
        });
    });

    describe('IgxGrid - Integration with other Igx Controls', () => {
        let fix;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridInsideIgxTabsComponent
                ]
            }).compileComponents();
        });

        beforeEach(async () => {
            fix = TestBed.createComponent(IgxGridInsideIgxTabsComponent);
            fix.detectChanges();
            useFakeClock();
        });

        it('IgxTabs: should initialize a grid with correct width/height', async () => {
            const grid = fix.componentInstance.grid3;
            const tab = fix.componentInstance.tabs;
            expect(grid.calcHeight).toBe(510);
            tab.items.toArray()[2].selected = true;
            await nextFrame();
            fix.detectChanges();
            await resizeObserved(fix);
            fix.detectChanges();
            const gridHeader = fix.debugElement.query(By.css(THEAD_CLASS));
            const headers = fix.debugElement.queryAll(By.css(COLUMN_HEADER_CLASS));
            const gridBody = fix.debugElement.query(By.css(TBODY_CLASS));
            expect(parseInt(window.getComputedStyle(gridHeader.nativeElement).width, 10)).toBe(600);
            expect(headers.length).toBe(4);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).width, 10)).toBe(600);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(510);
        });

        it('IgxTabs: should initialize a grid with correct width/height when there is no column width set', async () => {

            const grid = fix.componentInstance.grid2;
            const tab = fix.componentInstance.tabs;

            expect(grid.calcHeight).toBe(300);
            tab.items.toArray()[1].selected = true;
            await nextFrame();
            fix.detectChanges();
            await resizeObserved(fix);
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();
            const headers = fix.debugElement.queryAll(By.css(COLUMN_HEADER_CLASS));
            expect(headers.length).toBe(4);
            const gridBody = fix.debugElement.query(By.css(TBODY_CLASS));
            const expectedHeight = grid.nativeElement.offsetHeight
                - grid.theadRow.nativeElement.offsetHeight
                - grid.tfoot.nativeElement.offsetHeight
                - (grid.isHorizontalScrollHidden ? 0 : grid.scrollSize);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).width, 10) + grid.scrollSize).toBe(500);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(expectedHeight);
        });

        it('IgxTabs: should initialize a grid with correct height when paging and summaries are enabled', async () => {
            const grid = fix.componentInstance.grid4;
            const tab = fix.componentInstance.tabs;
            tab.items.toArray()[3].selected = true;
            await nextFrame();
            fix.detectChanges();
            await resizeObserved(fix);
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();
            const headers = fix.debugElement.queryAll(By.css(COLUMN_HEADER_CLASS));
            const gridBody = fix.debugElement.query(By.css(TBODY_CLASS));
            const paging = fix.debugElement.query(By.css('igx-page-nav'));
            const summaries = fix.debugElement.queryAll(By.css('igx-grid-summary-cell'));
            expect(headers.length).toBe(4);
            expect(summaries.length).toBe(4);
            const expectedHeight = grid.nativeElement.offsetHeight
                - grid.theadRow.nativeElement.offsetHeight
                - grid.tfoot.nativeElement.offsetHeight
                - grid.footer.nativeElement.offsetHeight
                - (grid.isHorizontalScrollHidden ? 0 : grid.scrollSize);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(expectedHeight);
            expect(parseInt(window.getComputedStyle(paging.nativeElement).height, 10)).toBe(36);
        });

        it('IgxTabs: should initialize a grid with correct height when height = 100%', async () => {

            const grid = fix.componentInstance.grid5;
            const tab = fix.componentInstance.tabs;
            expect(grid.calcHeight).toBe(204);
            tab.items.toArray()[4].selected = true;
            await nextFrame();
            fix.detectChanges();
            await resizeObserved(fix);
            grid.cdr.detectChanges();
            const headers = fix.debugElement.queryAll(By.css(COLUMN_HEADER_CLASS));
            const gridBody = fix.debugElement.query(By.css(TBODY_CLASS));
            const paging = fix.debugElement.query(By.css('igx-page-nav'));
            expect(headers.length).toBe(4);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(204);
            expect(parseInt(window.getComputedStyle(paging.nativeElement).height, 10)).toBe(36);
        });

        it('IgxTabs: should initialize a grid with correct height height = 100% when parent has height', async () => {

            const grid = fix.componentInstance.grid6;
            const tab = fix.componentInstance.tabs;
            expect(grid.calcHeight).toBe(510);
            tab.items.toArray()[5].selected = true;
            await nextFrame();
            fix.detectChanges();
            await resizeObserved(fix);
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();
            const gridBody = fix.debugElement.query(By.css(TBODY_CLASS));
            const expectedHeight = grid.nativeElement.offsetHeight
                - grid.theadRow.nativeElement.offsetHeight
                - grid.tfoot.nativeElement.offsetHeight
                - (grid.isHorizontalScrollHidden ? 0 : grid.scrollSize);
            expect(grid.calcHeight).toBe(expectedHeight);
            expect(parseInt(window.getComputedStyle(gridBody.nativeElement).height, 10)).toBe(expectedHeight);
            expect(parseInt(window.getComputedStyle(grid.nativeElement).height, 10)).toBe(300);
        });

        it('IgxTabs: should persist scroll position after changing tabs.', async () => {
            const grid = fix.componentInstance.grid2;
            fix.detectChanges();
            const tab = fix.componentInstance.tabs;

            tab.items.toArray()[1].selected = true;
            await nextFrame();
            fix.detectChanges();
            await resizeObserved(fix);
            fix.detectChanges();

            grid.navigateTo(0, grid.columnList.length - 1);
            await frames(2);
            fix.detectChanges();
            grid.navigateTo(grid.data.length - 1);
            await frames(2);
            fix.detectChanges();

            const scrTop = grid.verticalScrollContainer.getScroll().scrollTop;
            const scrLeft = grid.dataRowList.first.virtDirRow.getScroll().scrollLeft;

            expect(scrTop).not.toBe(0);
            expect(scrLeft).not.toBe(0);

            tab.items.toArray()[0].selected = true;
            await nextFrame();
            fix.detectChanges();

            tab.items.toArray()[1].selected = true;
            await resizeObserved(fix);
            fix.detectChanges();
            await resizeObserved(fix);

            // check scrollTop/scrollLeft was persisted.
            expect(grid.verticalScrollContainer.getScroll().scrollTop).toBe(scrTop);
            expect(grid.dataRowList.first.virtDirRow.getScroll().scrollLeft).toBe(scrLeft);
        });
    });

    describe('IgxGrid - footer section', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridWithCustomFooterComponent
                ]
            }).compileComponents();
        });

        it('should be able to display custom content', () => {
            const fix = TestBed.createComponent(IgxGridWithCustomFooterComponent);
            fix.detectChanges();

            const footer = fix.debugElement.query(By.css('igx-grid-footer')).nativeElement;
            const footerContent = footer.textContent.trim();

            expect(footerContent).toEqual('Custom content');
            const grid = fix.componentInstance.grid;

            const expectedHeight = parseInt(grid.height, 10) - grid.theadRow.nativeElement.offsetHeight - grid.scrollSize - 100;
            expect(expectedHeight - grid.calcHeight).toBeLessThanOrEqual(1);
        });
    });

    describe('IgxGrid - with custom pagination template', () => {

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridWithCustomPaginationTemplateComponent
                ]
            }).compileComponents();
        });

        it('should have access to grid context', async () => {
            const fix = TestBed.createComponent(IgxGridWithCustomPaginationTemplateComponent);
            await wait();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            const totalRecords = fix.componentInstance.grid.totalRecords.toString();
            const paginationContent = fix.debugElement.query(By.css('.records')).nativeElement;
            const paginationText = paginationContent.textContent.trim();

            expect(paginationText).toEqual(totalRecords);
        });
    });

    describe('Setting null data', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxGridNoDataComponent,
                    IgxGridTestComponent
                ]
            }).compileComponents();
        });

        it('should not throw error when data is null', () => {
            const fix = TestBed.createComponent(IgxGridNoDataComponent);
            fix.componentInstance.grid.batchEditing = true;
            expect(() => fix.detectChanges()).not.toThrow();
        });

        it('should not throw error when data is set to null', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.data = null;
            expect(() => fix.detectChanges()).not.toThrow();
        });

        it('should not throw error when data is set to null and transactions are enabled', () => {
            const fix = TestBed.createComponent(IgxGridTestComponent);
            fix.componentInstance.grid.batchEditing = true;
            fix.componentInstance.data = null;
            expect(() => fix.detectChanges()).not.toThrow();
        });
    });

    describe('Resource Strings', () => {
        let fix: ComponentFixture<IgxGridTestComponent>;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [NoopAnimationsModule, IgxGridTestComponent]
            }).compileComponents();
        });

        beforeEach(() => {
            fix = TestBed.createComponent(IgxGridTestComponent);
            fix.detectChanges();
        });

        it('should return full resource strings when partial resourceStrings are set', () => {
            const grid = fix.componentInstance.grid;

            grid.resourceStrings = { igx_grid_emptyFilteredGrid_message: 'No results' };
            fix.detectChanges();

            expect(grid.resourceStrings.igx_grid_emptyFilteredGrid_message).toBe('No results');
            expect(grid.resourceStrings.igx_grid_groupByArea_message).toBe(
                'Drag a column header and drop it here to group by that column.');
        });

        it('should update non-overridden resource strings when global i18n changes', () => {
            const grid = fix.componentInstance.grid;

            grid.resourceStrings = { igx_grid_emptyFilteredGrid_message: 'Custom Empty' };
            fix.detectChanges();

            try {
                changei18n({ igx_grid_groupByArea_message: 'Hier ablegen' });
                fix.detectChanges();

                expect(grid.resourceStrings.igx_grid_emptyFilteredGrid_message).toBe('Custom Empty');
                expect(grid.resourceStrings.igx_grid_groupByArea_message).toBe('Hier ablegen');
            } finally {
                changei18n(GridResourceStringsEN);
            }
        });
    });
});

@Component({
    template: `<div style="width: 800px; height: 600px;">
        <igx-grid #grid [data]="data" [autoGenerate]="autoGenerate" [autoGenerateExclude]="autoGenerateExclude" (columnInit)="columnCreated($event)">
            @for (column of columns; track column.field) {
                <igx-column [field]="column.field" [hasSummary]="column.hasSummary"
                    [header]="column.field" [width]="column.width">
                </igx-column>
            }
        </igx-grid>
    </div>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent]
})
export class IgxGridTestComponent {
    public cdr = inject(ChangeDetectorRef);

    @ViewChild('grid', { static: true })
    public grid: IgxGridComponent;
    public data: any[] = [{ index: 1, value: 1 }];
    public columns = [
        { field: 'index', header: 'index', dataType: 'number', width: null, hasSummary: false },
        { field: 'value', header: 'value', dataType: 'number', width: null, hasSummary: false }
    ];

    public autoGenerate = false;

    public autoGenerateExclude = [];

    public columnEventCount = 0;

    public columnCreated(column: IgxColumnComponent) {
        this.columnEventCount++;
        column.filterable = true;
        column.sortable = true;
    }

    public isHorizontalScrollbarVisible() {
        const scrollbar = this.grid.headerContainer.getScroll();
        if (scrollbar) {
            return scrollbar.offsetWidth < (scrollbar.children.item(0) as HTMLElement).offsetWidth;
        }

        return false;
    }

    public getVerticalScrollHeight() {
        const scrollbar = this.grid.verticalScrollContainer.getScroll();
        if (scrollbar) {
            return parseInt(scrollbar.style.height, 10);
        }

        return 0;
    }

    public isVerticalScrollbarVisible() {
        const scrollbar = this.grid.verticalScrollContainer.getScroll();
        if (scrollbar && scrollbar.offsetHeight > 0) {
            return scrollbar.offsetHeight < (scrollbar.children.item(0) as HTMLElement).offsetHeight;
        }
        return false;
    }

    public generateData(rows) {
        const d = [];
        for (let r = 0; r < rows; r++) {
            const record = {};
            for (let c = 0; c < this.columns.length; c++) {
                record[this.columns[c].field] = c * r;
            }
            d.push(record);
        }
        this.data = d;
    }

    public clearData() {
        this.data = [];
    }
}

@Component({
    template: `<igx-grid #grid [data]="data" (columnInit)="initColumns($event)">
        @for (col of columns; track col.key) {
            <igx-column [field]="col.key" [header]="col.header || col.key" [dataType]="col.dataType" [width]="col.width">
            </igx-column>
        }
        @if (paging) {
            <igx-paginator></igx-paginator>
        }
    </igx-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, IgxPaginatorComponent]
})
export class IgxGridDefaultRenderingComponent {
    @ViewChild('grid', { read: IgxGridComponent, static: true })
    public grid: IgxGridComponent;

    public columns = [];
    public data = [];
    public paging = false;

    public changeInitColumns = false;

    public initColumnsRows(rowsNumber: number, columnsNumber: number): void {
        this.columns = [];
        this.data = [];
        let i;
        let j: number;
        for (i = 0; i < columnsNumber; i++) {
            this.columns.push({
                key: 'col' + i,
                dataType: 'number'
            });
        }
        for (i = 0; i < rowsNumber; i++) {
            const record = {};
            for (j = 0; j < columnsNumber; j++) {
                record[this.columns[j].key] = j * i;
            }
            this.data.push(record);
        }
    }

    public isHorizontalScrollbarVisible() {
        const scrollbar = this.grid.headerContainer.getScroll();
        return scrollbar.offsetWidth < (scrollbar.children.item(0) as HTMLElement).offsetWidth;
    }

    public initColumns(column) {
        if (this.changeInitColumns) {
            switch (this.grid.columnList.length) {
                case 5:
                    if (column.index === 0 || column.index === 4) {
                        column.width = '100px';
                    }
                    break;
                case 30:
                    if (column.index === 0 || column.index === 5 || column.index === 3 || column.index === 10 || column.index === 25) {
                        column.width = '200px';
                    }
                    break;
                case 150:
                    if (column.index === 0 || column.index === 5 || column.index === 3 || column.index === 10 || column.index === 50) {
                        column.width = '500px';
                    }
                    break;
            }
        }
    }
}

@Component({
    selector: 'igx-grid-zoneless-tall',
    template: `<igx-grid #grid [data]="data" height="300px" width="600px" [autoGenerate]="true"></igx-grid>`,
    imports: [IgxGridComponent]
})
class ZonelessTallGridComponent {
    @ViewChild(IgxGridComponent, { static: true }) public grid: IgxGridComponent;
    public data = Array.from({ length: 200 }, (_row, index) => ({
        ID: index,
        Name: `Record ${index}`,
        Value: index * 10
    }));
}

@Component({
    template: `
        <igx-grid #grid [data]="data" height="500px" width="900px"
            [groupingExpressions]="groupingExpressions" [hideGroupedColumns]="true">
            @for (column of columns; track column) {
                <igx-column [field]="column"></igx-column>
            }
        </igx-grid>
    `,
    imports: [IgxGridComponent, IgxColumnComponent]
})
class ZonelessFinJsGridComponent {
    @ViewChild(IgxGridComponent, { static: true }) public grid: IgxGridComponent;
    public columns = Array.from({ length: 51 }, (_column, index) => `Column${index}`);
    public groupingExpressions: ISortingExpression[] = this.columns.slice(0, 3).map(fieldName => ({
        fieldName,
        dir: SortingDirection.Asc,
        ignoreCase: true
    }));
    public data = Array.from({ length: 1000 }, (_row, rowIndex) =>
        Object.fromEntries(this.columns.map((column, columnIndex) => [column, `${rowIndex}-${columnIndex}`])));
}

const DYNAMIC_COLUMNS_ROWS = 10000;
const DYNAMIC_COLUMNS_COUNT = 30;

interface DynamicColumnDef { key: string; field: string; header: string; width: string }

const dynamicColumnWidth = (gen: number) => 100 + (gen % 2) * 40;

const dynamicField = (gen: number, i: number, newFields: boolean) => newFields ? `g${gen}f${i}` : `f${i}`;

const makeDynamicColumns = (gen: number, newFields = false): DynamicColumnDef[] => Array.from({ length: DYNAMIC_COLUMNS_COUNT }, (_, i) =>
    ({ key: `g${gen}c${i}`, field: dynamicField(gen, i, newFields), header: `G${gen} C${i}`, width: `${dynamicColumnWidth(gen)}px` }));

const makeDynamicData = (gen: number, newFields = false) => Array.from({ length: DYNAMIC_COLUMNS_ROWS }, (_, r) => {
    const row: Record<string, any> = { id: r };
    for (let c = 0; c < DYNAMIC_COLUMNS_COUNT; c++) {
        row[dynamicField(gen, c, newFields)] = `g${gen} r${r} c${c}`;
    }
    return row;
});

@Component({
    template: `
    <div style="height: 700px; width: 1200px">
        <igx-grid #grid [data]="data()" [width]="width()" [height]="'100%'" [allowFiltering]="true" [rowSelection]="'multiple'"
            [isLoading]="loading()">
            @for (col of columns(); track col.key) {
                <igx-column [field]="col.field" [header]="col.header" [sortable]="true" [width]="col.width"></igx-column>
            }
        </igx-grid>
    </div>`,
    imports: [IgxGridComponent, IgxColumnComponent],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class PercentHeightDynamicColumnsGridComponent {
    public grid = viewChild.required<IgxGridComponent>('grid');
    public data = signal(makeDynamicData(0));
    public columns = signal(makeDynamicColumns(0));
    public width = signal<string | null>('100%');
    public loading = signal(false);
}

function expectDynamicColumnsContent(grid: IgxGridComponent, gen: number) {
    const titles = Array.from(grid.nativeElement.querySelectorAll('igx-grid-header .igx-grid-th__title'))
        .map(title => title.textContent!.trim());
    const cells = Array.from(grid.dataRowList.first.nativeElement.querySelectorAll('igx-grid-cell')) as HTMLElement[];
    expect(titles[0]).toBe(`G${gen} C0`);
    expect(cells[0].textContent!.trim()).toBe(`g${gen} r0 c0`);
    expect(cells.length, 'cells follow the header window').toBe(titles.length);
    expect(cells[cells.length - 1].textContent!.trim()).toBe(`g${gen} r0 c${titles.length - 1}`);
    expect(grid.columns.length).toBe(DYNAMIC_COLUMNS_COUNT);
    expect((grid.verticalScrollContainer as any).scrollComponent.size).toBe(DYNAMIC_COLUMNS_ROWS * grid.renderedRowHeight);
    expect(grid.dataRowList.length).toBe(grid.verticalScrollContainer.state.chunkSize);
    expect(grid.tbody.nativeElement.offsetHeight).toBe(grid.calcHeight);
    return titles.length;
}

function expectDynamicColumnsGeometry(grid: IgxGridComponent, gen: number, hostWidth: number, rendered: number) {
    const el: HTMLElement = grid.nativeElement;
    const columnWidth = dynamicColumnWidth(gen);
    const hScroll = grid.headerContainer.getScroll() as HTMLElement;
    expect(grid.totalWidth).toBe(DYNAMIC_COLUMNS_COUNT * columnWidth);
    expect(el.offsetWidth).toBe(hostWidth);
    expect(grid.isHorizontalScrollHidden).toBe(false);
    expect(parseFloat((hScroll.firstElementChild as HTMLElement).style.width)).toBe(DYNAMIC_COLUMNS_COUNT * columnWidth);
    expect(hScroll.clientWidth).toBe(grid.unpinnedWidth);
    expect(rendered).toBeLessThanOrEqual(Math.ceil(grid.unpinnedWidth / columnWidth) + 2);
}

@Component({
    template: `
    <div [hidden]="gridContainerHidden">
    <igx-grid #grid>
      <igx-column
        field="field1"
        header="Field 1 Header"
        width="auto"
      ></igx-column>
      <igx-column
        field="field2"
        header="Field 2 Header"
        width="auto"
      ></igx-column>
      <igx-column
        field="field3"
        header="Field 3 Header"
        width="auto"
      ></igx-column>
    </igx-grid>
    </div>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent]
})
export class IgxGridColumnHeaderAutoSizeComponent {
    @ViewChild('grid', { read: IgxGridComponent, static: true })
    public grid: IgxGridComponent;

    public gridContainerHidden = true;
}

@Component({
    template: `
    <igx-grid #grid>
    <igx-column-group>
      <igx-column
        field="field1"
        header="Field 1 Header"
        width="auto"
      ></igx-column>
      <igx-column
        field="field2"
        header="Field 2 Header"
        width="auto"
      ></igx-column>
      <igx-column
        field="field3"
        header="Field 3 Header"
        width="auto"
      ></igx-column>
      </igx-column-group>
    </igx-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, IgxColumnGroupComponent]
})
export class IgxGridColumnHeaderInGroupAutoSizeComponent {
    @ViewChild('grid', { read: IgxGridComponent, static: true })
    public grid: IgxGridComponent;
}

@Component({
    template: `<igx-grid #grid [data]="data" [width]="'500px'" (columnInit)="initColumns($event)">
        @for (col of columns; track col.key) {
            <igx-column [field]="col.key" [header]="col.key" [dataType]="col.dataType">
            </igx-column>
        }
    </igx-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent]
})
export class IgxGridColumnPercentageWidthComponent extends IgxGridDefaultRenderingComponent {
    public override initColumns(column) {
        if (column.index === 0) {
            column.width = '40%';
        }
    }
}

@Component({
    template: `<igx-grid #grid [hidden]="hidden" [data]="data" [autoGenerate]="false">
        @for (col of columns; track col.key) {
            <igx-column [width]="'10%'" [field]="col.key" [header]="col.key" [dataType]="col.dataType">
            </igx-column>
        }
    </igx-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent]
})
export class IgxGridColumnHiddenPercentageWidthComponent extends IgxGridDefaultRenderingComponent {
    public hidden = true;
}

@Component({
    template: `<div>
        <igx-grid #grid [data]="data" height='300px' [style.--ig-size]="1" [autoGenerate]="true"
            >
            <igx-grid-footer>
                <div style='height:100px;'>
                Custom content
                </div>
            </igx-grid-footer>
        </igx-grid>
        </div>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxGridFooterComponent]
})
export class IgxGridWithCustomFooterComponent extends IgxGridTestComponent {
    @ViewChild(IgxGridComponent, { static: true })
    public override grid: IgxGridComponent;
    public override data = SampleTestData.foodProductData();
}
@Component({
    template: `<div [style.display]="display" [style.width.px]="outerWidth" [style.height.px]="outerHeight">
            <igx-grid #grid [data]="data" [autoGenerate]="true">
                @if (paging) {
                    <igx-paginator [perPage]="pageSize"></igx-paginator>
                }
            </igx-grid>
        </div>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxPaginatorComponent]
})
export class IgxGridWrappedInContComponent extends IgxGridTestComponent {
    public override data = [];

    public fullData = [
        { ID: 'ALFKI', CompanyName: 'Alfreds Futterkiste' },
        { ID: 'ANATR', CompanyName: 'Ana Trujillo Emparedados y helados' },
        { ID: 'ANTON', CompanyName: 'Antonio Moreno Taquería' },
        { ID: 'AROUT', CompanyName: 'Around the Horn' },
        { ID: 'BERGS', CompanyName: 'Berglunds snabbköp' },
        { ID: 'BLAUS', CompanyName: 'Blauer See Delikatessen' },
        { ID: 'BLONP', CompanyName: 'Blondesddsl père et fils' },
        { ID: 'BOLID', CompanyName: 'Bólido Comidas preparadas' },
        { ID: 'BONAP', CompanyName: 'Bon app\'' },
        { ID: 'BOTTM', CompanyName: 'Bottom-Dollar Markets' },
        { ID: 'BSBEV', CompanyName: 'B\'s Beverages' },
        { ID: 'CACTU', CompanyName: 'Cactus Comidas para llevar' },
        { ID: 'CENTC', CompanyName: 'Centro comercial Moctezuma' },
        { ID: 'CHOPS', CompanyName: 'Chop-suey Chinese' },
        { ID: 'COMMI', CompanyName: 'Comércio Mineiro' },
        { ID: 'CONSH', CompanyName: 'Consolidated Holdings' },
        { ID: 'DRACD', CompanyName: 'Drachenblut Delikatessen' },
        { ID: 'DUMON', CompanyName: 'Du monde entier' },
        { ID: 'EASTC', CompanyName: 'Eastern Connection' },
        { ID: 'ERNSH', CompanyName: 'Ernst Handel' },
        { ID: 'FAMIA', CompanyName: 'Familia Arquibaldo' },
        { ID: 'FISSA', CompanyName: 'FISSA Fabrica Inter' },
        { ID: 'FOLIG', CompanyName: 'Folies gourmandes' },
        { ID: 'FOLKO', CompanyName: 'Folk och fä HB' },
        { ID: 'FRANK', CompanyName: 'Frankenversand' },
        { ID: 'FRANR', CompanyName: 'France restauration' },
        { ID: 'FRANS', CompanyName: 'Franchi S.p.A.' }
    ];

    public get semiData(): any[] {
        return this.fullData.slice(0, 5);
    }

    public height = null;
    public paging = false;
    public pageSize = 5;
    public outerWidth = 800;
    public outerHeight: number;
    public display: string = "";
}

@Component({
    template: `<div style="height:300px">
            <igx-grid #grid [data]="data" [autoGenerate]="true">
                @if (paging) {
                    <igx-paginator [perPage]="pageSize"></igx-paginator>
                }
            </igx-grid>
        </div>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxPaginatorComponent]
})
export class IgxGridFixedContainerHeightComponent extends IgxGridWrappedInContComponent {
    public override paging = false;
    public override pageSize = 5;
}

@Component({
    template: `
        <igx-grid [data]="data" (columnInit)="columnCreated($event)">
            <igx-column field="ID"></igx-column>
            <igx-column field="Name"></igx-column>
        </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent]
})
export class IgxGridMarkupDeclarationComponent extends IgxGridTestComponent {
    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public instance: IgxGridComponent;
    public override data = [
        { ID: 1, Name: 'Johnny' },
        { ID: 2, Name: 'Sally' },
        { ID: 3, Name: 'Tim' }
    ];
}

@Component({
    template: `<div>
        <igx-grid [data]="data" (columnInit)="columnCreated($event)">
            <igx-column field="ID"></igx-column>
            <igx-column field="Name"></igx-column>
        </igx-grid>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent]
})
export class IgxGridEmptyMessage100PercentComponent extends IgxGridTestComponent {
    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public override grid: IgxGridComponent;
    public override data = [];
}

@Injectable()
export class LocalService {
    public records: Observable<any[]>;
    private _records: BehaviorSubject<any[]>;
    private dataStore: any[];

    constructor() {
        this.dataStore = [];
        this._records = new BehaviorSubject([]);
        this.records = this._records.asObservable();
    }

    public nullData() {
        this._records.next(null);
    }

    public getData(data?: IForOfState, cb?: (any) => void): any {
        const size = data.chunkSize === 0 ? 10 : data.chunkSize;
        this.dataStore = this.generateData(data.startIndex, data.startIndex + size);
        this._records.next(this.dataStore);
        const count = 1000;
        if (cb) {
            cb(count);
        }
    }

    public generateData(start, end) {
        const dummyData = [];
        for (let i = start; i < end; i++) {
            dummyData.push({ Col1: 10 * i });
        }
        return dummyData;
    }
}

@Component({
    template: `
        <igx-grid [data]="data | async" (dataPreLoad)="dataLoading($event)" [height]="'600px'">
            <igx-column [sortable]="true" [filterable]="true" [field]="'Col1'" [header]="'Col1'">
            </igx-column>
        </igx-grid>
    `,
    providers: [LocalService],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, AsyncPipe]
})
export class IgxGridRemoteVirtualizationComponent implements OnInit, AfterViewInit {
    private localService = inject(LocalService);
    public cdr = inject(ChangeDetectorRef);

    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public instance: IgxGridComponent;
    public data;
    public ngOnInit(): void {
        this.data = this.localService.records;
    }

    public nullData() {
        this.localService.nullData();
    }

    public ngAfterViewInit() {
        this.localService.getData(this.instance.virtualizationState, (count) => {
            this.instance.totalItemCount = count;
            this.cdr.detectChanges();
        });
    }

    public dataLoading(evt) {
        this.localService.getData(evt, () => {
            this.cdr.detectChanges();
        });
    }
}

@Component({
    template: `
        <igx-grid [data]="data | async" (dataPreLoad)="dataLoading($event)" [isLoading]="true" [autoGenerate]="true" [height]="'600px'">
            <span *igxGridEmpty>No Data 😢</span>
            @if (customLoading) {
                <ng-template igxGridLoading>Loading 🔃</ng-template>
            }
        </igx-grid>

        <ng-template #customTemplate>
            <span>Loading...</span>
        </ng-template>
    `,
    providers: [LocalService],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxGridEmptyTemplateDirective, IgxGridLoadingTemplateDirective, AsyncPipe]
})
export class IgxGridRemoteOnDemandComponent {
    private localService = inject(LocalService);
    public cdr = inject(ChangeDetectorRef);

    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public instance: IgxGridComponent;
    @ViewChild('customTemplate', { read: TemplateRef, static: true })
    public customTemplate: TemplateRef<any>;
    public data;
    public customLoading = false;

    public bind() {
        this.data = this.localService.records;
        this.localService.getData(this.instance.virtualizationState, (count) => {
            this.instance.totalItemCount = count;
            this.cdr.detectChanges();
        });
    }

    public dataLoading(evt) {
        this.localService.getData(evt, () => {
            this.cdr.detectChanges();
        });
    }
}

@Component({
    template: GridTemplateStrings.declareGrid('', '', `<igx-column field="ProductID" header="Product ID">
        </igx-column>
        <igx-column field="ProductName">
        </igx-column>
        <igx-column field="InStock" [dataType]="'boolean'">
        </igx-column>
        <igx-column field="UnitsInStock" [dataType]="'number'" [hasSummary]="true">
        </igx-column>
        <igx-column field="OrderDate" width="200px" [dataType]="'date'" [hasSummary]="true">
        </igx-column><igx-column field="UnitsInStock" [formatter]="formatNum" [dataType]="'number'" [hasSummary]="true">
        </igx-column>`),
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent]
})
export class IgxGridFormattingComponent extends BasicGridComponent {
    @ViewChild(IgxGridComponent, { static: true })
    public override grid: IgxGridComponent;
    public override data = SampleTestData.foodProductData();
    public width = '600px';
    public height = '400px';
    public value: any;
    public formatNum(value) {
        return value.toExponential().toString();
    }
}

@Component({
    template: `
    <div style="width: 600px; height: 400px;">
    <igx-tabs #tabs>
        <igx-tab-item>
            <igx-tab-header>
                <span igxTabHeaderLabel>Tab 1</span>
            </igx-tab-header>
            <igx-tab-content>This is Tab 1 content.</igx-tab-content>
        </igx-tab-item>
        <igx-tab-item>
            <igx-tab-header>
                <span igxTabHeaderLabel>Tab 2</span>
            </igx-tab-header>
            <igx-tab-content>
                <igx-grid #grid2 [data]="data" [primaryKey]="'id'" [width]="'500px'" [height]="'300px'">
                    @for (column of columns; track column.field) {
                        <igx-column
                            [field]="column.field"
                            [header]="column.field"
                        >
                        </igx-column>
                    }
                </igx-grid>
            </igx-tab-content>
        </igx-tab-item>
        <igx-tab-item>
            <igx-tab-header>
                <span igxTabHeaderLabel>Tab 3</span>
            </igx-tab-header>
            <igx-tab-content>
                <igx-grid #grid3 [data]="data" [primaryKey]="'id'">
                    @for (column of columns; track column.field) {
                        <igx-column
                            [field]="column.field"
                            [header]="column.field"
                            [width]="column.width + 'px'"
                        >
                        </igx-column>
                    }
                </igx-grid>
            </igx-tab-content>
        </igx-tab-item>
        <igx-tab-item>
            <igx-tab-header>
                <span igxTabHeaderLabel>Tab 4</span>
            </igx-tab-header>
            <igx-tab-content>
                <igx-grid #grid4 [data]="data" [primaryKey]="'id'" [width]="'500px'" [height]="'300px'">
                    @for (column of columns; track column.field) {
                        <igx-column
                            [field]="column.field"
                            [header]="column.field"
                            [hasSummary]="true"
                        >
                        </igx-column>
                    }
                    <igx-paginator [perPage]="3"></igx-paginator>
                </igx-grid>
            </igx-tab-content>
        </igx-tab-item>
        <igx-tab-item>
            <igx-tab-header>
                <span igxTabHeaderLabel>Tab 5</span>
            </igx-tab-header>
            <igx-tab-content>
                <igx-grid #grid5 [data]="data" [primaryKey]="'id'" [width]="'500px'" [height]="'100%'">
                    @for (column of columns; track column.field) {
                        <igx-column
                            [field]="column.field"
                            [header]="column.field"
                        >
                        </igx-column>
                    }
                    <igx-paginator [perPage]="4"></igx-paginator>
                </igx-grid>
            </igx-tab-content>
        </igx-tab-item>
        <igx-tab-item>
            <igx-tab-header>
                <span igxTabHeaderLabel>Tab 6</span>
            </igx-tab-header>
            <igx-tab-content>
                <div style='height:300px;'>
                    <igx-grid #grid6 [data]="data" [primaryKey]="'id'" [width]="'500px'" [height]="'100%'">
                        @for (column of columns; track column.field) {
                            <igx-column
                                [field]="column.field"
                                [header]="column.field"
                            >
                            </igx-column>
                        }
                    </igx-grid>
                </div>
            </igx-tab-content>
        </igx-tab-item>
    </igx-tabs>
  </div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, IgxTabsComponent, IgxTabHeaderComponent, IgxTabContentComponent, IgxTabItemComponent, IgxPaginatorComponent]
})
export class IgxGridInsideIgxTabsComponent {
    @ViewChild('grid2', { read: IgxGridComponent, static: true })
    public grid2: IgxGridComponent;
    @ViewChild('grid3', { read: IgxGridComponent, static: true })
    public grid3: IgxGridComponent;
    @ViewChild('grid4', { read: IgxGridComponent, static: true })
    public grid4: IgxGridComponent;
    @ViewChild('grid5', { read: IgxGridComponent, static: true })
    public grid5: IgxGridComponent;
    @ViewChild('grid6', { read: IgxGridComponent, static: true })
    public grid6: IgxGridComponent;
    @ViewChild(IgxTabsComponent, { read: IgxTabsComponent, static: true })
    public tabs: IgxTabsComponent;

    public columns = [
        { field: 'id', width: 100 },
        { field: '1', width: 100 },
        { field: '2', width: 100 },
        { field: '3', width: 100 }
    ];

    public data = [];

    constructor() {
        const data = [];
        for (let j = 1; j <= 10; j++) {
            const item = {};
            item['id'] = j;
            for (let k = 2, len = this.columns.length; k <= len; k++) {
                const field = this.columns[k - 1].field;
                item[field] = `item${j}-${k}`;
            }
            data.push(item);
        }
        this.data = data;
    }
}

@Component({
    template: `
        <igx-grid #grid [data]="data" [autoGenerate]="true">
            <igx-paginator>
                <igx-paginator-content>
                    @if (grid.rendered$ | async) {
                        <h2 class='records'>{{grid.totalRecords}}</h2>
                    }
                </igx-paginator-content>
            </igx-paginator>
        </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxPaginatorComponent, IgxPaginatorContentDirective, AsyncPipe]
})
export class IgxGridWithCustomPaginationTemplateComponent {
    @ViewChild('grid', { read: IgxGridComponent, static: true })
    public grid: IgxGridComponent;
    public data = SampleTestData.foodProductData();
}

@Component({
    template: `
        <igx-grid>
            <igx-column field="ID"></igx-column>
            <igx-column field="Name" [hasSummary]="true"></igx-column>
            <igx-paginator></igx-paginator>
        </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, IgxPaginatorComponent]
})
export class IgxGridNoDataComponent {
    @ViewChild(IgxGridComponent, { static: true })
    public grid: IgxGridComponent;
}

@Component({
    selector: 'igx-grid-scroll-throttle',
    template: `<igx-grid #grid [data]="data" height="300px" width="600px" [autoGenerate]="true"></igx-grid>`,
    imports: [IgxGridComponent]
})
class IgxGridScrollThrottleComponent {
    @ViewChild(IgxGridComponent, { static: true }) public grid: IgxGridComponent;
    // 30 columns in a 600px-wide grid guarantee horizontal overflow, plus 200 rows for vertical virtualization.
    public data = Array.from({ length: 200 }, (_row, rowIndex) => {
        const record: Record<string, number | string> = { ID: rowIndex };
        for (let col = 0; col < 30; col++) {
            record[`Col${col}`] = `r${rowIndex}c${col}`;
        }
        return record;
    });
}

@Component({
    template: `
    <igx-grid #grid [data]="data" primaryKey="ID" height="500px" width="600px" [rowHeight]="50">
        <igx-column field="ID" [sortable]="true" dataType="number" width="200px"></igx-column>
        <igx-column field="Chip" width="200px">
            <ng-template igxCell let-cell="cell">
                <igx-chip [selected]="cell.row.data.ID % 2 === 0" [variant]="cell.row.data.ID % 2 === 0 ? 'success' : 'danger'">Chip</igx-chip>
            </ng-template>
        </igx-column>
        <igx-column field="Checkbox" width="200px">
            <ng-template igxCell let-cell="cell">
                <igx-checkbox [checked]="cell.row.data.ID % 2 === 0"></igx-checkbox>
            </ng-template>
        </igx-column>
        <!-- Overflows the grid width, so that it scrolls horizontally. -->
        <igx-column field="Name" width="400px"></igx-column>
    </igx-grid>`,
    imports: [IgxGridComponent, IgxColumnComponent, IgxCellTemplateDirective, IgxChipComponent, IgxCheckboxComponent]
})
class IgxGridCellTemplateTransitionsComponent {
    @ViewChild(IgxGridComponent, { static: true }) public grid: IgxGridComponent;
    public data = Array.from({ length: 200 }, (_row, rowIndex) => ({ ID: rowIndex }));
}
