import { Component, OnInit, DebugElement, QueryList, ChangeDetectionStrategy, provideZonelessChangeDetection, DestroyRef, inject } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { By } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { UIInteractions, frames, nextFrame, wait, waitForActiveNodeChange } from '../../../test-utils/ui-interactions.spec';
import { IgxGridComponent } from './grid.component';
import { IgxGridRowComponent } from './grid-row.component';
import { GridFunctions, GridSelectionFunctions } from '../../../test-utils/grid-functions.spec';
import { IgxGridExpandableCellComponent } from './expandable-cell.component';
import { GridSummaryPosition, CellType, IgxColumnComponent, IgxGridDetailTemplateDirective, IgxGridMRLNavigationService } from 'igniteui-angular/grids/core';
import { clearGridSubs, setupGridScrollDetection } from '../../../test-utils/helper-utils.spec';
import { IgxColumnLayoutComponent } from 'igniteui-angular/grids/core';
import { GridSummaryCalculationMode, IgxStringFilteringOperand, SortingDirection } from 'igniteui-angular/core';
import { IgxCheckboxComponent } from 'igniteui-angular/checkbox';
import { IgxInputGroupComponent } from 'igniteui-angular/input-group';
import { IgxPaginatorComponent } from 'igniteui-angular/paginator';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SCROLL_THROTTLE_TIME_MULTIPLIER } from './../src/grid-base.directive';
import { DefaultGridMasterDetailComponent } from '../../../test-utils/grid-shared-components.spec';

const ROW_TAG = 'igx-grid-row';
const GROUP_ROW_TAG = 'igx-grid-groupby-row';
const SUMMARY_ROW_TAG = 'igx-grid-summary-row';
const COLLAPSED_ICON_NAME = 'chevron_right';
const EXPANDED_ICON_NAME = 'expand_more';
const HIERARCHICAL_INDENT_CLASS = '.igx-grid__hierarchical-indent';
const SELECTED_ROW_CLASS_NAME = 'igx-grid__tr--selected';

describe('IgxGrid Master Detail #grid', () => {
    let fix: ComponentFixture<any>;
    let grid: IgxGridComponent;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                DefaultGridMasterDetailComponent,
                AllExpandedGridMasterDetailComponent,
                MRLMasterDetailComponent,
                DetailProbeGridComponent
            ],
            providers: [
                IgxGridMRLNavigationService
            ]
        }).compileComponents();
    });

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            providers: [{ provide: SCROLL_THROTTLE_TIME_MULTIPLIER, useValue: 0 }]
        });
    });

    describe('Basic', () => {
        beforeEach(async () => {
            fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
            fix.detectChanges();
            grid = fix.componentInstance.grid;
            await fix.whenStable();
        });

        it('Should render an expand icon for all rows', () => {
            const expandIcons = grid.rowList.filter((row) => {
                const iconName = GridFunctions.getRowExpandIconName(row);
                return iconName === COLLAPSED_ICON_NAME;
            });
            expect(grid.rowList.length).toEqual(expandIcons.length);
        });

        it('Should correctly expand a basic detail view, update expansionStates and the context provided should be correct', () => {
            GridFunctions.toggleMasterRow(fix, grid.rowList.first);
            fix.detectChanges();

            const firstRowIconName = GridFunctions.getRowExpandIconName(grid.rowList.first);
            const firstRowDetail = GridFunctions.getMasterRowDetail(grid.rowList.first);
            expect(grid.expansionStates.size).toEqual(1);
            expect(grid.expansionStates.has(grid.rowList.first.key)).toBeTruthy();
            expect(grid.expansionStates.get(grid.rowList.first.key)).toBeTruthy();
            expect(firstRowIconName).toEqual(EXPANDED_ICON_NAME);
            expect(getDetailAddressText(firstRowDetail)).toEqual('Obere Str. 57');
        });

        it('Should render a detail view with dynamic elements and they should be clickable/focusable.', () => {
            GridFunctions.toggleMasterRow(fix, grid.rowList.first);
            fix.detectChanges();

            const firstDetail = GridFunctions.getMasterRowDetailDebug(fix, grid.rowList.first);
            const checkboxElem = firstDetail.query(By.directive(IgxCheckboxComponent));
            const checkboxPos = checkboxElem.nativeElement.getBoundingClientRect();
            const inputElem = firstDetail.query(By.directive(IgxInputGroupComponent));
            const inputElemPos = inputElem.nativeElement.getBoundingClientRect();

            const tracedCheckbox: any = document.elementFromPoint(checkboxPos.left + checkboxPos.height / 2, checkboxPos.top + checkboxPos.height / 2);
            const tracedInput: any = document.elementFromPoint(inputElemPos.left + inputElemPos.height / 2, inputElemPos.top + inputElemPos.height / 2);

            checkboxElem.componentInstance.nativeInput.nativeElement.click();
            fix.detectChanges();

            expect(checkboxElem.nativeElement.contains(tracedCheckbox)).toBeTruthy();
            expect(checkboxElem.componentInstance.checked).toBeTruthy();

            UIInteractions.simulateClickAndSelectEvent(inputElem);
            fix.detectChanges();

            expect(inputElem.nativeElement.contains(tracedInput)).toBeTruthy();
            expect(document.activeElement).toEqual(tracedInput);
        });

        it(`Should persist state of rendered templates, such as expansion state of expansion panel,
            checkbox state, etc. after scrolling them in and out of view.`, async () => {
            GridFunctions.toggleMasterRow(fix, grid.rowList.first);
            fix.detectChanges();

            let firstDetail = GridFunctions.getMasterRowDetailDebug(fix, grid.rowList.first);
            let checkboxElem = firstDetail.query(By.directive(IgxCheckboxComponent));
            let inputElem = firstDetail.query(By.directive(IgxInputGroupComponent));

            expect(grid.rowList.first.key).toEqual('ALFKI');
            expect(checkboxElem.componentInstance.checked).toBeFalsy();
            expect(inputElem.componentInstance.input.value).toEqual('');
            expect(getDetailAddressText(firstDetail.nativeElement)).toEqual('Obere Str. 57');

            inputElem.componentInstance.input.value = 'Test value';
            checkboxElem.componentInstance.checked = !checkboxElem.componentInstance.checked;
            fix.detectChanges();

            grid.navigateTo(20);
            await frames(2);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();

            const row = grid.gridAPI.get_row_by_index(20);
            expect(GridFunctions.elementInGridView(grid, row.nativeElement)).toBeTruthy();

            grid.navigateTo(0);
            await frames(2);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();

            firstDetail = GridFunctions.getMasterRowDetailDebug(fix, grid.rowList.first);
            checkboxElem = firstDetail.query(By.directive(IgxCheckboxComponent));
            inputElem = firstDetail.query(By.directive(IgxInputGroupComponent));

            expect(grid.rowList.first.key).toEqual('ALFKI');
            expect(checkboxElem.componentInstance.checked).toBeTruthy();
            expect(inputElem.componentInstance.input.value).toEqual('Test value');
            expect(getDetailAddressText(firstDetail.nativeElement)).toEqual('Obere Str. 57');
        });

        it(`Should persist state of rendered templates, such as expansion state of expansion panel,
            checkbox state, etc. after scrolling them in and out of view.`, () => {
            GridFunctions.toggleMasterRow(fix, grid.rowList.first);
            fix.detectChanges();

            let firstRowDetail = GridFunctions.getMasterRowDetailDebug(fix, grid.rowList.first);
            let checkboxElem = firstRowDetail.query(By.directive(IgxCheckboxComponent)).componentInstance;
            let inputGroup = firstRowDetail.query(By.directive(IgxInputGroupComponent)).componentInstance;

            expect(grid.rowList.first.key).toEqual('ALFKI');
            expect(checkboxElem.checked).toBeFalsy();
            expect(inputGroup.input.value).toEqual('');
            expect(getDetailAddressText(firstRowDetail.nativeElement)).toEqual('Obere Str. 57');

            inputGroup.input.value = 'Test value';
            checkboxElem.checked = !checkboxElem.checked;
            fix.detectChanges();

            GridFunctions.toggleMasterRow(fix, grid.rowList.first);
            fix.detectChanges();

            GridFunctions.toggleMasterRow(fix, grid.rowList.first);
            fix.detectChanges();

            firstRowDetail = GridFunctions.getMasterRowDetailDebug(fix, grid.rowList.first);
            checkboxElem = firstRowDetail.query(By.directive(IgxCheckboxComponent)).componentInstance;
            inputGroup = firstRowDetail.query(By.directive(IgxInputGroupComponent)).componentInstance;

            expect(grid.rowList.first.key).toEqual('ALFKI');
            expect(checkboxElem.checked).toBeTruthy();
            expect(inputGroup.input.value).toEqual('Test value');
            expect(getDetailAddressText(firstRowDetail.nativeElement)).toEqual('Obere Str. 57');
        });

        it(`Should persist state of rendered templates, such as expansion state of expansion panel,
            checkbox state, etc. after scrolling them in and out of view.`, async () => {
            fix.detectChanges();
            await nextFrame();

            const verticalScrollbar = grid.verticalScrollContainer.getScroll();
            const verticalScrollHeight = (verticalScrollbar.firstElementChild as HTMLElement).offsetHeight;

            grid.navigateTo(26);
            await frames(2);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();

            GridFunctions.toggleMasterRow(fix, grid.rowList.last);
            await frames(2);
            fix.detectChanges();

            const lastRowDetail = GridFunctions.getMasterRowDetail(grid.rowList.last);
            expect(grid.expansionStates.size).toEqual(1);
            expect(grid.expansionStates.has(grid.rowList.last.key)).toBeTruthy();
            expect(grid.expansionStates.get(grid.rowList.last.key)).toBeTruthy();
            expect(getDetailAddressText(lastRowDetail)).toEqual('Via Monte Bianco 34');
            expect(verticalScrollHeight + lastRowDetail.offsetHeight)
                .toEqual((verticalScrollbar.firstElementChild as HTMLElement).offsetHeight);
        });

        it('Should update view when setting a new expansionState object.', () => {
            const newExpanded = new Map<any, boolean>();
            newExpanded.set('ALFKI', true);
            newExpanded.set('ANTON', true);
            newExpanded.set('AROUT', true);

            expect(grid.tbody.nativeElement.firstElementChild.children.length).toEqual(grid.rowList.length);

            grid.expansionStates = newExpanded;
            fix.detectChanges();

            const gridRows = grid.rowList.toArray();
            const firstDetail = GridFunctions.getMasterRowDetail(gridRows[0]);
            const secondDetail = GridFunctions.getMasterRowDetail(gridRows[2]);
            const thirdDetail = GridFunctions.getMasterRowDetail(gridRows[3]);
            expect(grid.tbody.nativeElement.firstElementChild.children.length).toEqual(grid.rowList.length + 3);
            expect(getDetailAddressText(firstDetail)).toEqual('Obere Str. 57');
            expect(getDetailAddressText(secondDetail)).toEqual('Mataderos 2312');
            expect(getDetailAddressText(thirdDetail)).toEqual('120 Hanover Sq.');
        });

        it('Should update rendered detail templates after grid data is changed.', () => {
            const newExpanded = new Map<any, boolean>();
            newExpanded.set('ALFKI', true);
            newExpanded.set('ANTON', true);
            newExpanded.set('AROUT', true);

            expect(grid.tbody.nativeElement.firstElementChild.children.length).toEqual(grid.rowList.length);

            grid.expansionStates = newExpanded;
            fix.detectChanges();

            const newData = [...grid.data].slice(0, 4);
            newData.splice(1, 1);

            grid.data = newData;
            fix.detectChanges();

            const gridRows = grid.rowList.toArray();
            const firstDetail = GridFunctions.getMasterRowDetail(gridRows[0]);
            const secondDetail = GridFunctions.getMasterRowDetail(gridRows[1]);
            const thirdDetail = GridFunctions.getMasterRowDetail(gridRows[2]);
            expect(grid.tbody.nativeElement.firstElementChild.children.length).toEqual(grid.rowList.length + 3);
            expect(getDetailAddressText(firstDetail)).toEqual('Obere Str. 57');
            expect(getDetailAddressText(secondDetail)).toEqual('Mataderos 2312');
            expect(getDetailAddressText(thirdDetail)).toEqual('120 Hanover Sq.');
        });

        it('Should expand and collapse a row in view by using the expandRow(rowID) and collapseRow(rowID) methods.', async () => {
            grid.expandRow(fix.componentInstance.data[0].ID);
            await wait();
            fix.detectChanges();

            const firstRow = grid.rowList.first;
            let firstRowIconName = GridFunctions.getRowExpandIconName(firstRow);
            expect(grid.expansionStates.size).toEqual(1);
            expect(grid.expansionStates.has(firstRow.key)).toBeTruthy();
            expect(firstRow.expanded).toBeTruthy();
            expect(firstRowIconName).toEqual(EXPANDED_ICON_NAME);

            grid.collapseRow(fix.componentInstance.data[0].ID);
            await wait();
            fix.detectChanges();

            firstRowIconName = GridFunctions.getRowExpandIconName(firstRow);
            expect(grid.expansionStates.get(fix.componentInstance.data[0].ID)).toBeFalsy();
            expect(firstRow.expanded).toBeFalsy();
            expect(firstRowIconName).toEqual(COLLAPSED_ICON_NAME);
        });

        it('Should expand a row out of view by using the collapseRow() method and update expansionStates.', async () => {
            const lastIndex = fix.componentInstance.data.length - 1;
            const lastDataRecID = fix.componentInstance.data[lastIndex].ID;

            grid.expandRow(lastDataRecID);
            await wait();
            fix.detectChanges();

            expect(grid.expansionStates.size).toEqual(1);
            expect(grid.expansionStates.get(lastDataRecID)).toBeTruthy();
        });

        it('Should collapse a row out of view by using the collapseRow() method and update expansionStates.', async () => {
            GridFunctions.setAllExpanded(grid, fix.componentInstance.data);
            await wait();
            fix.detectChanges();

            const lastIndex = fix.componentInstance.data.length - 1;
            const lastDataRecID = fix.componentInstance.data[lastIndex].ID;

            grid.collapseRow(lastDataRecID);
            await wait();
            fix.detectChanges();

            expect(grid.expansionStates.size).toEqual(fix.componentInstance.data.length);
            expect(grid.expansionStates.get(lastDataRecID)).toBeFalsy();
        });

        it('Should toggle a row expand state by using the toggleRow(rowID) method.', async () => {
            grid.toggleRow(fix.componentInstance.data[0].ID);
            await wait();
            fix.detectChanges();

            expect(grid.expansionStates.size).toEqual(1);
            expect(grid.expansionStates.has(grid.rowList.first.key)).toBeTruthy();
            expect(grid.rowList.toArray()[0].expanded).toBeTruthy();

            grid.toggleRow(fix.componentInstance.data[0].ID);
            await wait();
            fix.detectChanges();

            expect(grid.expansionStates.get(fix.componentInstance.data[0].ID)).toBeFalsy();
            expect(grid.rowList.toArray()[0].expanded).toBeFalsy();
        });

        it('Should expand all rows using the expandAll() method and the expansion state should be updated.', async () => {
            grid.expandAll();
            await wait();
            fix.detectChanges();

            expect(grid.expansionStates.size).toEqual(0);
            grid.rowList.toArray().forEach(row => {
                expect(row.expanded).toBeTruthy();
            });
        });

        it('Should collapse all rows using the collapseAll() method and the expansion state should be updated.', async () => {
            GridFunctions.setAllExpanded(grid, fix.componentInstance.data);
            await wait();
            fix.detectChanges();

            grid.rowList.toArray().forEach(row => {
                expect(row.expanded).toBeTruthy();
            });

            grid.collapseAll();
            await wait();
            fix.detectChanges();

            expect(grid.expansionStates.size).toEqual(0);
            grid.rowList.toArray().forEach(row => {
                expect(row.expanded).toBeFalsy();
            });
        });

        it('should allow setting external details template via Input.', () => {
            grid = fix.componentInstance.grid;
            grid.detailTemplate = fix.componentInstance.detailTemplate;
            fix.detectChanges();
            grid.toggleRow(fix.componentInstance.data[0].ID);
            fix.detectChanges();
            const gridRows = grid.rowList.toArray();
            const firstDetail = GridFunctions.getMasterRowDetail(gridRows[0]);
            expect(firstDetail.textContent.trim()).toBe('NEW TEMPLATE');
        });

        it('should allow grids in details view without breaking the column collection of the master grid', () => {
            grid = fix.componentInstance.grid;
            grid.detailTemplate = fix.componentInstance.gridTemplate;
            fix.detectChanges();
            grid.toggleRow(fix.componentInstance.data[0].ID);
            fix.detectChanges();
            expect(grid.unpinnedColumns.map(c => c.field)).toEqual(['ContactName', 'CompanyName']);
            expect(fix.componentInstance.childGrid.first.unpinnedColumns.map(c => c.field)).toEqual(['ColA', 'ColB']);
        });
    });

    describe('Keyboard Navigation ', () => {
        let gridContent: DebugElement;
        beforeEach(async () => {
            fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
            fix.detectChanges();
            grid = fix.componentInstance.grid;
            gridContent = GridFunctions.getGridContent(fix);
            await nextFrame();
            fix.detectChanges();
        });

        it('Should navigate down through a detail view by focusing the whole row and continuing onto the next with arrow down.', () => {
            const targetCellElement = grid.gridAPI.get_cell_by_index(0, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent);
            fix.detectChanges();

            const firstRowDetail = GridFunctions.getMasterRowDetail(grid.rowList.first);
            GridFunctions.verifyMasterDetailRowFocused(firstRowDetail);
            expect(targetCellElement.selected).toBeTruthy();

            UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent);
            fix.detectChanges();

            expect(grid.getCellByColumn(2, 'ContactName').selected).toBeTruthy();
        });

        it('Should navigate down through a detail view partially out of view by scrolling it so it becomes fully visible.', async () => {
            const row = grid.gridAPI.get_row_by_index(4) as IgxGridRowComponent;
            const targetCellElement = grid.gridAPI.get_cell_by_index(4, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent);
            await frames(2);
            fix.detectChanges();

            const detailRow = GridFunctions.getMasterRowDetail(row);
            GridFunctions.verifyMasterDetailRowFocused(detailRow);
            expect(GridFunctions.elementInGridView(grid, detailRow)).toBeTruthy();
        });

        it('Should navigate down through a detail view completely out of view by scrolling to it.', async () => {
            grid.navigateTo(6, 0);
            await frames(2);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();

            const row = grid.gridAPI.get_row_by_index(6) as IgxGridRowComponent;
            const targetCellElement = grid.gridAPI.get_cell_by_index(6, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent);
            await frames(2);
            fix.detectChanges();

            await frames(2);
            fix.detectChanges();

            const detailRow = GridFunctions.getMasterRowDetail(row);
            GridFunctions.verifyMasterDetailRowFocused(detailRow);
            expect(GridFunctions.elementInGridView(grid, detailRow)).toBeTruthy();
        });

        it('Should navigate up through a detail view by focusing the whole row and continuing onto the next with arrow up.', () => {
            const prevRow = grid.gridAPI.get_row_by_index(0) as IgxGridRowComponent;
            const targetCellElement = grid.gridAPI.get_cell_by_index(2, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent);
            fix.detectChanges();

            const detailRow = GridFunctions.getMasterRowDetail(prevRow);
            GridFunctions.verifyMasterDetailRowFocused(detailRow);
            expect(targetCellElement.selected).toBeTruthy();

            UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent);
            fix.detectChanges();

            expect(prevRow.cells.toArray()[0].selected).toBeTruthy();
        });

        it('Should navigate up through a detail view partially out of view by scrolling it so it becomes fully visible.', async () => {
            grid.verticalScrollContainer.addScrollTop(90);
            await frames(2);
            fix.detectChanges();

            const row = grid.gridAPI.get_row_by_index(2);
            const targetCellElement = grid.gridAPI.get_cell_by_index(2, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent);
            await frames(2);
            fix.detectChanges();

            const detailRow = row.nativeElement.parentElement.previousElementSibling.children[0] as HTMLElement;
            GridFunctions.verifyMasterDetailRowFocused(detailRow);
            expect(GridFunctions.elementInGridView(grid, detailRow)).toBeTruthy();
        });

        it('Should navigate up through a detail view completely out of view by scrolling to it.', async () => {
            grid.verticalScrollContainer.addScrollTop(170);
            await frames(2);
            fix.detectChanges();

            let row = grid.gridAPI.get_row_by_index(2);
            const targetCellElement = grid.gridAPI.get_cell_by_index(2, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent);
            await frames(2);
            fix.detectChanges();

            row = grid.gridAPI.get_row_by_index(2);
            const detailRow = row.nativeElement.parentElement.previousElementSibling.children[0] as HTMLElement;
            GridFunctions.verifyMasterDetailRowFocused(detailRow);
            expect(GridFunctions.elementInGridView(grid, detailRow)).toBeTruthy();
        });

        it('Should expand and collapse using Alt + Right/Down and Alt + Left/Up without losing focus on current row.', async () => {
            const row = grid.gridAPI.get_row_by_index(0) as IgxGridRowComponent;
            const targetCellElement = grid.gridAPI.get_cell_by_index(0, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();
            expect(targetCellElement.active).toBeTruthy();

            // collapse with alt + arrowup
            UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent, true);
            await nextFrame();
            fix.detectChanges();
            expect(row.expanded).toBeFalsy();
            expect(targetCellElement.active).toBeTruthy();

            // expand with alt + ArrowDown
            UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent, true);
            await nextFrame();
            fix.detectChanges();
            expect(row.expanded).toBeTruthy();
            expect(targetCellElement.active).toBeTruthy();

            // collapse with alt + arrowleft
            UIInteractions.triggerEventHandlerKeyDown('ArrowLeft', gridContent, true);
            await nextFrame();
            fix.detectChanges();
            expect(row.expanded).toBeFalsy();
            expect(targetCellElement.active).toBeTruthy();

            // expand with alt + arrowright
            UIInteractions.triggerEventHandlerKeyDown('ArrowRight', gridContent, true);
            await nextFrame();
            fix.detectChanges();
            expect(row.expanded).toBeTruthy();
            expect(targetCellElement.active).toBeTruthy();
        });

        it(`Should expand and collapse using Alt + Right/Down and Alt + Left/Up
            at the bottom of the grid without losing focus.`, async () => {
            // navigate to last
            grid.verticalScrollContainer.scrollTo(grid.verticalScrollContainer.igxForOf.length - 1);
            await frames(2);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();
            const row = grid.gridAPI.get_row_by_index(52) as IgxGridRowComponent;
            const targetCellElement = grid.gridAPI.get_cell_by_index(52, 'ContactName');

            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();
            expect(targetCellElement.active).toBeTruthy();

            // collapse with alt + arrowup
            UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent, true);
            await frames(2);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();

            expect(row.expanded).toBeFalsy();
            let targetCellElement2 = grid.getCellByColumn(52, 'ContactName');
            expect(targetCellElement2.active).toBeTruthy();

            // expand with alt + ArrowDown
            UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent, true);
            await frames(2);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();

            expect(row.expanded).toBeTruthy();
            targetCellElement2 = grid.getCellByColumn(52, 'ContactName');
            expect(targetCellElement2.active).toBeTruthy();
        });

        it('Should navigate to the correct row/cell when using the navigateTo method in a grid with expanded detail views.', async () => {
            // all rows are expanded, so the data view alternates master (even index) and detail (odd index) records
            expect(grid.dataView[20].detailsData).toBeUndefined();
            expect(grid.dataView[21].detailsData).toBe(grid.dataView[20]);
            // the target rows are initially outside of the viewport
            expect(grid.gridAPI.get_row_by_index(20)).toBeFalsy();

            // navigate to a master row's cell - the callback is executed once the cell is in view
            let args: any;
            grid.navigateTo(20, 0, (cbArgs) => args = cbArgs);
            await vi.waitFor(() => {
                fix.detectChanges();
                expect(args).toBeDefined();
            });

            expect(args.target.row.index).toBe(20);
            const row = grid.gridAPI.get_row_by_index(20) as IgxGridRowComponent;
            expect(row).toBeTruthy();
            expect(row.key).toBe(grid.dataView[20]['ID']);
            expect(GridFunctions.elementInGridView(grid, row.nativeElement)).toBeTruthy();
            expect(GridFunctions.elementInGridView(grid, grid.gridAPI.get_cell_by_index(20, 'ContactName').nativeElement)).toBeTruthy();

            // the master row is scrolled into view at the bottom edge, so its detail view is not yet visible
            const initialDetail = GridFunctions.getMasterRowDetail(row);
            expect(!initialDetail || !GridFunctions.elementInGridView(grid, initialDetail)).toBe(true);

            // navigate to the detail view of the same row - it should be scrolled into view
            grid.navigateTo(21, 0);
            await vi.waitFor(() => {
                fix.detectChanges();
                const masterRow = grid.gridAPI.get_row_by_index(20) as IgxGridRowComponent;
                expect(masterRow).toBeTruthy();
                const detailRow = GridFunctions.getMasterRowDetail(masterRow);
                expect(detailRow).toBeTruthy();
                expect(detailRow.getAttribute('data-rowindex')).toBe('21');
                expect(GridFunctions.elementInGridView(grid, detailRow)).toBeTruthy();
            });
        });

        it('Should navigate to the last data cell in the grid using Ctrl + End.', async () => {
            setupGridScrollDetection(fix, grid);
            const targetCellElement = grid.gridAPI.get_cell_by_index(0, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            await nextFrame();
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('End', gridContent, false, false, true);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();

            const lastRow = grid.gridAPI.get_row_by_index(52);
            expect(lastRow).not.toBeUndefined();
            expect(GridFunctions.elementInGridView(grid, lastRow.nativeElement)).toBeTruthy();
            expect((lastRow.cells as QueryList<CellType>).last.active).toBeTruthy();
            clearGridSubs();
        });

        it('Should navigate to the first data cell in the grid using Ctrl + Home.', async () => {
            setupGridScrollDetection(fix, grid);
            grid.verticalScrollContainer.scrollTo(grid.verticalScrollContainer.igxForOf.length - 1);
            await frames(2);
            fix.detectChanges();

            const targetCellElement = grid.gridAPI.get_cell_by_index(52, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('Home', gridContent, false, false, true);
            await frames(2);
            fix.detectChanges();

            const fRow = grid.gridAPI.get_row_by_index(0);
            expect(fRow).not.toBeUndefined();
            expect(GridFunctions.elementInGridView(grid, fRow.nativeElement)).toBeTruthy();
            expect((fRow.cells as QueryList<CellType>).first.active).toBeTruthy();
            clearGridSubs();
        });

        it('Should navigate to the last data row using Ctrl + ArrowDown when all rows are expanded.', async () => {
            setupGridScrollDetection(fix, grid);
            const targetCellElement = grid.gridAPI.get_cell_by_index(0, 'ContactName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent, false, false, true);
            await frames(2);
            fix.detectChanges();
            await frames(2);
            fix.detectChanges();

            const lastRow = grid.gridAPI.get_row_by_index(52);
            expect(lastRow).not.toBeUndefined();
            expect(GridFunctions.elementInGridView(grid, lastRow.nativeElement)).toBeTruthy();
            expect((lastRow.cells as QueryList<CellType>).first.active).toBeTruthy();
            clearGridSubs();
        });

        it('Should navigate to the first data row using Ctrl + ArrowUp when all rows are expanded.', async () => {
            fix.autoDetectChanges();
            setupGridScrollDetection(fix, grid);
            grid.verticalScrollContainer.scrollTo(grid.verticalScrollContainer.igxForOf.length - 1);
            await frames(2);
            fix.detectChanges();

            const targetCellElement = grid.gridAPI.get_cell_by_index(52, 'CompanyName');
            UIInteractions.simulateClickAndSelectEvent(targetCellElement);
            fix.detectChanges();

            UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent, false, false, true);
            await waitForActiveNodeChange(grid);
            fix.detectChanges();

            const fRow = grid.gridAPI.get_row_by_index(0);
            expect(fRow).not.toBeUndefined();
            expect(GridFunctions.elementInGridView(grid, fRow.nativeElement)).toBeTruthy();
            expect((fRow.cells as QueryList<CellType>).last.active).toBeTruthy();
            clearGridSubs();
        });

        it(`Should navigate to the first/last row when using Ctrl+ArrowUp/ArrowDown
                and focus is on the detail row container.`, async () => {
            // Focus first cell
            let row = grid.gridAPI.get_row_by_index(0);
            let detailRow = GridFunctions.getMasterRowDetail(row);
            UIInteractions.simulateClickAndSelectEvent(detailRow);
            fix.detectChanges();

            GridFunctions.verifyMasterDetailRowFocused(detailRow);

            UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent, false, false, true);
            await frames(2);
            fix.detectChanges();

            row = grid.gridAPI.get_row_by_index(0);
            detailRow = GridFunctions.getMasterRowDetail(row);
            GridFunctions.verifyMasterDetailRowFocused(detailRow);

            // Got to details row
            UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent, false, false, true);
            await frames(2);
            fix.detectChanges();

            row = grid.gridAPI.get_row_by_index(0);
            detailRow = GridFunctions.getMasterRowDetail(row);
            GridFunctions.verifyMasterDetailRowFocused(detailRow);
        });

        it('Should not navigate if keydown is done on an element inside the details template.', () => {
            const detailRow = GridFunctions.getMasterRowDetailDebug(fix, grid.rowList.first);
            const input = detailRow.query(By.css('input[name="Comment"]'));
            input.nativeElement.focus();
            UIInteractions.triggerEventHandlerKeyDown('ArrowDown', input);

            fix.detectChanges();
            expect(document.activeElement).toBe(input.nativeElement);
        });
    });

    describe('Integration', () => {
        describe('Paging', () => {
            it('Should not take into account expanded detail views as additional records.', async () => {
                fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
                grid = fix.componentInstance.grid;
                fix.detectChanges();

                fix.componentInstance.paging = true;
                fix.detectChanges();

                grid.expandRow(fix.componentInstance.data[0].ID);
                fix.detectChanges();

                const initialTotalRecords = grid.pagingState.metadata.countRecords;
                expect(grid.pagingState.metadata.countRecords).toEqual(initialTotalRecords);
            });

            it('Should persist template state after paging to a page with fewer records and paging back.', async () => {
                fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
                fix.componentInstance.perPage = 5;
                grid = fix.componentInstance.grid;
                fix.detectChanges();

                fix.componentInstance.paging = true;
                fix.detectChanges();

                grid.expandRow(fix.componentInstance.data[4].ID);
                fix.detectChanges();

                // click the template checkbox
                let checkbox = fix.debugElement.query(By.directive(IgxCheckboxComponent));
                checkbox.componentInstance.checked = !checkbox.componentInstance.checked;
                fix.detectChanges();

                // go to last page that doesn't contain this view
                grid.page = grid.pagingState.metadata.countPages - 1;
                fix.detectChanges();

                // go back to first page
                grid.page = 0;
                fix.detectChanges();

                // check checkbox state
                checkbox = fix.debugElement.query(By.directive(IgxCheckboxComponent));
                expect(checkbox.componentInstance.checked).toBeTruthy();
            });
        });

        describe('Hiding', () => {
            it('Should set the expand/collapse icon to the new first visible column when hiding the first column.', async () => {
                fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
                grid = fix.componentInstance.grid;
                fix.detectChanges();

                grid.columnList.first.hidden = true;
                fix.detectChanges();

                expect(grid.rowList.first.cells.first instanceof IgxGridExpandableCellComponent).toBeTruthy();
            });
        });

        describe('Expandable cell', () => {
            beforeEach(async () => {
                fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
                grid = fix.componentInstance.grid;
                fix.detectChanges();
                await nextFrame();
            });

            it('Should autosize the column with the expand indicator to fit both the indicator and the content.', () => {
                const column = grid.getColumnByName('ContactName');
                expect(column.width).toBe('400px');

                // size by the cells content only
                column.autosizeHeader = false;
                column.autosize();
                fix.detectChanges();

                const expandableCell = grid.gridAPI.get_cell_by_index(0, 'ContactName') as IgxGridExpandableCellComponent;
                const indicatorWidth = (expandableCell.nativeElement.querySelector('.igx-grid__tree-grouping-indicator') as HTMLElement).offsetWidth;
                expect(parseFloat(column.width)).toBeLessThan(400);
                expect(parseFloat(column.width)).toBeGreaterThan(indicatorWidth);
            });

            it('Should commit the edit value of the cell in edit mode when the expand indicator receives focus.', () => {
                const column = grid.getColumnByName('CompanyName');
                column.editable = true;
                fix.detectChanges();

                const editedCell = grid.gridAPI.get_cell_by_index(0, 'CompanyName');
                UIInteractions.simulateDoubleClickAndSelectEvent(editedCell);
                fix.detectChanges();
                expect(grid.crudService.cellInEditMode).toBe(true);

                grid.crudService.cell.editValue = 'Updated Company';
                const expandableCell = grid.gridAPI.get_cell_by_index(0, 'ContactName') as IgxGridExpandableCellComponent;
                const indicator = expandableCell.nativeElement.querySelector('.igx-grid__tree-grouping-indicator');
                indicator.dispatchEvent(new FocusEvent('focus'));
                fix.detectChanges();

                expect(grid.data[0].CompanyName).toBe('Updated Company');
            });
        });

        describe('Pinning', () => {
            beforeEach(async () => {
                fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
                grid = fix.componentInstance.grid;
                fix.detectChanges();
            });

            it('Should keep/move the expand/collapse icon to the correct column when pinning the first column or another one.', () => {
                grid.columnList.last.pin();
                fix.detectChanges();

                expect(grid.rowList.first.cells.first instanceof IgxGridExpandableCellComponent).toBeTruthy();

                grid.pinnedColumns[0].unpin();
                fix.detectChanges();

                expect(grid.rowList.first.cells.first instanceof IgxGridExpandableCellComponent).toBeTruthy();
            });

            it('Should render detail view correctly when expanding a master row and there are pinned columns.', () => {
                grid.columnList.last.pin();
                grid.expandRow(fix.componentInstance.data[0].ID);
                fix.detectChanges();

                const firstRowDetail = GridFunctions.getMasterRowDetail(grid.rowList.first);
                expect(getDetailAddressText(firstRowDetail)).toEqual('Obere Str. 57');
                expect(firstRowDetail.querySelector(HIERARCHICAL_INDENT_CLASS)).toBeDefined();
            });
        });

        describe('Column Moving', () => {
            beforeEach(async () => {
                fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
                grid = fix.componentInstance.grid;
                fix.detectChanges();
            });

            it('Should keep the expand/collapse icon in the first column, even when moving a column in first place.', async () => {
                grid.moveColumn(grid.columnList.last, grid.columnList.first);
                await fix.whenStable();
                fix.detectChanges();

                expect(grid.rowList.first.cells.first instanceof IgxGridExpandableCellComponent).toBeTruthy();
            });

            it('Should keep the expand/collapse icon in the first column, even when moving a column out of first place.', async () => {
                grid.moveColumn(grid.columnList.first, grid.columnList.last);
                await fix.whenStable();
                fix.detectChanges();

                expect(grid.rowList.first.cells.first instanceof IgxGridExpandableCellComponent).toBeTruthy();
            });
        });

        describe('Cell Selection', () => {
            beforeEach(async () => {
                fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
                grid = fix.componentInstance.grid;
                fix.detectChanges();
            });

            it('Should exclude expanded detail views when doing range cell selection', async () => {
                grid.expandRow(fix.componentInstance.data[2].ID);
                const selectionChangeSpy = vi.spyOn(grid.rangeSelected, 'emit');
                const startCell = grid.gridAPI.get_cell_by_index(1, 'ContactName');
                const endCell = grid.gridAPI.get_cell_by_index(6, 'CompanyName');
                const range = { rowStart: 1, rowEnd: 6, columnStart: 0, columnEnd: 1 };

                UIInteractions.simulatePointerOverElementEvent('pointerdown', startCell.nativeElement);
                startCell.nativeElement.dispatchEvent(new Event('click'));
                grid.cdr.detectChanges();

                expect(startCell.active).toBe(true);

                for (let i = 2; i < 6; i++) {
                    const cell = grid.gridAPI.get_cell_by_index(i, 'ContactName');
                    if (!cell) {
                        UIInteractions.simulatePointerOverElementEvent('pointerenter', fix.debugElement.query(By.css('.addressArea')).nativeElement);
                        continue;
                    }
                    UIInteractions.simulatePointerOverElementEvent('pointerenter', cell.nativeElement);
                    grid.cdr.detectChanges();
                }
                UIInteractions.simulatePointerOverElementEvent('pointerenter', endCell.nativeElement);
                UIInteractions.simulatePointerOverElementEvent('pointerup', endCell.nativeElement);
                GridSelectionFunctions.verifyCellsRegionSelected(grid, 1, 2, 0, 1, true);
                GridSelectionFunctions.verifyCellsRegionSelected(grid, 4, 5, 0, 1, true);
                grid.cdr.detectChanges();

                expect(startCell.active).toBe(true);

                const rowDetail = GridFunctions.getMasterRowDetail(grid.rowList.toArray()[2]);
                expect(selectionChangeSpy).toHaveBeenCalledTimes(1);
                expect(selectionChangeSpy).toHaveBeenCalledWith(range);
                expect(rowDetail.querySelector('[class*="selected"]')).toBeNull();
            });

            it('getSelectedData should return correct values when there are master details', async () => {
                const range = { rowStart: 0, rowEnd: 5, columnStart: 'ContactName', columnEnd: 'ContactName' };
                const expectedData = [
                    { ContactName: 'Maria Anders' },
                    { ContactName: 'Ana Trujillo' },
                    { ContactName: 'Antonio Moreno' }
                ];
                grid.expandAll();
                await fix.whenStable();
                fix.detectChanges();

                grid.selectRange(range);
                fix.detectChanges();
                expect(grid.getSelectedData()).toEqual(expectedData);
            });

            it('getSelectedData should return correct values when there are master details and paging is enabled', async () => {
                const range = { rowStart: 0, rowEnd: 5, columnStart: 'ContactName', columnEnd: 'ContactName' };
                const expectedDataFromSecondPage = [
                    { ContactName: 'Hanna Moos' },
                    { ContactName: 'Frédérique Citeaux' },
                    { ContactName: 'Martín Sommer' }
                ];
                fix.componentInstance.paging = true;
                fix.detectChanges();
                grid.paginator.perPage = 5;
                fix.detectChanges();
                await fix.whenStable();
                grid.paginator.paginate(1);
                fix.detectChanges();
                await fix.whenStable();

                grid.expandAll();
                await fix.whenStable();
                fix.detectChanges();

                grid.selectRange(range);
                fix.detectChanges();
                expect(grid.getSelectedData()).toEqual(expectedDataFromSecondPage);

                const expectedDataFromThirdPage = [
                    { ContactName: 'Victoria Ashworth' },
                    { ContactName: 'Patricio Simpson' },
                    { ContactName: 'Francisco Chang' }
                ];
                grid.paginator.paginate(2);
                fix.detectChanges();
                await fix.whenStable();

                grid.expandAll();
                await fix.whenStable();
                fix.detectChanges();

                grid.selectRange(range);
                fix.detectChanges();
                expect(grid.getSelectedData()).toEqual(expectedDataFromThirdPage);
            });
        });

        describe('Row Selection', () => {
            beforeEach(async () => {
                fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
                grid = fix.componentInstance.grid;
                fix.componentInstance.rowSelectable = true;
                fix.detectChanges();
            });

            it('Should not render row selection checkbox for detail views.', () => {
                grid.expandRow(fix.componentInstance.data[2].ID);
                fix.detectChanges();
                const rowDetail = GridFunctions.getMasterRowDetail(grid.rowList.toArray()[2]);
                expect(GridSelectionFunctions.getRowCheckboxDiv(rowDetail)).toBeNull();
            });

            it('Should highlight only the master row when selecting it and not the detail row.', () => {
                grid.expandRow(fix.componentInstance.data[2].ID);
                fix.detectChanges();

                const row = grid.rowList.toArray()[2];
                GridSelectionFunctions.rowCheckboxClick(row);
                fix.detectChanges();

                const rowDetail = GridFunctions.getMasterRowDetail(row);
                expect(row.nativeElement.classList).toContain(SELECTED_ROW_CLASS_NAME);
                expect(rowDetail.querySelector('[class*="selected"]')).toBeNull();
            });
        });

        describe('Search', () => {
            it('Should scroll to the correct parent rows when searching in a grid with expanded detail views.', async () => {
                fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
                fix.detectChanges();
                await wait();
                fix.detectChanges();
                grid = fix.componentInstance.grid;

                grid.findNext('Paolo');
                await frames(2);
                fix.detectChanges();
                let row = grid.gridAPI.get_row_by_index(52);
                expect(row).not.toBeNull();
                GridFunctions.elementInGridView(grid, row.nativeElement);
                grid.findPrev('Maria');
                await frames(2);
                fix.detectChanges();

                row = grid.gridAPI.get_row_by_index(0);
                expect(row).not.toBeNull();
                GridFunctions.elementInGridView(grid, row.nativeElement);
            });
        });

        describe('Updating', () => {
            beforeEach(async () => {
                fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
                fix.detectChanges();
                await wait();
                fix.detectChanges();

                grid = fix.componentInstance.grid;
            });

            it('Should remove expanded detail view after deleting its parent row.', () => {
                let detailViews = GridFunctions.getAllMasterRowDetailDebug(fix);
                expect(detailViews[0].context.index).toBe(1);
                grid.deleteRow('ALFKI');
                fix.detectChanges();
                const row = grid.getRowByKey('ALFKI');
                expect(row).toBeUndefined();
                detailViews = GridFunctions.getAllMasterRowDetailDebug(fix);
                expect(detailViews[0].context.index).toBe(1);
                expect(detailViews[0].context.templateID.type).toBe('detailRow');
                expect(detailViews[0].context.templateID.id).toBe('ANATR');
            });

            it('Should be able to expand detail view of newly added row.', async () => {
                grid.addRow({ ID: '123', CompanyName: 'Test', ContactName: 'Test', Address: 'Test Address' });
                fix.detectChanges();
                // scroll to bottom
                grid.verticalScrollContainer.scrollTo(grid.verticalScrollContainer.igxForOf.length - 1);
                await frames(2);
                fix.detectChanges();
                await frames(2);
                fix.detectChanges();

                // check row can be expanded
                const lastRow = grid.rowList.last;
                GridFunctions.toggleMasterRow(fix, lastRow);
                await frames(2);
                fix.detectChanges();
                expect(lastRow.expanded).toBeTruthy();
                const lastRowDetail = GridFunctions.getMasterRowDetail(grid.rowList.last);
                expect(getDetailAddressText(lastRowDetail)).toEqual('Test Address');
            });

        });

        describe('Sorting', () => {
            it('Should rearrange detail views to their correct parents after sorting.', async () => {
                fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
                fix.detectChanges();
                await wait();
                fix.detectChanges();
                grid = fix.componentInstance.grid;

                grid.sort({ fieldName: 'ContactName', dir: SortingDirection.Desc, ignoreCase: true });
                fix.detectChanges();

                let row = grid.rowList.first;
                let detailRow = GridFunctions.getMasterRowDetail(row);

                expect(row.data['ContactName']).toBe('Yang Wang');
                expect(getDetailAddressText(detailRow)).toEqual(row.data['Address']);

                row = grid.rowList.toArray()[1];
                detailRow = GridFunctions.getMasterRowDetail(row);
                expect(row.data['ContactName']).toBe('Victoria Ashworth');
                expect(getDetailAddressText(detailRow)).toEqual(row.data['Address']);
            });
        });

        describe('Filtering', () => {
            it('Should persist template state after filtering out the whole data and removing the filter.', async () => {
                fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
                fix.detectChanges();
                await fix.whenStable();
                fix.detectChanges();
                grid = fix.componentInstance.grid;

                let checkbox = fix.debugElement.query(By.directive(IgxCheckboxComponent));
                checkbox.componentInstance.checked = !checkbox.componentInstance.checked;
                fix.detectChanges();

                // check checkbox state
                checkbox = fix.debugElement.query(By.directive(IgxCheckboxComponent));
                expect(checkbox.componentInstance.checked).toBeTruthy();

                grid.filter('ContactName', 'NonExistingName', IgxStringFilteringOperand.instance().condition('equals'), true);
                fix.detectChanges();
                await fix.whenStable();
                expect(grid.rowList.length).toBe(0);

                grid.clearFilter();
                fix.detectChanges();
                await fix.whenStable();

                // check checkbox state is persisted.
                checkbox = fix.debugElement.query(By.directive(IgxCheckboxComponent));
                expect(checkbox.componentInstance.checked).toBeTruthy();
            });
        });

        describe('Multi-row layout', () => {
            beforeEach(async () => {
                fix = TestBed.createComponent(MRLMasterDetailComponent);
                fix.detectChanges();
                grid = fix.componentInstance.grid;

                GridFunctions.toggleMasterRow(fix, grid.rowList.first);
                fix.detectChanges();
            });

            it('Should render expand/collapse icon in the column with visible index 0.', () => {
                const cell = grid.gridAPI.get_cell_by_key('ALFKI', 'CompanyName');
                expect(cell instanceof IgxGridExpandableCellComponent).toBeTruthy();
                const iconName = cell.nativeElement.querySelector('igx-icon').textContent;
                expect(iconName).toEqual(EXPANDED_ICON_NAME);
                const firstRowDetail = GridFunctions.getMasterRowDetail(grid.rowList.first);
                expect(getDetailAddressText(firstRowDetail)).toEqual('Obere Str. 57');
            });

            it('Should expand detail view without breaking multi-row layout.', () => {
                // check row order
                const rows = fix.debugElement.queryAll(By.css(ROW_TAG));
                const detailViews = GridFunctions.getAllMasterRowDetailDebug(fix);
                expect(detailViews.length).toBe(1);

                expect(rows[0].context.index).toBe(0);
                expect(detailViews[0].context.index).toBe(1);
                expect(rows[1].context.index).toBe(2);
            });

            it(`Should navigate down through a detail view by focusing the whole row and continuing
            onto the next with arrow down in multi-row layout grid.`, async () => {
                const gridContent = GridFunctions.getGridContent(fix);
                const targetCellElement = grid.gridAPI.get_cell_by_index(0, 'ContactName');
                UIInteractions.simulateClickAndSelectEvent(targetCellElement);
                fix.detectChanges();

                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent);
                await nextFrame();
                fix.detectChanges();

                let targetCellElement2 = grid.getCellByColumn(0, 'Address');
                expect(targetCellElement2.active).toBeTruthy();

                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent);
                await nextFrame();
                fix.detectChanges();

                const firstRowDetail = GridFunctions.getMasterRowDetail(grid.rowList.first);
                GridFunctions.verifyMasterDetailRowFocused(firstRowDetail);

                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent);
                await nextFrame();
                fix.detectChanges();

                targetCellElement2 = grid.getCellByColumn(2, 'CompanyName');
                expect(grid.gridAPI.get_cell_by_index(2, 'CompanyName').active).toBeTruthy();
            });

            it(`Should navigate up through a detail view by
            focusing the whole row and continuing onto the next with arrow up in multi-row layout grid.`, async () => {
                const gridContent = GridFunctions.getGridContent(fix);
                const targetCellElement = grid.gridAPI.get_cell_by_index(2, 'ContactName');
                UIInteractions.simulateClickAndSelectEvent(targetCellElement);
                fix.detectChanges();

                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent);
                await nextFrame();
                fix.detectChanges();

                let targetCellElement2 = grid.getCellByColumn(2, 'CompanyName');
                expect(targetCellElement2.active).toBeTruthy();

                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent);
                await nextFrame();
                fix.detectChanges();

                const firstRowDetail = GridFunctions.getMasterRowDetail(grid.rowList.first);
                GridFunctions.verifyMasterDetailRowFocused(firstRowDetail);

                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent);
                await nextFrame();
                fix.detectChanges();

                targetCellElement2 = grid.getCellByColumn(0, 'Address');
                expect(grid.gridAPI.get_cell_by_index(0, 'Address').active).toBeTruthy();
            });
        });

        describe('GroupBy', () => {
            beforeEach(async () => {
                fix = TestBed.createComponent(DefaultGridMasterDetailComponent);
                fix.detectChanges();

                grid = fix.componentInstance.grid;
                // Keep the body height independent of the native scrollbar size (0 when the browser hides scrollbars),
                // so that the number of rendered rows is the same as when a horizontal scrollbar is shown.
                fix.componentInstance.height = (470 + grid.scrollSize) + 'px';
                grid.getColumnByName('ContactName').hasSummary = true;
                fix.detectChanges();

                grid.summaryCalculationMode = GridSummaryCalculationMode.childLevelsOnly;
                grid.groupingExpressions =
                    [{ fieldName: 'CompanyName', dir: SortingDirection.Asc, ignoreCase: false }];
                fix.detectChanges();
            });

            it(`Should correctly position summary rows when summary row position is bottom
            after grouping by and detail views for the group rows are expanded.`, async () => {
                grid.expandAll();
                await wait();
                fix.detectChanges();

                const allRows = [...grid.tbody.nativeElement.firstElementChild.children].map(x=> x.children[0]);
                expect(allRows.length).toBe(8);
                expect(allRows[0].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[1].tagName.toLowerCase()).toBe(ROW_TAG);
                expect(allRows[2].tagName.toLowerCase()).toBe('div');
                expect(allRows[2].getAttribute('detail')).toBe('true');
                expect(allRows[3].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
                expect(allRows[4].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[5].tagName.toLowerCase()).toBe(ROW_TAG);
                expect(allRows[6].tagName.toLowerCase()).toBe('div');
                expect(allRows[6].getAttribute('detail')).toBe('true');
                expect(allRows[7].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
            });

            it(`Should correctly position summary rows when summary row position is top
            after grouping by and detail views for the group rows are expanded.`, async () => {
                grid.expandAll();
                await wait();
                fix.detectChanges();

                grid.summaryPosition = GridSummaryPosition.top;
                fix.detectChanges();

                const allRows = [...grid.tbody.nativeElement.firstElementChild.children].map(x=> x.children[0]);
                expect(allRows.length).toBe(8);
                expect(allRows[0].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[1].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
                expect(allRows[2].tagName.toLowerCase()).toBe(ROW_TAG);
                expect(allRows[3].tagName.toLowerCase()).toBe('div');
                expect(allRows[3].getAttribute('detail')).toBe('true');
                expect(allRows[4].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[5].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
                expect(allRows[6].tagName.toLowerCase()).toBe(ROW_TAG);
                expect(allRows[7].tagName.toLowerCase()).toBe('div');
                expect(allRows[7].getAttribute('detail')).toBe('true');
            });

            it(`Should correctly position summary rows when summary row position is top
            after grouping by and detail views for the group rows are collapsed.`, () => {
                grid.summaryPosition = GridSummaryPosition.top;
                fix.detectChanges();
                const allRows = [...grid.tbody.nativeElement.firstElementChild.children].map(x=> x.children[0]);
                expect(allRows.length).toBe(9);
                expect(allRows[0].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[1].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
                expect(allRows[2].tagName.toLowerCase()).toBe(ROW_TAG);
                expect(allRows[3].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[4].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
                expect(allRows[5].tagName.toLowerCase()).toBe(ROW_TAG);
                expect(allRows[6].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[7].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
                expect(allRows[8].tagName.toLowerCase()).toBe(ROW_TAG);
            });

            it(`Should correctly position summary rows when summary
            row position is bottom after grouping by and detail views for the group rows are collapsed.`, () => {
                const allRows = [...grid.tbody.nativeElement.firstElementChild.children].map(x=> x.children[0]);
                expect(allRows.length).toBe(9);
                expect(allRows[0].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[1].tagName.toLowerCase()).toBe(ROW_TAG);
                expect(allRows[2].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
                expect(allRows[3].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[4].tagName.toLowerCase()).toBe(ROW_TAG);
                expect(allRows[5].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
                expect(allRows[6].tagName.toLowerCase()).toBe(GROUP_ROW_TAG);
                expect(allRows[7].tagName.toLowerCase()).toBe(ROW_TAG);
                expect(allRows[8].tagName.toLowerCase()).toBe(SUMMARY_ROW_TAG);
            });
        });
    });

    describe('Destroy', () => {
        it('Should destroy detached detail views when the grid is destroyed', async () => {
            DetailProbeComponent.created = 0;
            DetailProbeComponent.destroyed = 0;
            fix = TestBed.createComponent(DetailProbeGridComponent);
            fix.detectChanges();
            await fix.whenStable();
            grid = fix.componentInstance.grid;

            // Filtering shrinks the row chunk: trailing row views die and detach their detail views.
            grid.filter('ID', 'ALFKI', IgxStringFilteringOperand.instance().condition('equals'), true);
            fix.detectChanges();
            await fix.whenStable();

            fix.destroy();

            expect(DetailProbeComponent.created).toBeGreaterThan(1);
            expect(DetailProbeComponent.destroyed).toBe(DetailProbeComponent.created);
        });

        const aliveDetailViews = () => DetailProbeComponent.created - DetailProbeComponent.destroyed;
        const renderedDetailViews = () => fix.debugElement.queryAll(By.directive(DetailProbeComponent)).length;
        const firstDetailCheckbox = (): IgxCheckboxComponent => GridFunctions.getMasterRowDetailDebug(fix, grid.rowList.first)
            .query(By.directive(IgxCheckboxComponent)).componentInstance;
        const copyRecords = (records: any[]) => records.map(record => ({ ...record }));

        const createProbeGrid = async (setup?: (component: DetailProbeGridComponent) => void) => {
            DetailProbeComponent.created = 0;
            DetailProbeComponent.destroyed = 0;
            fix = TestBed.createComponent(DetailProbeGridComponent);
            setup?.(fix.componentInstance);
            fix.detectChanges();
            await fix.whenStable();
            grid = fix.componentInstance.grid;

            // Expanded by default, so records that are new to the grid are expanded too.
            grid.expandAll();
            fix.detectChanges();
            await fix.whenStable();
        };

        const setData = async (data: any[]) => {
            fix.componentInstance.data = data;
            fix.detectChanges();
            await fix.whenStable();
        };

        it('Should destroy the detail view of a deleted row that filtering hides', async () => {
            await createProbeGrid();
            const hiddenID = fix.componentInstance.data[0].ID;
            // Collapsed rows keep their detail views, and the rendered rows have no detail rows to recreate.
            grid.collapseAll();
            grid.filter('ID', hiddenID, IgxStringFilteringOperand.instance().condition('doesNotEqual'), true);
            fix.detectChanges();
            await fix.whenStable();
            const destroyed = DetailProbeComponent.destroyed;

            // The rendered rows stay the same.
            grid.deleteRow(hiddenID);
            fix.detectChanges();
            await fix.whenStable();

            expect(DetailProbeComponent.destroyed).toBe(destroyed + 1);
        });

        it('Should destroy the detail views of records removed in place when the rows change', async () => {
            await createProbeGrid();

            // The data keeps its reference, so only the rows that render the sorted data show the removal.
            fix.componentInstance.data.splice(0, 3);
            grid.sort({ fieldName: 'ID', dir: SortingDirection.Desc, ignoreCase: true });
            fix.detectChanges();
            await fix.whenStable();

            expect(DetailProbeComponent.destroyed).toBe(3);
        });

        it('Should create a new detail view for a removed record that comes back', async () => {
            await createProbeGrid();
            const records = fix.componentInstance.data;
            // A collapsed row keeps its detail view detached in the outlet that created it.
            grid.collapseRow(records[0].ID);
            fix.detectChanges();
            await fix.whenStable();
            await setData(records.slice(1));
            expect(DetailProbeComponent.destroyed).toBe(1);

            await setData(records);
            grid.expandRow(records[0].ID);
            fix.detectChanges();
            await fix.whenStable();

            expect(GridFunctions.getMasterRowDetailDebug(fix, grid.rowList.first)
                .query(By.directive(DetailProbeComponent))).not.toBeNull();
        });

        it('Should keep the detail views of records that leave the loaded chunk with remote virtualization', async () => {
            let records: any[] = [];
            await createProbeGrid(component => {
                records = component.data;
                component.data = records.slice(0, 8);
            });
            // With remote virtualization the data holds only the loaded chunk of the records.
            grid.totalItemCount = records.length;
            fix.detectChanges();
            await fix.whenStable();
            const checkbox = firstDetailCheckbox();
            checkbox.checked = true;
            fix.detectChanges();

            await setData(copyRecords(records.slice(8, 16)));
            await setData(copyRecords(records.slice(0, 8)));

            expect(DetailProbeComponent.destroyed).toBe(0);
            expect(firstDetailCheckbox()).toBe(checkbox);
            expect(checkbox.checked).toBe(true);
        });

        it('Should keep the detail view of a row added in a transaction when the data changes', async () => {
            await createProbeGrid(component => {
                component.batchEditing = true;
                component.data = component.data.slice(0, 3);
            });
            grid.addRow({ ID: 'NEW', CompanyName: 'New', ContactName: 'New', ContactTitle: 'New', Address: 'New' });
            fix.detectChanges();
            await fix.whenStable();
            expect(renderedDetailViews()).toBe(4);

            grid.collapseRow('NEW');
            fix.detectChanges();
            await fix.whenStable();
            const created = DetailProbeComponent.created;

            // The added row is only in the transactions, not in the data.
            await setData(fix.componentInstance.data.slice(1));
            grid.expandRow('NEW');
            fix.detectChanges();
            await fix.whenStable();

            expect(DetailProbeComponent.created).toBe(created);
            expect(renderedDetailViews()).toBe(3);
            expect(aliveDetailViews()).toBe(3);
        });

        it('Should keep the detail view of a row with a primary key changed in a transaction', async () => {
            await createProbeGrid(component => {
                component.batchEditing = true;
                component.data = component.data.slice(0, 3);
            });
            const [record] = fix.componentInstance.data;
            grid.updateRow({ ...record, ID: 'NEW' }, record.ID);
            fix.detectChanges();
            await fix.whenStable();
            expect(renderedDetailViews()).toBe(3);

            grid.collapseRow('NEW');
            fix.detectChanges();
            await fix.whenStable();
            expect(renderedDetailViews()).toBe(2);
            const created = DetailProbeComponent.created;

            // The data still has the old key.
            await setData([...fix.componentInstance.data]);
            grid.expandRow('NEW');
            fix.detectChanges();
            await fix.whenStable();

            expect(DetailProbeComponent.created).toBe(created);
            expect(renderedDetailViews()).toBe(3);
        });
    });
});

describe('IgxGrid Master Detail zoneless change detection #grid', () => {
    let fix: ComponentFixture<any>;
    let grid: IgxGridComponent;
    let gridContent: DebugElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                DefaultGridMasterDetailComponent,
                AllExpandedGridMasterDetailComponent
            ],
            providers: [
                provideZonelessChangeDetection(),
                IgxGridMRLNavigationService,
                { provide: SCROLL_THROTTLE_TIME_MULTIPLIER, useValue: 0 }
            ]
        }).compileComponents();
    });

    it('should navigate to the last data cell in the grid using Ctrl + End', async () => {
        fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
        fix.detectChanges();
        await fix.whenStable();
        grid = fix.componentInstance.grid;
        gridContent = GridFunctions.getGridContent(fix);
        await fix.whenStable();

        const targetCellElement = grid.gridAPI.get_cell_by_index(0, 'ContactName');
        UIInteractions.simulateClickAndSelectEvent(targetCellElement);
        await fix.whenStable();

        const activeNodeChange = firstValueFrom(grid.activeNodeChange);
        UIInteractions.triggerEventHandlerKeyDown('End', gridContent, false, false, true);
        await activeNodeChange;
        await fix.whenStable();

        const lastRow = grid.gridAPI.get_row_by_index(52);
        expect(lastRow).not.toBeUndefined();
        expect(GridFunctions.elementInGridView(grid, lastRow.nativeElement)).toBeTruthy();
        expect((lastRow.cells as QueryList<CellType>).last.active).toBeTruthy();
    });

    it('should navigate to the last data row using Ctrl + ArrowDown when all rows are expanded', async () => {
        fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
        fix.detectChanges();
        await fix.whenStable();
        grid = fix.componentInstance.grid;
        gridContent = GridFunctions.getGridContent(fix);
        await fix.whenStable();

        const targetCellElement = grid.gridAPI.get_cell_by_index(0, 'ContactName');
        UIInteractions.simulateClickAndSelectEvent(targetCellElement);
        await fix.whenStable();

        const activeNodeChange = firstValueFrom(grid.activeNodeChange);
        UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent, false, false, true);
        await activeNodeChange;
        await fix.whenStable();

        // The expanded detail rows are measured after they render, which can adjust the scroll position afterwards.
        await vi.waitFor(() => {
            const row = grid.gridAPI.get_row_by_index(52);
            expect(row).not.toBeUndefined();
            expect(GridFunctions.elementInGridView(grid, row.nativeElement)).toBeTruthy();
        });
        const lastRow = grid.gridAPI.get_row_by_index(52);
        expect((lastRow.cells as QueryList<CellType>).first.active).toBeTruthy();
    });

    it('should navigate to the first data row using Ctrl + ArrowUp when all rows are expanded', async () => {
        fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
        fix.detectChanges();
        await fix.whenStable();
        grid = fix.componentInstance.grid;
        gridContent = GridFunctions.getGridContent(fix);

        grid.verticalScrollContainer.scrollTo(grid.verticalScrollContainer.igxForOf.length - 1);
        await frames(2);
        await fix.whenStable();

        const targetCellElement = grid.gridAPI.get_cell_by_index(52, 'CompanyName');
        UIInteractions.simulateClickAndSelectEvent(targetCellElement);
        await fix.whenStable();

        UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent, false, false, true);
        await waitForActiveNodeChange(grid);
        await fix.whenStable();

        const firstRow = grid.gridAPI.get_row_by_index(0);
        expect(firstRow).not.toBeUndefined();
        expect(GridFunctions.elementInGridView(grid, firstRow.nativeElement)).toBeTruthy();
        expect((firstRow.cells as QueryList<CellType>).last.active).toBeTruthy();
    });

    it('should navigate to the first data cell in the grid using Ctrl + Home', async () => {
        fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
        fix.detectChanges();
        await fix.whenStable();
        grid = fix.componentInstance.grid;
        gridContent = GridFunctions.getGridContent(fix);
        await fix.whenStable();

        grid.verticalScrollContainer.scrollTo(grid.verticalScrollContainer.igxForOf.length - 1);
        await frames(2);
        await fix.whenStable();

        const targetCellElement = grid.gridAPI.get_cell_by_index(52, 'ContactName');
        UIInteractions.simulateClickAndSelectEvent(targetCellElement);
        await fix.whenStable();

        UIInteractions.triggerEventHandlerKeyDown('Home', gridContent, false, false, true);
        await frames(2);
        await fix.whenStable();

        const fRow = grid.gridAPI.get_row_by_index(0);
        expect(fRow).not.toBeUndefined();
        expect(GridFunctions.elementInGridView(grid, fRow.nativeElement)).toBeTruthy();
        expect((fRow.cells as QueryList<CellType>).first.active).toBeTruthy();
    });

    it('should navigate to the first/last row using Ctrl+ArrowUp/ArrowDown when focus is on the detail row container', async () => {
        fix = TestBed.createComponent(AllExpandedGridMasterDetailComponent);
        fix.detectChanges();
        await fix.whenStable();
        grid = fix.componentInstance.grid;
        gridContent = GridFunctions.getGridContent(fix);

        let row = grid.gridAPI.get_row_by_index(0);
        let detailRow = GridFunctions.getMasterRowDetail(row);
        UIInteractions.simulateClickAndSelectEvent(detailRow);
        await fix.whenStable();

        GridFunctions.verifyMasterDetailRowFocused(detailRow);

        UIInteractions.triggerEventHandlerKeyDown('ArrowDown', gridContent, false, false, true);
        await frames(2);
        await fix.whenStable();

        row = grid.gridAPI.get_row_by_index(0);
        detailRow = GridFunctions.getMasterRowDetail(row);
        GridFunctions.verifyMasterDetailRowFocused(detailRow);

        UIInteractions.triggerEventHandlerKeyDown('ArrowUp', gridContent, false, false, true);
        await frames(2);
        await fix.whenStable();

        row = grid.gridAPI.get_row_by_index(0);
        detailRow = GridFunctions.getMasterRowDetail(row);
        GridFunctions.verifyMasterDetailRowFocused(detailRow);
    });
});

@Component({
    template: `
    <igx-grid [data]="data" [expansionStates]="expStates"
        [width]="width" [height]="height" [primaryKey]="'ID'" [rowSelection]="rowSelectable">
        @for (c of columns; track c.field) {
            <igx-column [field]="c.field" [header]="c.field" [width]="c.width">
            </igx-column>
        }
        @if (paging) {
            <igx-paginator></igx-paginator>
        }

        <ng-template igxGridDetail let-dataItem>
            <div>
                <div class="checkboxArea">
                    <igx-checkbox [disableRipple]="true"></igx-checkbox>
                    <span style="font-weight: 600">Available</span>
                </div>
                <div class="addressArea">{{dataItem.Address}}</div>
                <div class="inputArea"><input type="text" name="Comment"></div>
            </div>
        </ng-template>
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, IgxCheckboxComponent, IgxGridDetailTemplateDirective, IgxPaginatorComponent]
})
export class AllExpandedGridMasterDetailComponent extends DefaultGridMasterDetailComponent implements OnInit {
    public expStates = new Map<any, boolean>();
    public ngOnInit(): void {
        const allExpanded = new Map<any, boolean>();
        this.data.forEach(item => {
            allExpanded.set(item['ID'], true);
        });
        this.expStates = allExpanded;
    }
}

@Component({
    template: `
    <igx-grid [data]="data" [width]="width" [height]="height" [primaryKey]="'ID'" [rowSelection]="rowSelectable">
        <igx-column-layout field='group2'>
            <igx-column [rowStart]="1" [colStart]="1" [colEnd]="3" field="CompanyName" [width]="'300px'"></igx-column>
            <igx-column [rowStart]="2" [colStart]="1" field="ContactName" [width]="'100px'"></igx-column>
            <igx-column [rowStart]="2" [colStart]="2" field="ContactTitle" [width]="'200px'"></igx-column>
            <igx-column [rowStart]="3" [colStart]="1" [colEnd]="3" field="Address" [width]="'300px'"></igx-column>
        </igx-column-layout>
        <igx-column-layout>
            <igx-column [rowStart]="1" [colStart]="1" [colEnd]="3" [rowEnd]="3" field="City" [width]="'300px'"></igx-column>
            <igx-column [rowStart]="3" [colStart]="1"  [colEnd]="3" field="Region" [width]='"300px"'></igx-column>
        </igx-column-layout>
        <igx-column-layout field='group1'>
            <igx-column  [rowStart]="1" [colStart]="1" [rowEnd]="4" field="ID"></igx-column>
        </igx-column-layout>
        @if (paging) {
            <igx-paginator></igx-paginator>
        }
        <ng-template igxGridDetail let-dataItem>
            <div>
                <div class="checkboxArea">
                    <igx-checkbox [disableRipple]="true"></igx-checkbox>
                    <span style="font-weight: 600">Available</span>
                </div>
                <div class="addressArea">{{dataItem.Address}}</div>
                <div class="inputArea"><input type="text" name="Comment"></div>
            </div>
        </ng-template>
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, IgxGridDetailTemplateDirective, IgxColumnLayoutComponent, IgxCheckboxComponent, IgxPaginatorComponent]
})
export class MRLMasterDetailComponent extends DefaultGridMasterDetailComponent {
}

/** Counts detail template instances to catch detail views that outlive the grid. */
@Component({
    selector: 'test-detail-probe',
    template: ''
})
class DetailProbeComponent {
    public static created = 0;
    public static destroyed = 0;

    constructor() {
        DetailProbeComponent.created++;
        inject(DestroyRef).onDestroy(() => DetailProbeComponent.destroyed++);
    }
}

@Component({
    template: `
    <igx-grid [data]="data" [expansionStates]="expStates" [width]="width" [height]="height" [primaryKey]="'ID'"
        [batchEditing]="batchEditing">
        @for (c of columns; track c.field) {
            <igx-column [field]="c.field" [header]="c.field" [width]="c.width">
            </igx-column>
        }
        <ng-template igxGridDetail>
            <test-detail-probe></test-detail-probe>
            <igx-checkbox [disableRipple]="true"></igx-checkbox>
        </ng-template>
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, IgxGridDetailTemplateDirective, IgxCheckboxComponent, DetailProbeComponent]
})
class DetailProbeGridComponent extends AllExpandedGridMasterDetailComponent {
    public batchEditing = false;
}

const getDetailAddressText = (detailElem) => detailElem.querySelector('.addressArea').innerText;
