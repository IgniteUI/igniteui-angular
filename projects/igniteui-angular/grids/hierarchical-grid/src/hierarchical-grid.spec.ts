import { TestBed, ComponentFixture } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ChangeDetectorRef, Component, ViewChild, AfterViewInit, QueryList, inject, ChangeDetectionStrategy, provideCheckNoChangesConfig, provideZonelessChangeDetection, signal, Type, viewChild } from '@angular/core';
import { IgxChildGridRowComponent, IgxHierarchicalGridComponent } from './hierarchical-grid.component';
import { wait, UIInteractions, frames, nextFrame } from '../../../test-utils/ui-interactions.spec';
import { IgxRowIslandComponent } from './row-island.component';
import { IgxHierarchicalRowComponent } from './hierarchical-row.component';
import { By } from '@angular/platform-browser';
import { CellType, GridSelectionMode, IGridCellEventArgs, IgxColumnComponent, IgxColumnGroupComponent, IgxColumnLayoutComponent, IgxGridNavigationService, IgxGridToolbarComponent, IgxGridToolbarDirective, IgxHeaderCollapsedIndicatorDirective, IgxHeaderExpandedIndicatorDirective, IgxRowCollapsedIndicatorDirective, IgxRowDragGhostDirective, IgxRowEditActionsDirective, IgxRowEditTemplateDirective, IgxRowEditTextDirective, IgxRowExpandedIndicatorDirective } from 'igniteui-angular/grids/core';
import { GridFunctions } from '../../../test-utils/grid-functions.spec';
import { IgxGridCellComponent } from 'igniteui-angular/grids/core';
import { IgxExcelStyleColumnOperationsTemplateDirective, IgxExcelStyleFilterOperationsTemplateDirective, IgxGridExcelStyleFilteringComponent } from 'igniteui-angular/grids/core';
import { IgxExcelStyleHeaderComponent } from 'igniteui-angular/grids/core';
import { IgxExcelStyleSortingComponent } from 'igniteui-angular/grids/core';
import { IgxExcelStyleSearchComponent } from 'igniteui-angular/grids/core';
import { IgxCellHeaderTemplateDirective } from 'igniteui-angular/grids/core';
import { advance, setElementSize, useFakeClock } from '../../../test-utils/helper-utils.spec';
import { ColumnType, EntityType, FieldType, GridColumnDataType, IgxOverlayOutletDirective, IgxStringFilteringOperand, ɵSize, getComponentSize } from 'igniteui-angular/core';
import { IgxIconComponent } from 'igniteui-angular/icon';
import { IgxDialogComponent } from 'igniteui-angular/dialog';
import { IGridCreatedEventArgs } from './events';
import { SampleTestData } from '../../../test-utils/sample-test-data.spec';
import { IgxHierarchicalGridActionStripComponent } from '../../../test-utils/hierarchical-grid-components.spec';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { IgxHierarchicalGridTestBaseComponent } from '../../../test-utils/grid-shared-components.spec';
import { IgxPaginatorComponent, IgxPaginatorDirective } from 'igniteui-angular/paginator';


describe('Basic IgxHierarchicalGrid #hGrid', () => {

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                IgxHierarchicalGridTestBaseComponent,
                IgxHierarchicalGridMultiLayoutComponent,
                IgxHierarchicalGridSizingComponent,
                IgxHGridRemoteOnDemandComponent,
                IgxHierarchicalGridColumnsUpdateComponent,
                IgxHierarchicalGridHidingPinningColumnsComponent,
                IgxHierarchicalGridToggleRIComponent,
                IgxHierarchicalGridCustomRowEditOverlayComponent,
                IgxHierarchicalGridAutoSizeColumnsComponent,
                IgxHierarchicalGridCustomTemplateComponent,
                IgxHierarchicalGridCustomFilteringTemplateComponent,
                IgxHierarchicalGridToggleRIAndColsComponent,
                IgxHierarchicalGridMCHComponent,
                IgxHierarchicalGridRowIslandTemplatesComponent,
                IgxHierarchicalGridSchemaComponent,
                IgxHierarchicalGridColumnLayoutComponent,
                IgxHierarchicalGridToggleRowIslandComponent,
                IgxHierarchicalGridMissingChildDataComponent,
                IgxHierarchicalGridNestedKeyComponent,
                IgxHierarchicalGridActionStripComponent,
                IgxHierarchicalGridInChildGridDialogComponent,
                IgxHierarchicalGridAutosizeFilteringComponent,
                IgxHierarchicalGridChildGridProbeComponent,
                IgxHierarchicalGridChildPaginatorProbeComponent
            ],
            providers: [
                IgxGridNavigationService
            ]
        }).compileComponents();
    });

    describe('Init IgxHierarchicalGrid #hGrid', () => {
        let fixture;
        let hierarchicalGrid: IgxHierarchicalGridComponent;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridTestBaseComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should render expansion indicator as the first element of each expandable row.', () => {
            fixture.componentInstance.data = [
                { ID: 0, ProductName: 'Product: A0' },
                { ID: 1, ProductName: 'Product: A1', childData: fixture.componentInstance.generateDataUneven(1, 1) },
                { ID: 2, ProductName: 'Product: A2', childData: fixture.componentInstance.generateDataUneven(1, 1) }
            ];
            fixture.detectChanges();
            const row1 = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            expect(row1.hasChildren).toBe(true);
            const rowElems = fixture.debugElement.queryAll(By.directive(IgxHierarchicalRowComponent));
            expect(rowElems[0].query(By.css('igx-icon')).nativeElement.innerText).toEqual('chevron_right');
            const row2 = hierarchicalGrid.gridAPI.get_row_by_index(1) as IgxHierarchicalRowComponent;
            expect(row2.hasChildren).toBe(true);
            expect(rowElems[1].query(By.css('igx-icon')).nativeElement.innerText).toEqual('chevron_right');

            const row3 = hierarchicalGrid.gridAPI.get_row_by_index(1) as IgxHierarchicalRowComponent;
            expect(row3.hasChildren).toBe(true);
            expect(rowElems[2].query(By.css('igx-icon')).nativeElement.innerText).toEqual('chevron_right');
        });

        it('should allow expand/collapse rows through the UI', () => {
            const row1 = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            expect(row1.expanded).toBe(false);
            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();
            expect(row1.expanded).toBe(true);
            expect(hierarchicalGrid.gridAPI.getChildGrids(false).length).toBe(1);
            expect(hierarchicalGrid.gridAPI.get_row_by_index(1) instanceof IgxChildGridRowComponent).toBe(true);
            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();
            expect(row1.expanded).toBe(false);
            expect(hierarchicalGrid.gridAPI.get_row_by_index(1) instanceof IgxHierarchicalRowComponent).toBe(true);
        });

        it('should change expand/collapse indicators when state of the row changes', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            const rowElem = fixture.debugElement.queryAll(By.directive(IgxHierarchicalRowComponent))[0];
            expect(rowElem.query(By.css('igx-icon')).nativeElement.innerText).toEqual('chevron_right');
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            expect(rowElem.query(By.css('igx-icon')).nativeElement.innerText).toEqual('expand_more');
        });

        it('should collapse all rows that belongs to a grid via header collapse icon', () => {
            const headerExpanderElem = fixture.debugElement.queryAll(By.css('.igx-grid__hierarchical-expander--header'))[0];
            let icon = headerExpanderElem.query(By.css('igx-icon')).componentInstance;
            let iconTxt = headerExpanderElem.query(By.css('igx-icon')).nativeElement.textContent.toLowerCase();
            expect(iconTxt).toBe('unfold_less');
            expect(icon.getActive).toBe(false);
            // expand row
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            icon = headerExpanderElem.query(By.css('igx-icon')).componentInstance;
            iconTxt = headerExpanderElem.query(By.css('igx-icon')).nativeElement.textContent.toLowerCase();
            expect(iconTxt).toBe('unfold_less');
            expect(icon.getActive).toBe(true);
            expect(hierarchicalGrid.expansionStates.size).toEqual(1);

            UIInteractions.simulateClickAndSelectEvent(icon.el);
            fixture.detectChanges();
            const rows = hierarchicalGrid.dataRowList.toArray() as IgxHierarchicalRowComponent[];
            rows.forEach((r) => {
                expect(r.expanded).toBe(false);
            });
            icon = headerExpanderElem.query(By.css('igx-icon')).componentInstance;
            iconTxt = headerExpanderElem.query(By.css('igx-icon')).nativeElement.textContent.toLowerCase();
            expect(iconTxt).toBe('unfold_less');
            expect(icon.getActive).toBe(false);
            expect(hierarchicalGrid.expansionStates.size).toEqual(0);
        });

        it('checks if attributes are correctly assigned when grid has or does not have data', () => {

            // With data, igx-grid__tbody-content is the rowgroup focus host
            const container = fixture.nativeElement.querySelectorAll('.igx-grid__tbody-content')[0];
            expect(container.getAttribute('role')).toBe('rowgroup');

            //Filter grid so no results are available and grid is empty
            hierarchicalGrid.filter('index', '111', IgxStringFilteringOperand.instance().condition('contains'), true);
            hierarchicalGrid.markForCheck();
            fixture.detectChanges();
            expect(container.getAttribute('role')).toMatch('row');

            // clear grid data and check if attribute is now 'row'
            hierarchicalGrid.clearFilter();
            fixture.componentInstance.clearData();
            fixture.detectChanges();

            expect(container.getAttribute('role')).toMatch('row');
        });

        it('should have correct ARIA role structure on tbody and tfoot', () => {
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

        it('should allow applying initial expansions state for certain rows through expansionStates option', () => {
            // set first row as expanded.
            const state = new Map<any, boolean>();
            state.set(fixture.componentInstance.data[0], true);
            hierarchicalGrid.expansionStates = state;
            hierarchicalGrid.cdr.detectChanges();
            const row1 = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            // verify row is expanded
            expect(row1.expanded).toBe(true);
            expect(hierarchicalGrid.gridAPI.getChildGrids(false).length).toBe(1);
            expect(hierarchicalGrid.gridAPI.get_row_by_index(1) instanceof IgxChildGridRowComponent).toBe(true);
        });

        it('should allow defining more than one nested row islands', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0];
            const childRow = childGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(childRow.expander);
            fixture.detectChanges();

            // should have 3 level hierarchy
            const allChildren = hierarchicalGrid.gridAPI.getChildGrids(true);
            expect(allChildren.length).toBe(2);
            expect(hierarchicalGrid.gridAPI.get_row_by_index(1) instanceof IgxChildGridRowComponent).toBe(true);
            expect(childGrid.gridAPI.get_row_by_index(1) instanceof IgxChildGridRowComponent).toBe(true);
        });

        it('should retain expansion states when scrolling', async () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            expect(row.expanded).toBe(true);
            // scroll to bottom
            hierarchicalGrid.verticalScrollContainer.scrollTo(hierarchicalGrid.dataView.length - 1);
            await nextFrame();
            fixture.detectChanges();
            // scroll to top
            hierarchicalGrid.verticalScrollContainer.scrollTo(0);
            await nextFrame();
            fixture.detectChanges();
            expect((hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent).expanded).toBe(true);
        });

        it('should show header collapse button if grid has data and row island is defined.', () => {
            fixture.componentInstance.data = [
                { ID: 0, ProductName: 'Product: A0' }
            ];
            fixture.detectChanges();
            const headerExpanderElem = fixture.debugElement.queryAll(By.css('.igx-grid__hierarchical-expander--header'))[0];
            const icon = headerExpanderElem.query(By.css('igx-icon'));
            expect(icon).toBeDefined();
        });

        it('should render last cell of rows fully visible when columns does not have width specified and without scrollbar', () => {
            const firstRowCell: HTMLElement = (hierarchicalGrid.gridAPI.get_row_by_index(0).cells as QueryList<CellType>).first.nativeElement;
            const cellLeftOffset = firstRowCell.offsetLeft + firstRowCell.parentElement.offsetLeft + firstRowCell.offsetWidth;
            const gridWidth = hierarchicalGrid.nativeElement.offsetWidth;
            expect(cellLeftOffset).not.toBeGreaterThan(gridWidth);

            const hScroll = hierarchicalGrid.headerContainer.getScroll();
            expect((hScroll.firstElementChild as HTMLElement).offsetWidth).not.toBeGreaterThan(hScroll.offsetWidth);
        });

        it('should allow extracting child grids using hgridAPI', () => {
            // set first row as expanded.
            const state = new Map<any, boolean>();
            state.set(fixture.componentInstance.data[0], true);
            hierarchicalGrid.expansionStates = state;
            hierarchicalGrid.cdr.detectChanges();
            const row1 = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            // verify row is expanded
            expect(row1.expanded).toBe(true);
            const childGrid = hierarchicalGrid.gridAPI.getChildGrid([{ rowID: fixture.componentInstance.data[0], rowKey: fixture.componentInstance.data[0], rowIslandKey: 'childData' }]);
            expect(childGrid).not.toBeNull();
            const childState = new Map<any, boolean>();
            childState.set(fixture.componentInstance.data[0].childData[0], true);
            childGrid.expansionStates = childState;
            childGrid.cdr.detectChanges();
            const grandChildGrid = hierarchicalGrid.gridAPI.getChildGrid([
                { rowID: fixture.componentInstance.data[0], rowKey: fixture.componentInstance.data[0], rowIslandKey: 'childData' },
                { rowID: fixture.componentInstance.data[0].childData[0], rowKey: fixture.componentInstance.data[0].childData[0], rowIslandKey: 'childData' }
            ]);
            expect(grandChildGrid).not.toBeNull();

            const rowIsland1 = hierarchicalGrid.gridAPI.getChildRowIsland('childData');
            const rowIsland2 = hierarchicalGrid.allLayoutList.find(layout => layout.id === 'igx-row-island-childData-childData');
            expect(rowIsland1.key).toBe('childData');
            expect(rowIsland2.key).toBe('childData');
        });

        it('should allow setting expandChildren after bound to data', () => {
            // set first row as expanded.
            const state = new Map<any, boolean>();
            state.set(fixture.componentInstance.data[0], true);
            hierarchicalGrid.expansionStates = state;
            hierarchicalGrid.cdr.detectChanges();
            let row1 = hierarchicalGrid.gridAPI.get_row_by_index(0);
            // verify row is expanded
            expect(row1.expanded).toBe(true);
            hierarchicalGrid.expandChildren = false;
            hierarchicalGrid.cdr.detectChanges();
            row1 = hierarchicalGrid.gridAPI.get_row_by_index(0);
            expect(row1.expanded).toBe(false);
            const expandIcons = fixture.debugElement.queryAll(By.css('#igx-icon-15'));
            expect(expandIcons.length).toBe(0);
            let rows = hierarchicalGrid.dataRowList.toArray() as IgxHierarchicalRowComponent[];
            rows.forEach((r) => {
                expect(r.expanded).toBe(false);
            });
            hierarchicalGrid.expandChildren = true;
            hierarchicalGrid.cdr.detectChanges();
            rows = hierarchicalGrid.dataRowList.toArray() as IgxHierarchicalRowComponent[];
            rows.forEach((r) => {
                expect(r.expanded).toBe(true);
            });

            row1 = hierarchicalGrid.gridAPI.get_row_by_index(0);
            expect(row1.expanded).toBe(true);
        });

        it('should correctly expand children on init if parents have hasChild key', () => {
            hierarchicalGrid.expandChildren = true;
            hierarchicalGrid.hasChildrenKey = 'hasChild';
            fixture.componentInstance.data = [
                { ID: 1, ProductName: 'Product: A1', hasChild: false, childData: fixture.componentInstance.generateDataUneven(1, 1) },
                { ID: 2, ProductName: 'Product: A2', hasChild: true, childData: fixture.componentInstance.generateDataUneven(1, 1) }
            ];
            fixture.detectChanges();
            expect(hierarchicalGrid.gridAPI.get_row_by_index(0)).toBeInstanceOf(IgxHierarchicalRowComponent);
            expect(hierarchicalGrid.gridAPI.get_row_by_index(1)).toBeInstanceOf(IgxHierarchicalRowComponent);
            expect(hierarchicalGrid.gridAPI.get_row_by_index(2)).toBeInstanceOf(IgxChildGridRowComponent);
            const rowElems = fixture.debugElement.queryAll(By.directive(IgxHierarchicalRowComponent));
            expect(rowElems[0].query(By.css('igx-icon')).nativeElement.innerText).toEqual('');
            expect(rowElems[1].query(By.css('igx-icon')).nativeElement.innerText).toEqual('expand_more');
        });

        it('should allow setting expandChildren after bound to data to rowIsland', () => {
            // set first row as expanded.
            const state = new Map<any, boolean>();
            state.set(fixture.componentInstance.data[0], true);
            hierarchicalGrid.expansionStates = state;
            hierarchicalGrid.cdr.detectChanges();
            const row1 = hierarchicalGrid.gridAPI.get_row_by_index(0);
            // verify row is expanded
            expect(row1.expanded).toBe(true);
            // expand children for the rowIsland should be false by default
            expect(fixture.componentInstance.rowIsland.expandChildren).toBeFalsy();
            fixture.componentInstance.rowIsland.expandChildren = true;
            fixture.detectChanges();
            const childGrid = hierarchicalGrid.gridAPI.getChildGrid([{ rowID: fixture.componentInstance.data[0], rowKey: fixture.componentInstance.data[0], rowIslandKey: 'childData' }]);
            const childRow = childGrid.getRowByIndex(0);
            expect(childRow.expanded).toBe(true);
            let rows = childGrid.dataRowList.toArray();
            rows.forEach((r) => {
                expect(r.expanded).toBe(true);
            });
            fixture.componentInstance.rowIsland.expandChildren = false;
            fixture.detectChanges();
            rows = childGrid.dataRowList.toArray();
            rows.forEach((r) => {
                expect(r.expanded).toBe(false);
            });

        });

        it('should be able to prevent exiting of edit mode when a row is toggled #10634', async () => {
            hierarchicalGrid.primaryKey = 'ID';
            hierarchicalGrid.rowEditable = true;
            hierarchicalGrid.rowToggle.subscribe((e) => {
                e.cancel = true;
            });
            fixture.detectChanges();
            await wait();

            const masterGridFirstRow = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            expect(masterGridFirstRow.expanded).toBe(false);

            const masterGridSecondCell = masterGridFirstRow.cells.find((c: IgxGridCellComponent) => c.columnIndex === 1);
            expect(masterGridSecondCell.editMode).toBe(false);

            masterGridSecondCell.setEditMode(true);
            fixture.detectChanges();
            await wait();

            expect(masterGridSecondCell.editMode).toBe(true);

            UIInteractions.simulateClickAndSelectEvent(masterGridFirstRow.expander);
            fixture.detectChanges();
            await wait();

            expect(masterGridFirstRow.expanded).toBe(false);
            expect(masterGridSecondCell.editMode).toBe(true);

            hierarchicalGrid.rowToggle.subscribe((e) => {
                e.cancel = false;
            });
            UIInteractions.simulateClickAndSelectEvent(masterGridFirstRow.expander);
            fixture.detectChanges();
            await wait();

            expect(masterGridFirstRow.expanded).toBe(true);
            expect(masterGridSecondCell.editMode).toBe(true);

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            expect(childGrid).toBeDefined();

            childGrid.primaryKey = 'ID';
            childGrid.rowEditable = true;
            childGrid.rowToggle.subscribe((e) => {
                e.cancel = true;
            });
            fixture.detectChanges();
            await wait();

            childGrid.columns.find(c => c.index === 1).editable = true;
            const childGridSecondRow = childGrid.gridAPI.get_row_by_index(1) as IgxHierarchicalRowComponent;
            expect(childGridSecondRow.expanded).toBe(false);

            const childGridSecondCell = childGridSecondRow.cells.find((c: IgxGridCellComponent) => c.columnIndex === 1);
            expect(childGridSecondCell.editMode).toBe(false);

            childGridSecondCell.setEditMode(true);
            fixture.detectChanges();
            await wait();

            expect(childGridSecondCell.editMode).toBe(true);

            UIInteractions.simulateClickAndSelectEvent(childGridSecondRow.expander);
            fixture.detectChanges();
            await wait();

            expect(childGrid.gridAPI.crudService.cellInEditMode).toBe(true);
            expect(childGridSecondRow.inEditMode).toBe(true);
        });

        it('should render correctly when grid size is changed', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            expect(hierarchicalGrid.gridSize).toEqual(ɵSize.Large);
            expect(getComponentSize(hierarchicalGrid.nativeElement)).toEqual('3');

            setElementSize(hierarchicalGrid.nativeElement, ɵSize.Medium);
            fixture.detectChanges();

            expect(childGrid.gridSize).toBe(ɵSize.Medium);
            expect(getComponentSize(hierarchicalGrid.nativeElement)).toEqual('2');

            setElementSize(hierarchicalGrid.nativeElement, ɵSize.Small);
            fixture.detectChanges();

            expect(childGrid.gridSize).toBe(ɵSize.Small);
            expect(getComponentSize(hierarchicalGrid.nativeElement)).toEqual('1');
        });

        it('should update child grid data when root grid data is changed.', () => {
            const newData1 = [
                {
                    ID: 0, ChildLevels: 0, ProductName: 'Product: A', childData: [{ ID: 1, ProductName: 'Product: Child A' }]
                },
                {
                    ID: 1, ChildLevels: 0, ProductName: 'Product: A1', childData: [{ ID: 2, ProductName: 'Product: Child A' }]
                },
                {
                    ID: 2, ChildLevels: 0, ProductName: 'Product: A2', childData: [{ ID: 3, ProductName: 'Product: Child A' }]
                }
            ];
            fixture.componentInstance.data = newData1;
            fixture.detectChanges();
            let row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            let childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            let childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            expect(childGrid.data).toBe(newData1[0].childData);

            const newData2 = [
                {
                    ID: 0, ChildLevels: 0, ProductName: 'Product: A', childData: [{ ID: 10, ProductName: 'Product: New Child A' }]
                },
                {
                    ID: 1, ChildLevels: 0, ProductName: 'Product: A1', childData: [{ ID: 20, ProductName: 'Product: New Child A' }]
                },
                {
                    ID: 2, ChildLevels: 0, ProductName: 'Product: A2', childData: [{ ID: 30, ProductName: 'Product: New Child A' }]
                }
            ];
            fixture.componentInstance.data = newData2;
            fixture.detectChanges();

            row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            expect(childGrid.data).toBe(newData2[0].childData);
        });

        it('should update already created child grid with new records added to the root data', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            // check by adding multiple rows
            for (let i = 0; i < 3; i++) {
                let childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
                let childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

                fixture.componentInstance.data[0].childData = [...hierarchicalGrid.data[0].childData ?? [], { ID: i * 10, ProductName: 'New child' + i.toString() }];
                fixture.componentInstance.data = [...fixture.componentInstance.data];
                fixture.detectChanges();

                childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
                childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

                const length = fixture.componentInstance.data[0].childData.length;
                const newRow = childGrid.gridAPI.get_row_by_index(length - 1) as IgxHierarchicalRowComponent;

                expect(newRow).not.toBeUndefined();
                expect(childGrid.data).toBe(fixture.componentInstance.data[0].childData);
            }
        });

        it('when child width is in percents its width should be update if parent width changes while parent row is collapsed. ', async () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;
            // The expected sizes depend on the browser scrollbar size, so verify the child grid relative to its initial size
            const initialChildWidth = childGrid.calcWidth;
            expect(initialChildWidth).toBeGreaterThan(0);
            expect(initialChildWidth).toBeLessThan(hierarchicalGrid.calcWidth);
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            fixture.componentInstance.width = '300px';
            fixture.detectChanges();
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            await wait();
            fixture.detectChanges();

            // The parent grid is 200px narrower, so is its child grid with 100% width.
            expect(Math.abs(childGrid.calcWidth - (initialChildWidth - 200))).toBeLessThan(3);
        });

        it('should exit edit mode on row expand/collapse through the UI', () => {
            hierarchicalGrid.primaryKey = 'ID';
            hierarchicalGrid.rowEditable = true;
            fixture.detectChanges();

            const masterGridFirstRow = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            expect(masterGridFirstRow.expanded).toBe(false);

            const masterGridSecondCell = masterGridFirstRow.cells.find((c: IgxGridCellComponent) => c.columnIndex === 1);
            expect(masterGridSecondCell.editMode).toBe(false);

            masterGridSecondCell.setEditMode(true);
            fixture.detectChanges();

            expect(masterGridSecondCell.editMode).toBe(true);

            UIInteractions.simulateClickAndSelectEvent(masterGridFirstRow.expander);
            fixture.detectChanges();

            expect(masterGridFirstRow.expanded).toBe(true);
            expect(masterGridSecondCell.editMode).toBe(true);

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            expect(childGrid).toBeDefined();

            childGrid.columns.find(c => c.index === 1).editable = true;
            const childGridSecondRow = childGrid.gridAPI.get_row_by_index(1) as IgxHierarchicalRowComponent;
            expect(childGridSecondRow.expanded).toBe(false);

            const childGridSecondCell = childGridSecondRow.cells.find((c: IgxGridCellComponent) => c.columnIndex === 1);
            expect(childGridSecondCell.editMode).toBe(false);

            childGridSecondCell.setEditMode(true);
            fixture.detectChanges();

            expect(childGridSecondCell.editMode).toBe(true);

            UIInteractions.simulateClickAndSelectEvent(masterGridFirstRow.expander);
            fixture.detectChanges();

            expect(childGrid.gridAPI.crudService.cellInEditMode).toBe(true);
            expect(childGridSecondRow.inEditMode).toBe(false);
        });

        it('child grid width should be recalculated if parent no longer shows scrollbar.', async () => {
            hierarchicalGrid.height = '1000px';
            fixture.detectChanges();
            hierarchicalGrid.filter('ProductName', 'A0', IgxStringFilteringOperand.instance().condition('contains'), true);
            fixture.detectChanges();
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;
            fixture.detectChanges();
            // The expected sizes depend on the browser scrollbar size, so verify the child grid relative to its initial size
            expect(hierarchicalGrid.hasVerticalScroll()).toBe(false);
            const initialChildWidth = childGrid.calcWidth;
            expect(initialChildWidth).toBeGreaterThan(0);

            hierarchicalGrid.clearFilter();
            fixture.detectChanges();
            expect(hierarchicalGrid.hasVerticalScroll()).toBe(true);

            // The child grid should be resized to fit the parent that now shows a scrollbar.
            await vi.waitFor(() => {
                fixture.detectChanges();
                expect(childGrid.calcWidth).toBeLessThan(initialChildWidth);
            });
        });

        it('should not expand children when hasChildrenKey is false for the row', () => {
            hierarchicalGrid.hasChildrenKey = 'hasChild';
            fixture.componentInstance.data = [
                { ID: 1, ProductName: 'Product: A1', hasChild: false, childData: fixture.componentInstance.generateDataUneven(1, 1) },
                { ID: 2, ProductName: 'Product: A2', hasChild: true, childData: fixture.componentInstance.generateDataUneven(1, 1) }
            ];
            fixture.detectChanges();
            const row1 = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            const rowElems = fixture.debugElement.queryAll(By.directive(IgxHierarchicalRowComponent));
            expect(rowElems[0].query(By.css('igx-icon')).nativeElement.innerText).toEqual('');
            const row2 = hierarchicalGrid.gridAPI.get_row_by_index(1) as IgxHierarchicalRowComponent;
            expect(rowElems[1].query(By.css('igx-icon')).nativeElement.innerText).toEqual('chevron_right');
            hierarchicalGrid.expandRow(row1.data);
            hierarchicalGrid.expandRow(row2.data);
            expect(row1.expanded).toBe(false);
            expect(row2.expanded).toBe(true);
            hierarchicalGrid.expandAll();
            expect(row1.expanded).toBe(false);
        });

        it('should not expand children when hasChildrenKey is false for the row and there is primaryKey', () => {
            hierarchicalGrid.hasChildrenKey = 'hasChild';
            hierarchicalGrid.primaryKey = 'ID';
            fixture.componentInstance.data = [
                { ID: 1, ProductName: 'Product: A1', hasChild: false, childData: fixture.componentInstance.generateDataUneven(1, 1) },
                { ID: 2, ProductName: 'Product: A2', hasChild: true, childData: fixture.componentInstance.generateDataUneven(1, 1) }
            ];
            fixture.detectChanges();
            const row1 = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            const rowElems = fixture.debugElement.queryAll(By.directive(IgxHierarchicalRowComponent));
            expect(rowElems[0].query(By.css('igx-icon')).nativeElement.innerText).toEqual('');
            const row2 = hierarchicalGrid.gridAPI.get_row_by_index(1) as IgxHierarchicalRowComponent;
            expect(rowElems[1].query(By.css('igx-icon')).nativeElement.innerText).toEqual('chevron_right');
            hierarchicalGrid.expandRow(1);
            hierarchicalGrid.expandRow(2);
            expect(row1.expanded).toBe(false);
            expect(row2.expanded).toBe(true);
        });

        it('should update aria-activeDescendants when navigating around', () => {
            hierarchicalGrid.cellSelection = 'single';
            // aria-activedescendant on the tbody should not be defined unless a cell among it is active
            expect(hierarchicalGrid.tbody.nativeElement.attributes['aria-activedescendant']).not.toBeDefined();

            let cellElem = (hierarchicalGrid.gridAPI.get_row_by_index(0).cells as QueryList<CellType>).toArray()[1];
            UIInteractions.simulatePointerOverElementEvent('pointerdown', cellElem.nativeElement);
            fixture.detectChanges();
            expect(hierarchicalGrid.tbody.nativeElement.attributes['aria-activedescendant'].value).toEqual(`${hierarchicalGrid.id}_0_1`);

            const row1 = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();

            const childGrid = hierarchicalGrid.getChildGrids()[0];

            cellElem = (childGrid.gridAPI.get_row_by_index(0).cells as QueryList<CellType>).toArray()[1];
            UIInteractions.simulatePointerOverElementEvent('pointerdown', cellElem.nativeElement);
            fixture.detectChanges();

            expect(childGrid.tbody.nativeElement.attributes['aria-activedescendant'].value).toEqual(`${childGrid.id}_0_1`);
        });

        it('should emit columnInit when a column is added runtime.', async () => {
            vi.spyOn(hierarchicalGrid.columnInit, 'emit');
            fixture.detectChanges();
            fixture.componentInstance.showAnotherCol = true;
            fixture.detectChanges();
            await nextFrame();
            fixture.detectChanges();
            expect(hierarchicalGrid.columnInit.emit).toHaveBeenCalled();
        });

        it('should throw a warning when primaryKey is set to a non-existing data field', () => {
            vi.spyOn(console, 'warn');
            hierarchicalGrid.primaryKey = 'testField';
            fixture.componentInstance.rowIsland.primaryKey = 'testField-rowIsland';
            fixture.componentInstance.rowIsland2.primaryKey = 'testField-rowIsland2';
            fixture.detectChanges();

            expect(console.warn).toHaveBeenCalledWith(`Field "${hierarchicalGrid.primaryKey}" is not defined in the data. Set \`primaryKey\` to a valid field.`);

            let row1 = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();

            let rowIsland = fixture.componentInstance.rowIsland;
            expect(console.warn).toHaveBeenCalledWith(`Field "${rowIsland.primaryKey}" is not defined in the data. Set \`primaryKey\` to a valid field.`);

            const secondLevelGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            row1 = secondLevelGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();

            rowIsland = fixture.componentInstance.rowIsland2;
            expect(console.warn).toHaveBeenCalledWith(`Field "${rowIsland.primaryKey}" is not defined in the data. Set \`primaryKey\` to a valid field.`);
        });

        it('should calculate correct column headers width when rowSelection + expand indicators', () => {
            hierarchicalGrid.rowSelection = 'multiple';
            fixture.detectChanges();

            const headerRowElement = hierarchicalGrid.nativeElement.querySelector("igx-grid-header-row");
            const headerRowDiv = headerRowElement.querySelector(".igx-grid__tr");
            const headerRowChildren = Array.from(headerRowDiv.children);

            const elementsWidth = headerRowChildren.reduce((acc, el) => acc + (el as HTMLElement).offsetWidth, 0);
            expect(elementsWidth).toEqual((headerRowDiv as HTMLElement).offsetWidth);
        });
    });

    describe('IgxHierarchicalGrid Row Islands #hGrid', () => {
        let fixture;
        let hierarchicalGrid: IgxHierarchicalGridComponent;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridMultiLayoutComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should allow defining row islands on the same level', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            const childGrids = hierarchicalGrid.gridAPI.getChildGrids(false);
            const childRows = fixture.debugElement.queryAll(By.directive(IgxChildGridRowComponent));
            expect(childGrids.length).toBe(2);
            expect(childRows.length).toBe(2);
            const ri1 = fixture.componentInstance.rowIsland1;
            const ri2 = fixture.componentInstance.rowIsland2;
            expect(childRows[0].componentInstance.layout).toBe(ri1);
            expect(childRows[1].componentInstance.layout).toBe(ri2);
        });

        it('should display correct data for sibling row islands', () => {
            const uniqueData = [
                {
                    ID: 1,
                    ProductName: 'Parent Name',
                    childData: [
                        {
                            ID: 11,
                            ProductName: 'Child1 Name'
                        }
                    ],
                    childData2: [
                        {
                            ID: 12,
                            Col1: 'Child2 Col1',
                            Col2: 'Child2 Col2',
                            Col3: 'Child2 Col3'
                        }
                    ]
                }
            ];

            fixture.componentInstance.data = uniqueData;
            fixture.detectChanges();

            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            const childGrids = hierarchicalGrid.gridAPI.getChildGrids(false);

            // check if data for each is correct
            const child1 = childGrids[0] as IgxHierarchicalGridComponent;
            const child2 = childGrids[1] as IgxHierarchicalGridComponent;

            expect(child1.data).toBe(fixture.componentInstance.data[0].childData);
            expect(child2.data).toBe(fixture.componentInstance.data[0].childData2);

            expect(child1.getCellByColumn(0, 'ID').value).toBe(11);
            expect(child1.getColumnByVisibleIndex(0).field).toBe('ID');
            expect(child1.getCellByColumn(0, 'ProductName').value).toBe('Child1 Name');

            expect(child2.getCellByColumn(0, 'Col1').value).toBe('Child2 Col1');
            expect(child2.getCellByColumn(0, 'Col2').value).toBe('Child2 Col2');
            expect(child2.getCellByColumn(0, 'Col3').value).toBe('Child2 Col3');

        });

        it('should apply the set options on the row island to all of its related child grids.', () => {
            fixture.componentInstance.height = '200px';
            fixture.detectChanges();
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            const childGrids = hierarchicalGrid.gridAPI.getChildGrids(false) as IgxHierarchicalGridComponent[];
            expect(childGrids[0].height).toBe('200px');
            expect(childGrids[1].height).toBe('200px');
        });

        it('should hide child row editing overlay when parent scroll moves child row out of view', () => {
            hierarchicalGrid.getRowByIndex(0).expanded = true;
            fixture.detectChanges();

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids()[0] as IgxHierarchicalGridComponent;
            childGrid.primaryKey = 'ID';
            childGrid.rowEditable = true;
            fixture.detectChanges();

            const row = childGrid.gridAPI.get_row_by_index(0);
            vi.spyOn(childGrid.crudService, 'rowInEditMode', 'get').mockReturnValue(row);
            childGrid.openRowOverlay(row.key);
            fixture.detectChanges();

            expect(childGrid.rowEditingOverlay.collapsed).toBe(false);

            const parentTbody = hierarchicalGrid.tbody.nativeElement.parentElement;
            const childTbody = childGrid.tbody.nativeElement.parentElement;
            const overlayContent = childGrid.rowEditingOverlay.element.parentElement;

            parentTbody.style.overflow = 'hidden';
            childTbody.style.overflow = 'hidden';
            vi.spyOn(parentTbody, 'getBoundingClientRect').mockReturnValue({
                top: 0, right: 500, bottom: 200, left: 0
            } as DOMRect);
            vi.spyOn(childTbody, 'getBoundingClientRect').mockReturnValue({
                top: 0, right: 500, bottom: 200, left: 0
            } as DOMRect);
            vi.spyOn(childGrid.tbody.nativeElement, 'getBoundingClientRect').mockReturnValue({
                top: -100, right: 500, bottom: 500, left: 0
            } as DOMRect);
            vi.spyOn(row.nativeElement, 'getBoundingClientRect').mockReturnValue({
                top: -120, right: 500, bottom: -80, left: 0
            } as DOMRect);
            vi.spyOn(overlayContent, 'getBoundingClientRect').mockReturnValue({
                top: -80, right: 500, bottom: -32, left: 0, width: 500, height: 48
            } as DOMRect);

            childGrid.rowEditingOverlay.reposition();
            fixture.detectChanges();

            expect(overlayContent.style.clipPath).toBe('inset(100%)');
            expect(overlayContent.style.pointerEvents).toBe('none');
        });

        it('Should apply runtime option changes to all related child grids (both existing and not yet initialized).', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const ri1 = fixture.componentInstance.rowIsland1;
            ri1.rowSelection = GridSelectionMode.multiple;
            fixture.detectChanges();

            // check rendered grid
            let childGrids = hierarchicalGrid.gridAPI.getChildGrids(false);
            expect(childGrids[0].rowSelection).toBe(GridSelectionMode.multiple);
            expect(childGrids[1].rowSelection).toBe(GridSelectionMode.none);

            // expand new row and check newly generated grid
            const row2 = hierarchicalGrid.gridAPI.get_row_by_index(3) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row2.expander);
            fixture.detectChanges();

            childGrids = hierarchicalGrid.gridAPI.getChildGrids(false);
            expect(childGrids[0].rowSelection).toBe(GridSelectionMode.multiple);
            expect(childGrids[1].rowSelection).toBe(GridSelectionMode.multiple);
            expect(childGrids[2].rowSelection).toBe(GridSelectionMode.none);
            expect(childGrids[3].rowSelection).toBe(GridSelectionMode.none);
        });

        it('should apply column settings applied to the row island to all related child grids.', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const ri1 = fixture.componentInstance.rowIsland1 as IgxRowIslandComponent;
            const ri2 = fixture.componentInstance.rowIsland2 as IgxRowIslandComponent;

            const childGrids = hierarchicalGrid.gridAPI.getChildGrids(false);

            const child1Cols = childGrids[0].columns;
            const riCols = ri1.columns;
            expect(child1Cols.length).toEqual(riCols.length);
            for (const column of riCols) {
                const col = child1Cols.find((c) => c.field === column.field);
                expect(col).not.toBeNull();
            }
            const child2Cols = childGrids[1].columns;
            const ri2Cols = ri2.columns;
            expect(child2Cols.length).toEqual(ri2Cols.length);
            for (let j = 0; j < riCols.length; j++) {
                const col = child2Cols.find((c) => c.field === ri2Cols[j].field);
                expect(col).not.toBeNull();
            }
        });

        it('should allow setting different height/width in px/percent for row islands and grids should be rendered correctly.', () => {
            const ri1 = fixture.componentInstance.rowIsland1;

            // test px
            ri1.height = '200px';
            ri1.width = '200px';

            fixture.detectChanges();

            let row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            let childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            let childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            // check sizes are applied
            expect(childGrid.width).toBe(ri1.width);
            expect(childGrid.height).toBe(ri1.height);
            expect(childGrid.nativeElement.style.height).toBe(ri1.height);
            expect(childGrid.nativeElement.style.width).toBe(ri1.width);
            // check virtualization state
            expect(childGrid.verticalScrollContainer.state.chunkSize).toBe(4);
            expect(childGrid.verticalScrollContainer.getScroll().scrollHeight).toBe(357);

            let hVirt = childGrid.gridAPI.get_row_by_index(0).virtDirRow;
            expect(hVirt.state.chunkSize).toBe(2);
            expect(hVirt.getScroll().scrollWidth).toBe(272);
            // collapse row
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            // test %
            ri1.height = '50%';
            ri1.width = '50%';

            fixture.detectChanges();
            row = hierarchicalGrid.gridAPI.get_row_by_index(1) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();


            childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            // check sizes are applied
            expect(childGrid.width).toBe(ri1.width);
            expect(childGrid.height).toBe(ri1.height);
            expect(childGrid.nativeElement.style.height).toBe(ri1.height);
            expect(childGrid.nativeElement.style.width).toBe(ri1.width);
            // check virtualization state
            expect(childGrid.verticalScrollContainer.state.chunkSize).toBe(11);
            expect(childGrid.verticalScrollContainer.getScroll().scrollHeight).toBe(714);
            hVirt = childGrid.gridAPI.get_row_by_index(0).virtDirRow;
            expect(hVirt.getScroll().scrollWidth).toBe(272);
        });

        it('should destroy cached instances of child grids when root grid is destroyed', async () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const children = hierarchicalGrid.gridAPI.getChildGrids(true);
            expect(children.length).toBe(2);
            const child1 = children[0] as IgxHierarchicalGridComponent;
            const child2 = children[1] as IgxHierarchicalGridComponent;
            expect(child1._destroyed).toBeFalsy();
            expect(child2._destroyed).toBeFalsy();
            hierarchicalGrid.verticalScrollContainer.scrollTo(hierarchicalGrid.dataView.length - 1);
            await wait();
            fixture.detectChanges();

            // check that we have child is not destroyed
            expect(child1._destroyed).toBeFalsy();
            expect(child2._destroyed).toBeFalsy();

            // destroy hgrid
            fixture.destroy();

            expect(child1._destroyed).toBeTruthy();
            expect(child2._destroyed).toBeTruthy();
        });

        it('should emit child grid events with the related child grid instance as an event arg.', () => {
            hierarchicalGrid.cellSelection = 'single';
            fixture.detectChanges();
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;
            const cellElem = childGrid.gridAPI.get_row_by_index(0).cells.toArray()[0];
            const cell = childGrid.getRowByIndex(0).cells[0] as CellType;
            const ri1 = fixture.componentInstance.rowIsland1;

            expect(cell.active).toBe(false);
            expect(cell.selected).toBe(false);

            vi.spyOn(ri1.cellClick, 'emit');

            const event = new Event('click');
            cellElem.nativeElement.dispatchEvent(event);
            const args: IGridCellEventArgs = {
                cell,
                event,
                owner: childGrid
            };

            fixture.detectChanges();
            expect(ri1.cellClick.emit).toHaveBeenCalledTimes(1);
            expect(ri1.cellClick.emit).toHaveBeenCalledWith(args);

            cell.selected = true;
            fixture.detectChanges();

            expect(cell.selected).toBe(true);
            expect(childGrid.selectedCells[0].row.index).toEqual(cell.row.index);
            expect(childGrid.selectedCells[0].column.field).toEqual(cell.column.field);
        });

        it('should filter correctly on row island', () => {
            const uniqueData = [
                {
                    ID: 1,
                    ProductName: 'Parent Name',
                    childData: [
                        {
                            ID: 11,
                            ProductName: 'Child11 ProductName'
                        },
                        {
                            ID: 12,
                            ProductName: 'Child12 ProductName'
                        }
                    ],
                    childData2: [
                        {
                            ID: 21,
                            Col1: 'Child21 Col1',
                            Col2: 'Child21 Col2',
                            Col3: 'Child21 Col3'
                        },
                        {
                            ID: 22,
                            Col1: 'Child22 Col1',
                            Col2: 'Child22 Col2',
                            Col3: 'Child22 Col3'
                        }
                    ]
                }
            ];
            fixture.componentInstance.data = uniqueData;
            fixture.detectChanges();

            const rowIsland1 = fixture.componentInstance.rowIsland1 as IgxRowIslandComponent;
            rowIsland1.filter('ProductName', 'Child12', IgxStringFilteringOperand.instance().condition('contains'), true);

            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid1 = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;
            expect(childGrid1.data.length).toEqual(2);
            expect(childGrid1.filteredData.length).toEqual(1);
            expect(childGrid1.rowList.length).toEqual(1);
            expect(childGrid1.gridAPI.get_cell_by_index(0, 'ProductName').nativeElement.innerText).toEqual('Child12 ProductName');
        });

        it('should allow binding to complex object.', () => {
            const rowIsland1 = fixture.componentInstance.rowIsland1 as IgxRowIslandComponent;
            const rowIsland2 = fixture.componentInstance.rowIsland2 as IgxRowIslandComponent;
            rowIsland1.key = 'childData.Records';
            rowIsland2.key = 'childData2.Records';

            hierarchicalGrid.childLayoutKeys = ['childData.Records', 'childData2.Records'];
            const complexObjData = [
                {
                    ID: 1,
                    ProductName: 'Parent Name',
                    childData: {
                        Records: [
                            {
                                ID: 11,
                                ProductName: 'Child11 ProductName'
                            },
                            {
                                ID: 12,
                                ProductName: 'Child12 ProductName'
                            }
                        ]
                    },
                    childData2: {
                        Records: [
                            {
                                ID: 21,
                                Col1: 'Child21 Col1',
                                Col2: 'Child21 Col2',
                                Col3: 'Child21 Col3'
                            },
                            {
                                ID: 22,
                                Col1: 'Child22 Col1',
                                Col2: 'Child22 Col2',
                                Col3: 'Child22 Col3'
                            }
                        ]
                    }
                }
            ];
            fixture.componentInstance.data = complexObjData;
            fixture.detectChanges();

            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid1 = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;
            const childGrid2 = childGrids[1].query(By.css('igx-hierarchical-grid')).componentInstance;
            expect(childGrid1.data.length).toEqual(2);
            expect(childGrid2.data.length).toEqual(2);

            expect(childGrid1.data[0].ID).toBe(11);
            expect(childGrid2.data[0].ID).toBe(21);
        });

        it('should expose the (child) grid instance as context of the empty grid template', () => {
            fixture = TestBed.createComponent(IgxHierarchicalGridEmptyTemplateComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
            expect(fixture.componentInstance.childGridRef).toBe(null);

            const firstDataItem = fixture.componentInstance.data[0];
            firstDataItem.childData = [];
            fixture.componentInstance.data[0] = firstDataItem;
            fixture.detectChanges();

            hierarchicalGrid.expandRow(fixture.componentInstance.data[0]);
            fixture.detectChanges();

            const child1Grids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const child1Grid = child1Grids[0].query(By.css('igx-hierarchical-grid'));
            const gridBody = child1Grid.query(By.css('.igx-grid__tbody'));
            expect(gridBody.nativeElement.innerText).toBe('Get child grid ref'); //text from custom template button

            const button = gridBody.nativeElement.querySelector('button');
            button.click();
            fixture.detectChanges();

            expect(fixture.componentInstance.childGridRef.elementRef.nativeElement).toEqual(child1Grid.nativeElement);
        });

        it('should update columns property of row islands on columns change.', async () => {

            expect(hierarchicalGrid.childLayoutList.first.columns.length, 'Initial columns length should be 2').toEqual(2);
            expect(hierarchicalGrid.childLayoutList.first.columnList.length, 'Initial columnList length should be 2').toEqual(2);

            fixture.componentInstance.toggleColumns = false;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(hierarchicalGrid.childLayoutList.first.columns.length, 'Columns length should be 0 after toggle').toEqual(0);
            expect(hierarchicalGrid.childLayoutList.first.columnList.length, 'ColumnList length should be 0 after toggle').toEqual(0);
        });

        it('should resolve child grid cols default editable prop correctly based on row island\'s rowEditable.', () => {
            hierarchicalGrid.rowEditable = false;
            hierarchicalGrid.childLayoutList.first.rowEditable = true;
            fixture.detectChanges();
            // expand row
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            //check child grid column are editable
            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid1 = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            expect(childGrid1.columns[0].editable).toBe(true);
            expect(childGrid1.columns[1].editable).toBe(true);
        });

        it('should update the row island summary UI when disabledSummaries is changed at runtime', async () => {
            const masterRow = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(masterRow.expander);
            fixture.detectChanges();

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            fixture.detectChanges();

            childGrid.columns.forEach(c => c.hasSummary = true);
            fixture.detectChanges();
            await fixture.whenStable();

            const column = childGrid.columns.find(c => c.field === 'ProductName');
            expect(column).toBeDefined();
            fixture.detectChanges();
            await fixture.whenStable();

            const summaryCells = childGrid.nativeElement.querySelectorAll('igx-grid-summary-cell');
            const summaryCell = summaryCells[1];

            expect(summaryCell).toBeDefined();
            expect(summaryCell.textContent.trim().length).toBeGreaterThan(0);

            const getterSpy = vi.spyOn(column, 'disabledSummaries', 'get');

            column.disabledSummaries = ['count'];
            fixture.detectChanges();
            await vi.waitFor(() => {
                fixture.detectChanges();
                expect(summaryCell.textContent.trim()).toEqual('');
            });

            // The exact number of reads depends on the rendered summary cells, which depends on the browser layout
            expect(getterSpy).toHaveBeenCalled();
        });

        it('should verify gridCreated and gridInitialized events emit correct parentRowData', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            const rowIsland = fixture.componentInstance.rowIsland1;

            vi.spyOn(rowIsland.gridCreated, 'emit');
            vi.spyOn(rowIsland.gridInitialized, 'emit');

            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            expect(rowIsland.gridCreated.emit).toHaveBeenCalledTimes(1);
            expect(rowIsland.gridCreated.emit).toHaveBeenCalledWith(expect.objectContaining({ parentRowData: row.data }));
            expect(rowIsland.gridInitialized.emit).toHaveBeenCalledTimes(1);
            expect(rowIsland.gridInitialized.emit).toHaveBeenCalledWith(expect.objectContaining({ parentRowData: row.data }));
        });
    });

    describe('IgxHierarchicalGrid Children Sizing #hGrid', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridSizingComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;
        const TBODY_CLASS = '.igx-grid__tbody-content';

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridSizingComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should create a child grid with null height when its data is unset then set to a number under 10', () => {
            fixture.detectChanges();
            // expansion
            const row = hierarchicalGrid.rowList.first as unknown as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            let defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(childGrid.calcHeight).toBeNull();
            childGrid.data = fixture.componentInstance.data;
            fixture.detectChanges();

            defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(childGrid.calcHeight).toBeNull();
            expect(childGrid.data.length).toEqual(1);
            expect(childGrid.rowList.length).toEqual(1);
        });

        it('should create a child grid with auto-size when its data is unset then set to a number above 10', () => {
            fixture.detectChanges();
            // expansion
            const row = hierarchicalGrid.rowList.first as unknown as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            let defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(childGrid.calcHeight).toBeNull();
            childGrid.data = fixture.componentInstance.fullData;
            fixture.detectChanges();

            defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBe('510px');
            expect(childGrid.calcHeight).toBe(510);
            expect(childGrid.data.length).toEqual(100000);
            expect(childGrid.rowList.length).toEqual(11);
        });

        it('should create a child grid with auto-size when its data is unset then set to a number above 10 and height is 50%', () => {
            fixture.componentInstance.childHeight = '50%';
            fixture.detectChanges();
            // expansion
            const row = hierarchicalGrid.rowList.first as unknown as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            let defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(childGrid.calcHeight).toBeNull();
            childGrid.data = fixture.componentInstance.fullData;
            fixture.detectChanges();

            defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBe('510px');
            expect(childGrid.calcHeight).toBe(510);
            expect(childGrid.data.length).toEqual(100000);
            expect(childGrid.rowList.length).toEqual(11);
        });

        it('should create a child grid fixed size when height is set to px', () => {
            fixture.componentInstance.childHeight = '600px';
            fixture.detectChanges();
            // expansion
            const row = hierarchicalGrid.rowList.first as unknown as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            let defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            let defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeightNum).toBeGreaterThan(500);
            expect(defaultHeightNum).toBeLessThan(600);
            expect(childGrid.calcHeight).toBeGreaterThan(500);
            expect(childGrid.calcHeight).toBeLessThan(600);
            expect(childGrid.rowList.length).toEqual(0);
            childGrid.data = fixture.componentInstance.fullData;
            fixture.detectChanges();

            defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            defaultHeightNum = parseInt(defaultHeight, 10);
            expect(defaultHeightNum).toBeGreaterThan(500);
            expect(defaultHeightNum).toBeLessThan(600);
            expect(childGrid.calcHeight).toBeGreaterThan(500);
            expect(childGrid.calcHeight).toBeLessThan(600);
            expect(childGrid.data.length).toEqual(100000);
            expect(childGrid.rowList.length).toEqual(12);
        });

        it('should create a child grid null height regardless of data when height is set to null', () => {
            fixture.componentInstance.childHeight = null;
            fixture.detectChanges();
            // expansion
            const row = hierarchicalGrid.rowList.first as unknown as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            const childGrids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const childGrid = childGrids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            let defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(childGrid.calcHeight).toBeNull();
            childGrid.data = fixture.componentInstance.semiData;
            fixture.detectChanges();

            defaultHeight = childGrids[0].query(By.css(TBODY_CLASS)).styles.height;
            expect(defaultHeight).toBeFalsy();
            expect(childGrid.calcHeight).toBeNull();
            expect(childGrid.data.length).toEqual(15);
            expect(childGrid.rowList.length).toEqual(15);
        });
    });

    describe('IgxHierarchicalGrid Remote Scenarios #hGrid', () => {
        let fixture: ComponentFixture<IgxHGridRemoteOnDemandComponent>;
        const TBODY_CLASS = '.igx-grid__tbody-content';
        const THEAD_CLASS = '.igx-grid-thead';

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHGridRemoteOnDemandComponent);
            fixture.detectChanges();
        });

        // To investigate why it times out
        it('should render loading indicator when loading and autoGenerate are enabled', async () => {
            fixture.detectChanges();

            const grid = fixture.componentInstance.instance;
            const gridBody = fixture.debugElement.query(By.css(TBODY_CLASS));
            const gridHead = fixture.debugElement.query(By.css(THEAD_CLASS));
            let loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            let colHeaders = gridHead.queryAll(By.css('igx-grid-header'));

            expect(loadingIndicator).not.toBeNull();
            expect(colHeaders.length).toBe(0);
            expect(gridBody.nativeElement.textContent).not.toEqual(grid.emptyFilteredGridMessage);

            // Check for loaded rows in grid's container
            fixture.componentInstance.databind();
            fixture.detectChanges();

            loadingIndicator = gridBody.query(By.css('.igx-grid__loading'));
            colHeaders = gridHead.queryAll(By.css('igx-grid-header'));
            expect(colHeaders.length).toBeGreaterThan(0);
            expect(loadingIndicator).toBeNull();

            const row = grid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            // Tick is required for height to be recalculated and rerendered
            await fixture.whenStable();
            fixture.detectChanges();

            const rowIslandDOM = fixture.debugElement.query(By.css('.igx-grid__hierarchical-indent .igx-grid'));
            const rowIslandBody = rowIslandDOM.query(By.css('.igx-grid__tbody-content'));
            expect(parseInt(window.getComputedStyle(rowIslandBody.nativeElement).height, 10)).toBe(255);
        });

        it('should render disabled collapse all icon for child grid even when it has no data but with child row island', () => {
            const hierarchicalGrid = fixture.componentInstance.instance;

            fixture.componentInstance.databind();
            fixture.detectChanges();

            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const gridHead = fixture.debugElement.queryAll(By.css(THEAD_CLASS))[1];
            const headerExpanderElem = gridHead.queryAll(By.css('.igx-grid__hierarchical-expander--header'))[0];
            const icon = headerExpanderElem.query(By.css('igx-icon')).componentInstance;
            const iconTxt = headerExpanderElem.query(By.css('igx-icon')).nativeElement.textContent.toLowerCase();
            expect(iconTxt).toBe('unfold_less');
            expect(icon.getActive).toBe(false);
        });

        it('should not show a backdrop over a child grid with auto-generated columns that finished loading on demand', async () => {
            const hierarchicalGrid = fixture.componentInstance.instance;
            vi.spyOn(fixture.componentInstance, 'gridCreated').mockImplementation(({ grid }) => {
                grid.autoGenerate = true;
                grid.isLoading = true;
            });
            fixture.componentInstance.databind();
            fixture.detectChanges();

            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();
            await fixture.whenStable();

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            childGrid.data = fixture.componentInstance.generateRowIslandData(5);
            const wrapper = childGrid.loadingOverlay.element.closest('[class*="igx-overlay__wrapper"]');
            childGrid.isLoading = false;
            await nextFrame();

            expect(wrapper.classList.contains('igx-overlay__wrapper--modal')).toBe(false);
        });

        it('should keep already expanded child grids\' data when expanding subsequent ones', async () => {
            const hierarchicalGrid = fixture.componentInstance.instance;

            fixture.componentInstance.databind();
            fixture.detectChanges();

            const row0 = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row0.expander);
            fixture.detectChanges();
            await fixture.whenStable();

            let childGrids = hierarchicalGrid.gridAPI.getChildGrids();
            expect(childGrids.length).toBe(1);
            expect(childGrids[0].data.length).toBeGreaterThan(0);

            const row1 = hierarchicalGrid.gridAPI.get_row_by_index(2) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();
            await fixture.whenStable();

            childGrids = hierarchicalGrid.gridAPI.getChildGrids();
            expect(childGrids.length).toBe(2);
            expect(childGrids[0].data.length).toBeGreaterThan(0);
            expect(childGrids[1].data.length).toBeGreaterThan(0);
        });
    });

    describe('IgxHierarchicalGrid Template Changing Scenarios #hGrid', () => {
        const THEAD_CLASS = '.igx-grid-thead';
        let fixture: ComponentFixture<IgxHierarchicalGridColumnsUpdateComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridColumnsUpdateComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should render correct columns when setting columns for child in AfterViewInit using @for', () => {
            const gridHead = fixture.debugElement.query(By.css(THEAD_CLASS));
            const colHeaders = gridHead.queryAll(By.css('igx-grid-header'));
            expect(colHeaders.length).toEqual(2);
            expect(colHeaders[0].nativeElement.innerText).toEqual('ID');
            expect(colHeaders[1].nativeElement.innerText).toEqual('ProductName');

            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const child1Grids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const child1Grid = child1Grids[0].query(By.css('igx-hierarchical-grid'));
            const child1Headers = child1Grid.queryAll(By.css('igx-grid-header'));

            expect(child1Headers.length).toEqual(5);
            expect(child1Headers[0].nativeElement.innerText).toEqual('ID');
            expect(child1Headers[1].nativeElement.innerText).toEqual('ProductName');
            expect(child1Headers[2].nativeElement.innerText).toEqual('Col1');
            expect(child1Headers[3].nativeElement.innerText).toEqual('Col2');
            expect(child1Headers[4].nativeElement.innerText).toEqual('Col3');

            const row1 = child1Grid.componentInstance.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();

            const child2Grids = child1Grid.queryAll(By.css('igx-child-grid-row'));
            const child2Grid = child2Grids[0].query(By.css('igx-hierarchical-grid'));
            const child2Headers = child2Grid.queryAll(By.css('igx-grid-header'));

            expect(child2Headers.length).toEqual(3);
            expect(child2Headers[0].nativeElement.innerText).toEqual('ID');
            expect(child2Headers[1].nativeElement.innerText).toEqual('ProductName');
            expect(child2Headers[2].nativeElement.innerText).toEqual('Col1');
        });

        it('should render correct columns when setting columns for parent and child post init using @for', async () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const child1Grids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const child1Grid = child1Grids[0].query(By.css('igx-hierarchical-grid')).componentInstance;

            fixture.componentInstance.parentCols = ['Col1', 'Col2'];
            fixture.componentInstance.islandCols1 = ['ID', 'ProductName', 'Col1'];
            fixture.detectChanges();
            await fixture.whenStable();

            // check parent cols
            expect(hierarchicalGrid.columns.length).toBe(4);
            expect(hierarchicalGrid.columns[0].field).toBe('ID');
            expect(hierarchicalGrid.columns[1].field).toBe('ProductName');
            expect(hierarchicalGrid.columns[2].field).toBe('Col1');
            expect(hierarchicalGrid.columns[3].field).toBe('Col2');
            // check child cols
            expect(child1Grid.columns.length).toBe(3);
            expect(child1Grid.columns[0].field).toBe('ID');
            expect(child1Grid.columns[1].field).toBe('ProductName');
            expect(child1Grid.columns[2].field).toBe('Col1');
        });

        it('should update columns for expanded child when adding column to row island', async () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const child1Grids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const child1Grid = child1Grids[0].query(By.css('igx-hierarchical-grid'));

            const row1 = child1Grid.componentInstance.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();

            const child2Grids = child1Grid.queryAll(By.css('igx-child-grid-row'));
            const child2Grid = child2Grids[0].query(By.css('igx-hierarchical-grid'));
            let child2Headers = child2Grid.queryAll(By.css('igx-grid-header'));

            expect(child2Headers.length).toEqual(3);
            expect(child2Headers[0].nativeElement.innerText).toEqual('ID');
            expect(child2Headers[1].nativeElement.innerText).toEqual('ProductName');
            expect(child2Headers[2].nativeElement.innerText).toEqual('Col1');

            fixture.componentInstance.islandCols2.push('Col2');
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            child2Headers = child2Grid.queryAll(By.css('igx-grid-header'));
            expect(child2Headers.length).toEqual(4);
            expect(child2Headers[0].nativeElement.innerText).toEqual('ID');
            expect(child2Headers[1].nativeElement.innerText).toEqual('ProductName');
            expect(child2Headers[2].nativeElement.innerText).toEqual('Col1');
            expect(child2Headers[3].nativeElement.innerText).toEqual('Col2');

            const child1Headers = child1Grid.query(By.css(THEAD_CLASS)).queryAll(By.css('igx-grid-header'));
            expect(child1Headers.length).toEqual(5);
            expect(child1Headers[0].nativeElement.innerText).toEqual('ID');
            expect(child1Headers[1].nativeElement.innerText).toEqual('ProductName');
            expect(child1Headers[2].nativeElement.innerText).toEqual('Col1');
            expect(child1Headers[3].nativeElement.innerText).toEqual('Col2');
            expect(child1Headers[4].nativeElement.innerText).toEqual('Col3');

            const gridHead = fixture.debugElement.query(By.css(THEAD_CLASS));
            const colHeaders = gridHead.queryAll(By.css('igx-grid-header'));
            expect(colHeaders.length).toEqual(2);
            expect(colHeaders[0].nativeElement.innerText).toEqual('ID');
            expect(colHeaders[1].nativeElement.innerText).toEqual('ProductName');
        });

        it('should update columns for rendered child that is collapsed when adding column to row island', async () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const child1Grids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const child1Grid = child1Grids[0].query(By.css('igx-hierarchical-grid'));

            const row1 = child1Grid.componentInstance.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();

            const child2Grids = child1Grid.queryAll(By.css('igx-child-grid-row'));
            const child2Grid = child2Grids[0].query(By.css('igx-hierarchical-grid'));
            let child2Headers = child2Grid.queryAll(By.css('igx-grid-header'));

            expect(child2Headers.length).toEqual(3);
            expect(child2Headers[0].nativeElement.innerText).toEqual('ID');
            expect(child2Headers[1].nativeElement.innerText).toEqual('ProductName');
            expect(child2Headers[2].nativeElement.innerText).toEqual('Col1');

            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();

            fixture.componentInstance.islandCols2.push('Col2');
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            UIInteractions.simulateClickAndSelectEvent(row1.expander);
            fixture.detectChanges();

            child2Headers = child2Grid.queryAll(By.css('igx-grid-header'));
            expect(child2Headers.length).toEqual(4);
            expect(child2Headers[0].nativeElement.innerText).toEqual('ID');
            expect(child2Headers[1].nativeElement.innerText).toEqual('ProductName');
            expect(child2Headers[2].nativeElement.innerText).toEqual('Col1');
            expect(child2Headers[3].nativeElement.innerText).toEqual('Col2');
        });

        it('test getRowByIndex API methods', () => {
            const nonExistingRow = hierarchicalGrid.getRowByKey('nonexisting');
            expect(nonExistingRow).toBeUndefined();

            const nonExistingRow2 = hierarchicalGrid.getRowByIndex(-1);
            expect(nonExistingRow2).toBeUndefined();

            const cell00 = hierarchicalGrid.getCellByColumn(0, 'ID');
            expect(cell00.row.index).toBe(0);
            expect(cell00.column.visibleIndex).toBe(0);

            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const child1Grids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const child1Grid = child1Grids[0].query(By.css('igx-hierarchical-grid'));

            const firstRow = child1Grid.componentInstance.getRowByIndex(0);
            firstRow.expanded = true;

            expect(firstRow.hasChildren).toBe(true);
            expect(firstRow.children).toBeUndefined();
            expect(firstRow.viewIndex).toEqual(0);
            expect(firstRow.key).toBeDefined();
            expect(firstRow.data.ID).toEqual('00');
            expect(firstRow.pinned).toBe(false);
            expect(firstRow.selected).toBe(false);
            expect(firstRow.expanded).toBe(true);
            expect(firstRow.deleted).toBe(false);
            expect(firstRow.inEditMode).toBe(false);

            // Toggle expanded state
            firstRow.expanded = false;
            expect(firstRow.expanded).toBe(false);
        });
    });

    describe('IgxHierarchicalGrid hide child columns', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridHidingPinningColumnsComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridHidingPinningColumnsComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should fire hiddenChange and pinnedChange events for child grid.', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const child1Grids = fixture.debugElement.queryAll(By.css('igx-child-grid-row'));
            const child1Grid = child1Grids[0].query(By.css('igx-hierarchical-grid'));

            // Pinning

            const childHeader1 = GridFunctions.getColumnHeaders(fixture)[2];

            const firstHeaderIcon = childHeader1.query(By.css('.igx-icon'));

            vi.spyOn(child1Grid.componentInstance.columns[0].pinnedChange, 'emit');

            expect(GridFunctions.isHeaderPinned(childHeader1.parent)).toBeFalsy();
            expect(child1Grid.componentInstance.columns[0].pinned).toBeFalsy();
            expect(firstHeaderIcon).toBeDefined();

            UIInteractions.simulateClickAndSelectEvent(firstHeaderIcon);
            fixture.detectChanges();

            expect(child1Grid.componentInstance.columns[0].pinnedChange.emit).toHaveBeenCalledTimes(1);
            expect(child1Grid.componentInstance.columns[0].pinned).toBeTruthy();

            // Hiding

            const childHeader2 = GridFunctions.getColumnHeaders(fixture)[4];

            const secondHeaderIcon = childHeader2.query(By.css('.igx-icon'));

            const lastIndex = child1Grid.componentInstance.columns.length - 1;
            vi.spyOn(child1Grid.componentInstance.columns[lastIndex].hiddenChange, 'emit');

            expect(child1Grid.componentInstance.columns[lastIndex].hidden).toBeFalsy();
            expect(secondHeaderIcon).toBeDefined();

            UIInteractions.simulateClickAndSelectEvent(secondHeaderIcon);
            fixture.detectChanges();

            expect(child1Grid.componentInstance.columns[lastIndex].hiddenChange.emit).toHaveBeenCalledTimes(1);
            expect(child1Grid.componentInstance.columns[lastIndex].hidden).toBeTruthy();
        });
    });

    describe('IgxHierarchicalGrid Runtime Row Island change Scenarios #hGrid', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridToggleRIComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridToggleRIComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should allow changing row islands runtime in root grid.', () => {
            let row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            let hGrids = fixture.debugElement.queryAll(By.css('igx-hierarchical-grid'));
            let childGrids = hierarchicalGrid.gridAPI.getChildGrids();
            expect(childGrids.length).toBe(1);
            expect(hGrids.length).toBe(2);

            fixture.componentInstance.toggleRI = false;
            fixture.detectChanges();

            hGrids = fixture.debugElement.queryAll(By.css('igx-hierarchical-grid'));
            childGrids = hierarchicalGrid.gridAPI.getChildGrids();
            expect(childGrids.length).toBe(0);
            expect(hGrids.length).toBe(1);
            expect(row.expander).toBe(undefined);

            fixture.componentInstance.toggleRI = true;
            fixture.detectChanges();

            hGrids = fixture.debugElement.queryAll(By.css('igx-hierarchical-grid'));
            childGrids = hierarchicalGrid.gridAPI.getChildGrids();
            row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            expect(childGrids.length).toBe(1);
            expect(hGrids.length).toBe(2);
            expect(row.expander).not.toBe(undefined);
        });

        it('should allow changing row islands runtime in child grid.', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            let childGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            const childRow = childGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(childRow.expander);
            fixture.detectChanges();

            let hGrids = fixture.debugElement.queryAll(By.css('igx-hierarchical-grid'));
            expect(hGrids.length).toBe(3);
            expect(childGrid.gridAPI.getChildGrids().length).toBe(1);

            fixture.componentInstance.toggleChildRI = false;
            fixture.detectChanges();

            hGrids = fixture.debugElement.queryAll(By.css('igx-hierarchical-grid'));
            childGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            expect(hGrids.length).toBe(2);
            expect(childGrid.gridAPI.getChildGrids().length).toBe(0);

            fixture.componentInstance.toggleChildRI = true;
            fixture.detectChanges();

            hGrids = fixture.debugElement.queryAll(By.css('igx-hierarchical-grid'));
            childGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            expect(hGrids.length).toBe(3);
            expect(childGrid.gridAPI.getChildGrids().length).toBe(1);

        });

        it('should allow changing row islands runtime in nested child grid.', () => {
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            const childRow = childGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(childRow.expander);
            fixture.detectChanges();

            let hGrids = fixture.debugElement.queryAll(By.css('igx-hierarchical-grid'));
            expect(hGrids.length).toBe(3);
            expect(childGrid.gridAPI.getChildGrids().length).toBe(1);

            fixture.componentInstance.toggleRINested = true;
            fixture.detectChanges();

            const nestedChildGrid = childGrid.gridAPI.getChildGrids()[0];
            const nestedChildRow = nestedChildGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(nestedChildRow.expander);
            fixture.detectChanges();

            hGrids = fixture.debugElement.queryAll(By.css('igx-hierarchical-grid'));
            expect(hGrids.length).toBe(4);
            expect(nestedChildGrid.gridAPI.getChildGrids().length).toBe(1);
        });

        it(`Should apply template to both parent and child grids`, () => {
            const customFixture = TestBed.createComponent(IgxHierarchicalGridCustomRowEditOverlayComponent);
            customFixture.detectChanges();
            hierarchicalGrid = customFixture.componentInstance.hgrid;
            hierarchicalGrid.primaryKey = 'ID';
            hierarchicalGrid.rowEditable = true;

            let cellElem = hierarchicalGrid.gridAPI.get_cell_by_index(0, 'ProductName');
            let row = hierarchicalGrid.gridAPI.get_row_by_index(0);

            UIInteractions.simulateDoubleClickAndSelectEvent(cellElem);
            customFixture.detectChanges();
            expect(row.inEditMode).toBe(true);

            const mainGridOverlay = GridFunctions.getRowEditingOverlay(customFixture);
            expect(mainGridOverlay).not.toBeNull();

            const mainGridOverlayTextContent = mainGridOverlay.querySelector('.igx-banner__text').textContent;
            const mainGridOverlayActionsContent = mainGridOverlay.querySelector('.igx-banner__actions').textContent;

            expect(mainGridOverlayTextContent).toBe(' You have 0 changes in this row and 0 hidden columns\n');
            expect(mainGridOverlayActionsContent).toBe('CancelDone');

            hierarchicalGrid.expandRow(hierarchicalGrid.getRowByIndex(0).key);
            customFixture.detectChanges();

            const secondLevelGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            expect(secondLevelGrid).not.toBeNull();

            secondLevelGrid.primaryKey = 'ID';
            customFixture.detectChanges();

            expect(GridFunctions.getRowEditingOverlay(customFixture)).toBeDefined();

            cellElem = secondLevelGrid.gridAPI.get_cell_by_index(0, 'ProductName');
            row = secondLevelGrid.gridAPI.get_row_by_index(0);

            UIInteractions.simulateDoubleClickAndSelectEvent(cellElem);
            customFixture.detectChanges();
            expect(row.inEditMode).toBe(true);

            const nestedGridOverlay = GridFunctions.getRowEditingOverlay(customFixture);
            expect(nestedGridOverlay).not.toBeNull();

            const nestedGridOverlayTextContent = nestedGridOverlay.querySelector('.igx-banner__text').textContent;
            const nestedGridOverlayActionsContent = nestedGridOverlay.querySelector('.igx-banner__actions').textContent;

            expect(nestedGridOverlayTextContent).toBe('Row Edit Text');
            expect(nestedGridOverlayActionsContent).toBe('Row Edit Actions');
        });

        it(`Should set ID column's width property to auto on init`, () => {
            const customFixture = TestBed.createComponent(IgxHierarchicalGridAutoSizeColumnsComponent);
            hierarchicalGrid.primaryKey = 'ID';
            hierarchicalGrid = customFixture.componentInstance.hgrid;
            customFixture.detectChanges();

            expect(hierarchicalGrid).not.toBeNull();
            expect(hierarchicalGrid).not.toBeUndefined();
        });

        it(`Should keep the overlay when scrolling an igxHierarchicalGrid with an opened
                row island with <= 2 data records`, async () => {
            hierarchicalGrid.primaryKey = 'ID';
            hierarchicalGrid.rowEditable = true;
            hierarchicalGrid.getRowByIndex(0).expanded = true;
            fixture.detectChanges();

            const secondLevelGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            expect(secondLevelGrid).not.toBeNull();
            secondLevelGrid.getRowByIndex(0).expanded = true;
            fixture.detectChanges();

            const thirdLevelGrid = secondLevelGrid.gridAPI.getChildGrids()[0];
            thirdLevelGrid.primaryKey = 'ID';
            thirdLevelGrid.rowEditable = true;
            fixture.detectChanges();

            expect(thirdLevelGrid).not.toBeNull();
            expect(thirdLevelGrid.data.length).toBe(2);

            const cellElem = thirdLevelGrid.gridAPI.get_cell_by_index(0, 'ChildLevels');
            const row = thirdLevelGrid.gridAPI.get_row_by_index(0);

            UIInteractions.simulateDoubleClickAndSelectEvent(cellElem);
            fixture.detectChanges();
            expect(row.inEditMode).toBe(true);
            fixture.detectChanges();

            let overlay = GridFunctions.getRowEditingOverlay(fixture);
            expect(overlay).not.toBeNull();

            await hierarchicalGrid.dragScroll({ left: 0, top: 10 });
            fixture.detectChanges();
            await nextFrame();

            overlay = GridFunctions.getRowEditingOverlay(fixture);
            expect(overlay).not.toBeNull();
        });

    });

    describe('Columns and row islands runtime change', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridToggleRIAndColsComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;

        it('should allow changing columns runtime in root grid when there are no row islands.', async () => {
            fixture = TestBed.createComponent(IgxHierarchicalGridToggleRIAndColsComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
            expect(hierarchicalGrid.childLayoutList.length).toBe(0);
            expect(hierarchicalGrid.columns.length).toBe(0);
            fixture.componentInstance.toggleColumns = true;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(hierarchicalGrid.columns.length).toBe(2);

            fixture.componentInstance.toggleRI = true;
            fixture.detectChanges();
            expect(hierarchicalGrid.childLayoutList.length).toBe(1);
        });

        describe('in zoneless change detection', () => {
            beforeEach(() => {
                TestBed.configureTestingModule({
                    imports: [IgxHierarchicalGridReplaceColumnsComponent],
                    providers: [provideZonelessChangeDetection(), provideCheckNoChangesConfig({ exhaustive: true })]
                });
            });

            it('should size replaced root columns when there are no root summaries', async () => {
                const fix = TestBed.createComponent(IgxHierarchicalGridReplaceColumnsComponent);
                const host = fix.componentInstance;
                await fix.whenStable();
                const grid = host.hgrid();

                host.data.set(host.makeData(1));
                host.columns.set(host.makeColumns(1));
                await fix.whenStable();
                const title = grid.nativeElement.querySelector('igx-grid-header .igx-grid-th__title');
                expect(title.textContent.trim()).toBe('G1 C0');
                const hScroll = grid.headerContainer.getScroll() as HTMLElement;
                expect(parseFloat((hScroll.firstElementChild as HTMLElement).style.width)).toBe(30 * 140);

                host.columns.set(host.makeColumns(2).slice(0, 20));
                await fix.whenStable();
                expect(grid.nativeElement.getAttribute('aria-colcount')).toBe('20');
                expect(parseFloat((hScroll.firstElementChild as HTMLElement).style.width)).toBe(20 * 180);
            });
        });
    });

    describe('IgxHierarchicalGrid custom template #hGrid', () => {

        it('should allow setting custom template for expand/collapse icons', () => {
            const fixture = TestBed.createComponent(IgxHierarchicalGridCustomTemplateComponent);
            fixture.detectChanges();

            const hierarchicalGrid = fixture.componentInstance.hgrid;

            let rows = hierarchicalGrid.dataRowList.toArray();
            for (const row of rows) {
                const expander = row.nativeElement.querySelector('.igx-grid__hierarchical-expander');
                expect((expander as HTMLElement).innerText).toBe('COLLAPSED');
            }
            hierarchicalGrid.expandChildren = true;
            fixture.detectChanges();
            rows = hierarchicalGrid.dataRowList.toArray();
            for (const row of rows) {
                const expander = row.nativeElement.querySelector('.igx-grid__hierarchical-expander');
                expect((expander as HTMLElement).innerText).toBe('EXPANDED');
            }

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0];
            const childRows = childGrid.dataRowList.toArray();
            for (const row of childRows) {
                const expander = row.nativeElement.querySelector('.igx-grid__hierarchical-expander');
                expect((expander as HTMLElement).innerText).toBe('COLLAPSED');
            }

            expect((hierarchicalGrid as any).headerHierarchyExpander.nativeElement.innerText).toBe('EXPANDED');
            expect((childGrid as any).headerHierarchyExpander.nativeElement.innerText).toBe('COLLAPSED');

            childRows[0].toggle();
            fixture.detectChanges();
            expect((childGrid as any).headerHierarchyExpander.nativeElement.innerText).toBe('EXPANDED');
            hierarchicalGrid.expandChildren = false;
            fixture.detectChanges();
            expect((hierarchicalGrid as any).headerHierarchyExpander.nativeElement.innerText).toBe('COLLAPSED');
        });

        it('should allow setting custom template for excel style filtering on row island.', () => {
            const fixture = TestBed.createComponent(IgxHierarchicalGridCustomFilteringTemplateComponent);
            fixture.detectChanges();

            const hierarchicalGrid = fixture.componentInstance.hgrid;
            const ri = fixture.componentInstance.rowIsland;
            const firstRow = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(firstRow.expander);
            fixture.detectChanges();

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids()[0] as IgxHierarchicalGridComponent;
            expect(childGrid.excelStyleFilteringComponent).toBe(ri.excelStyleFilteringComponent);
        });

        it('should correctly filter templated row island in hierarchical grid', async () => {
            const fixture = TestBed.createComponent(IgxHierarchicalGridCustomFilteringTemplateComponent);
            fixture.detectChanges();

            const hierarchicalGrid = fixture.componentInstance.hgrid;
            const firstRow = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(firstRow.expander);
            fixture.detectChanges();

            await GridFunctions.clickExcelFilterIconFromCode(fixture, hierarchicalGrid, 'ProductName');

            const searchComponent = GridFunctions.getExcelStyleSearchComponent(fixture, null, 'igx-hierarchical-grid');
            const inputNativeElement = GridFunctions.getExcelStyleSearchComponentInput(fixture, searchComponent, 'igx-hierarchical-grid');
            UIInteractions.clickAndSendInputElementValue(inputNativeElement, 'A4', fixture);

            GridFunctions.clickApplyExcelStyleFiltering(fixture, null, 'igx-hierarchical-grid');
            fixture.detectChanges();

            const gridCellValues = GridFunctions.getColumnCells(fixture, 'ProductName', 'igx-hierarchical-grid-cell')
                .map(c => c.nativeElement.innerText)
                .sort();

            expect(gridCellValues.length).toBe(1);
        });
    });

    describe('IgxHierarchicalGrid Multi-Column Headers', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridMCHComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridMCHComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hGrid;
        });

        it('should fire expandedChange, hiddenChange and pinnedChange events for child grid.', () => {
            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0];
            const columnGroup2 = childGrid.columns[4] as IgxColumnGroupComponent;
            const columnGroup2Header = GridFunctions.getColumnGroupHeaders(fixture)[3];
            const expandIcon = columnGroup2Header.queryAll(By.css('.igx-icon'))[0];
            const pinIcon = columnGroup2Header.queryAll(By.css('.igx-icon'))[1];

            expect(columnGroup2.expanded).toBe(false);
            expect(columnGroup2.pinned).toBe(false);

            UIInteractions.simulateClickEvent(expandIcon.nativeElement);
            fixture.detectChanges();

            expect(columnGroup2.expanded).toBe(true);

            expect(fixture.componentInstance.expandedArgs).toBeDefined();
            expect(fixture.componentInstance.expandedArgs.args).toBe(true);
            expect(fixture.componentInstance.hiddenArgs).toBeDefined();
            expect(fixture.componentInstance.hiddenArgs.args).toBe(true);

            UIInteractions.simulateClickEvent(pinIcon.nativeElement);
            fixture.detectChanges();

            expect(columnGroup2.pinned).toBe(true);
            expect(fixture.componentInstance.pinnedArgs).toBeDefined();
            expect(fixture.componentInstance.pinnedArgs.args).toBe(true);
        });
    });

    describe('IgxHierarchicalGrid Public API #hGrid', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridTestBaseComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;
        // Resize throttle of the rows container (igxFor contentResizeNotify)
        const ROWS_RESIZE_THROTTLE = 40;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridTestBaseComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should allow setting a custom id', () => {
            hierarchicalGrid.id = 'custom-hgrid-id';
            fixture.detectChanges();

            expect(hierarchicalGrid.id).toBe('custom-hgrid-id');
            expect(hierarchicalGrid.nativeElement.id).toBe('custom-hgrid-id');
        });

        it('should get and set totalItemCount through its vertical scroll container', () => {
            hierarchicalGrid.totalItemCount = 55;

            expect(hierarchicalGrid.totalItemCount).toBe(55);
            expect(hierarchicalGrid.verticalScrollContainer.totalItemCount).toBe(55);
        });

        it('should return null foreignKey for the root grid and the parent row key for child grids', () => {
            hierarchicalGrid.primaryKey = 'ID';
            fixture.detectChanges();
            hierarchicalGrid.expandRow('1');
            fixture.detectChanges();

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            expect(hierarchicalGrid.foreignKey).toBeNull();
            expect(childGrid.foreignKey).toBe('1');
        });

        it('should return undefined from getCellByColumn and getCellByKey for missing rows or columns', () => {
            hierarchicalGrid.primaryKey = 'ID';
            fixture.detectChanges();
            hierarchicalGrid.expandRow('0');
            fixture.detectChanges();

            expect(hierarchicalGrid.getCellByColumn(0, 'ID').value).toBe('0');
            expect(hierarchicalGrid.getCellByColumn(0, 'Missing')).toBeUndefined();
            // index 1 is the child grid record of the expanded row
            expect(hierarchicalGrid.getCellByColumn(1, 'ID')).toBeUndefined();
            expect(hierarchicalGrid.getCellByColumn(100, 'ID')).toBeUndefined();

            expect(hierarchicalGrid.getCellByKey('0', 'ProductName').value).toBe('Product: A0');
            expect(hierarchicalGrid.getCellByKey('0', 'Missing')).toBeUndefined();
            expect(hierarchicalGrid.getCellByKey('Missing', 'ID')).toBeUndefined();
        });

        it('should resolve the expansion state of child grid records', () => {
            const childRecord = { key: 'childKey', childGridsData: {} };
            expect(hierarchicalGrid.isExpanded(childRecord)).toBe(false);

            hierarchicalGrid.expandChildren = true;
            expect(hierarchicalGrid.isExpanded(childRecord)).toBe(true);

            hierarchicalGrid.expansionStates = new Map([['childKey', false]]);
            expect(hierarchicalGrid.isExpanded(childRecord)).toBe(false);
        });

        it('should expand and collapse all rows from the header expander when showExpandAll is enabled', () => {
            hierarchicalGrid.showExpandAll = true;
            fixture.detectChanges();
            const headerExpander = hierarchicalGrid.theadRow.headerHierarchyExpander.nativeElement;

            headerExpander.click();
            fixture.detectChanges();
            expect(hierarchicalGrid.hasExpandedRecords()).toBe(true);
            expect(hierarchicalGrid.dataRowList.toArray().every(r => r.expanded)).toBe(true);

            headerExpander.click();
            fixture.detectChanges();
            expect(hierarchicalGrid.hasExpandedRecords()).toBe(false);
            expect(hierarchicalGrid.dataRowList.toArray().some(r => r.expanded)).toBe(false);
        });

        it('should only collapse rows from the header expander when showExpandAll is disabled', () => {
            const headerExpander = hierarchicalGrid.theadRow.headerHierarchyExpander.nativeElement;

            headerExpander.click();
            fixture.detectChanges();
            expect(hierarchicalGrid.hasExpandedRecords()).toBe(false);

            hierarchicalGrid.expandRow(hierarchicalGrid.dataRowList.first.key);
            fixture.detectChanges();
            expect(hierarchicalGrid.hasExpandedRecords()).toBe(true);

            headerExpander.click();
            fixture.detectChanges();
            expect(hierarchicalGrid.hasExpandedRecords()).toBe(false);
        });

        it('should select and deselect a row through the hierarchical row component', () => {
            hierarchicalGrid.rowSelection = GridSelectionMode.multiple;
            fixture.detectChanges();
            const row = hierarchicalGrid.dataRowList.first as unknown as IgxHierarchicalRowComponent;

            row.select();
            fixture.detectChanges();
            expect(row.selected).toBe(true);
            expect(hierarchicalGrid.selectedRows).toEqual([row.key]);

            row.deselect();
            fixture.detectChanges();
            expect(row.selected).toBe(false);
            expect(hierarchicalGrid.selectedRows).toEqual([]);
        });

        it('should not toggle the expansion state of a row that is added in a pending transaction', () => {
            fixture.componentInstance.data = fixture.componentInstance.generateDataUneven(3, 1);
            hierarchicalGrid.primaryKey = 'ID';
            hierarchicalGrid.batchEditing = true;
            fixture.detectChanges();

            hierarchicalGrid.addRow({ ID: 'new', ProductName: 'New product', childData: [{ ID: 'new0', ProductName: 'Child' }] });
            fixture.detectChanges();
            const row = hierarchicalGrid.dataRowList.find(r => r.key === 'new') as unknown as IgxHierarchicalRowComponent;
            expect(row.added).toBe(true);

            row.toggle();
            fixture.detectChanges();

            expect(row.expanded).toBe(false);
            expect(hierarchicalGrid.expansionStates.has('new')).toBe(false);
            expect(hierarchicalGrid.gridAPI.getChildGrids(false).length).toBe(0);
        });

        it('should apply resourceStrings set on the root grid to all existing child grids', () => {
            hierarchicalGrid.expandRow(hierarchicalGrid.dataRowList.first.key);
            fixture.detectChanges();
            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0];
            childGrid.expandRow(childGrid.dataRowList.first.key);
            fixture.detectChanges();
            const nestedChildGrid = childGrid.gridAPI.getChildGrids(false)[0];

            const emptyMessage = 'Custom empty grid message';
            hierarchicalGrid.resourceStrings = { igx_grid_emptyGrid_message: emptyMessage };
            fixture.detectChanges();

            expect(childGrid.resourceStrings.igx_grid_emptyGrid_message).toBe(emptyMessage);
            expect(nestedChildGrid.resourceStrings.igx_grid_emptyGrid_message).toBe(emptyMessage);
        });

        it('should use the resourceStrings of the root grid for row islands without their own', () => {
            const rowIsland = fixture.componentInstance.rowIsland;
            const emptyMessage = 'Root empty grid message';

            hierarchicalGrid.resourceStrings = { igx_grid_emptyGrid_message: emptyMessage };

            expect(rowIsland.resourceStrings).toBe(hierarchicalGrid.resourceStrings);
            expect(rowIsland.resourceStrings.igx_grid_emptyGrid_message).toBe(emptyMessage);
        });

        it('should apply resourceStrings set on a row island to its child grids only', () => {
            const rowIsland = fixture.componentInstance.rowIsland;
            expect(rowIsland.resourceStrings).toEqual(hierarchicalGrid.resourceStrings);

            hierarchicalGrid.expandRow(hierarchicalGrid.dataRowList.first.key);
            fixture.detectChanges();
            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0];

            const emptyMessage = 'Row island empty grid message';
            rowIsland.resourceStrings = { igx_grid_emptyGrid_message: emptyMessage };
            fixture.detectChanges();

            expect(rowIsland.resourceStrings.igx_grid_emptyGrid_message).toBe(emptyMessage);
            expect(childGrid.resourceStrings.igx_grid_emptyGrid_message).toBe(emptyMessage);
            expect(hierarchicalGrid.resourceStrings.igx_grid_emptyGrid_message).not.toBe(emptyMessage);
        });

        it('should propagate batchEditing changes of the root grid to its child grids', () => {
            hierarchicalGrid.expandRow(hierarchicalGrid.dataRowList.first.key);
            fixture.detectChanges();
            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0];
            expect(childGrid.batchEditing).toBe(false);
            expect(childGrid.transactions.enabled).toBe(false);

            hierarchicalGrid.batchEditing = true;
            fixture.detectChanges();
            expect(childGrid.batchEditing).toBe(true);
            expect(childGrid.transactions.enabled).toBe(true);

            hierarchicalGrid.batchEditing = false;
            fixture.detectChanges();
            expect(childGrid.batchEditing).toBe(false);
            expect(childGrid.transactions.enabled).toBe(false);
        });

        it('should resolve the overlay outlet of child grids from the root grid', () => {
            hierarchicalGrid.expandRow(hierarchicalGrid.dataRowList.first.key);
            fixture.detectChanges();
            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0];
            const outlet = {} as IgxOverlayOutletDirective;

            hierarchicalGrid.outlet = outlet;

            expect(hierarchicalGrid.outlet).toBe(outlet);
            expect(childGrid.outlet).toBe(outlet);
        });

        it('should limit the visible content height of a child grid to the visible area of the root grid', () => {
            // the second row has enough child records for the child grid to overflow the root grid
            hierarchicalGrid.expandRow(hierarchicalGrid.dataRowList.toArray()[1].key);
            fixture.detectChanges();
            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0];

            const rootVisibleHeight = hierarchicalGrid.getVisibleContentHeight();
            const topDiff = childGrid.nativeElement.getBoundingClientRect().top -
                hierarchicalGrid.nativeElement.getBoundingClientRect().top;
            const fullChildHeight = childGrid.theadRow.nativeElement.clientHeight + childGrid.tbody.nativeElement.clientHeight;

            expect(fullChildHeight).toBeGreaterThan(rootVisibleHeight - topDiff);
            expect(childGrid.getVisibleContentHeight()).toBe(rootVisibleHeight - topDiff);
        });

        it('should size a root grid with percentage height based on the height of its container', async () => {
            hierarchicalGrid.nativeElement.parentElement.style.height = '300px';
            hierarchicalGrid.height = '100%';
            fixture.detectChanges();
            await nextFrame();
            fixture.detectChanges();

            expect(hierarchicalGrid.nativeElement.offsetHeight).toBe(300);
            expect(hierarchicalGrid.calcHeight).toBeGreaterThan(0);
            expect(hierarchicalGrid.calcHeight).toBeLessThan(300);
        });

        it('should hide the grid overlays when the container of a child grid row is scrolled', () => {
            hierarchicalGrid.expandRow(hierarchicalGrid.dataRowList.first.key);
            fixture.detectChanges();
            const hideOverlaysSpy = vi.spyOn(hierarchicalGrid, 'hideOverlays');
            const childRowContainer = hierarchicalGrid.tbody.nativeElement.querySelector('.igx-grid__tr-container');

            childRowContainer.dispatchEvent(new Event('scroll'));

            expect(hideOverlaysSpy).toHaveBeenCalledTimes(1);
        });

        it('should defer applying expandChildren of a row island to child grids that are not attached to the DOM', async () => {
            // After a scroll the rows container applies the new row sizes through its resize throttle and keeps a
            // bottom scroll position pinned, which would undo the scroll back to the top. A fake clock runs it.
            useFakeClock();
            hierarchicalGrid.primaryKey = 'ID';
            fixture.detectChanges();
            hierarchicalGrid.expandRow('0');
            fixture.detectChanges();
            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;

            // scroll the child grid out of view so that its view is cached and detached from the DOM
            hierarchicalGrid.verticalScrollContainer.scrollTo(hierarchicalGrid.dataView.length - 1);
            // a frame for the scroll event and one for the resize observer
            await frames(2);
            await advance(fixture, ROWS_RESIZE_THROTTLE);
            fixture.detectChanges();
            expect(document.body.contains(childGrid.nativeElement)).toBe(false);

            fixture.componentInstance.rowIsland.expandChildren = true;
            expect(childGrid.updateOnRender).toBe(true);

            hierarchicalGrid.verticalScrollContainer.scrollTo(0);
            await frames(2);
            await advance(fixture, ROWS_RESIZE_THROTTLE);
            fixture.detectChanges();

            expect(document.body.contains(childGrid.nativeElement)).toBe(true);
            expect(childGrid.updateOnRender).toBe(false);
            expect(childGrid.expandChildren).toBe(true);
            expect(childGrid.dataRowList.toArray().every(r => r.expanded)).toBe(true);
        });

        it('should destroy cached child grids when the root grid is destroyed', async () => {
            hierarchicalGrid.primaryKey = 'ID';
            fixture.detectChanges();
            hierarchicalGrid.expandRow('0');
            fixture.detectChanges();
            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;

            hierarchicalGrid.verticalScrollContainer.scrollTo(hierarchicalGrid.dataView.length - 1);
            await nextFrame();
            fixture.detectChanges();
            expect(document.body.contains(childGrid.nativeElement)).toBe(false);

            fixture.destroy();

            expect(childGrid._destroyed).toBe(true);
            expect((childGrid.childRow.cdr as any).destroyed).toBe(true);
        });
    });

    describe('IgxHierarchicalGrid Child Grid Records #hGrid', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridTestBaseComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;
        const childRecords = (grid: IgxHierarchicalGridComponent) => grid.dataView.filter(rec => grid.isChildGridRecord(rec));

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridTestBaseComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should add a child grid record with the child data of each row island after every expanded row', () => {
            const data = fixture.componentInstance.data;
            hierarchicalGrid.primaryKey = 'ID';
            fixture.detectChanges();

            hierarchicalGrid.expandRow('0');
            hierarchicalGrid.expandRow('2');
            fixture.detectChanges();

            const dataView = hierarchicalGrid.dataView;
            expect(dataView.length).toBe(data.length + 2);
            expect(dataView[0]).toBe(data[0]);
            expect(dataView[1]).toEqual({ rowID: '0', childGridsData: { childData: data[0].childData }, parentRowData: data[0] });
            expect(dataView[2]).toBe(data[1]);
            expect(dataView[3]).toBe(data[2]);
            expect(dataView[4]).toEqual({ rowID: '2', childGridsData: { childData: data[2].childData }, parentRowData: data[2] });
            expect(dataView[5]).toBe(data[3]);
        });

        it('should use the record as rowID of its child grid record when there is no primary key', () => {
            const record = fixture.componentInstance.data[0];

            hierarchicalGrid.expandRow(record);
            fixture.detectChanges();

            expect(hierarchicalGrid.dataView[1].rowID).toBe(record);
            expect(hierarchicalGrid.gridAPI.getChildGrids(false)[0].data).toBe(record.childData);
        });

        it('should not add child grid records when there are no row islands', () => {
            const toggleFixture = TestBed.createComponent(IgxHierarchicalGridToggleRIComponent);
            toggleFixture.componentInstance.toggleRI = false;
            toggleFixture.detectChanges();
            const grid = toggleFixture.componentInstance.hgrid;

            grid.expandRow(grid.dataRowList.first.key);
            toggleFixture.detectChanges();

            expect(grid.dataView.length).toBe(toggleFixture.componentInstance.data.length);
            expect(childRecords(grid)).toEqual([]);
        });

        it('should not add child grid records when the data is remote', () => {
            hierarchicalGrid.totalItemCount = fixture.componentInstance.data.length;
            hierarchicalGrid.expandRow(hierarchicalGrid.dataRowList.first.key);
            fixture.detectChanges();

            expect(childRecords(hierarchicalGrid)).toEqual([]);
        });

        it('should default missing child collections to empty ones', () => {
            const missingDataFixture = TestBed.createComponent(IgxHierarchicalGridMissingChildDataComponent);
            missingDataFixture.detectChanges();
            const grid = missingDataFixture.componentInstance.hGrid;
            const childRecord: any = missingDataFixture.componentInstance.data[0].level1data[0];
            expect(childRecord.level2data).toBeUndefined();

            grid.expandRow(grid.dataRowList.first.key);
            missingDataFixture.detectChanges();
            const childGrid = grid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            childGrid.expandRow(childGrid.dataRowList.first.key);
            missingDataFixture.detectChanges();

            expect(childRecord.level2data).toEqual([]);
            expect(childGrid.dataView[1].childGridsData).toEqual({ level2data: [] });
            expect(childGrid.gridAPI.getChildGrids(false)[0].data).toEqual([]);
        });

        it('should resolve the child data of row islands with nested path keys', () => {
            const nestedKeyFixture = TestBed.createComponent(IgxHierarchicalGridNestedKeyComponent);
            nestedKeyFixture.detectChanges();
            const grid = nestedKeyFixture.componentInstance.hgrid;
            const orders = nestedKeyFixture.componentInstance.data[0].details.orders;

            grid.expandRow(1);
            nestedKeyFixture.detectChanges();

            const childGrid = grid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            expect(grid.dataView[1].childGridsData['details.orders']).toBe(orders);
            expect(childGrid.data).toBe(orders);
            expect(childGrid.getCellByColumn(0, 'OrderID').value).toBe(100);
        });
    });

    describe('IgxHierarchicalGrid Row Island API #hGrid', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridTestBaseComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridTestBaseComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should generate ids and levels based on the row island hierarchy', () => {
            const rowIsland = fixture.componentInstance.rowIsland;
            const rowIsland2 = fixture.componentInstance.rowIsland2;

            expect(rowIsland.id).toBe('igx-row-island-childData');
            expect(rowIsland.parentId).toBeNull();
            expect(rowIsland.level).toBe(1);
            expect(rowIsland.rowIslandAPI.get(rowIsland.id)).toBe(rowIsland);

            expect(rowIsland2.id).toBe('igx-row-island-childData-childData');
            expect(rowIsland2.parentId).toBe(rowIsland.id);
            expect(rowIsland2.level).toBe(2);
            expect(rowIsland.rowIslandAPI.getChildRowIsland(rowIsland2.key)).toBe(rowIsland2);
        });

        it('should not expose grid view state since the row island is not a rendered grid', () => {
            const rowIsland = fixture.componentInstance.rowIsland;

            expect(rowIsland.hiddenColumnsCount).toBe(0);
            expect(rowIsland.pinnedColumnsCount).toBe(0);
            expect(rowIsland.lastSearchInfo).toBeNull();
            expect(rowIsland.filteredData).toEqual([]);
            expect(rowIsland.filteredSortedData).toEqual([]);
            expect(rowIsland.virtualizationState).toBeNull();
            expect(rowIsland.pinnedColumns).toEqual([]);
            expect(rowIsland.pinnedStartColumns).toEqual([]);
            expect(rowIsland.pinnedEndColumns).toEqual([]);
            expect(rowIsland.unpinnedColumns).toEqual([]);
            expect(rowIsland.visibleColumns).toEqual([]);
            expect(rowIsland.dataView).toEqual([]);
            expect(rowIsland.hostWidth).toBeNull();
        });

        it('should not size itself since it only describes the child grids', () => {
            const rowIsland = fixture.componentInstance.rowIsland;
            const { calcHeight, calcWidth } = rowIsland;

            rowIsland.reflow();
            rowIsland.calculateGridHeight();
            rowIsland.calculateGridWidth();

            expect(rowIsland.calcHeight).toBe(calcHeight);
            expect(rowIsland.calcWidth).toBe(calcWidth);
        });

        it('should register the child grids created from the row island by their parent row id', () => {
            const rowIsland = fixture.componentInstance.rowIsland;
            const rowIsland2 = fixture.componentInstance.rowIsland2;
            hierarchicalGrid.primaryKey = 'ID';
            fixture.detectChanges();
            hierarchicalGrid.expandRow('0');
            hierarchicalGrid.expandRow('1');
            fixture.detectChanges();
            const [childGrid0, childGrid1] = hierarchicalGrid.gridAPI.getChildGrids(false) as IgxHierarchicalGridComponent[];
            childGrid0.primaryKey = 'ID';
            fixture.detectChanges();
            childGrid0.expandRow('00');
            fixture.detectChanges();
            const nestedChildGrid = childGrid0.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;

            expect(rowIsland.rowIslandAPI.getChildGridByID('0')).toBe(childGrid0);
            expect(rowIsland.rowIslandAPI.getChildGridByID('1')).toBe(childGrid1);
            expect(rowIsland.rowIslandAPI.getChildGridByID('missing')).toBeUndefined();
            expect(rowIsland2.rowIslandAPI.getChildGridByID('00')).toBe(nestedChildGrid);

            // only the grids of the row island itself, unless requested in depth
            expect(rowIsland.rowIslandAPI.getChildGrids()).toEqual([childGrid0, childGrid1]);
            expect(rowIsland.rowIslandAPI.getChildGrids(true)).toEqual([childGrid0, childGrid1, nestedChildGrid]);
            expect(rowIsland2.rowIslandAPI.getChildGrids(true)).toEqual([nestedChildGrid]);
        });

        it('should unregister row islands and destroy their child grids when a row island is removed', () => {
            const toggleFixture = TestBed.createComponent(IgxHierarchicalGridToggleRowIslandComponent);
            toggleFixture.detectChanges();
            const grid = toggleFixture.componentInstance.hgrid;
            const rowIsland = grid.childLayoutList.first;
            const nestedRowIsland = rowIsland.children.first;
            grid.expandRow('0');
            toggleFixture.detectChanges();
            const childGrid = grid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            childGrid.expandRow('00');
            toggleFixture.detectChanges();
            const nestedChildGrid = childGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;

            expect(rowIsland.rowIslandAPI.get(rowIsland.id)).toBe(rowIsland);
            expect(rowIsland.rowIslandAPI.getChildRowIsland('childData2')).toBe(nestedRowIsland);
            expect(nestedRowIsland.rowIslandAPI.get(nestedRowIsland.id)).toBe(nestedRowIsland);
            expect(rowIsland.rowIslandAPI.getChildGrids(true)).toEqual([childGrid, nestedChildGrid]);

            toggleFixture.componentInstance.showRowIsland = false;
            toggleFixture.detectChanges();

            expect(rowIsland.rowIslandAPI.get(rowIsland.id)).toBeUndefined();
            expect(rowIsland.rowIslandAPI.getChildRowIsland('childData2')).toBeUndefined();
            expect(nestedRowIsland.rowIslandAPI.get(nestedRowIsland.id)).toBeUndefined();
            expect(grid.gridAPI.getChildRowIsland('childData')).toBeUndefined();
            expect(grid.gridAPI.getChildGrids(true)).toEqual([]);
            expect(grid.childLayoutKeys).toEqual([]);
            expect(childGrid._destroyed).toBe(true);
            expect(nestedChildGrid._destroyed).toBe(true);
        });

        it('should register a nested row island that is added at runtime under its parent row island', () => {
            const toggleFixture = TestBed.createComponent(IgxHierarchicalGridToggleRowIslandComponent);
            toggleFixture.componentInstance.showNestedRowIsland = false;
            toggleFixture.detectChanges();
            const grid = toggleFixture.componentInstance.hgrid;
            const rowIsland = grid.childLayoutList.first;
            grid.expandRow('0');
            toggleFixture.detectChanges();
            const childGrid = grid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            expect(childGrid.childLayoutKeys).toEqual([]);

            toggleFixture.componentInstance.showNestedRowIsland = true;
            toggleFixture.detectChanges();
            const nestedRowIsland = rowIsland.children.first;

            expect(nestedRowIsland.parentIsland).toBe(rowIsland);
            expect(nestedRowIsland.id).toBe('igx-row-island-childData-childData2');
            expect(nestedRowIsland.rowIslandAPI.get(nestedRowIsland.id)).toBe(nestedRowIsland);
            expect(rowIsland.rowIslandAPI.getChildRowIsland('childData2')).toBe(nestedRowIsland);
            expect(grid.gridAPI.getChildRowIsland('childData2')).toBeUndefined();
            expect(childGrid.childLayoutKeys).toEqual(['childData2']);

            childGrid.expandRow('00');
            toggleFixture.detectChanges();
            const nestedChildGrid = childGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            expect(rowIsland.rowIslandAPI.getChildGrids(true)).toEqual([childGrid, nestedChildGrid]);
        });

        it('should unregister a nested row island and clean up its child grids when it is removed at runtime', () => {
            const toggleFixture = TestBed.createComponent(IgxHierarchicalGridToggleRowIslandComponent);
            toggleFixture.detectChanges();
            const grid = toggleFixture.componentInstance.hgrid;
            const rowIsland = grid.childLayoutList.first;
            const nestedRowIsland = rowIsland.children.first;
            grid.expandRow('0');
            toggleFixture.detectChanges();
            const childGrid = grid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            childGrid.expandRow('00');
            toggleFixture.detectChanges();
            const nestedChildGrid = childGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;

            toggleFixture.componentInstance.showNestedRowIsland = false;
            toggleFixture.detectChanges();

            expect(rowIsland.rowIslandAPI.getChildRowIsland('childData2')).toBeUndefined();
            expect(nestedRowIsland.rowIslandAPI.get(nestedRowIsland.id)).toBeUndefined();
            expect(rowIsland.rowIslandAPI.getChildGrids(true)).toEqual([childGrid]);
            expect(childGrid.gridAPI.getChildGrids(false)).toEqual([]);
            expect(childGrid.childLayoutKeys).toEqual([]);
            expect(nestedChildGrid._destroyed).toBe(true);
        });

        it('should move a row island to a new id and remove it through its row island API', () => {
            const rowIsland = fixture.componentInstance.rowIsland;
            const rowIslandAPI = rowIsland.rowIslandAPI;
            const id = rowIsland.id;

            rowIslandAPI.reset(id, 'custom-id');
            expect(rowIslandAPI.get(id)).toBeUndefined();
            expect(rowIslandAPI.get('custom-id')).toBe(rowIsland);

            // resetting an id that is not registered does not register anything
            rowIslandAPI.reset('missing-id', 'another-id');
            expect(rowIslandAPI.get('another-id')).toBeUndefined();

            rowIslandAPI.reset('custom-id', id);
            rowIslandAPI.unsubscribe(rowIsland);
            expect(rowIslandAPI.get(id)).toBeUndefined();
        });

        it('should update child grids when a property of a row island column added at runtime changes', async () => {
            const multiLayoutFixture = TestBed.createComponent(IgxHierarchicalGridMultiLayoutComponent);
            multiLayoutFixture.detectChanges();
            const grid = multiLayoutFixture.componentInstance.hgrid;
            const rowIsland = multiLayoutFixture.componentInstance.rowIsland1;

            // recreate the row island columns
            multiLayoutFixture.componentInstance.toggleColumns = false;
            multiLayoutFixture.detectChanges();
            await multiLayoutFixture.whenStable();
            multiLayoutFixture.componentInstance.toggleColumns = true;
            multiLayoutFixture.detectChanges();
            await multiLayoutFixture.whenStable();

            grid.expandRow(grid.dataRowList.first.key);
            multiLayoutFixture.detectChanges();
            const childGrid = grid.gridAPI.getChildGridsForRowIsland(rowIsland.key)[0];
            expect(childGrid.getColumnByName('ProductName').header).toBe('');

            rowIsland.childColumns.find(c => c.field === 'ProductName').header = 'Product';
            await multiLayoutFixture.whenStable();
            multiLayoutFixture.detectChanges();

            expect(childGrid.getColumnByName('ProductName').header).toBe('Product');
        });

        it('should keep the row islands of a grid in a dialog of a child grid toolbar on that grid', async () => {
            const dialogFixture = TestBed.createComponent(IgxHierarchicalGridInChildGridDialogComponent);
            dialogFixture.detectChanges();
            const outerGrid = dialogFixture.componentInstance.hgrid;
            const outerRowIsland = dialogFixture.componentInstance.rowIsland;

            outerGrid.expandRow(outerGrid.dataRowList.first.key);
            await dialogFixture.whenStable();
            dialogFixture.detectChanges();

            dialogFixture.debugElement.query(By.css('igx-grid-toolbar button')).triggerEventHandler('click', null);
            await dialogFixture.whenStable();
            dialogFixture.detectChanges();
            const dialog: IgxDialogComponent = dialogFixture.debugElement.query(By.directive(IgxDialogComponent)).componentInstance;
            expect(dialog.isOpen).toBe(true);

            const dialogGrid: IgxHierarchicalGridComponent = dialogFixture.debugElement
                .query(By.css('.history-grid')).componentInstance;
            const dialogRowIsland = dialogGrid.childLayoutList.first;
            expect(dialogRowIsland.parentIsland).toBeUndefined();
            expect(dialogRowIsland.id).toBe('igx-row-island-orders');
            expect(dialogRowIsland.level).toBe(1);
            expect(dialogGrid.gridAPI.getChildRowIsland('orders')).toBe(dialogRowIsland);
            expect(outerRowIsland.rowIslandAPI.getChildRowIsland('orders')).toBeUndefined();

            dialog.close();
            await dialogFixture.whenStable();
            dialogFixture.detectChanges();
        });
    });

    describe('IgxHierarchicalGrid Row Island Templates #hGrid', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridRowIslandTemplatesComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;
        let childGrid: IgxHierarchicalGridComponent;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridRowIslandTemplatesComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
            hierarchicalGrid.expandRow('0');
            fixture.detectChanges();
            childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
        });

        it('should render the custom row edit template of the row island in its child grids', () => {
            const rowIsland = fixture.componentInstance.rowIsland;
            expect(childGrid.resolveRowEditContainer).toBe(rowIsland.rowEditCustom);

            childGrid.getCellByColumn(0, 'ProductName').editMode = true;
            fixture.detectChanges();

            expect(childGrid.rowEditingOverlay.collapsed).toBe(false);
            const customContent = childGrid.rowEditingOverlay.element.querySelector('.custom-row-edit');
            expect(customContent.textContent.trim()).toBe('Custom row edit overlay');
        });

        it('should use the custom drag ghost template of the row island for its child grids', () => {
            const rowIsland = fixture.componentInstance.rowIsland;

            expect(rowIsland.dragGhostCustomTemplate).toBeDefined();
            expect(childGrid.getDragGhostCustomTemplate()).toBe(rowIsland.dragGhostCustomTemplate);
            expect(hierarchicalGrid.getDragGhostCustomTemplate()).toBeFalsy();
        });

        it('should close the row edit overlay of a child grid when it is detached from the DOM and reopen it when attached back', async () => {
            childGrid.getCellByColumn(0, 'ProductName').editMode = true;
            fixture.detectChanges();
            await wait();
            expect(childGrid.rowEditingOverlay.collapsed).toBe(false);

            const placeholder = Array.from(childGrid.nativeElement.children)
                .find(el => el.tagName.toLowerCase() === 'igc-lifecycle-placeholder');
            placeholder.remove();
            fixture.detectChanges();
            await wait();

            expect(childGrid.rowEditingOverlay.collapsed).toBe(true);
            expect(childGrid.crudService.rowInEditMode).toBeTruthy();

            childGrid.nativeElement.appendChild(placeholder);
            fixture.detectChanges();
            await wait();

            expect(childGrid.rowEditingOverlay.collapsed).toBe(false);
        });
    });

    describe('IgxHierarchicalGrid Action Strip #hGrid', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridActionStripComponent>;

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridActionStripComponent);
            fixture.detectChanges();
        });

        it('should hide the action strips of the root grid and all row islands when the pointer leaves the root grid', () => {
            const { hgrid, actionStripRoot, actionStripChild } = fixture.componentInstance;
            const rootHideSpy = vi.spyOn(actionStripRoot, 'hide');
            const childHideSpy = vi.spyOn(actionStripChild, 'hide');

            hgrid.nativeElement.dispatchEvent(new MouseEvent('mouseleave'));

            expect(rootHideSpy).toHaveBeenCalledTimes(1);
            expect(childHideSpy).toHaveBeenCalledTimes(1);
        });

        it('should not hide the action strips when the pointer leaves a child grid', () => {
            const { hgrid, actionStripRoot, actionStripChild } = fixture.componentInstance;
            hgrid.expandRow(hgrid.dataRowList.first.key);
            fixture.detectChanges();
            const childGrid = hgrid.gridAPI.getChildGrids(false)[0];
            const rootHideSpy = vi.spyOn(actionStripRoot, 'hide');
            const childHideSpy = vi.spyOn(actionStripChild, 'hide');

            childGrid.nativeElement.dispatchEvent(new MouseEvent('mouseleave'));

            expect(rootHideSpy).not.toHaveBeenCalled();
            expect(childHideSpy).not.toHaveBeenCalled();
        });
    });

    describe('IgxHierarchicalGrid Schema #hGrid', () => {
        let fixture: ComponentFixture<IgxHierarchicalGridSchemaComponent>;
        let hierarchicalGrid: IgxHierarchicalGridComponent;
        const toFieldTypes = (entity: EntityType) => entity.fields.map(f => ({ field: f.field, dataType: f.dataType }));
        const ordersSubQueryTree = (field: string, conditionName: string, searchVal: any) => ({
            operator: 0, entity: 'root', returnFields: ['ID'],
            filteringOperands: [{
                fieldName: 'ID', conditionName: 'inQuery', ignoreCase: false,
                searchTree: {
                    operator: 0, entity: 'orders', returnFields: ['OrderID'],
                    filteringOperands: [{ fieldName: field, conditionName, ignoreCase: true, searchVal }]
                }
            }]
        });

        beforeEach(() => {
            fixture = TestBed.createComponent(IgxHierarchicalGridSchemaComponent);
            fixture.detectChanges();
            hierarchicalGrid = fixture.componentInstance.hgrid;
        });

        it('should generate the schema from the filterable columns and the row islands', () => {
            const schema = hierarchicalGrid.schema;

            expect(schema.length).toBe(1);
            expect(schema[0].name).toBeNull();
            expect(toFieldTypes(schema[0])).toEqual([
                { field: 'ID', dataType: 'number' },
                { field: 'ReleaseDate', dataType: 'date' }
            ]);

            const [orders, contacts] = schema[0].childEntities;
            // fields of auto-generated row islands are resolved from the first child record, skipping child collections
            expect(orders.name).toBe('orders');
            expect(toFieldTypes(orders)).toEqual([
                { field: 'OrderID', dataType: 'number' },
                { field: 'Total', dataType: 'number' },
                { field: 'Shipped', dataType: 'boolean' }
            ]);
            expect(orders.childEntities.length).toBe(1);
            expect(orders.childEntities[0].name).toBe('items');
            expect(toFieldTypes(orders.childEntities[0])).toEqual([
                { field: 'ItemID', dataType: 'number' },
                { field: 'Name', dataType: 'string' }
            ]);

            // fields of row islands with declared columns are resolved from the columns, including the ones in column groups
            expect(contacts.name).toBe('contacts');
            expect(toFieldTypes(contacts)).toEqual([
                { field: 'Email', dataType: 'string' },
                { field: 'Phone', dataType: 'number' },
                { field: 'Fax', dataType: 'string' }
            ]);
            expect(contacts.fields[0].header).toBe('E-mail');
            expect(contacts.childEntities).toBeUndefined();
        });

        it('should generate empty fields for auto-generated row islands without child data', () => {
            fixture.componentInstance.data = [{ ID: 1, Name: 'Product A', ReleaseDate: new Date(), orders: [], contacts: [] }];
            fixture.detectChanges();

            const [orders] = hierarchicalGrid.schema[0].childEntities;

            expect(orders.name).toBe('orders');
            expect(orders.fields).toEqual([]);
            // the child entities are generated from the nested row islands even without child data (e.g. load on demand)
            expect(orders.childEntities.length).toBe(1);
            expect(orders.childEntities[0].name).toBe('items');
            expect(orders.childEntities[0].fields).toEqual([]);
        });

        it('should update the fields of auto-generated row islands when their child grids generate columns', async () => {
            fixture.componentInstance.data = [
                { ID: 1, Name: 'Product A', ReleaseDate: new Date(), orders: [], contacts: [] },
                { ID: 2, Name: 'Product B', ReleaseDate: new Date(), orders: [{ OrderID: 20, Total: 10, Shipped: false }], contacts: [] }
            ];
            fixture.detectChanges();
            const schema = hierarchicalGrid.schema;
            expect(schema[0].childEntities[0].fields).toEqual([]);

            hierarchicalGrid.expandRow(fixture.componentInstance.data[1]);
            fixture.detectChanges();
            await fixture.whenStable();

            expect(hierarchicalGrid.schema).toBe(schema);
            const [orders] = hierarchicalGrid.schema[0].childEntities;
            expect(toFieldTypes(orders)).toEqual([
                { field: 'OrderID', dataType: 'number' },
                { field: 'Total', dataType: 'number' },
                { field: 'Shipped', dataType: 'boolean' }
            ]);
        });

        it('should resolve the empty fields of nested row islands from the data of a child grid that generates columns', async () => {
            fixture.componentInstance.data = [
                { ID: 1, Name: 'Product A', ReleaseDate: new Date(), orders: [], contacts: [] },
                {
                    ID: 2, Name: 'Product B', ReleaseDate: new Date(), contacts: [],
                    orders: [{ OrderID: 20, Total: 10, items: [{ ItemID: 200, Name: 'Item' }] }]
                }
            ];
            fixture.detectChanges();
            const [orders] = hierarchicalGrid.schema[0].childEntities;
            const [items] = orders.childEntities;
            expect(orders.fields).toEqual([]);
            expect(items.fields).toEqual([]);

            hierarchicalGrid.expandRow(fixture.componentInstance.data[1]);
            fixture.detectChanges();
            await fixture.whenStable();

            const childGrids = hierarchicalGrid.gridAPI.getChildGrids(true) as IgxHierarchicalGridComponent[];
            expect(childGrids.map(grid => grid.parentIsland.key)).not.toContain('items');
            expect(orders.childEntities[0]).toBe(items);
            expect(toFieldTypes(items)).toEqual([
                { field: 'ItemID', dataType: 'number' },
                { field: 'Name', dataType: 'string' }
            ]);
        });

        it('should resolve the fields of auto-generated row islands from the columns of the created child grids', async () => {
            fixture.componentInstance.data = [
                { ID: 1, Name: 'Product A', ReleaseDate: new Date(), orders: [], contacts: [] },
                { ID: 2, Name: 'Product B', ReleaseDate: new Date(), orders: [{ OrderID: 20, Total: 10 }], contacts: [] }
            ];
            fixture.detectChanges();
            hierarchicalGrid.expandRow(fixture.componentInstance.data[1]);
            fixture.detectChanges();
            await fixture.whenStable();

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            childGrid.getColumnByName('Total').header = 'Order Total';
            childGrid.getColumnByName('Total').dataType = 'currency';

            const [orders] = hierarchicalGrid.schema[0].childEntities;
            expect(toFieldTypes(orders)).toEqual([
                { field: 'OrderID', dataType: 'number' },
                { field: 'Total', dataType: 'currency' }
            ]);
            expect(orders.fields[1].header).toBe('Order Total');
        });

        it('should update the fields of the generated schema when the columns of the grid change', async () => {
            const schema = hierarchicalGrid.schema;
            expect(toFieldTypes(schema[0])).toEqual([
                { field: 'ID', dataType: 'number' },
                { field: 'ReleaseDate', dataType: 'date' }
            ]);

            fixture.componentInstance.showDiscontinued = true;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(hierarchicalGrid.schema).toBe(schema);
            expect(toFieldTypes(schema[0])).toEqual([
                { field: 'ID', dataType: 'number' },
                { field: 'ReleaseDate', dataType: 'date' },
                { field: 'Discontinued', dataType: 'boolean' }
            ]);

            fixture.componentInstance.showDiscontinued = false;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(toFieldTypes(schema[0])).toEqual([
                { field: 'ID', dataType: 'number' },
                { field: 'ReleaseDate', dataType: 'date' }
            ]);
        });

        it('should update the fields of row islands with declared columns when their columns change', async () => {
            const schema = hierarchicalGrid.schema;
            const contacts = schema[0].childEntities[1];
            expect(toFieldTypes(contacts)).toEqual([
                { field: 'Email', dataType: 'string' },
                { field: 'Phone', dataType: 'number' },
                { field: 'Fax', dataType: 'string' }
            ]);

            fixture.componentInstance.showAddress = true;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(hierarchicalGrid.schema).toBe(schema);
            expect(schema[0].childEntities[1]).toBe(contacts);
            expect(toFieldTypes(contacts)).toEqual([
                { field: 'Email', dataType: 'string' },
                { field: 'Phone', dataType: 'number' },
                { field: 'Fax', dataType: 'string' },
                { field: 'Address', dataType: 'string' }
            ]);

            fixture.componentInstance.showAddress = false;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(toFieldTypes(contacts)).toEqual([
                { field: 'Email', dataType: 'string' },
                { field: 'Phone', dataType: 'number' },
                { field: 'Fax', dataType: 'string' }
            ]);
        });

        it('should not modify a schema set by the user when the columns of a row island change', async () => {
            const contactsFields: FieldType[] = [{ field: 'Email', dataType: 'string' }];
            const schema: EntityType[] = [{
                name: 'Products',
                fields: [{ field: 'ID', dataType: 'number' }],
                childEntities: [{ name: 'contacts', fields: contactsFields }]
            }];
            hierarchicalGrid.schema = schema;

            fixture.componentInstance.showAddress = true;
            fixture.detectChanges();
            await fixture.whenStable();

            expect(schema[0].childEntities[0].fields).toBe(contactsFields);
            expect(contactsFields).toEqual([{ field: 'Email', dataType: 'string' }]);
        });

        it('should apply an expression tree that uses a non-filterable column of a row island with declared columns', () => {
            const tree = {
                operator: 0, entity: 'root', returnFields: ['ID'],
                filteringOperands: [{
                    fieldName: 'ID', conditionName: 'inQuery', ignoreCase: false,
                    searchTree: {
                        operator: 0, entity: 'contacts', returnFields: ['Email'],
                        filteringOperands: [{ fieldName: 'Fax', conditionName: 'contains', ignoreCase: true, searchVal: '45' }]
                    }
                }]
            };

            expect(() => {
                hierarchicalGrid.advancedFilteringExpressionsTree = JSON.parse(JSON.stringify(tree));
                fixture.detectChanges();
            }).not.toThrow();
            const [operand] = hierarchicalGrid.advancedFilteringExpressionsTree.filteringOperands as any[];
            expect(operand.searchTree.filteringOperands[0].condition.name).toBe('contains');
        });

        it('should keep the fields of an auto-generated row island when a row without child data is expanded', async () => {
            fixture.componentInstance.data = [
                { ID: 1, Name: 'Product A', ReleaseDate: new Date(), orders: [{ OrderID: 10, Total: 5, Shipped: true }], contacts: [] },
                { ID: 2, Name: 'Product B', ReleaseDate: new Date(), orders: [], contacts: [] }
            ];
            fixture.detectChanges();
            const [orders] = hierarchicalGrid.schema[0].childEntities;
            expect(toFieldTypes(orders)).toEqual([
                { field: 'OrderID', dataType: 'number' },
                { field: 'Total', dataType: 'number' },
                { field: 'Shipped', dataType: 'boolean' }
            ]);

            hierarchicalGrid.expandRow(fixture.componentInstance.data[1]);
            fixture.detectChanges();
            await fixture.whenStable();
            expect(hierarchicalGrid.gridAPI.getChildGrids()[0].columns.length).toBe(0);

            expect(toFieldTypes(orders)).toEqual([
                { field: 'OrderID', dataType: 'number' },
                { field: 'Total', dataType: 'number' },
                { field: 'Shipped', dataType: 'boolean' }
            ]);
            expect(() => {
                hierarchicalGrid.advancedFilteringExpressionsTree = JSON.parse(JSON.stringify(ordersSubQueryTree('Total', 'greaterThan', 1)));
                fixture.detectChanges();
            }).not.toThrow();
        });

        it('should keep the non-filterable columns of an auto-generated row island in its fields', async () => {
            fixture.componentInstance.nonFilterableOrdersColumns = ['Shipped'];
            const [orders] = hierarchicalGrid.schema[0].childEntities;
            expect(toFieldTypes(orders).map(f => f.field)).toEqual(['OrderID', 'Total', 'Shipped']);

            hierarchicalGrid.expandRow(fixture.componentInstance.data[0]);
            fixture.detectChanges();
            await fixture.whenStable();
            const childGrid = hierarchicalGrid.gridAPI.getChildGrids()[0];
            expect(childGrid.columns.map(c => c.filterable)).toEqual([true, true, false]);

            expect(toFieldTypes(orders).map(f => f.field)).toEqual(['OrderID', 'Total', 'Shipped']);
            expect(() => {
                hierarchicalGrid.advancedFilteringExpressionsTree = JSON.parse(JSON.stringify(ordersSubQueryTree('Shipped', 'true', null)));
                fixture.detectChanges();
            }).not.toThrow();
        });

        it('should resolve the fields of an auto-generated row island from the new child records after the data is replaced', async () => {
            hierarchicalGrid.expandRow(fixture.componentInstance.data[0]);
            fixture.detectChanges();
            await fixture.whenStable();
            expect(hierarchicalGrid.gridAPI.getChildGrids()[0].columns.map(c => c.field)).toEqual(['OrderID', 'Total', 'Shipped']);

            fixture.componentInstance.data = [{ ID: 5, Name: 'Product C', ReleaseDate: new Date(), orders: [{ Code: 'a', Qty: 1 }], contacts: [] }];
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            const [orders] = hierarchicalGrid.schema[0].childEntities;
            expect(toFieldTypes(orders)).toEqual([
                { field: 'Code', dataType: 'string' },
                { field: 'Qty', dataType: 'number' }
            ]);
        });

        describe('child records with empty values', () => {
            const expandRow = async (index: number) => {
                hierarchicalGrid.expandRow(fixture.componentInstance.data[index]);
                fixture.detectChanges();
                await fixture.whenStable();
            };

            beforeEach(() => {
                fixture.componentInstance.data = [
                    { ID: 1, Name: 'Product A', ReleaseDate: new Date(), orders: [{ OrderID: 10, Total: 25 }], contacts: [] },
                    {
                        ID: 2, Name: 'Product B', ReleaseDate: new Date(), contacts: [],
                        orders: [{ OrderID: 20, Total: null }, { OrderID: 21, Total: 40 }]
                    }
                ];
                fixture.detectChanges();
            });

            it('should keep the data type of a field when a child grid with an empty value in its first record is created', async () => {
                const [orders] = hierarchicalGrid.schema[0].childEntities;
                hierarchicalGrid.advancedFilteringExpressionsTree = JSON.parse(JSON.stringify(ordersSubQueryTree('Total', 'greaterThan', 20)));
                fixture.detectChanges();

                await expandRow(1);
                expect(hierarchicalGrid.gridAPI.getChildGrids()[0].getColumnByName('Total').dataType).toBe('string');

                expect(toFieldTypes(orders)).toEqual([
                    { field: 'OrderID', dataType: 'number' },
                    { field: 'Total', dataType: 'number' }
                ]);
                expect(() => {
                    hierarchicalGrid.advancedFilteringExpressionsTree =
                        JSON.parse(JSON.stringify(ordersSubQueryTree('Total', 'greaterThan', 20)));
                    fixture.detectChanges();
                }).not.toThrow();
            });

            it('should generate the data type of a field from the first record when a child grid has an empty value for it', async () => {
                await expandRow(1);

                const [orders] = hierarchicalGrid.schema[0].childEntities;
                expect(toFieldTypes(orders)).toEqual([
                    { field: 'OrderID', dataType: 'number' },
                    { field: 'Total', dataType: 'number' }
                ]);
            });

            it('should replace a data type resolved from an empty value when a child grid has a value for the field', async () => {
                fixture.componentInstance.data = [...fixture.componentInstance.data].reverse();
                fixture.detectChanges();
                const [orders] = hierarchicalGrid.schema[0].childEntities;
                expect(toFieldTypes(orders)[1]).toEqual({ field: 'Total', dataType: 'string' });

                await expandRow(1);

                expect(toFieldTypes(orders)[1]).toEqual({ field: 'Total', dataType: 'number' });
            });

            it('should keep the fields that a created child grid has no columns for and add its new ones', async () => {
                fixture.componentInstance.data[1].orders = [{ OrderID: 20, Note: 'a' }];
                fixture.componentInstance.data = [...fixture.componentInstance.data];
                fixture.detectChanges();
                const [orders] = hierarchicalGrid.schema[0].childEntities;

                await expandRow(1);

                expect(toFieldTypes(orders)).toEqual([
                    { field: 'OrderID', dataType: 'number' },
                    { field: 'Total', dataType: 'number' },
                    { field: 'Note', dataType: 'string' }
                ]);
            });

            it('should use the data type set in columnInit for a field with an empty value', async () => {
                fixture.componentInstance.ordersColumnTypes = { Total: 'currency' };
                const [orders] = hierarchicalGrid.schema[0].childEntities;

                await expandRow(1);

                expect(toFieldTypes(orders)[1]).toEqual({ field: 'Total', dataType: 'currency' });
            });
        });

        it('should use a schema set by the user instead of generating one', () => {
            const schema: EntityType[] = [{ name: 'Products', fields: [{ field: 'ID', dataType: 'number' }] }];

            hierarchicalGrid.schema = schema;

            expect(hierarchicalGrid.schema).toBe(schema);
        });

        it('should not modify a schema set by the user when child grids generate columns', async () => {
            const ordersFields: FieldType[] = [{ field: 'OrderID', dataType: 'number' }];
            const schema: EntityType[] = [{
                name: 'Products',
                fields: [{ field: 'ID', dataType: 'number' }],
                childEntities: [{ name: 'orders', fields: ordersFields }]
            }];
            hierarchicalGrid.schema = schema;

            hierarchicalGrid.expandRow(fixture.componentInstance.data[0]);
            fixture.detectChanges();
            await fixture.whenStable();

            expect(hierarchicalGrid.gridAPI.getChildGrids()[0].columns.length).toBeGreaterThan(1);
            expect(hierarchicalGrid.schema).toBe(schema);
            expect(schema[0].childEntities[0].fields).toBe(ordersFields);
            expect(ordersFields).toEqual([{ field: 'OrderID', dataType: 'number' }]);
        });
    });

    describe('IgxHierarchicalGrid Column Layouts #hGrid', () => {
        it('should not allow column layouts in the hierarchical grid', () => {
            const fixture = TestBed.createComponent(IgxHierarchicalGridColumnLayoutComponent);
            fixture.detectChanges();
            const hierarchicalGrid = fixture.componentInstance.hgrid;

            expect(hierarchicalGrid.hasColumnLayouts).toBe(false);
            expect(hierarchicalGrid.columns.map(c => c.field)).toEqual(['ID']);
        });
    });

    describe('IgxHierarchicalGrid Column Autosizing #hGrid', () => {
        type AutosizeMode = 'autosize' | 'autosizeByHeader' | 'dblclick';
        type AutosizeFixture = ComponentFixture<IgxHierarchicalGridAutosizeFilteringComponent>;

        const AUTOSIZE_MODES: AutosizeMode[] = ['autosize', 'autosizeByHeader', 'dblclick'];
        const AUTOSIZED_FIELDS = ['ID', 'ProductName'];
        const INITIAL_WIDTH = 250;
        const NARROW_WIDTH = '100px';
        // snaps the 1px header border to 0.8px, like 125% display scaling
        const FRACTIONAL_ZOOM = '1.25';

        const createAutosizeHGrid = async (allowFiltering: boolean, zoom = ''): Promise<AutosizeFixture> => {
            const fix = TestBed.createComponent(IgxHierarchicalGridAutosizeFilteringComponent);
            if (zoom) {
                fix.nativeElement.style.zoom = zoom;
            }
            fix.componentInstance.allowFiltering = allowFiltering;
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();
            return fix;
        };

        const getRootGrid = async (fix: AutosizeFixture): Promise<IgxHierarchicalGridComponent> => fix.componentInstance.hgrid;

        const expandFirstChildGrid = async (fix: AutosizeFixture): Promise<IgxHierarchicalGridComponent> => {
            const rootGrid = fix.componentInstance.hgrid;
            rootGrid.expandRow(rootGrid.dataRowList.first.key);
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();
            return rootGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
        };

        const getWidths = (grid: IgxHierarchicalGridComponent): string[] =>
            AUTOSIZED_FIELDS.map(field => grid.getColumnByName(field).width);

        const setWidths = (fix: AutosizeFixture, grid: IgxHierarchicalGridComponent, width: string) => {
            AUTOSIZED_FIELDS.forEach(field => {
                grid.getColumnByName(field).width = width;
            });
            fix.detectChanges();
        };

        const autosizeColumns = async (fix: AutosizeFixture, grid: IgxHierarchicalGridComponent, mode: AutosizeMode): Promise<string[]> => {
            for (const field of AUTOSIZED_FIELDS) {
                if (mode === 'dblclick') {
                    const header = GridFunctions.getColumnHeader(field, fix, grid);
                    UIInteractions.simulateMouseEvent('dblclick', GridFunctions.getHeaderResizeArea(header).nativeElement, 0, 0);
                    await nextFrame();
                } else {
                    grid.getColumnByName(field).autosize(mode === 'autosizeByHeader');
                }
                fix.detectChanges();
            }
            return getWidths(grid);
        };

        const getFilteringCell = (fix: AutosizeFixture, grid: IgxHierarchicalGridComponent, field: string): HTMLElement =>
            GridFunctions.getColumnHeader(field, fix, grid).parent.query(By.css('igx-grid-filtering-cell')).nativeElement;

        // the chips area shrinks with the cell, so overflowing chips reach the cell padding before the cell overflows
        const overflowsContentBox = (cell: HTMLElement) =>
            [cell, cell.querySelector<HTMLElement>('igx-chips-area')].some(element => !!element && element.scrollWidth - element.clientWidth > 1);

        /**
         * Compares autosizing the root or child grid with and without quick filtering. Each grid is measured before
         * the next one is created, as creating a fixture detaches the previous one.
         */
        const verifyAutosizeWithFilteringCells = async (getGrid: (fix: AutosizeFixture) => Promise<IgxHierarchicalGridComponent>, zoom = '') => {
            for (const mode of AUTOSIZE_MODES) {
                const context = `${mode}, zoom: ${zoom || 1}`;

                const referenceFix = await createAutosizeHGrid(false, zoom);
                const referenceGrid = await getGrid(referenceFix);
                const reference = await autosizeColumns(referenceFix, referenceGrid, mode);
                reference.forEach(width =>
                    expect(parseFloat(width), `${context}, without filtering`).toBeLessThan(INITIAL_WIDTH));
                // autosizing from the narrow width has to widen the Product column
                expect(parseFloat(reference[AUTOSIZED_FIELDS.indexOf('ProductName')]), context)
                    .toBeGreaterThan(parseFloat(NARROW_WIDTH));
                expect(await autosizeColumns(referenceFix, referenceGrid, mode), `${context}, without filtering`).toEqual(reference);
                setWidths(referenceFix, referenceGrid, NARROW_WIDTH);
                expect(await autosizeColumns(referenceFix, referenceGrid, mode), `${context}, without filtering, from ${NARROW_WIDTH}`)
                    .toEqual(reference);

                const fix = await createAutosizeHGrid(true, zoom);
                const grid = await getGrid(fix);
                expect(getWidths(grid), context).toEqual(AUTOSIZED_FIELDS.map(() => `${INITIAL_WIDTH}px`));
                const widths = await autosizeColumns(fix, grid, mode);
                for (let i = 2; i <= 3; i++) {
                    expect(await autosizeColumns(fix, grid, mode), `${context}, with filtering, call ${i}`).toEqual(widths);
                }
                AUTOSIZED_FIELDS.forEach((field, i) => {
                    const fieldContext = `${context}, with filtering, ${field}`;
                    const columnWidth = grid.getColumnByName(field).width;
                    const filteringCell = getFilteringCell(fix, grid, field);
                    expect(parseFloat(widths[i]), fieldContext).toBeLessThan(INITIAL_WIDTH);
                    expect(parseFloat(widths[i]), fieldContext).toBeGreaterThanOrEqual(parseFloat(reference[i]));
                    expect(overflowsContentBox(filteringCell), `${fieldContext}, filtering cell overflows`).toBe(false);
                    expect(GridFunctions.getColumnHeader(field, fix, grid).nativeElement.style.width, `${fieldContext}, header width`)
                        .toBe(columnWidth);
                    expect(filteringCell.style.width, `${fieldContext}, filtering cell width`).toBe(columnWidth);
                });

                setWidths(fix, grid, NARROW_WIDTH);
                expect(await autosizeColumns(fix, grid, mode), `${context}, with filtering, from ${NARROW_WIDTH}`).toEqual(widths);
            }
        };

        it('should autosize root grid columns to their content when filtering is enabled.', async () => {
            await verifyAutosizeWithFilteringCells(getRootGrid);
        });

        it('should autosize child grid columns to their content when filtering is enabled.', async () => {
            await verifyAutosizeWithFilteringCells(expandFirstChildGrid);
        });

        it('should not grow root and child grid columns on repeated autosizing with fractional CSS zoom when filtering is enabled.', async () => {
            await verifyAutosizeWithFilteringCells(getRootGrid, FRACTIONAL_ZOOM);
            await verifyAutosizeWithFilteringCells(expandFirstChildGrid, FRACTIONAL_ZOOM);
        });
    });

    describe('IgxHierarchicalGrid Destroy #hGrid', () => {
        // A destroyed column has completed its destroy$, so a late subscriber completes synchronously.
        const isDestroyed = (column: IgxColumnComponent) => {
            let completed = false;
            column.destroy$.subscribe({ complete: () => completed = true }).unsubscribe();
            return completed;
        };

        it('should destroy the child grid columns replaced on row island columns change', async () => {
            const fixture = TestBed.createComponent(IgxHierarchicalGridColumnsUpdateComponent);
            fixture.detectChanges();
            const hierarchicalGrid = fixture.componentInstance.hgrid;
            const row = hierarchicalGrid.gridAPI.get_row_by_index(0) as IgxHierarchicalRowComponent;
            UIInteractions.simulateClickAndSelectEvent(row.expander);
            fixture.detectChanges();

            const childGrid = hierarchicalGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            const oldColumns = [...childGrid.columns];
            expect(oldColumns.some(isDestroyed)).toBe(false);

            fixture.componentInstance.islandCols1.push('ChildLevels');
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            expect(childGrid.columns.length).toBe(oldColumns.length + 1);
            expect(childGrid.columns.some(isDestroyed)).toBe(false);
            expect(oldColumns.every(isDestroyed)).toBe(true);
        });

        it('should destroy the child grid columns and column groups when the root grid is destroyed', () => {
            const fixture = TestBed.createComponent(IgxHierarchicalGridMCHComponent);
            fixture.detectChanges();
            const childGrid = fixture.componentInstance.hGrid.gridAPI.getChildGrids(false)[0] as IgxHierarchicalGridComponent;
            const columns = [...childGrid.columns];
            expect(columns.some(c => c.columnGroup)).toBe(true);
            expect(columns.some(isDestroyed)).toBe(false);

            fixture.destroy();

            expect(columns.every(isDestroyed)).toBe(true);
        });

        describe('Child grids of records that left the data', () => {
            let fixture: ComponentFixture<IgxHierarchicalGridChildGridProbeComponent>;
            let hierarchicalGrid: IgxHierarchicalGridComponent;

            const childGrids = () => fixture.componentInstance.childGrids
                .filter(grid => grid.parentIsland === fixture.componentInstance.rowIsland);
            const aliveChildGrids = () => childGrids().filter(grid => !grid._destroyed);
            const renderedChildGrids = () => aliveChildGrids().filter(grid => grid.nativeElement.isConnected);
            const registeredChildGrids = () => hierarchicalGrid.gridAPI.getChildGrids(false) as IgxHierarchicalGridComponent[];
            const childGridByID = (id: any) =>
                hierarchicalGrid.gridAPI.getChildGridByID('childData', id) as IgxHierarchicalGridComponent;
            const islandChildGrids = () => fixture.componentInstance.rowIsland.rowIslandAPI.getChildGrids(false);

            const createGrid = async (
                component: Type<IgxHierarchicalGridChildGridProbeComponent> = IgxHierarchicalGridChildGridProbeComponent
            ) => {
                fixture = TestBed.createComponent(component);
                fixture.detectChanges();
                await fixture.whenStable();
                hierarchicalGrid = fixture.componentInstance.hgrid;

                hierarchicalGrid.expandAll();
                fixture.detectChanges();
                await fixture.whenStable();
            };

            const setData = async (data: any[]) => {
                fixture.componentInstance.data = data;
                fixture.detectChanges();
                await fixture.whenStable();
            };

            const expectOnlyAliveGridsRegistered = () => {
                expect(registeredChildGrids().length).toBe(aliveChildGrids().length);
                expect(registeredChildGrids().every(grid => !grid._destroyed)).toBe(true);
                expect(islandChildGrids().length).toBe(aliveChildGrids().length);
                expect(islandChildGrids().every(grid => !grid._destroyed)).toBe(true);
            };

            it('should destroy and unregister the child grid of a deleted row that filtering hides', async () => {
                await createGrid();
                const hiddenID = fixture.componentInstance.data[0].ID;
                const hiddenGrid = childGridByID(hiddenID);
                // Collapsed rows keep their child grids, and the rendered rows have no child grid rows to recreate.
                hierarchicalGrid.collapseAll();
                hierarchicalGrid.filter('ID', hiddenID, IgxStringFilteringOperand.instance().condition('doesNotEqual'), true);
                fixture.detectChanges();
                await fixture.whenStable();
                expect(hiddenGrid._destroyed).toBe(false);

                // The rendered rows stay the same.
                hierarchicalGrid.deleteRow(hiddenID);
                fixture.detectChanges();
                await fixture.whenStable();

                expect(hiddenGrid._destroyed).toBe(true);
                expectOnlyAliveGridsRegistered();
            });

            it('should not update the destroyed child grids when a row island input changes', async () => {
                await createGrid();
                const records = fixture.componentInstance.data;
                const removedGrid = childGridByID(records[0].ID);
                await setData(records.slice(1));
                expect(removedGrid._destroyed).toBe(true);

                fixture.componentInstance.childHeight = '200px';
                fixture.detectChanges();
                await fixture.whenStable();

                expect(removedGrid.height).toBe('150px');
                expect(renderedChildGrids().every(grid => grid.height === '200px')).toBe(true);
            });

            it('should destroy and unregister the cached child grids of a removed child grid', async () => {
                await createGrid();
                const records = fixture.componentInstance.data;
                const removedGrid = childGridByID(records[0].ID);
                const nestedID = removedGrid.data[0].ID;
                removedGrid.expandRow(nestedID);
                fixture.detectChanges();
                await fixture.whenStable();
                const nestedGrid = removedGrid.gridAPI.getChildGridByID('childData', nestedID) as IgxHierarchicalGridComponent;
                // Collapsing caches the child grid in its row outlet, and filtering out every row destroys
                // the row outlets, so only the cache of the grid holds the child grid.
                removedGrid.collapseRow(nestedID);
                fixture.detectChanges();
                removedGrid.filter('ID', 'none', IgxStringFilteringOperand.instance().condition('equals'), true);
                fixture.detectChanges();
                await fixture.whenStable();
                expect(removedGrid.rowList.length).toBe(0);
                expect(nestedGrid._destroyed).toBe(false);

                await setData(records.slice(1));

                expect(removedGrid._destroyed).toBe(true);
                expect(nestedGrid._destroyed).toBe(true);
                expect(fixture.componentInstance.nestedRowIsland.rowIslandAPI.getChildGrids(false)).not.toContain(nestedGrid);
            });

            it('should not keep a removed child grid in a destroyed row outlet that showed it', async () => {
                fixture = TestBed.createComponent(IgxHierarchicalGridChildGridProbeComponent);
                const [kept, removed] = fixture.componentInstance.data;
                await setData([kept, removed]);
                hierarchicalGrid = fixture.componentInstance.hgrid;
                const cache: Map<any, any> = hierarchicalGrid['childGridTemplates'];
                const update = async (change: () => void) => {
                    change();
                    fixture.detectChanges();
                    await fixture.whenStable();
                };
                // The outlet of the second row creates the child grid of the kept record and keeps it when it collapses.
                await update(() => hierarchicalGrid.expandRow(kept.ID));
                await update(() => hierarchicalGrid.collapseRow(kept.ID));
                const outlet = cache.get(kept.ID).creator;
                // Another outlet creates the child grid of the removed record, which then moves into the second row.
                await update(() => hierarchicalGrid.expandRow(removed.ID));
                await setData([removed, kept]);
                const { view: removedView, owner, creator } = cache.get(removed.ID);
                expect(owner).toBe(outlet);
                expect(creator).not.toBe(outlet);
                // Angular keeps the current and the previous context of the outlet.
                const contexts = [outlet.igxTemplateOutletContext];
                await update(() => hierarchicalGrid.cdr.markForCheck());
                contexts.push(outlet.igxTemplateOutletContext);
                expect(contexts[1]).not.toBe(contexts[0]);

                // Filtering destroys the second row while it shows the child grid, which then moves into a new row.
                await update(() => hierarchicalGrid.filter('ID', kept.ID,
                    IgxStringFilteringOperand.instance().condition('equals'), true));
                await update(() => hierarchicalGrid.clearFilter());
                expect(cache.get(removed.ID).owner).not.toBe(outlet);
                await setData([kept]);

                expect(removedView.destroyed).toBe(true);
                expect(cache.get(kept.ID).creator).toBe(outlet);
                expect(outlet['_viewRef']).not.toBe(removedView);
                expect(contexts.map(({ moveView }) => moveView === removedView)).toEqual([false, false]);
            });

            it('should not check the destroyed child grids when the paginators change', async () => {
                await createGrid(IgxHierarchicalGridChildPaginatorProbeComponent);
                const records = fixture.componentInstance.data;
                const removedGrid = childGridByID(records[0].ID);
                expect(removedGrid.nativeElement.querySelector('igx-paginator')).not.toBeNull();
                // On a paginator change the row island looks for the paginator in the footer of each child grid.
                const footerContains = vi.spyOn(removedGrid.footer.nativeElement as HTMLElement, 'contains');
                await setData(records.slice(1));
                expect(removedGrid._destroyed).toBe(true);
                footerContains.mockClear();

                // The child grid of the next removed record takes its paginator with it.
                await setData(records.slice(2));
                fixture.detectChanges();

                expect(footerContains).not.toHaveBeenCalled();
            });
        });
    });
});

@Component({
    template: `
    <igx-hierarchical-grid #grid1 [data]="data" [autoGenerate]="false" [height]="'400px'" [width]="'500px'" #hierarchicalGrid>
        <igx-column field="ID"></igx-column>
        <igx-column field="ProductName"></igx-column>
        <igx-row-island [key]="'childData'" [autoGenerate]="false" [height]="height" #rowIsland1>
            @if (toggleColumns) {
                <igx-column field="ID"></igx-column>
            }
            @if (toggleColumns) {
                <igx-column field="ProductName"></igx-column>
            }
        </igx-row-island>
        <igx-row-island [key]="'childData2'" [autoGenerate]="false" [height]="height" #rowIsland2>
            <igx-column field="Col1"></igx-column>
            <igx-column field="Col2"></igx-column>
            <igx-column field="Col3"></igx-column>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridMultiLayoutComponent extends IgxHierarchicalGridTestBaseComponent {
    @ViewChild('rowIsland1', { read: IgxRowIslandComponent, static: true })
    public rowIsland1: IgxRowIslandComponent;
    @ViewChild('rowIsland2', { read: IgxRowIslandComponent, static: true })
    public override rowIsland2: IgxRowIslandComponent;
    public height = '100px';
    public toggleColumns = true;
}

@Component({
    template: `
        <igx-hierarchical-grid [data]="data" [isLoading]="true" [autoGenerate]="true" [height]="'600px'">
            <igx-row-island [key]="'childData'" [autoGenerate]="false" #rowIsland1 (gridCreated)="gridCreated($event, rowIsland1)">
                <igx-column field="ID"></igx-column>
                <igx-column field="ProductName"></igx-column>
                <igx-row-island [key]="'childData2'" [autoGenerate]="true" #rowIsland2>
                </igx-row-island>
            </igx-row-island>
        </igx-hierarchical-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHGridRemoteOnDemandComponent {
    public cdr = inject(ChangeDetectorRef);

    @ViewChild(IgxHierarchicalGridComponent, { read: IgxHierarchicalGridComponent, static: true })
    public instance: IgxHierarchicalGridComponent;

    @ViewChild('rowIsland1', { read: IgxRowIslandComponent, static: true })
    public rowIsland: IgxRowIslandComponent;

    @ViewChild('rowIsland2', { read: IgxRowIslandComponent, static: true })
    public rowIsland2: IgxRowIslandComponent;

    public data;

    public generateDataUneven(count: number, level: number, parendID: string = null) {
        const prods = [];
        const currLevel = level;
        for (let i = 0; i < count; i++) {
            const rowID = parendID ? parendID + i : i.toString();
            prods.push({
                ID: rowID, ChildLevels: currLevel, ProductName: 'Product: A' + i, Col1: i,
                Col2: i, Col3: i
            });
        }
        return prods;
    }

    public databind() {
        this.data = this.generateDataUneven(20, 3);
    }

    public generateRowIslandData(count: number) {
        const prods = [];
        for (let i = 0; i < count; i++) {
            prods.push({ ID: i, ProductName: 'Product: A' + i });
        }
        return prods;
    }

    public gridCreated(event: IGridCreatedEventArgs, _rowIsland: IgxRowIslandComponent) {
        setTimeout(() => {
            event.grid.data = this.generateRowIslandData(5);
            event.grid.cdr.detectChanges();
        });
    }
}

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [autoGenerate]="false" [height]="'500px'" [width]="'800px'" >
        <igx-column field="ID"></igx-column>
        <igx-column field="ProductName"></igx-column>
        @for (colField of parentCols; track colField) {
            <igx-column [field]="colField"></igx-column>
        }
        <igx-row-island key="childData" [autoGenerate]="false" #rowIsland [height]="'350px'">
            @for (colField of islandCols1; track colField) {
                <igx-column [field]="colField"></igx-column>
            }
            <igx-row-island key="childData" [autoGenerate]="false" #rowIsland2 [height]="'200px'">
                @for (colField of islandCols2; track colField) {
                    <igx-column [field]="colField"></igx-column>
                }
            </igx-row-island>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridColumnsUpdateComponent extends IgxHierarchicalGridTestBaseComponent implements AfterViewInit {
    public cdr = inject(ChangeDetectorRef);

    public cols1 = ['ID', 'ProductName', 'Col1', 'Col2', 'Col3'];
    public cols2 = ['ID', 'ProductName', 'Col1'];
    public parentCols = [];
    public islandCols1 = [];
    public islandCols2 = [];

    public ngAfterViewInit() {
        this.islandCols1 = this.cols1;
        this.islandCols2 = this.cols2;
        this.cdr.detectChanges();
    }
}

@Component({
    template: `
    <igx-hierarchical-grid #grid1 [data]="data"
        [autoGenerate]="false" [height]="'600px'" [width]="'700px'" #hierarchicalGrid>
        <igx-column field="ID"></igx-column>
        <igx-column field="ProductName"></igx-column>
        <igx-row-island key="childData" [autoGenerate]="false" [width]="'500px'" [height]="childHeight" #rowIsland>
            <igx-column field="ID"></igx-column>
            <igx-column field="ProductName"></igx-column>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridSizingComponent {
    @ViewChild('hierarchicalGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hgrid: IgxHierarchicalGridComponent;

    @ViewChild('rowIsland', { read: IgxRowIslandComponent, static: true })
    public rowIsland: IgxRowIslandComponent;

    public childHeight = '100%';
    public data = [
        {
            ID: 1,
            ProductName: 'Car'
        }
    ];
    public fullData = Array.from({ length: 100000 }, (_, i) => ({ ID: i, ProductName: 'PN' + i }));
    public semiData = Array.from({ length: 15 }, (_, i) => ({ ID: i, ProductName: 'PN' + i }));
}

@Component({
    template: `
    <igx-hierarchical-grid #grid1 [data]="data"
        [autoGenerate]="true" [height]="'400px'" [width]="'500px'" #hierarchicalGrid>
        @if (toggleRI) {
            <igx-row-island key="childData" [autoGenerate]="true">
                @if (toggleChildRI) {
                    <igx-row-island key="childData" [autoGenerate]="true">
                    @if (toggleRINested) {
                        <igx-row-island [key]="'childData'" [autoGenerate]="true">
                        </igx-row-island>
                    }
                    </igx-row-island>
                }
            </igx-row-island>
        }
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridToggleRIComponent extends IgxHierarchicalGridTestBaseComponent {
    public toggleRI = true;
    public toggleChildRI = true;
    public toggleRINested = false;
}

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data"
        [autoGenerate]="false" [height]="'400px'" [width]="'500px'">
        @if (toggleColumns) {
            <igx-column field="ID"></igx-column>
        }
        @if (toggleColumns) {
            <igx-column field="ProductName"></igx-column>
        }
        @if (toggleRI) {
            <igx-row-island [key]="'childData'" [autoGenerate]="true">
            </igx-row-island>
        }
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridToggleRIAndColsComponent extends IgxHierarchicalGridToggleRIComponent {
    public override toggleRI = false;
    public toggleColumns = false;
}

@Component({
    template: `
    <igx-hierarchical-grid #grid1 [data]="data" [showExpandAll]='true'
     [autoGenerate]="false" [height]="'400px'" [width]="width" #hierarchicalGrid>
     <igx-column field="ID"></igx-column>
     <igx-column field="ProductName"></igx-column>
        <igx-row-island [showExpandAll]="true" key="childData" [autoGenerate]="false" #rowIsland>
            <igx-column field="ID"></igx-column>
            <igx-column field="ProductName"></igx-column>
            <igx-row-island key="childData" [autoGenerate]="true" #rowIsland2 >
            </igx-row-island>
        </igx-row-island>
        <ng-template igxRowExpandedIndicator>
                <span>EXPANDED</span>
        </ng-template>
        <ng-template igxRowCollapsedIndicator>
                <span>COLLAPSED</span>
        </ng-template>
        <ng-template igxHeaderCollapsedIndicator>
            <span>COLLAPSED</span>
        </ng-template>
        <ng-template igxHeaderExpandedIndicator>
            <span>EXPANDED</span>
        </ng-template>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent, IgxRowExpandedIndicatorDirective, IgxRowCollapsedIndicatorDirective, IgxHeaderExpandedIndicatorDirective, IgxHeaderCollapsedIndicatorDirective]
})
export class IgxHierarchicalGridCustomTemplateComponent extends IgxHierarchicalGridTestBaseComponent {
}

@Component({
    template: `
    <igx-hierarchical-grid #grid1 [data]="data" [showExpandAll]='true'
        [autoGenerate]="false" [height]="'400px'" [width]="width" [allowFiltering]="true" filterMode="excelStyleFilter" #hierarchicalGrid>
     <igx-column field="ID"></igx-column>
     <igx-column field="ProductName"></igx-column>
    <igx-row-island [showExpandAll]='true' [key]="'childData'" [autoGenerate]="false"
        [allowFiltering]="true" filterMode="excelStyleFilter" #rowIsland>
        <ng-template igxExcelStyleHeaderIcon>
            <igx-icon>filter_alt</igx-icon>
        </ng-template>
        <igx-grid-excel-style-filtering [minHeight]="'280px'" [maxHeight]="'300px'">
            <igx-excel-style-column-operations>
                <igx-excel-style-header
                    [showPinning]="true"
                    [showHiding]="true"
                >
                </igx-excel-style-header>
                <igx-excel-style-sorting></igx-excel-style-sorting>
            </igx-excel-style-column-operations>
            <igx-excel-style-filter-operations>
                <igx-excel-style-search></igx-excel-style-search>
            </igx-excel-style-filter-operations>
        </igx-grid-excel-style-filtering>
        <igx-column field="ID"></igx-column>
        <igx-column field="ProductName"></igx-column>
        <igx-row-island [key]="'childData'" [autoGenerate]="true" #rowIsland2 >
        </igx-row-island>
    </igx-row-island>
        <ng-template igxRowExpandedIndicator>
                <span>EXPANDED</span>
        </ng-template>
        <ng-template igxRowCollapsedIndicator>
                <span>COLLAPSED</span>
        </ng-template>
        <ng-template igxHeaderCollapsedIndicator>
            <span>COLLAPSED</span>
        </ng-template>
        <ng-template igxHeaderExpandedIndicator>
            <span>EXPANDED</span>
        </ng-template>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IgxHierarchicalGridComponent,
        IgxColumnComponent,
        IgxRowIslandComponent,
        IgxIconComponent,
        IgxGridExcelStyleFilteringComponent,
        IgxExcelStyleColumnOperationsTemplateDirective,
        IgxExcelStyleHeaderComponent,
        IgxExcelStyleSortingComponent,
        IgxExcelStyleFilterOperationsTemplateDirective,
        IgxExcelStyleSearchComponent,
        IgxRowExpandedIndicatorDirective,
        IgxRowCollapsedIndicatorDirective,
        IgxHeaderExpandedIndicatorDirective,
        IgxHeaderCollapsedIndicatorDirective
    ]
})
export class IgxHierarchicalGridCustomFilteringTemplateComponent extends IgxHierarchicalGridTestBaseComponent {
}

@Component({
    template: `
    <ng-template igxHeader let-column #pinTemplate>
        <div class="title-inner">
            <span style="float:left">{{column.header || column.field}}</span>
            <igx-icon fontSet="material"(click)="pinColumn(column)">lock</igx-icon>
        </div>
    </ng-template>
    <ng-template igxHeader let-column #hideTemplate>
        <div class="title-inner">
            <span style="float:left">{{column.header || column.field}}</span>
            <igx-icon (click)="hideColumn(column)">hide_source</igx-icon>
        </div>
    </ng-template>
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [autoGenerate]="false" [height]="'500px'" [width]="'800px'" >
        <igx-column field="ID"></igx-column>
        <igx-column field="ProductName"></igx-column>
        <igx-row-island [key]="'childData'" [autoGenerate]="false" #rowIsland [height]="'350px'">
            <igx-column field="ID" [headerTemplate]="pinTemplate"></igx-column>
            <igx-column field="ProductName"></igx-column>
            <igx-column field="Col1" [headerTemplate]="hideTemplate"></igx-column>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent, IgxIconComponent, IgxCellHeaderTemplateDirective]
})
export class IgxHierarchicalGridHidingPinningColumnsComponent extends IgxHierarchicalGridTestBaseComponent {
    public cdr = inject(ChangeDetectorRef);


    public pinColumn(col: ColumnType) {
        col.pin();
    }

    public hideColumn(col: ColumnType) {
        col.hidden = true;
    }
}

@Component({
    template: `
    <igx-hierarchical-grid #grid1 [data]="data" [autoGenerate]="false"
    [height]="'400px'" [width]="width" [rowEditable]="true" #hierarchicalGrid>
     <igx-column field="ID"></igx-column>
     <igx-column field="ProductName"></igx-column>
        <igx-row-island key="childData" [autoGenerate]="false" [rowEditable]="true"
            #rowIsland>
            <igx-column field="ID"></igx-column>
            <igx-column field="ProductName"></igx-column>
            <igx-row-island key="childData" [autoGenerate]="true" #rowIsland2 >
            </igx-row-island>
            <ng-template igxRowEditText let-rowChangesCount>
                <span>Row Edit Text</span>
            </ng-template>
            <ng-template igxRowEditActions let-endRowEdit>
                <span>Row Edit Actions</span>
            </ng-template>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent, IgxRowEditTextDirective, IgxRowEditActionsDirective]
})
export class IgxHierarchicalGridCustomRowEditOverlayComponent extends IgxHierarchicalGridTestBaseComponent {
}

@Component({
    template: `
    <igx-hierarchical-grid #grid1 [data]="data" [autoGenerate]="false"
    [height]="'400px'" [width]="width" [rowEditable]="true" #hierarchicalGrid>
     <igx-column field="ID" width="auto"></igx-column>
     <igx-column field="ProductName" width="auto"></igx-column>
        <igx-row-island [key]="'childData'" [autoGenerate]="false" [rowEditable]="true"
            #rowIsland>
            <igx-column field="ID"></igx-column>
            <igx-column field="ProductName"></igx-column>
            <igx-row-island [key]="'childData'" [autoGenerate]="true" #rowIsland2 >
            </igx-row-island>
            <ng-template igxRowEditText let-rowChangesCount>
                <span>Row Edit Text</span>
            </ng-template>
            <ng-template igxRowEditActions let-endRowEdit>
                <span>Row Edit Actions</span>
            </ng-template>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent, IgxRowEditTextDirective, IgxRowEditActionsDirective]
})
export class IgxHierarchicalGridAutoSizeColumnsComponent extends IgxHierarchicalGridTestBaseComponent {
}

@Component({
    template: `
    <ng-template #headerTemplate igxHeader let-col>
        <span >{{ col.header ? col.header : col.field}}</span>
        <igx-icon (click)="pinColumn(col)">push_pin</igx-icon>
    </ng-template>
    <igx-hierarchical-grid #hGrid [data]="data" [height]="'400px'" [width]="'800px'" [expandChildren]="true">
        <igx-column field="CustomerID"></igx-column>
        <igx-column-group header="General Information" [collapsible]="true" [expanded]="false">
            <igx-column field="CompanyName" [visibleWhenCollapsed]="true"></igx-column>
            <igx-column field="ContactName" [visibleWhenCollapsed]="false"></igx-column>
            <igx-column field="ContactTitle" [visibleWhenCollapsed]="false"></igx-column>
        </igx-column-group>
        <igx-column-group header="Address Information" [collapsible]="true" [expanded]="false">
            <igx-column field="Location" [visibleWhenCollapsed]="true"></igx-column>
            <igx-column field="Address" [visibleWhenCollapsed]="false"></igx-column>
            <igx-column field="City" [visibleWhenCollapsed]="false"></igx-column>
            <igx-column field="Country" [visibleWhenCollapsed]="false"></igx-column>
            <igx-column field="PostalCode" [visibleWhenCollapsed]="false"></igx-column>
        </igx-column-group>
        <igx-row-island [height]="null" [key]="'Orders'" [autoGenerate]="false">
            <igx-column-group header="Order Details" [collapsible]="true" [expanded]="false">
                <igx-column field="OrderID" [visibleWhenCollapsed]="true"></igx-column>
                <igx-column field="OrderDate" [dataType]="'date'" [visibleWhenCollapsed]="false"></igx-column>
                <igx-column field="RequiredDate" [dataType]="'date'" [visibleWhenCollapsed]="false"></igx-column>
            </igx-column-group>
            <igx-column-group header="General Shipping Information" [collapsible]="true" [expanded]="false"
                [headerTemplate]="headerTemplate" (expandedChange)="expandedChange($event)">
                <igx-column field="ShippedDate" [dataType]="'date'" [visibleWhenCollapsed]="true"
                    (hiddenChange)="hiddenChange($event)" (pinnedChange)="pinnedChange($event)"></igx-column>
                <igx-column field="ShipVia" [visibleWhenCollapsed]="false" ></igx-column>
                <igx-column field="Freight" [visibleWhenCollapsed]="false"></igx-column>
                <igx-column field="ShipName" [visibleWhenCollapsed]="false"></igx-column>
            </igx-column-group>
        </igx-row-island>
    </igx-hierarchical-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxRowIslandComponent, IgxColumnComponent, IgxColumnGroupComponent, IgxIconComponent, IgxCellHeaderTemplateDirective]
})
export class IgxHierarchicalGridMCHComponent {
    @ViewChild('hGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hGrid: IgxHierarchicalGridComponent;

    public expandedArgs: any;
    public hiddenArgs: any;
    public pinnedArgs: any;

    public data = [
        {
            CustomerID: "VINET",
            CompanyName: "Vins et alcools Chevalier",
            ContactName: "Paul Henriot",
            ContactTitle: "Accounting Manager",
            Location: "59 rue de l'Abbaye, Reims, France",
            Address: "59 rue de l'Abbaye",
            City: "Reims",
            Country: "France",
            PostalCode: "51100",
            Orders: [
                {
                    OrderID: 10248,
                    OrderDate: new Date("1996-07-04T00:00:00"),
                    RequiredDate: new Date("1996-08-01T00:00:00"),
                    ShippedDate: new Date("1996-07-16T00:00:00"),
                    ShipVia: 3,
                    Freight: 32.38,
                    ShipName: "Vins et alcools Chevalier",
                },
            ],
        },
    ];

    public pinColumn(col: ColumnType) {
        col.pinned ? col.unpin() : col.pin();
    }

    public expandedChange(args: any) {
        this.expandedArgs = args;
    }

    public hiddenChange(args: any) {
        this.hiddenArgs = args;
    }

    public pinnedChange(args: any) {
        this.pinnedArgs = args;
    }
}

@Component({
    template: `
    <igx-hierarchical-grid #grid1 [data]="data" [autoGenerate]="false" [height]="'400px'" [width]="'500px'" #hierarchicalGrid
        [emptyGridTemplate]="emptyTemplate">
    <igx-column field="ID"></igx-column>
    <igx-column field="ProductName"></igx-column>
        <igx-row-island [key]="'childData'" [autoGenerate]="false" [emptyGridTemplate]="emptyTemplate">
            <igx-column field="ID"></igx-column>
            <igx-column field="ProductName"></igx-column>
            <ng-template #emptyTemplate let-grid>
                <button (click)="getChildGridRef(grid)">
                    Get child grid ref
                </button>
      </ng-template>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridEmptyTemplateComponent extends IgxHierarchicalGridTestBaseComponent {
    public childGridRef: IgxHierarchicalGridComponent = null;
    constructor() {
        super();
        const firstDataItem = this.data[0];
        firstDataItem.childData = [];
        this.data[0] = firstDataItem;
    }

    public getChildGridRef(grid: IgxHierarchicalGridComponent) {
        this.childGridRef = grid;
    }
}

@Component({
    template: `
    <igx-hierarchical-grid #hGrid [data]="data" [autoGenerate]="false"
        [height]="'400px'" [width]="'500px'">
        <igx-column field="root1" [dataType]="'number'"></igx-column>
        <igx-column field="root2" [dataType]="'number'"></igx-column>
        <igx-row-island [key]="'level1data'" [autoGenerate]="false">
            <igx-column field="level1child1" [dataType]="'number'"></igx-column>
            <igx-column field="level1child2" [dataType]="'number'"></igx-column>
            <igx-row-island [key]="'level2data'" [autoGenerate]="false">
                <igx-column field="level2child1" [dataType]="'number'"></igx-column>
                <igx-column field="level2child2" [dataType]="'number'"></igx-column>
            </igx-row-island>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridMissingChildDataComponent {
    @ViewChild('hGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hGrid: IgxHierarchicalGridComponent;

    public data = [
        { root1: 1, root2: 1, level1data: [{ level1child1: 11, level1child2: 12 }] }, // missing level2data
        { root1: 2, root2: 2, level1data: [{ level1child1: 21, level1child2: 22, level2data: [{ level2child1: 31, level2child2: 32 }] }] },
        { root1: 3, root2: 3, level1data: [] }
    ];
}

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [autoGenerate]="false" [height]="'400px'" [width]="'500px'"
        [primaryKey]="'ID'" [rowEditable]="true">
        <igx-column field="ID"></igx-column>
        <igx-column field="ProductName"></igx-column>
        <igx-row-island #rowIsland [key]="'childData'" [autoGenerate]="false" [primaryKey]="'ID'" [rowEditable]="true"
            [rowDraggable]="true">
            <igx-column field="ID"></igx-column>
            <igx-column field="ProductName"></igx-column>
            <ng-template igxRowEdit>
                <div class="custom-row-edit">Custom row edit overlay</div>
            </ng-template>
            <ng-template igxRowDragGhost>
                <div class="custom-drag-ghost">Custom drag ghost</div>
            </ng-template>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IgxHierarchicalGridComponent,
        IgxColumnComponent,
        IgxRowIslandComponent,
        IgxRowEditTemplateDirective,
        IgxRowDragGhostDirective
    ]
})
export class IgxHierarchicalGridRowIslandTemplatesComponent extends IgxHierarchicalGridTestBaseComponent { }

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [autoGenerate]="false" [height]="'400px'" [width]="'500px'">
        <igx-column field="ID" dataType="number"></igx-column>
        <igx-column field="Name" dataType="string" [filterable]="false"></igx-column>
        <igx-column field="ReleaseDate" dataType="date"></igx-column>
        @if (showDiscontinued) {
            <igx-column field="Discontinued" dataType="boolean"></igx-column>
        }
        <igx-row-island [key]="'orders'" [autoGenerate]="true" (columnInit)="ordersColumnInit($event)">
            <igx-row-island [key]="'items'" [autoGenerate]="true"></igx-row-island>
        </igx-row-island>
        <igx-row-island [key]="'contacts'" [autoGenerate]="false">
            <igx-column-group header="Contact">
                <igx-column field="Email" dataType="string" header="E-mail"></igx-column>
            </igx-column-group>
            <igx-column field="Phone" dataType="number"></igx-column>
            <igx-column field="Fax" dataType="string" [filterable]="false"></igx-column>
            @if (showAddress) {
                <igx-column field="Address" dataType="string"></igx-column>
            }
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxColumnGroupComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridSchemaComponent {
    @ViewChild('hierarchicalGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hgrid: IgxHierarchicalGridComponent;

    public showDiscontinued = false;
    public showAddress = false;
    public nonFilterableOrdersColumns: string[] = [];
    public ordersColumnTypes: Record<string, GridColumnDataType> = {};

    public data: any[] = [
        {
            ID: 1, Name: 'Product A', ReleaseDate: new Date(2020, 1, 1),
            orders: [{ OrderID: 10, Total: 25.5, Shipped: true, items: [{ ItemID: 100, Name: 'Item' }] }],
            contacts: [{ Email: 'contact@example.com', Phone: 123, Fax: '456', Address: 'Address' }]
        }
    ];

    public ordersColumnInit(column: IgxColumnComponent) {
        if (this.ordersColumnTypes[column.field]) {
            column.dataType = this.ordersColumnTypes[column.field];
        }
        if (this.nonFilterableOrdersColumns.includes(column.field)) {
            column.filterable = false;
        }
    }
}

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [autoGenerate]="false" [height]="'400px'" [width]="'500px'">
        <igx-column field="ID"></igx-column>
        <igx-column-layout>
            <igx-column field="ProductName" [rowStart]="1" [colStart]="1"></igx-column>
            <igx-column field="Col1" [rowStart]="2" [colStart]="1"></igx-column>
        </igx-column-layout>
        <igx-row-island [key]="'childData'" [autoGenerate]="false">
            <igx-column field="ID"></igx-column>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxColumnLayoutComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridColumnLayoutComponent extends IgxHierarchicalGridTestBaseComponent { }

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [autoGenerate]="false" [height]="'400px'" [width]="'500px'"
        [primaryKey]="'ID'">
        <igx-column field="ID"></igx-column>
        <igx-column field="ProductName"></igx-column>
        @if (showRowIsland) {
            <igx-row-island [key]="'childData'" [autoGenerate]="false" [primaryKey]="'ID'">
                <igx-column field="ID"></igx-column>
                <igx-column field="ProductName"></igx-column>
                @if (showNestedRowIsland) {
                    <igx-row-island [key]="'childData2'" [autoGenerate]="false">
                        <igx-column field="ID"></igx-column>
                    </igx-row-island>
                }
            </igx-row-island>
        }
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridToggleRowIslandComponent extends IgxHierarchicalGridTestBaseComponent {
    public showRowIsland = true;
    public showNestedRowIsland = true;
}

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [autoGenerate]="false" [height]="'400px'" [width]="'500px'"
        [primaryKey]="'ID'">
        <igx-column field="ID"></igx-column>
        <igx-column field="Name"></igx-column>
        <igx-row-island [key]="'details.orders'" [autoGenerate]="false">
            <igx-column field="OrderID"></igx-column>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridNestedKeyComponent {
    @ViewChild('hierarchicalGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hgrid: IgxHierarchicalGridComponent;

    public data: any[] = [
        { ID: 1, Name: 'Product A', details: { orders: [{ OrderID: 100 }, { OrderID: 101 }] } },
        { ID: 2, Name: 'Product B', details: { orders: [] } }
    ];
}

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [autoGenerate]="false" [height]="'600px'" [width]="'800px'"
        [primaryKey]="'ID'">
        <igx-column field="ID"></igx-column>
        <igx-row-island #rowIsland [key]="'childData'" [autoGenerate]="false" [primaryKey]="'ID'">
            <igx-grid-toolbar *igxGridToolbar>
                <button (click)="dialog.open()">History</button>
                <igx-dialog #dialog>
                    <igx-hierarchical-grid class="history-grid" [data]="historyData" [autoGenerate]="false"
                        [primaryKey]="'ID'" [height]="'200px'">
                        <igx-column field="ID"></igx-column>
                        <igx-row-island [key]="'orders'" [autoGenerate]="false">
                            <igx-column field="OrderID"></igx-column>
                        </igx-row-island>
                    </igx-hierarchical-grid>
                </igx-dialog>
            </igx-grid-toolbar>
            <igx-column field="ID"></igx-column>
            <igx-column field="ProductName"></igx-column>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent,
        IgxGridToolbarComponent, IgxGridToolbarDirective, IgxDialogComponent
    ]
})
export class IgxHierarchicalGridInChildGridDialogComponent {
    @ViewChild('hierarchicalGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hgrid: IgxHierarchicalGridComponent;

    @ViewChild('rowIsland', { read: IgxRowIslandComponent, static: true })
    public rowIsland: IgxRowIslandComponent;

    public data: any[] = [{ ID: 1, childData: [{ ID: 10, ProductName: 'Product A' }] }];
    public historyData: any[] = [{ ID: 100, orders: [{ OrderID: 1000 }] }];
}

@Component({
    template: `
    <div style="width: 1000px; height: 600px">
        <igx-hierarchical-grid #hgrid [data]="data()" [width]="width()" height="500px" primaryKey="id"
            summaryCalculationMode="childLevelsOnly">
            @for (col of columns(); track col.key) {
                <igx-column [field]="col.field" [header]="col.header" [width]="col.width"></igx-column>
            }
        </igx-hierarchical-grid>
    </div>`,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IgxHierarchicalGridReplaceColumnsComponent {
    public hgrid = viewChild.required<IgxHierarchicalGridComponent>('hgrid');
    public data = signal(this.makeData(0));
    public columns = signal(this.makeColumns(0));
    public width = signal<string | null>('800px');

    public makeColumns(gen: number) {
        return Array.from({ length: 30 }, (_, i) =>
            ({ key: `g${gen}c${i}`, field: `f${i}`, header: `G${gen} C${i}`, width: `${100 + gen * 40}px` }));
    }

    public makeData(gen: number) {
        return Array.from({ length: 1000 }, (_, r) => {
            const row: Record<string, any> = { id: r };
            for (let c = 0; c < 30; c++) {
                row[`f${c}`] = `g${gen} r${r} c${c}`;
            }
            return row;
        });
    }
}

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [autoGenerate]="false" [primaryKey]="'ID'"
        [height]="'600px'" [width]="'800px'" [allowFiltering]="allowFiltering">
        <igx-column field="ID" header="ID" dataType="number" width="250px" [resizable]="true"></igx-column>
        <igx-column field="ProductName" header="Product" width="250px" [sortable]="true" [resizable]="true"></igx-column>
        <igx-row-island [key]="'childData'" [autoGenerate]="false" [primaryKey]="'ID'" [allowFiltering]="allowFiltering">
            <igx-column field="ID" header="ID" dataType="number" width="250px" [resizable]="true"></igx-column>
            <igx-column field="ProductName" header="Product" width="250px" [sortable]="true" [resizable]="true"></igx-column>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridAutosizeFilteringComponent {
    @ViewChild('hierarchicalGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hgrid: IgxHierarchicalGridComponent;

    public allowFiltering = true;
    public data: any[] = [
        { ID: 1, ProductName: 'Product A', childData: [{ ID: 11, ProductName: 'Product A1' }, { ID: 12, ProductName: 'Product A2' }] },
        { ID: 2, ProductName: 'Product B', childData: [{ ID: 21, ProductName: 'Product B1' }] },
        { ID: 3, ProductName: 'Product C', childData: [{ ID: 31, ProductName: 'Product C1' }] }
    ];
}

/** Records every child grid it creates, so specs can check which of them are still alive. */
@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [primaryKey]="'ID'" [autoGenerate]="false"
        [height]="'600px'" [width]="'800px'">
        <igx-column field="ID"></igx-column>
        <igx-column field="ProductName"></igx-column>
        <igx-row-island #rowIsland [key]="'childData'" [primaryKey]="'ID'" [autoGenerate]="false" [height]="childHeight"
            (gridCreated)="gridCreated($event)">
            <igx-column field="ID"></igx-column>
            <igx-column field="ProductName"></igx-column>
            <igx-row-island #nestedRowIsland [key]="'childData'" [primaryKey]="'ID'" [autoGenerate]="false">
                <igx-column field="ID"></igx-column>
                <igx-column field="ProductName"></igx-column>
            </igx-row-island>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent]
})
export class IgxHierarchicalGridChildGridProbeComponent {
    @ViewChild('hierarchicalGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hgrid: IgxHierarchicalGridComponent;

    @ViewChild('rowIsland', { read: IgxRowIslandComponent, static: true })
    public rowIsland: IgxRowIslandComponent;

    @ViewChild('nestedRowIsland', { read: IgxRowIslandComponent, static: true })
    public nestedRowIsland: IgxRowIslandComponent;

    public data = SampleTestData.generateHGridData(30, 2);
    public childHeight = '150px';
    public childGrids: IgxHierarchicalGridComponent[] = [];

    public gridCreated(event: IGridCreatedEventArgs) {
        this.childGrids.push(event.grid);
    }
}

/** Gives every child grid a paginator through the paginator template of the row island. */
@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalGrid [data]="data" [primaryKey]="'ID'" [autoGenerate]="false"
        [height]="'600px'" [width]="'800px'">
        <igx-column field="ID"></igx-column>
        <igx-column field="ProductName"></igx-column>
        <igx-row-island #rowIsland [key]="'childData'" [primaryKey]="'ID'" [autoGenerate]="false" [height]="childHeight"
            (gridCreated)="gridCreated($event)">
            <igx-column field="ID"></igx-column>
            <igx-column field="ProductName"></igx-column>
            <igx-paginator *igxPaginator></igx-paginator>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent, IgxPaginatorComponent, IgxPaginatorDirective]
})
export class IgxHierarchicalGridChildPaginatorProbeComponent extends IgxHierarchicalGridChildGridProbeComponent { }
