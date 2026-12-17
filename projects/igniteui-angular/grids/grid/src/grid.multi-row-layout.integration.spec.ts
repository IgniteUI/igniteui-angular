import { TestBed, ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { IgxGridComponent } from './grid.component';
import { SampleTestData } from '../../../test-utils/sample-test-data.spec';
import { ViewChild, Component, DebugElement, ChangeDetectionStrategy } from '@angular/core';
import { IgxColumnLayoutComponent, IgxGridMRLNavigationService, IgxGridToolbarActionsComponent, IgxGridToolbarComponent, IgxGridToolbarHidingComponent, IgxGridToolbarPinningComponent } from 'igniteui-angular/grids/core';
import { wait, UIInteractions, frames, nextFrame } from '../../../test-utils/ui-interactions.spec';
import { GridFunctions, GRID_MRL_BLOCK } from '../../../test-utils/grid-functions.spec';
import { ControlsFunction } from '../../../test-utils/controls-functions.spec';
import { IgxColumnComponent } from 'igniteui-angular/grids/core';
import { DefaultSortingStrategy, SortingDirection } from 'igniteui-angular/core';
import { advance, useFakeClock } from '../../../test-utils/helper-utils.spec';
import { describe, it, expect, beforeEach } from 'vitest';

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


type FixtureType = ColumnLayoutGroupingTestComponent | ColumnLayoutHidingTestComponent | ColumnLayoutResizingTestComponent | ColumnLayoutMinWidthResizingTestComponent | ColumnLayoutPinningTestComponent;
interface ColGroupsType {
    group: string;
    hidden?: boolean;
    pinned?: boolean;
    columns: any[];
}

describe('IgxGrid - multi-row-layout Integration #grid - ', () => {
    let fixture: ComponentFixture<FixtureType>;
    let grid: IgxGridComponent;
    const COLUMN_HEADER_CLASS = '.igx-grid-th';

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                ColumnLayoutPinningTestComponent,
                ColumnLayoutFilteringTestComponent,
                ColumnLayoutHidingTestComponent,
                ColumnLayoutGroupingTestComponent,
                ColumnLayoutResizingTestComponent,
                ColumnLayoutMinWidthResizingTestComponent
            ],
            providers: [
                IgxGridMRLNavigationService
            ]
        }).compileComponents();
    });

    describe('Hiding ', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(ColumnLayoutHidingTestComponent);
            fixture.detectChanges();
            grid = fixture.componentInstance.grid;
        });

        it('should allow setting a whole group as hidden/shown.', () => {

            // group 1 should be hidden - all child columns should be hidden
            expect(grid.getColumnByName('group1').hidden).toBeTruthy();
            expect(grid.getColumnByName('PostalCode').hidden).toBeTruthy();
            expect(grid.getColumnByName('City').hidden).toBeTruthy();
            expect(grid.getColumnByName('Country').hidden).toBeTruthy();
            expect(grid.getColumnByName('Address').hidden).toBeTruthy();

            expect(grid.getColumnByName('group2').hidden).toBeFalsy();
            expect(grid.getColumnByName('ID').hidden).toBeFalsy();
            expect(grid.getColumnByName('CompanyName').hidden).toBeFalsy();
            expect(grid.getColumnByName('ContactName').hidden).toBeFalsy();
            expect(grid.getColumnByName('ContactTitle').hidden).toBeFalsy();

            let gridFirstRow = grid.rowList.first;

            // headers are aligned to cells
            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow);

            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups.slice(1, 2));

            // show group
            fixture.componentInstance.colGroups[0].hidden = false;
            fixture.detectChanges();
            fixture.detectChanges();

            expect(grid.getColumnByName('group1').hidden).toBeFalsy();
            expect(grid.getColumnByName('PostalCode').hidden).toBeFalsy();
            expect(grid.getColumnByName('City').hidden).toBeFalsy();
            expect(grid.getColumnByName('Country').hidden).toBeFalsy();
            expect(grid.getColumnByName('Address').hidden).toBeFalsy();

            expect(grid.getColumnByName('group2').hidden).toBeFalsy();
            expect(grid.getColumnByName('ID').hidden).toBeFalsy();
            expect(grid.getColumnByName('CompanyName').hidden).toBeFalsy();
            expect(grid.getColumnByName('ContactName').hidden).toBeFalsy();
            expect(grid.getColumnByName('ContactTitle').hidden).toBeFalsy();

            // headers are aligned to cells
            gridFirstRow = grid.rowList.first;
            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow);

            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups);

            // hide the other group
            fixture.componentInstance.colGroups[1].hidden = true;
            fixture.detectChanges();
            fixture.detectChanges();

            expect(grid.getColumnByName('PostalCode').hidden).toBeFalsy();
            expect(grid.getColumnByName('City').hidden).toBeFalsy();
            expect(grid.getColumnByName('Country').hidden).toBeFalsy();
            expect(grid.getColumnByName('Address').hidden).toBeFalsy();

            expect(grid.getColumnByName('ID').hidden).toBeTruthy();
            expect(grid.getColumnByName('CompanyName').hidden).toBeTruthy();
            expect(grid.getColumnByName('ContactName').hidden).toBeTruthy();
            expect(grid.getColumnByName('ContactTitle').hidden).toBeTruthy();

            gridFirstRow = grid.rowList.first;
            // headers are aligned to cells
            GridFunctions.verifyLayoutHeadersAreAligned(grid, grid.rowList.first);

            GridFunctions.verifyDOMMatchesLayoutSettings(grid, grid.rowList.first, fixture.componentInstance.colGroups.slice(0, 1));
        });

        it('should hide/show whole group if a single child column is hidden/shown.', () => {
            // show PostalCode
            grid.getColumnByName('PostalCode').hidden = false;
            fixture.detectChanges();

            // everything should be shown
            expect(grid.getColumnByName('group1').hidden).toBeFalsy();
            expect(grid.getColumnByName('PostalCode').hidden).toBeFalsy();
            expect(grid.getColumnByName('City').hidden).toBeFalsy();
            expect(grid.getColumnByName('Country').hidden).toBeFalsy();
            expect(grid.getColumnByName('Address').hidden).toBeFalsy();

            expect(grid.getColumnByName('group2').hidden).toBeFalsy();
            expect(grid.getColumnByName('ID').hidden).toBeFalsy();
            expect(grid.getColumnByName('CompanyName').hidden).toBeFalsy();
            expect(grid.getColumnByName('ContactName').hidden).toBeFalsy();
            expect(grid.getColumnByName('ContactTitle').hidden).toBeFalsy();

            // hide ContactTitle
            grid.getColumnByName('ContactTitle').hidden = true;
            fixture.detectChanges();

            // group2 should be hidden
            expect(grid.getColumnByName('group1').hidden).toBeFalsy();
            expect(grid.getColumnByName('PostalCode').hidden).toBeFalsy();
            expect(grid.getColumnByName('City').hidden).toBeFalsy();
            expect(grid.getColumnByName('Country').hidden).toBeFalsy();
            expect(grid.getColumnByName('Address').hidden).toBeFalsy();

            expect(grid.getColumnByName('group2').hidden).toBeTruthy();
            expect(grid.getColumnByName('ID').hidden).toBeTruthy();
            expect(grid.getColumnByName('CompanyName').hidden).toBeTruthy();
            expect(grid.getColumnByName('ContactName').hidden).toBeTruthy();
            expect(grid.getColumnByName('ContactTitle').hidden).toBeTruthy();
        });

        it('verify visible column indexes when hide/show a column', () => {

            expect(grid.getColumnByName('ID').visibleIndex).toBe(0);
            expect(grid.getColumnByName('CompanyName').visibleIndex).toBe(1);
            expect(grid.getColumnByName('ContactName').visibleIndex).toBe(2);
            expect(grid.getColumnByName('ContactTitle').visibleIndex).toBe(3);
            // show PostalCode
            grid.getColumnByName('PostalCode').hidden = false;
            fixture.detectChanges();

            expect(grid.getColumnByName('ID').visibleIndex).toBe(1);
            expect(grid.getColumnByName('CompanyName').visibleIndex).toBe(2);
            expect(grid.getColumnByName('ContactName').visibleIndex).toBe(3);
            expect(grid.getColumnByName('ContactTitle').visibleIndex).toBe(6);
            expect(grid.getColumnByName('PostalCode').visibleIndex).toBe(0);
            expect(grid.getColumnByName('City').visibleIndex).toBe(4);
            expect(grid.getColumnByName('Country').visibleIndex).toBe(5);
            expect(grid.getColumnByName('Address').visibleIndex).toBe(7);

            // hide PostalCode
            grid.getColumnByName('PostalCode').hidden = true;
            fixture.detectChanges();
            expect(grid.getColumnByName('PostalCode').visibleIndex).toBe(-1);
            expect(grid.getColumnByName('City').visibleIndex).toBe(-1);
            expect(grid.getColumnByName('Country').visibleIndex).toBe(-1);
            expect(grid.getColumnByName('Address').visibleIndex).toBe(-1);

            // show PostalCode
            grid.getColumnByName('PostalCode').hidden = false;
            fixture.detectChanges();
            expect(grid.getColumnByName('PostalCode').visibleIndex).toBe(0);
            expect(grid.getColumnByName('City').visibleIndex).toBe(4);
            expect(grid.getColumnByName('Country').visibleIndex).toBe(5);
            expect(grid.getColumnByName('Address').visibleIndex).toBe(7);
        });


        it('should work with horizontal virtualization when some groups are hidden/shown.', async () => {
            const uniqueGroups: ColGroupsType[] = [
                {
                    group: 'group1',
                    hidden: true,
                    // total colspan 3
                    columns: [
                        { field: 'Address', rowStart: 1, colStart: 1, colEnd: 4, rowEnd: 3 },
                        { field: 'County', rowStart: 3, colStart: 1 },
                        { field: 'Region', rowStart: 3, colStart: 2 },
                        { field: 'City', rowStart: 3, colStart: 3 }
                    ]
                },
                {
                    group: 'group2',
                    // total colspan 2
                    columns: [
                        { field: 'CompanyName', rowStart: 1, colStart: 1 },
                        { field: 'Address', rowStart: 1, colStart: 2 },
                        { field: 'ContactName', rowStart: 2, colStart: 1, colEnd: 3, rowEnd: 4 }
                    ]
                },
                {
                    group: 'group3',
                    // total colspan 1
                    columns: [
                        { field: 'Phone', rowStart: 1, colStart: 1 },
                        { field: 'Fax', rowStart: 2, colStart: 1, rowEnd: 4 }
                    ]
                },
                {
                    group: 'group4',
                    // total colspan 4
                    columns: [
                        { field: 'CompanyName', rowStart: 1, colStart: 1, colEnd: 3 },
                        { field: 'Phone', rowStart: 1, colStart: 3, rowEnd: 3 },
                        { field: 'Address', rowStart: 1, colStart: 4, rowEnd: 4 },
                        { field: 'Region', rowStart: 2, colStart: 1 },
                        { field: 'City', rowStart: 2, colStart: 2 },
                        { field: 'ContactName', rowStart: 3, colStart: 1, colEnd: 4 },
                    ]
                }
            ];
            fixture.componentInstance.colGroups = uniqueGroups;
            grid.columnWidth = '200px';
            fixture.componentInstance.grid.width = '600px';
            fixture.detectChanges();

            const gridFirstRow = grid.rowList.first;
            // group1 should be hidden on init, check DOM
            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow);
            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups.slice(1));

            // check virtualization state
            // 4 groups in total - 1 is hidden
            const horizontalVirtualization = grid.rowList.first.virtDirRow;
            expect(grid.hasHorizontalScroll()).toBeTruthy();
            expect(horizontalVirtualization.igxForOf.length).toBe(3);
            // check order is correct
            expect(horizontalVirtualization.igxForOf[0]).toBe(grid.getColumnByName('group2'));
            expect(horizontalVirtualization.igxForOf[1]).toBe(grid.getColumnByName('group3'));
            expect(horizontalVirtualization.igxForOf[2]).toBe(grid.getColumnByName('group4'));
            // check their sizes are correct
            expect(horizontalVirtualization.getSizeAt(0)).toBe(2 * 200);
            expect(horizontalVirtualization.getSizeAt(1)).toBe(1 * 200);
            expect(horizontalVirtualization.getSizeAt(2)).toBe(4 * 200);

            // check total widths sum
            let horizontalScrElem = horizontalVirtualization.getScroll();
            // 7 column span in total
            let totalExpected = 7 * 200;
            expect(parseInt((horizontalScrElem.children[0] as HTMLElement).style.width, 10)).toBe(totalExpected);

            // hide group 3
            grid.getColumnByName('group3').hidden = true;
            fixture.detectChanges();

            // check virtualization state
            // 4 groups in total - 2 is hidden
            expect(grid.hasHorizontalScroll()).toBeTruthy();
            expect(horizontalVirtualization.igxForOf.length).toBe(2);
            // check order is correct
            expect(horizontalVirtualization.igxForOf[0]).toBe(grid.getColumnByName('group2'));
            expect(horizontalVirtualization.igxForOf[1]).toBe(grid.getColumnByName('group4'));
            // check their sizes are correct
            expect(horizontalVirtualization.getSizeAt(0)).toBe(2 * 200);
            expect(horizontalVirtualization.getSizeAt(1)).toBe(4 * 200);

            // check total widths sum
            horizontalScrElem = horizontalVirtualization.getScroll();
            // 7 column span in total
            totalExpected = 6 * 200;
            expect(parseInt((horizontalScrElem.children[0] as HTMLElement).style.width, 10)).toBe(totalExpected);

            // show group1
            grid.getColumnByName('group1').hidden = false;
            fixture.detectChanges();

            // check virtualization state
            // 4 groups in total - 1 is hidden
            expect(grid.hasHorizontalScroll()).toBeTruthy();
            expect(horizontalVirtualization.igxForOf.length).toBe(3);
            // check order is correct
            expect(horizontalVirtualization.igxForOf[0]).toBe(grid.getColumnByName('group1'));
            expect(horizontalVirtualization.igxForOf[1]).toBe(grid.getColumnByName('group2'));
            expect(horizontalVirtualization.igxForOf[2]).toBe(grid.getColumnByName('group4'));
            // check their sizes are correct
            expect(horizontalVirtualization.getSizeAt(0)).toBe(3 * 200);
            expect(horizontalVirtualization.getSizeAt(1)).toBe(2 * 200);
            expect(horizontalVirtualization.getSizeAt(2)).toBe(4 * 200);

            // check total widths sum
            horizontalScrElem = horizontalVirtualization.getScroll();
            // 7 column span in total
            totalExpected = 9 * 200;
            expect(parseInt((horizontalScrElem.children[0] as HTMLElement).style.width, 10)).toBe(totalExpected);

            // check last column group can be scrolled in view
            horizontalVirtualization.scrollTo(2);
            await frames(2);
            fixture.detectChanges();

            const lastCell = grid.rowList.first.cells.toArray()[5];
            expect(lastCell.column.field).toBe('Address');
            expect(lastCell.column.parent.field).toBe('group4');
            expect(lastCell.nativeElement.getBoundingClientRect().right)
                .toEqual(grid.tbody.nativeElement.getBoundingClientRect().right);

        });

        it('UI - hidden columns count and drop-down items text in hiding toolbar should be correct when group is hidden/shown. ', async () => {
            // enable toolbar for hiding
            fixture.componentInstance.showToolbar = true;
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            const hidingButton = GridFunctions.getColumnHidingButton(fixture);
            hidingButton.click();
            fixture.detectChanges();
            // should show count for actual hidden igxColumns
            expect(parseInt(hidingButton.querySelector('span').textContent.trim(), 10)).toBe(4);
            const columnChooserElement = GridFunctions.getColumnHidingElement(fixture);
            const checkboxes = columnChooserElement.queryAll(By.css('igx-checkbox'));
            // should show 2 checkboxes - one for each group
            expect(checkboxes.length).toBe(2);
            expect(checkboxes[0].query(By.css('.igx-checkbox__label')).nativeElement.textContent.trim()).toBe('group1');
            expect(checkboxes[1].query(By.css('.igx-checkbox__label')).nativeElement.textContent.trim()).toBe('group2');

            // verify checked state
            expect(checkboxes[0].componentInstance.checked).toBe(false);
            expect(checkboxes[1].componentInstance.checked).toBe(true);
        });

        it(`UI - toggling column checkbox checked state successfully changes the column's hidden state. `, async () => {
            // enable toolbar for hiding
            fixture.componentInstance.showToolbar = true;
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            const hidingButton = GridFunctions.getColumnHidingButton(fixture);
            hidingButton.click();
            fixture.detectChanges();

            const verifyCheckbox = ControlsFunction.verifyCheckbox;
            const columnChooserElement = GridFunctions.getColumnHidingElement(fixture);
            const checkbox = ControlsFunction.getCheckboxInput('group1', columnChooserElement);
            verifyCheckbox('group1', false, false, columnChooserElement);

            const column = grid.getColumnByName('group1');
            expect(column.hidden).toBe(true);

            let gridFirstRow = grid.rowList.first;

            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow);
            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups.slice(1));

            const checkboxEl = ControlsFunction.getCheckboxElement('group1', columnChooserElement);
            checkboxEl.triggerEventHandler('click', new Event('click'));
            fixture.detectChanges();

            expect(checkbox.checked).toBe(true);
            expect(column.hidden).toBe(false);

            gridFirstRow = grid.rowList.first;
            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow);
            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups);

            checkboxEl.triggerEventHandler('click', new Event('click'));
            fixture.detectChanges();

            expect(checkbox.checked).toBe(false);
            expect(column.hidden).toBe(true);
        });

    });

    describe('Pinning ', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(ColumnLayoutPinningTestComponent);
            fixture.detectChanges();
            grid = fixture.componentInstance.grid;
        });

        it('should allow pinning/unpinning a whole group.', () => {
            // group 1 should be pinned - all child columns should be pinned
            expect(grid.getColumnByName('PostalCode').pinned).toBeTruthy();
            expect(grid.getColumnByName('City').pinned).toBeTruthy();
            expect(grid.getColumnByName('Country').pinned).toBeTruthy();
            expect(grid.getColumnByName('Address').pinned).toBeTruthy();

            expect(grid.getColumnByName('ID').pinned).toBeFalsy();
            expect(grid.getColumnByName('CompanyName').pinned).toBeFalsy();
            expect(grid.getColumnByName('ContactName').pinned).toBeFalsy();
            expect(grid.getColumnByName('ContactTitle').pinned).toBeFalsy();


            // headers are aligned to cells
            // TODO MRL
            let gridFirstRow = grid.rowList.first;
            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow, true);

            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups);

            // unpin group
            fixture.componentInstance.colGroups[0].pinned = false;
            fixture.detectChanges();

            expect(grid.getColumnByName('PostalCode').pinned).toBeFalsy();
            expect(grid.getColumnByName('City').pinned).toBeFalsy();
            expect(grid.getColumnByName('Country').pinned).toBeFalsy();
            expect(grid.getColumnByName('Address').pinned).toBeFalsy();

            expect(grid.getColumnByName('ID').pinned).toBeFalsy();
            expect(grid.getColumnByName('CompanyName').pinned).toBeFalsy();
            expect(grid.getColumnByName('ContactName').pinned).toBeFalsy();
            expect(grid.getColumnByName('ContactTitle').pinned).toBeFalsy();

            gridFirstRow = grid.rowList.first;

            // headers are aligned to cells
            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow);

            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups);

            // pin the other group
            fixture.componentInstance.colGroups[1].pinned = true;
            fixture.detectChanges();

            expect(grid.getColumnByName('PostalCode').pinned).toBeFalsy();
            expect(grid.getColumnByName('City').pinned).toBeFalsy();
            expect(grid.getColumnByName('Country').pinned).toBeFalsy();
            expect(grid.getColumnByName('Address').pinned).toBeFalsy();

            expect(grid.getColumnByName('ID').pinned).toBeTruthy();
            expect(grid.getColumnByName('CompanyName').pinned).toBeTruthy();
            expect(grid.getColumnByName('ContactName').pinned).toBeTruthy();
            expect(grid.getColumnByName('ContactTitle').pinned).toBeTruthy();

        });

        it('should pin/unpin whole group if a single child column is pinned/unpinned.', () => {
            // group 1 should be pinned - all child columns should be pinned
            expect(grid.getColumnByName('PostalCode').pinned).toBeTruthy();
            expect(grid.getColumnByName('City').pinned).toBeTruthy();
            expect(grid.getColumnByName('Country').pinned).toBeTruthy();
            expect(grid.getColumnByName('Address').pinned).toBeTruthy();

            expect(grid.getColumnByName('ID').pinned).toBeFalsy();
            expect(grid.getColumnByName('CompanyName').pinned).toBeFalsy();
            expect(grid.getColumnByName('ContactName').pinned).toBeFalsy();
            expect(grid.getColumnByName('ContactTitle').pinned).toBeFalsy();


            grid.unpinColumn('City');
            fixture.detectChanges();

            expect(grid.getColumnByName('PostalCode').pinned).toBeFalsy();
            expect(grid.getColumnByName('City').pinned).toBeFalsy();
            expect(grid.getColumnByName('Country').pinned).toBeFalsy();
            expect(grid.getColumnByName('Address').pinned).toBeFalsy();

            expect(grid.getColumnByName('ID').pinned).toBeFalsy();
            expect(grid.getColumnByName('CompanyName').pinned).toBeFalsy();
            expect(grid.getColumnByName('ContactName').pinned).toBeFalsy();
            expect(grid.getColumnByName('ContactTitle').pinned).toBeFalsy();

            grid.pinColumn('ContactName');
            fixture.detectChanges();

            expect(grid.getColumnByName('PostalCode').pinned).toBeFalsy();
            expect(grid.getColumnByName('City').pinned).toBeFalsy();
            expect(grid.getColumnByName('Country').pinned).toBeFalsy();
            expect(grid.getColumnByName('Address').pinned).toBeFalsy();

            expect(grid.getColumnByName('ID').pinned).toBeTruthy();
            expect(grid.getColumnByName('CompanyName').pinned).toBeTruthy();
            expect(grid.getColumnByName('ContactName').pinned).toBeTruthy();
            expect(grid.getColumnByName('ContactTitle').pinned).toBeTruthy();
        });

        it('should emit columnPin event with correct parameters', () => {
            let allArgs = [];
            grid.columnPin.subscribe((args) => {
                allArgs.push(args);
            });

            grid.unpinColumn('City');
            fixture.detectChanges();
            // should unpin parent and all child cols - 4 child + 1 parent
            expect(allArgs.length).toBe(5);

            expect(allArgs[0].column instanceof IgxColumnLayoutComponent).toBeTruthy();
            expect(allArgs[0].isPinned).toBe(true);

            expect(allArgs[1].column.field).toBe('PostalCode');
            expect(allArgs[1].isPinned).toBe(true);

            expect(allArgs[2].column.field).toBe('City');
            expect(allArgs[2].isPinned).toBe(true);

            expect(allArgs[3].column.field).toBe('Country');
            expect(allArgs[3].isPinned).toBe(true);

            expect(allArgs[4].column.field).toBe('Address');
            expect(allArgs[4].isPinned).toBe(true);

            allArgs = [];
            grid.pinColumn('ID');
            fixture.detectChanges();
            // should pin parent and all child cols - 4 child + 1 parent
            expect(allArgs.length).toBe(5);

            expect(allArgs[0].column instanceof IgxColumnLayoutComponent).toBeTruthy();
            expect(allArgs[0].isPinned).toBe(false);

            expect(allArgs[1].column.field).toBe('ID');
            expect(allArgs[1].isPinned).toBe(false);

            expect(allArgs[2].column.field).toBe('CompanyName');
            expect(allArgs[2].isPinned).toBe(false);

            expect(allArgs[3].column.field).toBe('ContactName');
            expect(allArgs[3].isPinned).toBe(false);

            expect(allArgs[4].column.field).toBe('ContactTitle');
            expect(allArgs[4].isPinned).toBe(false);

        });

        it('should work with horizontal virtualization on the unpinned groups.', async () => {
            const uniqueGroups = [
                {
                    group: 'group1',
                    // total colspan 3
                    columns: [
                        { field: 'Address', rowStart: 1, colStart: 1, colEnd: 4, rowEnd: 3 },
                        { field: 'County', rowStart: 3, colStart: 1 },
                        { field: 'Region', rowStart: 3, colStart: 2 },
                        { field: 'City', rowStart: 3, colStart: 3 }
                    ]
                },
                {
                    group: 'group2',
                    // total colspan 2
                    columns: [
                        { field: 'CompanyName', rowStart: 1, colStart: 1 },
                        { field: 'Address', rowStart: 1, colStart: 2 },
                        { field: 'ContactName', rowStart: 2, colStart: 1, colEnd: 3, rowEnd: 4 }
                    ]
                },
                {
                    group: 'group3',
                    // total colspan 1
                    columns: [
                        { field: 'Phone', rowStart: 1, colStart: 1 },
                        { field: 'Fax', rowStart: 2, colStart: 1, rowEnd: 4 }
                    ]
                },
                {
                    group: 'group4',
                    // total colspan 4
                    columns: [
                        { field: 'CompanyName', rowStart: 1, colStart: 1, colEnd: 3 },
                        { field: 'Phone', rowStart: 1, colStart: 3, rowEnd: 3 },
                        { field: 'Address', rowStart: 1, colStart: 4, rowEnd: 4 },
                        { field: 'Region', rowStart: 2, colStart: 1 },
                        { field: 'City', rowStart: 2, colStart: 2 },
                        { field: 'ContactName', rowStart: 3, colStart: 1, colEnd: 4 },
                    ]
                }
            ];
            fixture.componentInstance.colGroups = uniqueGroups;
            fixture.detectChanges();
            grid.columnWidth = '200px';
            fixture.componentInstance.grid.width = '600px';
            fixture.detectChanges();

            // pin group3
            grid.pinColumn('group3');
            fixture.detectChanges();
            // check group 3 is pinned
            expect(grid.getColumnByName('group3').pinned).toBeTruthy();
            expect(grid.getColumnByName('Fax').pinned).toBeTruthy();
            expect(grid.getColumnByName('Phone').pinned).toBeTruthy();

            const gridFirstRow = grid.rowList.first;

            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups.slice(2, 3));
            // headers are aligned to cells
            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow, true);

            // check virtualization state
            // 4 groups in total - 1 is pinned
            const horizontalVirtualization = grid.rowList.first.virtDirRow;
            expect(grid.hasHorizontalScroll()).toBeTruthy();
            expect(horizontalVirtualization.igxForOf.length).toBe(3);
            // check order is correct
            expect(horizontalVirtualization.igxForOf[0]).toBe(grid.getColumnByName('group1'));
            expect(horizontalVirtualization.igxForOf[1]).toBe(grid.getColumnByName('group2'));
            expect(horizontalVirtualization.igxForOf[2]).toBe(grid.getColumnByName('group4'));
            // check their sizes are correct
            expect(horizontalVirtualization.getSizeAt(0)).toBe(3 * 200);
            expect(horizontalVirtualization.getSizeAt(1)).toBe(2 * 200);
            expect(horizontalVirtualization.getSizeAt(2)).toBe(4 * 200);

            // check total widths sum
            const horizontalScrElem = horizontalVirtualization.getScroll();
            // 9 column span in total
            const totalExpected = 9 * 200;
            expect(parseInt((horizontalScrElem.children[0] as HTMLElement).style.width, 10)).toBe(totalExpected);

            // check last column group can be scrolled in view
            horizontalVirtualization.scrollTo(2);
            await frames(2);
            fixture.detectChanges();

            const lastCell = grid.rowList.first.cells.toArray()[5];
            expect(lastCell.column.field).toBe('Address');
            expect(lastCell.column.parent.field).toBe('group4');
            expect(Math.round(lastCell.nativeElement.getBoundingClientRect().right) -
                grid.tbody.nativeElement.getBoundingClientRect().right)
                .toBeLessThanOrEqual(2);
        });

        it('UI - pinned columns count and drop-down items text in pinning toolbar should be correct when group is pinned. ', async () => {
            // enable toolbar for pinning
            fixture.componentInstance.showToolbar = true;
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            const pinningButton = GridFunctions.getColumnPinningButton(fixture);
            const pinningButtonLabel = pinningButton.querySelector('span');
            pinningButton.click();
            fixture.detectChanges();
            // should show count for actual igxColumns displayed in the pinned area
            expect(parseInt(pinningButtonLabel.textContent.trim(), 10)).toBe(4);
            const columnChooserElement = GridFunctions.getColumnPinningElement(fixture);
            const checkboxes = columnChooserElement.queryAll(By.css('igx-checkbox'));
            // should show 2 checkboxes - one for each group
            expect(checkboxes.length).toBe(2);
            expect(checkboxes[0].query(By.css('.igx-checkbox__label')).nativeElement.textContent.trim()).toBe('group1');
            expect(checkboxes[1].query(By.css('.igx-checkbox__label')).nativeElement.textContent.trim()).toBe('group2');

            // verify checked state
            expect(checkboxes[0].componentInstance.checked).toBeTruthy();
            expect(checkboxes[1].componentInstance.checked).toBeFalsy();
        });

        it(`UI - toggling column checkbox checked state successfully changes the column's pinned state. `, async () => {
            const uniqueGroups = [
                {
                    group: 'group1',
                    // total colspan 3
                    columns: [
                        { field: 'Address', rowStart: 1, colStart: 1, colEnd: 4, rowEnd: 3 },
                        { field: 'County', rowStart: 3, colStart: 1 },
                        { field: 'Region', rowStart: 3, colStart: 2 },
                        { field: 'City', rowStart: 3, colStart: 3 }
                    ]
                },
                {
                    group: 'group2',
                    // total colspan 2
                    columns: [
                        { field: 'CompanyName', rowStart: 1, colStart: 1 },
                        { field: 'Address', rowStart: 1, colStart: 2 },
                        { field: 'ContactName', rowStart: 2, colStart: 1, colEnd: 3, rowEnd: 4 }
                    ]
                },
                {
                    group: 'group3',
                    // total colspan 1
                    columns: [
                        { field: 'Phone', rowStart: 1, colStart: 1 },
                        { field: 'Fax', rowStart: 2, colStart: 1, rowEnd: 4 }
                    ]
                },
                {
                    group: 'group4',
                    // total colspan 4
                    columns: [
                        { field: 'CompanyName', rowStart: 1, colStart: 1, colEnd: 3 },
                        { field: 'Phone', rowStart: 1, colStart: 3, rowEnd: 3 },
                        { field: 'Address', rowStart: 1, colStart: 4, rowEnd: 4 },
                        { field: 'Region', rowStart: 2, colStart: 1 },
                        { field: 'City', rowStart: 2, colStart: 2 },
                        { field: 'ContactName', rowStart: 3, colStart: 1, colEnd: 4 },
                    ]
                }
            ];
            fixture.componentInstance.colGroups = uniqueGroups;
            grid.columnWidth = '200px';
            fixture.componentInstance.grid.width = '1000px';
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();
            // Show the toolbar once the new (unpinned) layouts are applied. Otherwise the pinning button renders with
            // the previous pinned count in the same change detection in which the columns are replaced (NG0100).
            fixture.componentInstance.showToolbar = true;
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            const pinningButton = GridFunctions.getColumnPinningButton(fixture);
            pinningButton.click();
            fixture.detectChanges();
            const columnChooserElement = GridFunctions.getColumnPinningElement(fixture);

            const verifyCheckbox = ControlsFunction.verifyCheckbox;
            const checkbox = ControlsFunction.getCheckboxInput('group1', columnChooserElement);
            verifyCheckbox('group1', false, false, columnChooserElement);

            const column = grid.getColumnByName('group1');
            expect(column.pinned).toBeFalsy();

            const checkboxEl = ControlsFunction.getCheckboxElement('group1', columnChooserElement);
            checkboxEl.triggerEventHandler('click', new Event('click'));
            fixture.detectChanges();

            expect(checkbox.checked).toBe(true);
            expect(column.pinned).toBeTruthy();

            checkboxEl.triggerEventHandler('click', new Event('click'));
            fixture.detectChanges();

            expect(checkbox.checked).toBe(false);
            expect(column.pinned).toBeFalsy();
        });

        it('should work when pinning group with columns that do not have and the unpinned group has width in percentages.', async () => {
            const uniqueGroups = [
                {
                    group: 'group1',
                    // total colspan 3
                    columns: [
                        { field: 'Address', rowStart: 1, colStart: 1, colEnd: 4, rowEnd: 3 },
                        { field: 'County', rowStart: 3, colStart: 1 },
                        { field: 'Region', rowStart: 3, colStart: 2 },
                        { field: 'City', rowStart: 3, colStart: 3 }
                    ]
                },
                {
                    group: 'group2',
                    // total colspan 2
                    columns: [
                        { field: 'CompanyName', rowStart: 1, colStart: 1, width: '50%' },
                        { field: 'Address', rowStart: 1, colStart: 2, width: '15%' },
                        { field: 'ContactName', rowStart: 2, colStart: 1, colEnd: 3, rowEnd: 4 }
                    ]
                }
            ];
            fixture.componentInstance.colGroups = uniqueGroups;
            fixture.componentInstance.grid.width = (800 + grid.scrollSize) + 'px';
            fixture.detectChanges();

            // pin group3
            grid.pinColumn('group1');
            fixture.detectChanges();

            // check group 3 is pinned
            expect(grid.getColumnByName('group1').pinned).toBeTruthy();
            expect(grid.getColumnByName('Address').pinned).toBeTruthy();
            expect(grid.getColumnByName('County').pinned).toBeTruthy();

            const gridFirstRow = grid.rowList.first;

            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups.slice(2, 3));
            // headers are aligned to cells
            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow, true);

            // check virtualization state
            const horizontalVirtualization = grid.rowList.first.virtDirRow;
            expect(grid.hasHorizontalScroll()).toBeTruthy();
            expect(horizontalVirtualization.igxForOf.length).toBe(1);
            expect(horizontalVirtualization.igxForOf[0]).toBe(grid.getColumnByName('group2'));
            // check their sizes are correct
            const totalExpected = 0.65 * 800;
            expect(horizontalVirtualization.getSizeAt(0)).toBe(totalExpected);

            // check width scrollbar
            const horizontalScrElem = horizontalVirtualization.getScroll();
            expect(parseInt((horizontalScrElem.children[0] as HTMLElement).style.width, 10)).toBe(totalExpected);
        });
    });

    describe('Filtering ', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(ColumnLayoutFilteringTestComponent);
            fixture.detectChanges();
            grid = fixture.componentInstance.grid;
        });

        it('should enforce excel style filtering.', () => {
            const filteringCells = fixture.debugElement.queryAll(By.css('igx-grid-filtering-cell'));
            expect(filteringCells.length).toBe(0);

            const filterIcons = fixture.debugElement.queryAll(By.css('.igx-excel-filter__icon'));
            expect(filterIcons.length).not.toBe(0);

            const gridFirstRow = grid.rowList.first;

            // headers are aligned to cells
            GridFunctions.verifyLayoutHeadersAreAligned(grid, gridFirstRow, true);

            GridFunctions.verifyDOMMatchesLayoutSettings(grid, gridFirstRow, fixture.componentInstance.colGroups);
        });

        it('should render unpin and hide column buttons into the excel style filter', () => {
            const filterIcons = fixture.debugElement.queryAll(By.css('.igx-excel-filter__icon'));
            expect(filterIcons.length).not.toBe(0);

            filterIcons[0].nativeElement.click();
            fixture.detectChanges();

            const excelMenu = grid.nativeElement.querySelector('.igx-excel-filter__menu');
            const unpinComponent = excelMenu.querySelector('.igx-excel-filter__actions-unpin');
            const hideComponent = excelMenu.querySelector('.igx-excel-filter__actions-hide');

            expect(unpinComponent).toBeDefined();
            expect(hideComponent).toBeDefined();
        });
    });

    describe('GroupBy ', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(ColumnLayoutGroupingTestComponent);
            fixture.detectChanges();
            grid = fixture.componentInstance.grid;
        });

        it('should render rows correctly when grouped by a column and scrolling to bottom should not leave empty space.', async () => {
            useFakeClock();
            await frames(2); // the resize observer reports after the next frame's rAF callbacks
            fixture.detectChanges();
            grid.height = '600px';
            grid.groupBy({
                dir: SortingDirection.Desc,
                fieldName: 'Country',
                ignoreCase: false,
                strategy: DefaultSortingStrategy.instance()
            });
            fixture.detectChanges();
            await resizeObserved(fixture);

            expect(grid.rowList.length).toEqual(8);
            expect((grid.verticalScrollContainer.getScroll().children[0] as HTMLElement).offsetHeight -
                grid.verticalScrollContainer.getScroll().offsetHeight).toBeGreaterThan(0);

            const lastIndex = grid.data.length + grid.groupsRecords.length - 1;
            grid.verticalScrollContainer.scrollTo(lastIndex);
            await frames(2); // needed because of throttleTime on scroll
            fixture.detectChanges();

            const scrollTop = grid.verticalScrollContainer.getScroll().scrollTop;
            const scrollHeight = grid.verticalScrollContainer.getScroll().scrollHeight;
            const tbody = fixture.debugElement.query(By.css('.igx-grid__tbody')).nativeElement;
            const scrolledToBottom = Math.round(scrollTop + tbody.scrollHeight) === scrollHeight;
            expect(grid.rowList.length).toEqual(8);
            expect(scrolledToBottom).toBeTruthy();

            const lastRowOffset = grid.rowList.last.element.nativeElement.offsetTop +
                grid.rowList.last.element.nativeElement.offsetHeight + grid.navigation.containerTopOffset;
            expect(lastRowOffset).toEqual(tbody.scrollHeight);
        });

        it('should render rows correctly and collapsing all should render all groups and there should be no scrollbar.', async () => {
            await nextFrame(); // needed because of throttleTime on the resize observer
            fixture.detectChanges();
            grid.height = '600px';
            fixture.detectChanges();
            grid.groupBy({
                dir: SortingDirection.Desc,
                fieldName: 'Country',
                ignoreCase: false,
                strategy: DefaultSortingStrategy.instance()
            });
            fixture.detectChanges();

            expect(grid.rowList.length).toEqual(8);
            expect((grid.verticalScrollContainer.getScroll().children[0] as HTMLElement).offsetHeight -
                grid.verticalScrollContainer.getScroll().offsetHeight).toBeGreaterThan(0);

            grid.toggleAllGroupRows();
            await nextFrame(); // needed because of throttleTime on the resize observer
            fixture.detectChanges();
            await nextFrame(); // needed because of throttleTime on the resize observer
            fixture.detectChanges();

            expect(grid.rowList.length).toEqual(12);
            expect((grid.verticalScrollContainer.getScroll().children[0] as HTMLElement).offsetHeight -
                grid.verticalScrollContainer.getScroll().offsetHeight).toBeLessThanOrEqual(0);
        });

        it('should create only one ghost element when dragging a column', async () => {
            const headers: DebugElement[] = fixture.debugElement.queryAll(By.css(COLUMN_HEADER_CLASS));

            const header = headers[1].nativeElement;
            UIInteractions.simulatePointerEvent('pointerdown', header, 50, 50);
            await wait();
            fixture.detectChanges();

            UIInteractions.simulatePointerEvent('pointermove', header, 56, 56);
            await nextFrame();
            fixture.detectChanges();

            UIInteractions.simulatePointerEvent('pointermove', header, 230, 30);
            await wait();
            fixture.detectChanges();

            const ghost = fixture.debugElement.queryAll(By.css('.igx-grid__drag-ghost-image'));
            expect(ghost.length).toEqual(1);

            UIInteractions.simulatePointerEvent('pointerup', header, 230, 30);
            await wait();
            fixture.detectChanges();
        });
    });

    describe('Resizing', () => {
        const DEBOUNCE_TIME = 200;
        const GRID_COL_GROUP_THEAD = 'igx-grid-header-group';
        const RESIZE_LINE_CLASS = '.igx-grid-th__resize-line';

        beforeEach(() => {
            fixture = TestBed.createComponent(ColumnLayoutResizingTestComponent);
            fixture.detectChanges();
            grid = fixture.componentInstance.grid;
            useFakeClock();
        });

        it('should correctly resize column on upper level with 3 spans and the two cols below it with span 1 that have width', async () => {
            grid.width = '1500px';
            fixture.componentInstance.colGroups = [{
                    group: 'group1',
                    columns: [
                        { field: 'ContactName', rowStart: 1, colStart: 1, colEnd: 4, width: '300px', resizable: true },
                        { field: 'ContactTitle', rowStart: 1, colStart: 4, colEnd: 6, width: '200px', resizable: true },
                        { field: 'Country', rowStart: 1, colStart: 6, colEnd: 7, width: '200px', resizable: true },
                        { field: 'Phone', rowStart: 2, colStart: 1, colEnd: 3, width: '200px', resizable: true },
                        { field: 'City', rowStart: 2, colStart: 3, colEnd: 5, resizable: true },
                        { field: 'Address', rowStart: 2, colStart: 5, colEnd: 7, width: '200px', resizable: true },
                        { field: 'CompanyName', rowStart: 3, colStart: 1, colEnd: 2, width: '200px', resizable: true },
                        { field: 'PostalCode', rowStart: 3, colStart: 2, colEnd: 3, width: '200px', resizable: true },
                        { field: 'Fax', rowStart: 3, colStart: 3, colEnd: 7 },
                    ]
                }];
            fixture.detectChanges();
            await frames(2);
            fixture.detectChanges();

            // ContactName
            expect(grid.columnList.get(1).width).toEqual('300px');
            expect(grid.columnList.get(1).cells[0].value).toEqual('Maria Anders');

            const headerCells = fixture.debugElement.queryAll(By.css(GRID_COL_GROUP_THEAD));
            const headerResArea = headerCells[1].children[1].nativeElement;
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 450, 0);
            fixture.detectChanges();
            await advance(fixture, DEBOUNCE_TIME);

            const resizer = fixture.debugElement.queryAll(By.css(RESIZE_LINE_CLASS))[0].nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, 600, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, 600, 5);
            fixture.detectChanges();

            const groupRowBlocks = fixture.debugElement.query(By.css('.igx-grid__tbody')).queryAll(By.css(`.${GRID_MRL_BLOCK}`));
            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('250px 250px 150px 100px 100px 200px');
        });

        it('should correctly resize column with span 2 and the ones below it that have span 1 with width set', async () => {
            grid.width = '1500px';
            fixture.componentInstance.colGroups = [{
                    group: 'group1',
                    columns: [
                        { field: 'ContactName', rowStart: 1, colStart: 1, colEnd: 4, width: '300px', resizable: true },
                        { field: 'ContactTitle', rowStart: 1, colStart: 4, colEnd: 6, width: '200px', resizable: true },
                        { field: 'Country', rowStart: 1, colStart: 6, colEnd: 7, width: '200px', resizable: true },
                        { field: 'Phone', rowStart: 2, colStart: 1, colEnd: 3, width: '200px', resizable: true },
                        { field: 'City', rowStart: 2, colStart: 3, colEnd: 5, resizable: true },
                        { field: 'Address', rowStart: 2, colStart: 5, colEnd: 7, width: '200px', resizable: true },
                        { field: 'CompanyName', rowStart: 3, colStart: 1, colEnd: 2, width: '200px', resizable: true },
                        { field: 'PostalCode', rowStart: 3, colStart: 2, colEnd: 3, width: '200px', resizable: true },
                        { field: 'Fax', rowStart: 3, colStart: 3, colEnd: 7 },
                    ]
                }];
            fixture.detectChanges();
            await frames(2);
            fixture.detectChanges();

            // Phone
            expect(grid.columnList.get(4).width).toEqual('200px');
            expect(grid.columnList.get(4).cells[0].value).toEqual('030-0074321');

            const headerCells = fixture.debugElement.queryAll(By.css(GRID_COL_GROUP_THEAD));
            const headerResArea = headerCells[4].children[1].nativeElement;
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 450, 0);
            await advance(fixture, DEBOUNCE_TIME);
            fixture.detectChanges();

            const resizer = fixture.debugElement.queryAll(By.css(RESIZE_LINE_CLASS))[0].nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, 550, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, 550, 5);
            fixture.detectChanges();

            const groupRowBlocks = fixture.debugElement.query(By.css('.igx-grid__tbody')).queryAll(By.css(`.${GRID_MRL_BLOCK}`));
            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('250px 250px 100px 100px 100px 200px');
        });

        it('should correctly resize column that spans 1 column that is used to size the column templates', async () => {
            grid.width = '1500px';
            fixture.componentInstance.colGroups = [{
                    group: 'group1',
                    columns: [
                        { field: 'ContactName', rowStart: 1, colStart: 1, colEnd: 4, width: '300px', resizable: true },
                        { field: 'ContactTitle', rowStart: 1, colStart: 4, colEnd: 6, width: '200px', resizable: true },
                        { field: 'Country', rowStart: 1, colStart: 6, colEnd: 7, width: '200px', resizable: true },
                        { field: 'Phone', rowStart: 2, colStart: 1, colEnd: 3, width: '200px', resizable: true },
                        { field: 'City', rowStart: 2, colStart: 3, colEnd: 5, resizable: true },
                        { field: 'Address', rowStart: 2, colStart: 5, colEnd: 7, width: '200px', resizable: true },
                        { field: 'CompanyName', rowStart: 3, colStart: 1, colEnd: 2, width: '200px', resizable: true },
                        { field: 'PostalCode', rowStart: 3, colStart: 2, colEnd: 3, width: '200px', resizable: true },
                        { field: 'Fax', rowStart: 3, colStart: 3, colEnd: 7 },
                    ]
                }];
            fixture.detectChanges();
            await frames(2);
            fixture.detectChanges();

            // PostalCode
            expect(grid.columnList.get(8).width).toEqual('200px');
            expect(grid.columnList.get(8).cells[0].value).toEqual('12209');

            const headerCells = fixture.debugElement.queryAll(By.css(GRID_COL_GROUP_THEAD));
            const headerResArea = headerCells[8].children[1].nativeElement;
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 450, 0);
            await advance(fixture, DEBOUNCE_TIME);
            fixture.detectChanges();

            const resizer = fixture.debugElement.queryAll(By.css(RESIZE_LINE_CLASS))[0].nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, 550, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, 550, 5);
            fixture.detectChanges();

            const groupRowBlocks = fixture.debugElement.query(By.css('.igx-grid__tbody')).queryAll(By.css(`.${GRID_MRL_BLOCK}`));
            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('200px 300px 100px 100px 100px 200px');
        });

        it('should correctly resize column with span 1 and bigger columns that start with same colStart with bigger span', async () => {
            grid.width = '1500px';
            fixture.componentInstance.colGroups = [{
                    group: 'group1',
                    columns: [
                        { field: 'ContactName', rowStart: 1, colStart: 1, colEnd: 4, width: '300px', resizable: true },
                        { field: 'ContactTitle', rowStart: 1, colStart: 4, colEnd: 6, width: '200px', resizable: true },
                        { field: 'Country', rowStart: 1, colStart: 6, colEnd: 7, width: '200px', resizable: true },
                        { field: 'Phone', rowStart: 2, colStart: 1, colEnd: 3, width: '200px', resizable: true },
                        { field: 'City', rowStart: 2, colStart: 3, colEnd: 5, resizable: true },
                        { field: 'Address', rowStart: 2, colStart: 5, colEnd: 7, width: '200px', resizable: true },
                        { field: 'CompanyName', rowStart: 3, colStart: 1, colEnd: 2, width: '200px', resizable: true },
                        { field: 'PostalCode', rowStart: 3, colStart: 2, colEnd: 3, width: '200px', resizable: true },
                        { field: 'Fax', rowStart: 3, colStart: 3, colEnd: 7 },
                    ]
                }];
            fixture.detectChanges();
            await frames(2);
            fixture.detectChanges();

            // CompanyName
            expect(grid.columnList.get(7).width).toEqual('200px');
            expect(grid.columnList.get(7).cells[0].value).toEqual('Alfreds Futterkiste');

            const headerCells = fixture.debugElement.queryAll(By.css(GRID_COL_GROUP_THEAD));
            const headerResArea = headerCells[7].children[1].nativeElement;
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 450, 0);
            await advance(fixture, DEBOUNCE_TIME);
            fixture.detectChanges();

            const resizer = fixture.debugElement.queryAll(By.css(RESIZE_LINE_CLASS))[0].nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, 550, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, 550, 5);
            fixture.detectChanges();

            const groupRowBlocks = fixture.debugElement.query(By.css('.igx-grid__tbody')).queryAll(By.css(`.${GRID_MRL_BLOCK}`));
            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('300px 200px 100px 100px 100px 200px');
        });

        it('should correctly resize column while there is another column that does not have width set', async () => {
            grid.width = 1500 + grid.scrollSize + 'px';
            fixture.componentInstance.colGroups = [{
                    group: 'group1',
                    columns: [
                        { field: 'ContactName', rowStart: 1, colStart: 1, colEnd: 4, resizable: true },
                        { field: 'ContactTitle', rowStart: 1, colStart: 4, colEnd: 6, width: '200px', resizable: true },
                        { field: 'Country', rowStart: 1, colStart: 6, colEnd: 7, width: '200px', resizable: true },
                        { field: 'Phone', rowStart: 2, colStart: 1, colEnd: 3, width: '200px', resizable: true },
                        { field: 'City', rowStart: 2, colStart: 3, colEnd: 5, resizable: true },
                        { field: 'Address', rowStart: 2, colStart: 5, colEnd: 7, width: '200px', resizable: true },
                        { field: 'CompanyName', rowStart: 3, colStart: 1, colEnd: 2, width: '200px', resizable: true },
                        { field: 'PostalCode', rowStart: 3, colStart: 2, colEnd: 3, width: '200px', resizable: true },
                        { field: 'Fax', rowStart: 3, colStart: 3, colEnd: 7 },
                    ]
                }];
            fixture.detectChanges();
            await frames(2);
            fixture.detectChanges();

            // CompanyName
            expect(grid.columnList.get(7).width).toEqual('200px');
            expect(grid.columnList.get(7).cells[0].value).toEqual('Alfreds Futterkiste');

            const groupRowBlocks = fixture.debugElement.query(By.css('.igx-grid__tbody')).queryAll(By.css(`.${GRID_MRL_BLOCK}`));
            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('200px 200px 700px 100px 100px 200px');

            const headerCells = fixture.debugElement.queryAll(By.css(GRID_COL_GROUP_THEAD));
            const headerResArea = headerCells[7].children[1].nativeElement;
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 450, 0);
            await advance(fixture, DEBOUNCE_TIME);
            fixture.detectChanges();

            const resizer = fixture.debugElement.queryAll(By.css(RESIZE_LINE_CLASS))[0].nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, 550, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, 550, 5);
            fixture.detectChanges();

            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('300px 200px 600px 100px 100px 200px');
        });

        it('should correctly resize column that does not have width set, but is intersected by a column with width set', async () => {
            grid.width = 1500 + grid.scrollSize + 'px';
            fixture.detectChanges();
            fixture.componentInstance.colGroups = [{
                    group: 'group1',
                    columns: [
                        { field: 'ContactName', rowStart: 1, colStart: 1, colEnd: 4, resizable: true },
                        { field: 'ContactTitle', rowStart: 1, colStart: 4, colEnd: 6, width: '200px', resizable: true },
                        { field: 'Country', rowStart: 1, colStart: 6, colEnd: 7, width: '200px', resizable: true },
                        { field: 'Phone', rowStart: 2, colStart: 1, colEnd: 3, width: '200px', resizable: true },
                        { field: 'City', rowStart: 2, colStart: 3, colEnd: 5, resizable: true },
                        { field: 'Address', rowStart: 2, colStart: 5, colEnd: 7, width: '200px', resizable: true },
                        { field: 'CompanyName', rowStart: 3, colStart: 1, colEnd: 2, width: '200px', resizable: true },
                        { field: 'PostalCode', rowStart: 3, colStart: 2, colEnd: 3, width: '200px', resizable: true },
                        { field: 'Fax', rowStart: 3, colStart: 3, colEnd: 7 },
                    ]
                }];
            fixture.detectChanges();
            await frames(2);
            fixture.detectChanges();

            // City
            expect(grid.columnList.get(5).cells[0].value).toEqual('Berlin');

            let groupRowBlocks = fixture.debugElement.query(By.css('.igx-grid__tbody')).queryAll(By.css(`.${GRID_MRL_BLOCK}`));
            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('200px 200px 700px 100px 100px 200px');

            const headerCells = fixture.debugElement.queryAll(By.css(GRID_COL_GROUP_THEAD));
            const headerResArea = headerCells[5].children[1].nativeElement;
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 950, 0);
            fixture.detectChanges();
            await advance(fixture, DEBOUNCE_TIME);

            const resizer = fixture.debugElement.queryAll(By.css(RESIZE_LINE_CLASS))[0].nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, 850, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, 850, 5);
            fixture.detectChanges();
            await frames(2);
            fixture.detectChanges();

            // Small misalignment in the third column occurs when cols are being intersected.
            groupRowBlocks = fixture.debugElement.query(By.css('.igx-grid__tbody')).queryAll(By.css(`.${GRID_MRL_BLOCK}`));
            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('200px 200px 650px 50px 100px 200px');
        });

        it('should resize a column layout child with minWidth but no width from its rendered width on the first drag - #18038.', async () => {
            fixture = TestBed.createComponent(ColumnLayoutMinWidthResizingTestComponent);
            fixture.detectChanges();
            grid = fixture.componentInstance.grid;
            await frames(2);
            fixture.detectChanges();

            // CompanyName is drawn at its minWidth (200px), but column.width still reports the equal share.
            const column = grid.getColumnByName('CompanyName');

            // The equal share depends on the grid's usable width, so derive it instead of hard-coding it.
            const shareWidth = parseFloat(column.width);
            expect(Number.isFinite(shareWidth)).toBe(true);
            expect(shareWidth).toBeLessThan(200);
            expect(column.calcPixelWidth).toEqual(200);

            const groupRowBlocks = fixture.debugElement.query(By.css('.igx-grid__tbody')).queryAll(By.css(`.${GRID_MRL_BLOCK}`));
            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('149.667px 200px 149.667px');

            const headerCells = fixture.debugElement.queryAll(By.css(GRID_COL_GROUP_THEAD));
            const headerResArea = headerCells[2].children[1].nativeElement;
            const edge = Math.round(headerCells[2].nativeElement.getBoundingClientRect().right);
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, edge, 0);
            await advance(fixture, DEBOUNCE_TIME);
            fixture.detectChanges();

            const resizer = fixture.debugElement.queryAll(By.css(RESIZE_LINE_CLASS))[0].nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, edge + 40, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, edge + 40, 5);
            fixture.detectChanges();

            expect(column.width).toEqual('240px');
            // The siblings re-derive to the minimum column width once CompanyName has an explicit width.
            expect(groupRowBlocks[0].nativeElement.style.gridTemplateColumns).toEqual('136px 240px 136px');
        });

        it('should autosize column layout children to their content', async () => {
            const fields = ['ID', 'Country', 'Phone'];
            fixture.componentInstance.colGroups = [{
                group: 'group1',
                columns: fields.map((field, index) => ({ field, rowStart: 1, colStart: index + 1, width: '250px', resizable: true }))
            }];
            fixture.detectChanges();
            await frames(2);
            fixture.detectChanges();

            const autosizeColumns = (mode: 'autosize' | 'autosizeByHeader' | 'dblclick'): string[] => {
                fields.forEach(field => {
                    if (mode === 'dblclick') {
                        const header = GridFunctions.getColumnHeader(field, fixture);
                        UIInteractions.simulateMouseEvent('dblclick', GridFunctions.getHeaderResizeArea(header).nativeElement, 0, 0);
                    } else {
                        grid.getColumnByName(field).autosize(mode === 'autosizeByHeader');
                    }
                    fixture.detectChanges();
                });
                return fields.map(field => grid.getColumnByName(field).width);
            };

            for (const mode of ['autosize', 'autosizeByHeader', 'dblclick'] as const) {
                fields.forEach(field => {
                    grid.getColumnByName(field).width = '250px';
                });
                fixture.detectChanges();

                const widths = autosizeColumns(mode);
                widths.forEach(width => expect(parseFloat(width), mode).toBeLessThan(250));
                expect(autosizeColumns(mode), mode).toEqual(widths);
                fields.forEach(field => {
                    const title: HTMLElement = GridFunctions.getColumnHeader(field, fixture).nativeElement.querySelector('.igx-grid-th__title');
                    expect(title.scrollWidth - title.clientWidth, `${mode}, ${field} title truncated`).toBeLessThanOrEqual(1);
                });

                fields.forEach(field => {
                    grid.getColumnByName(field).width = '60px';
                });
                fixture.detectChanges();
                expect(autosizeColumns(mode), `${mode}, from 60px`).toEqual(widths);
            }
        });
    });

    describe('Selection ', () => {
        beforeEach(() => {
            fixture = TestBed.createComponent(ColumnLayoutGroupingTestComponent);
            fixture.detectChanges();
            grid = fixture.componentInstance.grid;
        });

        it('should return correct selected data via getSelectedData API.', () => {
            const selectedData1 = [{
                    ID: 'ALFKI',
                    CompanyName: 'Alfreds Futterkiste',
                    ContactName: 'Maria Anders',
                    ContactTitle: 'Sales Representative'
                }];
            const selectedData2 = [{
                    PostalCode: '05021',
                    City: 'México D.F.',
                    Country: 'Mexico',
                    Address: 'Avda. de la Constitución 2222'
                }];
            let cellElem = grid.gridAPI.get_cell_by_index(0, 'CompanyName');
            UIInteractions.simulateClickAndSelectEvent(cellElem);
            fixture.detectChanges();

            expect(grid.getSelectedData()).toEqual(selectedData1);

            cellElem = grid.gridAPI.get_cell_by_index(1, 'City');
            UIInteractions.simulateClickAndSelectEvent(cellElem);
            fixture.detectChanges();

            expect(grid.getSelectedData()).toEqual(selectedData2);
        });
    });

});

@Component({
    template: `
    <igx-grid #grid [data]="data" height="500px">
        @if (showToolbar) {
            <igx-grid-toolbar>
                <igx-grid-toolbar-actions>
                    <igx-grid-toolbar-hiding></igx-grid-toolbar-hiding>
                </igx-grid-toolbar-actions>
            </igx-grid-toolbar>
        }
        @for (group of colGroups; track group.group) {
            <igx-column-layout [field]='group.group' [hidden]='group.hidden'>
                @for (col of group.columns; track col.field) {
                    <igx-column
                        [rowStart]="col.rowStart" [colStart]="col.colStart" [width]='col.width'
                        [colEnd]="col.colEnd" [rowEnd]="col.rowEnd" [field]='col.field'></igx-column>
                }
            </igx-column-layout>
        }
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnLayoutComponent, IgxColumnComponent, IgxGridToolbarComponent, IgxGridToolbarHidingComponent, IgxGridToolbarActionsComponent]
})
export class ColumnLayoutHidingTestComponent {
    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public grid: IgxGridComponent;
    public showToolbar = false;
    public cols1: Array<any> = [
        { field: 'ID', rowStart: 1, colStart: 1 },
        { field: 'CompanyName', rowStart: 1, colStart: 2 },
        { field: 'ContactName', rowStart: 1, colStart: 3 },
        { field: 'ContactTitle', rowStart: 2, colStart: 1, rowEnd: 4, colEnd: 4 },
    ];
    public cols2: Array<any> = [
        { field: 'PostalCode', rowStart: 1, colStart: 1, colEnd: 3 },
        { field: 'City', rowStart: 2, colStart: 1 },
        { field: 'Country', rowStart: 2, colStart: 2 },
        { field: 'Address', rowStart: 3, colStart: 1, colEnd: 3 }
    ];
    public colGroups: ColGroupsType[] = [
        {
            group: 'group1',
            hidden: true,
            columns: this.cols2
        },
        {
            group: 'group2',
            hidden: false,
            columns: this.cols1
        }
    ];
    public data = SampleTestData.contactInfoDataFull();
}

@Component({
    template: `
    <igx-grid #grid [data]="data" height="500px">
        @if (showToolbar) {
            <igx-grid-toolbar>
                <igx-grid-toolbar-actions>
                    <igx-grid-toolbar-pinning></igx-grid-toolbar-pinning>
                </igx-grid-toolbar-actions>
            </igx-grid-toolbar>
        }
        @for (group of colGroups; track group.group) {
            <igx-column-layout [field]='group.group' [pinned]='group.pinned'>
                @for (col of group.columns; track col.field) {
                    <igx-column
                        [rowStart]="col.rowStart" [colStart]="col.colStart" [width]='col.width'
                        [colEnd]="col.colEnd" [rowEnd]="col.rowEnd" [field]='col.field'></igx-column>
                }
            </igx-column-layout>
        }
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnLayoutComponent, IgxColumnComponent, IgxGridToolbarComponent, IgxGridToolbarPinningComponent, IgxGridToolbarActionsComponent]
})
export class ColumnLayoutPinningTestComponent {
    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public grid: IgxGridComponent;
    public showToolbar = false;
    public cols1: Array<any> = [
        { field: 'ID', rowStart: 1, colStart: 1 },
        { field: 'CompanyName', rowStart: 1, colStart: 2 },
        { field: 'ContactName', rowStart: 1, colStart: 3 },
        { field: 'ContactTitle', rowStart: 2, colStart: 1, rowEnd: 4, colEnd: 4 },
    ];
    public cols2: Array<any> = [
        { field: 'PostalCode', rowStart: 1, colStart: 1, colEnd: 3 },
        { field: 'City', rowStart: 2, colStart: 1 },
        { field: 'Country', rowStart: 2, colStart: 2 },
        { field: 'Address', rowStart: 3, colStart: 1, colEnd: 3 }
    ];
    public colGroups: ColGroupsType[] = [
        {
            group: 'group1',
            pinned: true,
            columns: this.cols2
        },
        {
            group: 'group2',
            pinned: false,
            columns: this.cols1
        }
    ];
    public data = SampleTestData.contactInfoDataFull();
}

@Component({
    template: `
    <igx-grid #grid [data]="data" height="500px" [allowFiltering]="true">
        @for (group of colGroups; track group.group) {
            <igx-column-layout [field]='group.group' [pinned]='group.pinned'>
                @for (col of group.columns; track col.field) {
                    <igx-column
                        [rowStart]="col.rowStart" [colStart]="col.colStart" [width]='col.width'
                        [colEnd]="col.colEnd" [rowEnd]="col.rowEnd" [field]='col.field'></igx-column>
                }
            </igx-column-layout>
        }
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnLayoutComponent, IgxColumnComponent]
})
export class ColumnLayoutFilteringTestComponent extends ColumnLayoutPinningTestComponent {
}

@Component({
    template: `
    <igx-grid #grid [data]="data" height="500px" [style.--ig-size]="1">
        @for (group of colGroups; track group.group) {
            <igx-column-layout [field]='group.group' [pinned]='group.pinned'>
                @for (col of group.columns; track col.field) {
                    <igx-column
                        [rowStart]="col.rowStart" [colStart]="col.colStart" [width]='col.width'
                        [colEnd]="col.colEnd" [rowEnd]="col.rowEnd" [field]='col.field' [groupable]="col.groupable"></igx-column>
                }
            </igx-column-layout>
        }
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnLayoutComponent, IgxColumnComponent]
})
export class ColumnLayoutGroupingTestComponent extends ColumnLayoutPinningTestComponent {
    public override showToolbar = false;
    public override cols1: Array<any> = [
        { field: 'ID', rowStart: 1, colStart: 1 },
        { field: 'CompanyName', rowStart: 1, colStart: 2, groupable: true },
        { field: 'ContactName', rowStart: 1, colStart: 3, groupable: true },
        { field: 'ContactTitle', rowStart: 2, colStart: 1, rowEnd: 4, colEnd: 4, groupable: true },
    ];
    public override cols2: Array<any> = [
        { field: 'PostalCode', rowStart: 1, colStart: 1, colEnd: 3 },
        { field: 'City', rowStart: 2, colStart: 1, groupable: true },
        { field: 'Country', rowStart: 2, colStart: 2, groupable: true },
        { field: 'Address', rowStart: 3, colStart: 1, colEnd: 3 }
    ];

    public override colGroups: ColGroupsType[] = [
        {
            group: 'group1',
            pinned: true,
            columns: this.cols2
        },
        {
            group: 'group2',
            pinned: false,
            columns: this.cols1
        }
    ];
}
@Component({
    template: `
    <igx-grid #grid [data]="data" height="500px">
        @for (group of colGroups; track group.group) {
            <igx-column-layout>
                @for (col of group.columns; track col.field) {
                    <igx-column [field]='col.field' [width]='col.width' [resizable]='col.resizable'
                        [rowStart]="col.rowStart" [colStart]="col.colStart" [colEnd]="col.colEnd" [rowEnd]="col.rowEnd">
                    </igx-column>
                }
            </igx-column-layout>
        }
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnLayoutComponent, IgxColumnComponent]
})
export class ColumnLayoutResizingTestComponent {

    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public grid: IgxGridComponent;
    public showToolbar = false;

    public cols: Array<any> = [
        { field: 'ID', rowStart: 1, colStart: 1, resizable: true },
        { field: 'CompanyName', rowStart: 1, colStart: 2, resizable: true },
        { field: 'ContactName', rowStart: 1, colStart: 3, resizable: true },
        { field: 'ContactTitle', rowStart: 2, colStart: 1, rowEnd: 4, colEnd: 4, resizable: true },
    ];
    public colGroups: ColGroupsType[] = [
        {
            group: 'group1',
            columns: this.cols
        }
    ];
    public data = SampleTestData.contactInfoDataFull();
}

@Component({
    template: `
    <igx-grid #grid [data]="data" height="500px" width="450px">
        @for (group of colGroups; track group.group) {
            <igx-column-layout>
                @for (col of group.columns; track col.field) {
                    <igx-column [field]='col.field' [width]='col.width' [minWidth]='col.minWidth' [resizable]='col.resizable'
                        [rowStart]="col.rowStart" [colStart]="col.colStart" [colEnd]="col.colEnd" [rowEnd]="col.rowEnd">
                    </igx-column>
                }
            </igx-column-layout>
        }
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnLayoutComponent, IgxColumnComponent]
})
export class ColumnLayoutMinWidthResizingTestComponent {

    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public grid: IgxGridComponent;
    public showToolbar = false;

    public colGroups: ColGroupsType[] = [
        {
            group: 'group1',
            columns: [
                { field: 'ID', rowStart: 1, colStart: 1, colEnd: 2, resizable: true },
                { field: 'CompanyName', rowStart: 1, colStart: 2, colEnd: 3, minWidth: '200px', resizable: true },
                { field: 'ContactName', rowStart: 1, colStart: 3, colEnd: 4, resizable: true },
            ]
        }
    ];
    public data = SampleTestData.contactInfoDataFull();
}
