import { provideZonelessChangeDetection, SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { firstValueFrom } from 'rxjs';
import {
    changei18n,
    ColumnPinningPosition,
    FilteringExpressionsTree,
    FilteringLogic,
    GridColumnDataType,
    GridResourceStringsEN,
    GridSummaryCalculationMode,
    IDataCloneStrategy,
    IgxStringFilteringOperand,
    ISortingExpression,
    ɵSize,
    SortingDirection
} from 'igniteui-angular/core';
import { IgxIconComponent } from 'igniteui-angular/icon';
import { IgxChipComponent, IgxChipsAreaComponent } from 'igniteui-angular/chips';
import {
    DefaultPivotSortingStrategy,
    IGX_PIVOT_GRID_DIRECTIVES,
    IgxPivotRowDimensionHeaderTemplateDirective,
    IgxPivotValueChipTemplateDirective
} from 'igniteui-angular/grids/pivot-grid';
import {
    DimensionValuesFilteringStrategy,
    FilterMode,
    GridSummaryPosition,
    IgxColumnComponent,
    IgxGridNavigationService,
    IgxPivotDateAggregate,
    IgxPivotDateDimension,
    IgxPivotNumericAggregate,
    IPivotDimension,
    NoopPivotDimensionsStrategy
} from 'igniteui-angular/grids/core';
import { GridFunctions, GridSelectionFunctions } from '../../../test-utils/grid-functions.spec';
import { PivotGridFunctions } from '../../../test-utils/pivot-grid-functions.spec';
import {
    IgxPivotGridDelayedDataComponent,
    IgxPivotGridFlexContainerComponent,
    IgxPivotGridTemplateDirectivesComponent,
    IgxPivotGridTestBaseComponent,
    IgxPivotGridTestComplexHierarchyComponent,
    IgxTotalSaleAggregate
} from '../../../test-utils/pivot-grid-samples.spec';
import { UIInteractions, frames, nextFrame } from '../../../test-utils/ui-interactions.spec';
import { IPivotGridColumn, IPivotGridRecord, PivotDimensionType, PivotRowLayoutType, PivotSummaryPosition } from '../../core/src/pivot-grid.interface';
import { IgxPivotHeaderRowComponent } from './pivot-header-row.component';
import { IgxPivotRowDimensionHeaderComponent } from './pivot-row-dimension-header.component';
import { IgxPivotRowComponent } from './pivot-row.component';
import { IgxPivotRowDimensionHeaderGroupComponent } from './pivot-row-dimension-header-group.component';
import { advance, setElementSize, useFakeClock } from '../../../test-utils/helper-utils.spec';
import { IgxPivotRowDimensionMrlRowComponent } from './pivot-row-dimension-mrl-row.component';
import { IgxPivotRowDimensionContentComponent } from './pivot-row-dimension-content.component';
import { IgxPivotGridComponent } from './pivot-grid.component';
import { IgxGridCell } from 'igniteui-angular/grids/core';
import { IgxPivotGridRow } from './pivot-grid-row';
import { IgxPivotRowHeaderGroupComponent } from './pivot-row-header-group.component';
import { IgxPivotGridNavigationService } from './pivot-grid-navigation.service';
import { IGridCellEventArgs } from 'igniteui-angular/grids/core';
import { describe, it, expect, beforeEach, beforeAll, afterAll, vi } from 'vitest';

const CSS_CLASS_LIST = 'igx-drop-down';
const CSS_CLASS_ITEM = 'igx-drop-down__item';
const ACTIVE_CELL_CSS_CLASS = '.igx-grid-th--active';
// Resize handle mousedown debounce (DEBOUNCE_TIME in resize-handle.directive.ts)
const RESIZE_DEBOUNCE = 200;
// Resize throttle of the rows containers (igxFor contentResizeNotify)
const ROWS_RESIZE_THROTTLE = 40;

const waitForAnimationFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

describe('IgxPivotGrid #pivotGrid', () => {
    // The Material Icons font is not loaded in the test page, so ligature icons render their name as wide
    // text that overflows the icon box and skews content based auto-sizing. Keep the glyph inside the box,
    // as it is when the icon font is loaded.
    let iconFontStyle: HTMLStyleElement;
    beforeAll(() => {
        iconFontStyle = document.createElement('style');
        iconFontStyle.textContent = 'igx-icon { font-size: 0 !important; width: 24px !important; height: 24px !important; }';
        document.head.appendChild(iconFontStyle);
    });

    afterAll(() => iconFontStyle.remove());

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                IgxPivotGridTestBaseComponent,
                IgxPivotGridTestComplexHierarchyComponent,
                IgxPivotGridFlexContainerComponent,
                IgxPivotGridDelayedDataComponent,
                IgxPivotGridTemplateDirectivesComponent
            ],
            providers: [
                IgxGridNavigationService
            ]
        }).compileComponents();
    });

    describe('Basic IgxPivotGrid #pivotGrid', () => {
        let fixture: ComponentFixture<IgxPivotGridTestBaseComponent>;

        beforeEach(async () => {
            fixture = TestBed.createComponent(IgxPivotGridTestBaseComponent);
            fixture.detectChanges();
        });

        it('should show empty template when there are no dimensions and values', () => {
            // whole pivotConfiguration is undefined
            const pivotGrid = fixture.componentInstance.pivotGrid as IgxPivotGridComponent;
            pivotGrid.pivotConfiguration = undefined;
            fixture.detectChanges();

            // no rows, just empty message
            expect(pivotGrid.rowList.length).toBe(0);
            expect(pivotGrid.tbody.nativeElement.textContent).toBe('Pivot grid has no dimensions and values.');

            // configuration is defined but all collections are empty
            pivotGrid.pivotConfiguration = {
                columns: [],
                rows: [],
                values: []
            };
            fixture.detectChanges();

            // no rows, just empty message
            expect(pivotGrid.rowList.length).toBe(0);
            expect(pivotGrid.tbody.nativeElement.textContent).toBe('Pivot grid has no dimensions and values.');


            // has dimensions and values, but they are disabled
            pivotGrid.pivotConfiguration = {
                columns: [
                    {
                        enabled: false,
                        memberName: 'Country'
                    }
                ],
                rows: [
                    {
                        enabled: false,
                        memberName: 'ProductCategory'
                    }
                ],
                values: [
                    {
                        enabled: false,
                        member: 'UnitsSold',
                        aggregate: {
                            aggregator: IgxPivotNumericAggregate.sum,
                            key: 'SUM',
                            label: 'Sum',
                        },
                    }
                ]
            };
            fixture.detectChanges();

            // no rows, just empty message
            expect(pivotGrid.rowList.length).toBe(0);
            expect(pivotGrid.tbody.nativeElement.textContent).toBe('Pivot grid has no dimensions and values.');
        });

        it('should show allow setting custom empty template.', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid as IgxPivotGridComponent;
            pivotGrid.emptyPivotGridTemplate = fixture.componentInstance.emptyTemplate;
            pivotGrid.pivotConfiguration = undefined;
            fixture.detectChanges();

            // no rows, just empty message
            expect(pivotGrid.rowList.length).toBe(0);
            expect(pivotGrid.tbody.nativeElement.textContent).toBe('Custom empty template.');
        });

        it('should allow setting custom chip value template', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid as IgxPivotGridComponent;
            pivotGrid.valueChipTemplate = fixture.componentInstance.chipValueTemplate;
            fixture.detectChanges();

            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const valueChip = headerRow.querySelector('igx-chip[id="UnitsSold"]');
            const content = valueChip.querySelector('.igx-chip__content');
            expect(content.textContent.trim()).toBe('UnitsSold');
        });

        it('should apply formatter and dataType from measures', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.width = '1500px';
            fixture.detectChanges();

            const actualFormatterValue = pivotGrid.rowList.first.cells.first.title;
            expect(actualFormatterValue).toEqual('774$');
            const actualDataTypeValue = pivotGrid.rowList.first.cells.last.title;
            expect(actualDataTypeValue).toEqual('$71.89');
        });

        it('should provide context to dimension header formatter', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            const rowDimension = pivotGrid.pivotConfiguration.rows[0];
            const headerFormatter = vi.fn()
                .mockImplementation((value, dimension, rowData) => {
                    expect(dimension).toEqual(expect.objectContaining({ memberName: rowDimension.memberName }));
                    expect(rowData).toBeDefined();
                    return `formatted-${value}`;
                });
            rowDimension.headerFormatter = headerFormatter;

            pivotGrid.pipeTrigger++;
            pivotGrid.setupColumns();
            fixture.detectChanges();

            const rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            expect(rowHeaders[0].componentInstance.column.header).toBe('formatted-All');

            const [rawValue, dimension, rowData] = headerFormatter.mock.lastCall;
            expect(rawValue).toBe('All');
            expect(dimension).toEqual(expect.objectContaining({ memberName: rowDimension.memberName }));
            expect(rowData.dimensionValues).toBeDefined();
        });

        it('should apply css class to cells from measures', () => {
            fixture.detectChanges();
            const pivotGrid = fixture.componentInstance.pivotGrid;
            const cells = pivotGrid.rowList.first.cells;
            expect(cells.first.nativeElement.classList).toContain('test');
            expect(cells.last.nativeElement.classList).not.toContain('test');
        });

        it('should remove row dimensions from chip', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotConfiguration.rows.push({
                memberName: 'SellerName',
                enabled: true
            });
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();
            expect(pivotGrid.rowDimensions.length).toBe(2);
            let pivotRecord = (pivotGrid.rowList.first as unknown as IgxPivotRowComponent).data;
            expect(pivotRecord.dimensionValues.get('SellerName')).not.toBeUndefined();

            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const rowChip = headerRow.querySelector('igx-chip[id="SellerName"]');
            const removeIcon = rowChip.querySelectorAll('igx-icon')[2];
            removeIcon.click();
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.rows[1].enabled).toBe(false);
            expect(pivotGrid.rowDimensions.length).toBe(1);
            pivotRecord = (pivotGrid.rowList.first as unknown as IgxPivotRowComponent).data;
            expect(pivotRecord.dimensionValues.get('SellerName')).toBeUndefined();
        });

        it('should remove column dimensions from chip', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            expect(pivotGrid.columns.length).toBe(9);
            pivotGrid.pivotConfiguration.columns.push({
                memberName: 'SellerName',
                enabled: true
            });
            pivotGrid.pipeTrigger++;
            pivotGrid.setupColumns();
            fixture.detectChanges();
            expect(pivotGrid.columnDimensions.length).toBe(2);
            expect(pivotGrid.columns.length).not.toBe(9);

            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const rowChip = headerRow.querySelector('igx-chip[id="SellerName"]');
            const removeIcon = rowChip.querySelectorAll('igx-icon')[2];
            removeIcon.click();
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.columns[1].enabled).toBe(false);
            expect(pivotGrid.columnDimensions.length).toBe(1);
            expect(pivotGrid.columns.length).toBe(9);
        });

        it('should remove value from chip', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotConfiguration.values[1].displayName = 'Units Price';
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();

            expect(pivotGrid.columns.length).toBe(9);
            expect(pivotGrid.values.length).toBe(2);

            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            let rowChip = headerRow.querySelector('igx-chip[id="UnitsSold"]');
            let removeIcon = rowChip.querySelectorAll('igx-icon')[2];
            removeIcon.click();
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.values[0].enabled).toBe(false);
            expect(pivotGrid.values.length).toBe(1);
            expect(pivotGrid.columns.length).not.toBe(9);

            // should remove the second one as well
            rowChip = headerRow.querySelector('igx-chip[id="Units Price"]');
            removeIcon = rowChip.querySelectorAll('igx-icon')[2];
            removeIcon.click();
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.values[1].enabled).toBe(false);
            expect(pivotGrid.values.length).toBe(0);
            expect(pivotGrid.columns.length).toBe(3);
        });

        it('should remove filter dimension from chip', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;

            const filteringExpressionTree = new FilteringExpressionsTree(FilteringLogic.And);
            filteringExpressionTree.filteringOperands = [
                {
                    condition: IgxStringFilteringOperand.instance().condition('equals'),
                    conditionName: 'equals',
                    fieldName: 'SellerName',
                    searchVal: 'Stanley'
                }
            ];
            const filterDimension = {
                memberName: 'SellerName',
                enabled: true,
                filter: filteringExpressionTree
            };
            pivotGrid.pivotConfiguration.filters = [filterDimension];
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.filters[0].enabled).toBe(true);
            expect(pivotGrid.rowList.length).toBe(2);

            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const rowChip = headerRow.querySelector('igx-chip[id="SellerName"]');
            const removeIcon = rowChip.querySelectorAll('igx-icon')[1];
            removeIcon.click();
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.filters[0].enabled).toBe(false);
            expect(pivotGrid.rowList.length).toBe(5);
        });

        it('should correctly remove chip from filters dropdown', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotConfiguration = {
                columns: [],
                rows: [
                    {
                        memberName: 'SellerName',
                        enabled: true
                    }
                ],
                filters: [
                    {
                        memberName: 'Date',
                        enabled: true
                    },
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    },
                    {
                        memberName: 'Country',
                        enabled: true
                    }
                ],
                values: null
            };
            pivotGrid.pipeTrigger++;
            pivotGrid.setupColumns();
            fixture.detectChanges();

            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const dropdownIcon = headerRow.querySelector('.igx-grid__tr-pivot--filter').querySelectorAll('igx-icon')[2];
            expect(dropdownIcon).not.toBeUndefined();
            expect(headerRow.querySelector('igx-badge').innerText).toBe('2');
            dropdownIcon.click();
            fixture.detectChanges();

            const excelMenu = GridFunctions.getExcelStyleFilteringComponents(fixture, 'igx-pivot-grid')[0];
            const chip = excelMenu.querySelectorAll('igx-chip')[0];
            const removeIcon = chip.querySelectorAll('igx-icon')[1];
            removeIcon.click();
            fixture.detectChanges();

            const filtersChip = headerRow.querySelector('igx-chip[id="Date"]');
            expect(filtersChip).toBeDefined();
            expect(headerRow.querySelector('igx-chip[id="ProductCategory"]')).toBeNull();
        });

        it('should collapse column with 1 value dimension', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotConfiguration.values.pop();
            pivotGrid.pivotConfiguration.columns = [{
                    memberName: 'AllCountries',
                    memberFunction: () => 'All Countries',
                    enabled: true,
                    childLevel: {
                        memberName: 'Country',
                        enabled: true
                    }
                }];
            pivotGrid.pivotConfiguration.rows[0] = new IgxPivotDateDimension({
                memberName: 'Date',
                enabled: true
            }, {
                total: false
            });
            pivotGrid.notifyDimensionChange(true);
            expect(pivotGrid.columns.length).toBe(5);
            expect(pivotGrid.columnGroupStates.size).toBe(0);
            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const header = headerRow.querySelector('igx-grid-header-group');
            const expander = header.querySelectorAll('igx-icon')[0];
            expander.click();
            fixture.detectChanges();
            expect(pivotGrid.columnGroupStates.size).toBe(1);
            const value = pivotGrid.columnGroupStates.entries().next().value;
            expect(value[0]).toEqual('All Countries');
            expect(value[1]).toBe(true);
        });

        it('should collapse column with 2 value dimension', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotConfiguration.columns = [{
                    memberName: 'AllCountries',
                    memberFunction: () => 'All Countries',
                    enabled: true,
                    childLevel: {
                        memberName: 'Country',
                        enabled: true
                    }
                },
                {
                    memberName: 'SellerName',
                    enabled: true
                }];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();
            expect(pivotGrid.columnGroupStates.size).toBe(0);
            let headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            let header = headerRow.querySelector('igx-grid-header-group');
            let expander = header.querySelectorAll('igx-icon')[0];
            expander.click();
            fixture.detectChanges();
            expect(pivotGrid.columnGroupStates.size).toBe(1);
            let value = pivotGrid.columnGroupStates.entries().next().value;
            expect(value[0]).toEqual('All Countries');
            expect(value[1]).toBe(true);

            headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');

            //Ensure the igxFor containers of the grid itself updated. The Excel style filter's
            //search list is virtualized by igx-virtual-scroll, so it contributes none.
            const headerDisplayContainers = headerRow.querySelectorAll('igx-display-container');
            expect(headerDisplayContainers.length).toEqual(4);
            expect(headerDisplayContainers[0].children.length).toEqual(1);
            expect(headerDisplayContainers[0].innerText).toEqual('chevron_right\nAll Countries');
            expect(headerDisplayContainers[1].children.length).toEqual(2);
            expect(headerDisplayContainers[1].innerText).toEqual('');
            expect(headerDisplayContainers[2].children.length).toEqual(2);
            expect(headerDisplayContainers[2].innerText).toEqual('');
            expect(headerDisplayContainers[3].children.length).toEqual(2);
            expect(headerDisplayContainers[3].children[0].innerText).toEqual('UnitsSold\narrow_upward');
            expect(headerDisplayContainers[3].children[1].innerText).toEqual('UnitPrice\narrow_upward');

            header = headerRow.querySelector('igx-grid-header-group');
            expander = header.querySelectorAll('igx-icon')[0];
            expander.click();
            fixture.detectChanges();
            value = pivotGrid.columnGroupStates.entries().next().value;
            expect(value[0]).toEqual('All Countries');
            expect(value[1]).toBe(false);
        });

        it('should collapse row', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;

            expect(pivotGrid.rowList.length).toEqual(5);
            expect(pivotGrid.expansionStates.size).toEqual(0);
            const headerRow = fixture.nativeElement.querySelector('igx-pivot-row-dimension-content');
            const header = headerRow.querySelector('igx-pivot-row-dimension-header');
            const expander = header.querySelectorAll('igx-icon')[0];
            expander.click();
            fixture.detectChanges();
            expect(pivotGrid.rowList.length).toEqual(1);
            expect(pivotGrid.expansionStates.size).toEqual(1);
            expect(pivotGrid.expansionStates.get('All')).toBe(false);
        });

        it('should display aggregations when no row dimensions are enabled', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotConfiguration.columns = [
                new IgxPivotDateDimension({
                    memberName: 'Date',
                    enabled: true
                }, {
                    months: false
                })
            ];
            pivotGrid.pivotConfiguration.rows = [];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();
            expect(pivotGrid.rowList.first.cells.length).toBeGreaterThanOrEqual(1);
            expect(pivotGrid.rowList.first.cells.first.title).toEqual('282$');
        });

        it('should display aggregations when no col dimensions are enabled', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotConfiguration.rows = [
                {
                    memberName: 'City',
                    enabled: true,
                }
            ];
            pivotGrid.pivotConfiguration.columns = [];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();
            expect(pivotGrid.rowList.first.cells.length).toEqual(pivotGrid.values.length);
            expect(pivotGrid.rowList.first.cells.first.title).toEqual('2127$');
        });

        it('should display aggregations when neither col nor row dimensions are set', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotConfiguration.rows = [];
            pivotGrid.pivotConfiguration.columns = [];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();

            expect(pivotGrid.rowList.first.cells.length).toEqual(pivotGrid.values.length);
            expect(pivotGrid.rowList.first.cells.first.title).toEqual('2127$');
        });

        it('should reevaluate aggregated values when all row dimensions are removed', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.height = '700px';
            pivotGrid.width = '1000px';
            pivotGrid.pivotConfiguration.columns = [
                new IgxPivotDateDimension({
                    memberName: 'Date',
                    enabled: true
                }, {
                    months: false
                })
            ];
            pivotGrid.pivotConfiguration.rows = [
                {
                    memberName: 'AllSeller',
                    memberFunction: () => 'All Sellers',
                    enabled: true,
                    childLevel: {
                        enabled: true,
                        memberName: 'SellerName'
                    }
                }
            ];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();

            const uniqueVals = Array.from(new Set(pivotGrid.data.map(x => x.SellerName))).length;
            expect(pivotGrid.rowList.length).toEqual(uniqueVals + 1);
            expect(pivotGrid.rowList.first.cells.first.title).toEqual('282$');
            expect(pivotGrid.rowDimensions.length).toEqual(1);

            pivotGrid.pivotConfiguration.rows = [];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();
            expect(pivotGrid.rowList.length).toEqual(1);
            expect(pivotGrid.rowDimensions.length).toEqual(0);
        });

        it('should reevaluate aggregated values when all col dimensions are removed', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.height = '700px';
            pivotGrid.width = '1000px';
            pivotGrid.pivotConfiguration.columns = [
                new IgxPivotDateDimension({
                    memberName: 'Date',
                    enabled: true
                }, {
                    months: false
                })
            ];
            pivotGrid.pivotConfiguration.rows = [
                {
                    memberName: 'AllSeller',
                    memberFunction: () => 'All Sellers',
                    enabled: true,
                    childLevel: {
                        enabled: true,
                        memberName: 'SellerName'
                    }
                }
            ];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();

            const uniqueVals = Array.from(new Set(pivotGrid.data.map(x => x.SellerName))).length;
            expect(pivotGrid.rowList.length).toEqual(uniqueVals + 1);
            expect(pivotGrid.rowList.first.cells.first.title).toEqual('282$');
            expect(pivotGrid.rowList.first.cells.length).toEqual(5);
            expect(pivotGrid.columnDimensions.length).toEqual(1);

            pivotGrid.pivotConfiguration.columns = [];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();

            expect(pivotGrid.rowList.first.cells.length).toEqual(pivotGrid.values.length);
            expect(pivotGrid.columnDimensions.length).toEqual(0);
        });

        it('should change grid size', async () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            const minWidthComf = '80';
            const minWidthSupercompact = '56';
            const cellHeightComf = 50;
            const cellHeightSuperCompact = 24;

            pivotGrid.superCompactMode = true;
            await fixture.whenStable();
            fixture.detectChanges();

            expect(pivotGrid.gridSize).toBe(ɵSize.Small);
            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));
            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.defaultMinWidth).toBe(minWidthSupercompact);
            expect(pivotGrid.rowList.first.cells.first.nativeElement.offsetHeight).toBe(cellHeightSuperCompact);

            pivotGrid.superCompactMode = false;
            fixture.detectChanges();
            await fixture.whenStable();

            setElementSize(pivotGrid.nativeElement, ɵSize.Large);
            fixture.detectChanges();

            expect(pivotGrid.gridSize).toBe(ɵSize.Large);
            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.defaultMinWidth).toBe(minWidthComf);
            expect(pivotGrid.rowList.first.cells.first.nativeElement.offsetHeight).toBe(cellHeightComf);
        });

        it('should render correct auto-widths for dimensions with no width', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid as IgxPivotGridComponent;
            pivotGrid.data = [{
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                    Country: 'Bulgaria', Date: '01/01/2021', UnitsSold: 282
                }];
            fixture.detectChanges();

            // there should be just 1 dimension column and 2 value columns and they should auto-fill the available space
            expect(pivotGrid.columns.length).toBe(3);
            const dimColumn = pivotGrid.columns.find(x => x.field === 'Bulgaria');
            expect(dimColumn.width).toBe((pivotGrid.calcWidth - pivotGrid.featureColumnsWidth()) + 'px');
            const unitPriceCol = pivotGrid.columns.find(x => x.field === 'Bulgaria-UnitPrice');
            const unitsSoldCol = pivotGrid.columns.find(x => x.field === 'Bulgaria-UnitsSold');
            expect(unitPriceCol.width).toBe(parseInt(dimColumn.width, 10) / 2 + 'px');
            expect(unitsSoldCol.width).toBe(parseInt(dimColumn.width, 10) / 2 + 'px');

            // change data to have many columns so that they no longer fit in the grid
            pivotGrid.data = [{
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                    Country: 'Bulgaria', Date: '01/01/2021', UnitsSold: 282
                }, {
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                    Country: 'USA', Date: '01/01/2021', UnitsSold: 282
                },
                {
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                    Country: 'Spain', Date: '01/01/2021', UnitsSold: 282
                },
                {
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                    Country: 'Italy', Date: '01/01/2021', UnitsSold: 282
                },
                {
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                    Country: 'Greece', Date: '01/01/2021', UnitsSold: 282
                },
                {
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                    Country: 'Uruguay', Date: '01/01/2021', UnitsSold: 282
                },
                {
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                    Country: 'Mexico', Date: '01/01/2021', UnitsSold: 282
                }
            ];
            fixture.detectChanges();

            // all should take grid size default min-width (200 for default grid size) as they exceed the size of the grid
            const colGroups = pivotGrid.columns.filter(x => x.columnGroup);
            const childCols = pivotGrid.columns.filter(x => !x.columnGroup);
            expect(colGroups.every(x => x.width === '400px')).toBe(true);
            expect(childCols.every(x => x.width === '200px')).toBe(true);
        });

        it('should render correct grid with noop strategies', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.data = [
                {
                    AllProducts: 'All Products', All: 2127, 'Bulgaria': 774, 'USA': 829, 'Uruguay': 524, 'AllProducts_records': [
                        { ProductCategory: 'Clothing', All: 1523, 'Bulgaria': 774, 'USA': 296, 'Uruguay': 456, },
                        { ProductCategory: 'Bikes', All: 68, 'Uruguay': 68 },
                        { ProductCategory: 'Accessories', All: 293, 'USA': 293 },
                        { ProductCategory: 'Components', All: 240, 'USA': 240 }
                    ]
                }
            ];

            pivotGrid.pivotConfiguration = {
                columnStrategy: NoopPivotDimensionsStrategy.instance(),
                rowStrategy: NoopPivotDimensionsStrategy.instance(),
                columns: [
                    {
                        memberName: 'Country',
                        enabled: true
                    },
                ],
                rows: [
                    {
                        memberFunction: () => 'All',
                        memberName: 'AllProducts',
                        enabled: true,
                        width: '25%',
                        childLevel: {
                            memberName: 'ProductCategory',
                            enabled: true
                        }
                    }
                ],
                values: [
                    {
                        member: 'UnitsSold',
                        aggregate: {
                            aggregator: IgxPivotNumericAggregate.sum,
                            key: 'sum',
                            label: 'Sum'
                        },
                        enabled: true
                    },
                ],
                filters: null
            };

            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();

            expect(pivotGrid.rowList.first.cells.toArray().map(x => x.value)).toEqual([2127, 774, 829, 524]);
        });

        it('should display displayName when provided for a pivot column and/or row', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid as IgxPivotGridComponent;
            pivotGrid.pivotConfiguration = {
                columns: [
                    {
                        enabled: true,
                        memberName: 'ColumnMember',
                        displayName: 'ColumnDisplay'
                    }
                ],
                rows: [
                    {
                        enabled: true,
                        memberName: 'RowMember',
                        displayName: 'RowDisplay'
                    }
                ],
                values: [
                    {
                        enabled: true,
                        member: 'ValueMember',
                        displayName: 'ValueDisplay',
                        aggregate: {
                            aggregator: IgxPivotNumericAggregate.sum,
                            key: 'SUM',
                            label: 'Sum',
                        }
                    }
                ]
            };

            fixture.detectChanges();

            const displayedColumn = fixture.nativeElement.querySelector(`#${pivotGrid.pivotConfiguration.columns[0].memberName} .igx-chip__content`).textContent;
            expect(displayedColumn).toContain('ColumnDisplay');
            expect(displayedColumn).not.toContain('ColumnMember');

            const displayedRow = fixture.nativeElement.querySelector(`#${pivotGrid.pivotConfiguration.rows[0].memberName} .igx-chip__content`).textContent;
            expect(displayedRow).toContain('RowDisplay');
            expect(displayedRow).not.toContain('RowMember');
        });

        it('should should dallback to using memberName for columns and rows if displayName is not provided', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid as IgxPivotGridComponent;
            pivotGrid.pivotConfiguration = {
                columns: [
                    {
                        enabled: true,
                        memberName: 'ColumnMember',
                        displayName: undefined
                    }
                ],
                rows: [
                    {
                        enabled: true,
                        memberName: 'RowMember',
                        displayName: undefined
                    }
                ],
                values: [
                    {
                        enabled: true,
                        member: 'ValueMember',
                        displayName: 'ValueDisplay',
                        aggregate: {
                            aggregator: IgxPivotNumericAggregate.sum,
                            key: 'SUM',
                            label: 'Sum',
                        }
                    }
                ]
            };

            fixture.detectChanges();

            const displayedColumn = fixture.nativeElement.querySelector(`#${pivotGrid.pivotConfiguration.columns[0].memberName} .igx-chip__content`).textContent;
            expect(displayedColumn).toContain('ColumnMember');

            const displayedRow = fixture.nativeElement.querySelector(`#${pivotGrid.pivotConfiguration.rows[0].memberName} .igx-chip__content`).textContent;
            expect(displayedRow).toContain('RowMember');
        });

        it('should render correctly when going from all dimensions and values disabled to single column dimension enabled.', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid as IgxPivotGridComponent;
            // disable all
            pivotGrid.pivotConfiguration.rows.forEach(x => pivotGrid.toggleDimension(x));
            pivotGrid.pivotConfiguration.columns.forEach(x => pivotGrid.toggleDimension(x));
            pivotGrid.pivotConfiguration.filters.forEach(x => pivotGrid.toggleDimension(x));
            pivotGrid.pivotConfiguration.values.forEach(x => pivotGrid.toggleValue(x));
            fixture.detectChanges();

            // no rows, just empty message
            expect(pivotGrid.rowList.length).toBe(0);
            expect(pivotGrid.tbody.nativeElement.textContent).toBe('Pivot grid has no dimensions and values.');

            pivotGrid.toggleDimension(pivotGrid.pivotConfiguration.columns[0]);
            fixture.detectChanges();

            // 1 row, 3 columns
            expect(pivotGrid.rowList.length).toBe(1);
            expect(pivotGrid.columns.length).toBe(3);
        });

        it('should calculate row headers according to grid size', async () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            const rowHeightSmall = 32;
            const rowHeightMedium = 40;
            const rowHeightLarge = 50;
            // Row heights follow the size after the rows' resize observer and its throttle run
            useFakeClock();

            pivotGrid.superCompactMode = false;
            setElementSize(pivotGrid.nativeElement, ɵSize.Large);

            await frames(2);
            await advance(fixture, ROWS_RESIZE_THROTTLE);

            expect(pivotGrid.gridSize).toBe(ɵSize.Large);
            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));
            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            let rowHeader = rowHeaders[0].queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            expect(rowHeader[0].nativeElement.offsetHeight).toBe(rowHeightLarge);

            setElementSize(pivotGrid.nativeElement, ɵSize.Small);
            await frames(2);
            await advance(fixture, ROWS_RESIZE_THROTTLE);

            expect(pivotGrid.gridSize).toBe(ɵSize.Small);
            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            rowHeader = rowHeaders[0].queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            expect(rowHeader[0].nativeElement.offsetHeight).toBe(rowHeightSmall);

            setElementSize(pivotGrid.nativeElement, ɵSize.Medium);
            await frames(2);
            await advance(fixture, ROWS_RESIZE_THROTTLE);

            expect(pivotGrid.gridSize).toBe(ɵSize.Medium);
            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            rowHeader = rowHeaders[0].queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            expect(rowHeader[0].nativeElement.offsetHeight).toBe(rowHeightMedium);
        });

        it('should render with correct width when set to 100% inside of flex container', async () => {
            fixture = TestBed.createComponent(IgxPivotGridFlexContainerComponent);
            fixture.detectChanges();
            await nextFrame();
            fixture.detectChanges();
            const pivotGrid = fixture.componentInstance.pivotGrid;
            const colSum = pivotGrid.featureColumnsWidth() + pivotGrid.columns.filter(x => !x.columnGroup).map(x => x.calcPixelWidth).reduce((x, y) => x + y);
            const expectedSize = Math.min(window.innerWidth, colSum);
            expect(pivotGrid.nativeElement.clientWidth - expectedSize, "should take sum of columns as width.").toBeLessThan(50);
        });

        it('should render cell values for dimension columns containing dots - issue #16445', () => {
            let data = fixture.componentInstance.data;
            data = data.map(item => {
                return {
                    ...item,
                    Country: `${item['Country']}.Test`
                };
            });

            fixture.componentInstance.data = [...data];
            fixture.detectChanges();

            const cell = fixture.componentInstance.pivotGrid.gridAPI.get_cell_by_index(0, 'Bulgaria.Test-UnitsSold');
            expect(cell.value).not.toBeUndefined();
        });

        describe('IgxPivotGrid Features #pivotGrid', () => {
            it('should show excel style filtering via dimension chip.', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                expect(pivotGrid.filterStrategy).toBeInstanceOf(DimensionValuesFilteringStrategy);
                const excelMenu = GridFunctions.getExcelStyleFilteringComponents(fixture, 'igx-pivot-grid')[1];
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const rowChip = headerRow.querySelector('igx-chip[id="All"]');
                const filterIcon = rowChip.querySelectorAll('igx-icon')[1];

                expect(excelMenu.parentElement.parentElement.attributes.hidden).not.toBeUndefined();
                filterIcon.click();
                await nextFrame();
                fixture.detectChanges();
                const esfSearch = GridFunctions.getExcelFilteringSearchComponent(fixture, excelMenu, 'igx-pivot-grid');

                const checkBoxes = esfSearch.querySelectorAll('igx-checkbox');
                // should show Select All checkbox
                expect(excelMenu.parentElement.parentElement.attributes.hidden).toBeUndefined();
                expect((checkBoxes[0].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Select All');

                // expand tree hierarchy
                GridFunctions.clickExcelTreeNodeExpandIcon(fixture, 0);
                await nextFrame();
                fixture.detectChanges();
                // should show correct tree items
                const treeItems = GridFunctions.getExcelStyleSearchComponentTreeNodes(fixture, excelMenu, 'igx-pivot-grid');
                expect(treeItems.length).toBe(5);

                expect(treeItems[1].innerText).toBe('Clothing');
                expect(treeItems[2].innerText).toBe('Bikes');
                expect(treeItems[3].innerText).toBe('Accessories');
                expect(treeItems[4].innerText).toBe('Components');
            });

            it('should filter rows via excel style filtering dimension chip.', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const rowChip = headerRow.querySelector('igx-chip[id="All"]');
                const filterIcon = rowChip.querySelectorAll('igx-icon')[1];
                filterIcon.click();
                await nextFrame();
                fixture.detectChanges();

                // expand tree hierarchy
                GridFunctions.clickExcelTreeNodeExpandIcon(fixture, 0);
                await nextFrame();
                fixture.detectChanges();

                const excelMenu = GridFunctions.getExcelStyleFilteringComponents(fixture, 'igx-pivot-grid')[1];
                const checkboxes = GridFunctions.getExcelStyleFilteringCheckboxes(fixture, excelMenu, 'igx-tree-grid');
                // uncheck Accessories
                checkboxes[4].click();
                fixture.detectChanges();

                // uncheck Bikes
                checkboxes[3].click();
                fixture.detectChanges();

                // Click 'apply' button to apply filter.
                GridFunctions.clickApplyExcelStyleFiltering(fixture, excelMenu, 'igx-pivot-grid');
                fixture.detectChanges();

                // check rows
                const rows = pivotGrid.rowList.toArray();
                expect(rows.length).toBe(3);
                const expectedHeaders = ['All', 'Clothing', 'Components'];
                const rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
                const rowDimensionHeaders = rowHeaders.map(x => x.componentInstance.column.header);
                expect(rowDimensionHeaders).toEqual(expectedHeaders);
            });

            it('should filter columns via excel style filtering dimension chip.', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const rowChip = headerRow.querySelector('igx-chip[id="Country"]');
                const filterIcon = rowChip.querySelectorAll('igx-icon')[1];
                filterIcon.click();
                await nextFrame();
                fixture.detectChanges();
                const excelMenu = GridFunctions.getExcelStyleFilteringComponents(fixture, 'igx-pivot-grid')[1];
                const checkboxes: any[] = Array.from(GridFunctions.getExcelStyleFilteringCheckboxes(fixture, excelMenu, 'igx-pivot-grid'));

                // uncheck Bulgaria
                checkboxes[1].click();
                fixture.detectChanges();

                // uncheck Uruguay
                checkboxes[3].click();
                fixture.detectChanges();


                // Click 'apply' button to apply filter.
                GridFunctions.clickApplyExcelStyleFiltering(fixture, excelMenu, 'igx-pivot-grid');
                fixture.detectChanges();

                // check columns
                const colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                const expected = ['USA'];
                expect(colHeaders).toEqual(expected);
            });

            it('should show filters chips', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.rows = [
                    {
                        memberName: 'All',
                        memberFunction: () => 'All',
                        enabled: true,
                        width: "300px",
                        childLevel: {
                            memberName: 'ProductCategory',
                            memberFunction: (data) => data.ProductCategory,
                            enabled: true
                        }
                    }
                ];
                pivotGrid.pivotConfiguration.filters = [{
                        memberName: 'SellerName',
                        enabled: true
                    }];
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();
                const excelMenu = GridFunctions.getExcelStyleFilteringComponents(fixture, 'igx-pivot-grid')[1];
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const filtersChip = headerRow.querySelector('igx-chip[id="SellerName"]');
                const filterIcon = filtersChip.querySelectorAll('igx-icon')[0];

                expect(excelMenu.parentElement.parentElement.attributes.hidden).not.toBeUndefined();
                filterIcon.click();
                await nextFrame();
                fixture.detectChanges();
                const esfSearch = GridFunctions.getExcelFilteringSearchComponent(fixture, excelMenu, 'igx-pivot-grid');
                const checkBoxes = esfSearch.querySelectorAll('igx-checkbox');
                // should show and should display correct checkboxes.
                expect(excelMenu.parentElement.parentElement.attributes.hidden).toBeUndefined();
                expect((checkBoxes[0].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Select All');
                expect((checkBoxes[1].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Stanley');
                expect((checkBoxes[2].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Elisa');
                expect((checkBoxes[3].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Lydia');
                expect((checkBoxes[4].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('David');
            });

            it('should show filters in chips dropdown button', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.filters = [
                    {
                        memberName: 'SellerName',
                        enabled: true
                    },
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    }
                ];
                // Narrow the row dimensions so the filter chips deterministically overflow
                // into the dropdown, independent of exact chip pixel widths.
                pivotGrid.pivotConfiguration.rows.forEach(r => r.width = '40px');
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();
                const excelMenu = GridFunctions.getExcelStyleFilteringComponents(fixture, 'igx-pivot-grid')[0];
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const dropdownIcon = headerRow.querySelector('.igx-grid__tr-pivot--filter').querySelectorAll('igx-icon')[0];

                expect(excelMenu.parentElement.parentElement.attributes.hidden).not.toBeUndefined();
                dropdownIcon.click();
                await nextFrame();
                fixture.detectChanges();

                const chips = excelMenu.querySelectorAll('igx-chip');
                expect(chips[0].id).toBe('SellerName');
                expect(chips[0].attributes.getNamedItem('aria-selected').nodeValue).toEqual('true');
                expect(chips[1].id).toBe('ProductCategory');
                expect(chips[1].attributes.getNamedItem('aria-selected').nodeValue).toEqual('false');

                let esfSearch = GridFunctions.getExcelFilteringSearchComponent(fixture, excelMenu, 'igx-pivot-grid');
                let checkBoxes = esfSearch.querySelectorAll('igx-checkbox');
                // should show and should display correct checkboxes.
                expect(excelMenu.parentElement.parentElement.attributes.hidden).toBeUndefined();
                expect((checkBoxes[0].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Select All');
                expect((checkBoxes[1].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Stanley');
                expect((checkBoxes[2].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Elisa');
                expect((checkBoxes[3].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Lydia');
                expect((checkBoxes[4].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('David');

                // switch to the `ProductCategory` filters
                const chipAreaElement = fixture.debugElement.queryAll(By.directive(IgxChipsAreaComponent));
                const chipComponents = chipAreaElement[4].queryAll(By.directive(IgxChipComponent));
                chipComponents[1].triggerEventHandler('chipClick', {
                    owner: {
                        id: chips[1].id
                    }
                });
                await nextFrame();
                fixture.detectChanges();

                esfSearch = GridFunctions.getExcelFilteringSearchComponent(fixture, excelMenu, 'igx-pivot-grid');
                checkBoxes = esfSearch.querySelectorAll('igx-checkbox');
                expect((checkBoxes[0].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Select All');
                expect((checkBoxes[1].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Clothing');
                expect((checkBoxes[2].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Bikes');
                expect((checkBoxes[3].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Accessories');
                expect((checkBoxes[4].querySelector('.igx-checkbox__label') as HTMLElement).innerText).toEqual('Components');
            });

            it('should be able to filter from chips dropdown button', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.filters = [
                    {
                        memberName: 'SellerName',
                        enabled: true
                    },
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    }
                ];
                // Narrow the row dimensions so the filter chips deterministically overflow
                // into the dropdown, independent of exact chip pixel widths.
                pivotGrid.pivotConfiguration.rows.forEach(r => r.width = '40px');
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();
                const excelMenu = GridFunctions.getExcelStyleFilteringComponents(fixture, 'igx-pivot-grid')[0];
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const dropdownIcon = headerRow.querySelector('.igx-grid__tr-pivot--filter').querySelectorAll('igx-icon')[0];

                expect(excelMenu.parentElement.parentElement.attributes.hidden).not.toBeUndefined();
                dropdownIcon.click();
                await nextFrame();
                fixture.detectChanges();

                const checkBoxes: any[] = Array.from(GridFunctions.getExcelStyleFilteringCheckboxes(fixture, excelMenu, 'igx-pivot-grid'));
                // uncheck David
                checkBoxes[4].click();
                fixture.detectChanges();

                // uncheck Lydia
                checkBoxes[3].click();
                fixture.detectChanges();

                // Click 'apply' button to apply filter.
                GridFunctions.clickApplyExcelStyleFiltering(fixture, excelMenu, 'igx-pivot-grid');
                fixture.detectChanges();

                // check rows
                const expectedHeaders = ['All', 'Clothing', 'Components'];
                const rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
                const rowDimensionHeaders = rowHeaders.map(x => x.componentInstance.column.header);
                expect(rowHeaders.length).toBe(3);
                expect(rowDimensionHeaders).toEqual(expectedHeaders);
            });

            it('should show chips and dropdown if there is not enough space', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.filters = [
                    {
                        memberName: 'Date',
                        enabled: true
                    },
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    }
                ];

                pivotGrid.pivotConfiguration.rows = [{
                        memberName: 'SellerName',
                        enabled: true
                    }];
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const dropdownIcon = headerRow.querySelector('.igx-grid__tr-pivot--filter').querySelectorAll('igx-icon')[2];
                expect(dropdownIcon).not.toBeUndefined();
                expect(headerRow.querySelector('igx-badge').innerText).toBe('1');
                const filtersChip = headerRow.querySelector('igx-chip[id="Date"]');
                expect(filtersChip).not.toBeUndefined();
            });

            it('should show complex tree and allow filtering for Date dimension', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.rows = [new IgxPivotDateDimension({
                        memberName: 'Date',
                        enabled: true
                    }, {
                        months: true,
                        quarters: true,
                        years: true,
                        fullDate: true,
                        total: true
                    })];

                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();

                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const rowChip = headerRow.querySelector('igx-chip[id="AllPeriods"]');
                const filterIcon = rowChip.querySelectorAll('igx-icon')[1];
                filterIcon.click();
                await nextFrame();
                fixture.detectChanges();

                const excelMenu = GridFunctions.getExcelStyleFilteringComponents(fixture, 'igx-pivot-grid')[1];

                // expand tree hierarchy
                GridFunctions.clickExcelTreeNodeExpandIcon(fixture, 0);
                await nextFrame();
                fixture.detectChanges();
                // should show correct tree items
                let treeItems = GridFunctions.getExcelStyleSearchComponentTreeNodes(fixture, excelMenu, 'igx-pivot-grid');

                expect(treeItems.length).toBe(4);
                expect(treeItems[0].querySelector('.igx-tree-node__content').textContent).toBe('All Periods');
                expect(treeItems[1].querySelector('.igx-tree-node__content').textContent).toBe('2021');
                expect(treeItems[2].querySelector('.igx-tree-node__content').textContent).toBe('2019');
                expect(treeItems[3].querySelector('.igx-tree-node__content').textContent).toBe('2020');


                // expand tree hierarchy 2021
                GridFunctions.clickExcelTreeNodeExpandIcon(fixture, 1);
                await nextFrame();
                fixture.detectChanges();

                treeItems = GridFunctions.getExcelStyleSearchComponentTreeNodes(fixture, excelMenu, 'igx-pivot-grid');

                expect(treeItems.length).toBe(7);
                expect(treeItems[0].querySelector('.igx-tree-node__content').textContent).toBe('All Periods');
                expect(treeItems[1].querySelector('.igx-tree-node__content').textContent).toBe('2021');
                expect(treeItems[2].querySelector('.igx-tree-node__content').textContent).toBe('Q1');
                expect(treeItems[3].querySelector('.igx-tree-node__content').textContent).toBe('Q2');
                expect(treeItems[4].querySelector('.igx-tree-node__content').textContent).toBe('Q4');
                expect(treeItems[5].querySelector('.igx-tree-node__content').textContent).toBe('2019');
                expect(treeItems[6].querySelector('.igx-tree-node__content').textContent).toBe('2020');

                // expand tree hierarchy Q1
                GridFunctions.clickExcelTreeNodeExpandIcon(fixture, 2);
                await nextFrame();
                fixture.detectChanges();

                treeItems = GridFunctions.getExcelStyleSearchComponentTreeNodes(fixture, excelMenu, 'igx-pivot-grid');
                expect(treeItems.length).toBe(8);
                expect(treeItems[0].querySelector('.igx-tree-node__content').textContent).toBe('All Periods');
                expect(treeItems[1].querySelector('.igx-tree-node__content').textContent).toBe('2021');
                expect(treeItems[2].querySelector('.igx-tree-node__content').textContent).toBe('Q1');
                expect(treeItems[3].querySelector('.igx-tree-node__content').textContent).toBe('January');
                expect(treeItems[4].querySelector('.igx-tree-node__content').textContent).toBe('Q2');
                expect(treeItems[5].querySelector('.igx-tree-node__content').textContent).toBe('Q4');
                expect(treeItems[6].querySelector('.igx-tree-node__content').textContent).toBe('2019');
                expect(treeItems[7].querySelector('.igx-tree-node__content').textContent).toBe('2020');

                // expand tree hierarchy January
                GridFunctions.clickExcelTreeNodeExpandIcon(fixture, 3);
                await nextFrame();
                fixture.detectChanges();

                treeItems = GridFunctions.getExcelStyleSearchComponentTreeNodes(fixture, excelMenu, 'igx-pivot-grid');
                expect(treeItems.length).toBe(9);
                expect(treeItems[0].querySelector('.igx-tree-node__content').textContent).toBe('All Periods');
                expect(treeItems[1].querySelector('.igx-tree-node__content').textContent).toBe('2021');
                expect(treeItems[2].querySelector('.igx-tree-node__content').textContent).toBe('Q1');
                expect(treeItems[3].querySelector('.igx-tree-node__content').textContent).toBe('January');
                expect(treeItems[4].querySelector('.igx-tree-node__content').textContent).toBe('01/01/2021');
                expect(treeItems[5].querySelector('.igx-tree-node__content').textContent).toBe('Q2');
                expect(treeItems[6].querySelector('.igx-tree-node__content').textContent).toBe('Q4');
                expect(treeItems[7].querySelector('.igx-tree-node__content').textContent).toBe('2019');
                expect(treeItems[8].querySelector('.igx-tree-node__content').textContent).toBe('2020');


                const checkBoxes: any[] = Array.from(GridFunctions.getExcelStyleFilteringCheckboxes(fixture, excelMenu, 'igx-pivot-grid'));
                // uncheck Q1
                checkBoxes[3].click();
                fixture.detectChanges();

                // uncheck Q2
                checkBoxes[6].click();
                fixture.detectChanges();

                // uncheck 2019
                checkBoxes[8].click();
                fixture.detectChanges();

                // uncheck 2020
                checkBoxes[9].click();
                fixture.detectChanges();

                // Click 'apply' button to apply filter.
                GridFunctions.clickApplyExcelStyleFiltering(fixture, excelMenu, 'igx-pivot-grid');
                fixture.detectChanges();

                // check rows
                const rows = pivotGrid.rowList.toArray();
                expect(rows.length).toBe(5);
                const formattedDate = Intl.DateTimeFormat(pivotGrid.locale, { dateStyle: 'short' }).format(new Date(2021, 11, 8));
                const expectedHeaders = ['All Periods', '2021', 'Q4', 'December', formattedDate];
                const rowHeaders = fixture.debugElement.queryAll(
                    By.directive(IgxPivotRowDimensionHeaderComponent));
                const rowDimensionHeaders = rowHeaders.map(x => x.componentInstance.column.header);
                expect(rowDimensionHeaders).toEqual(expectedHeaders);
            });

            it('should do nothing on filtering pointer down', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.filters = [
                    {
                        memberName: 'Date',
                        enabled: true
                    },
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    }
                ];

                pivotGrid.pivotConfiguration.rows = [{
                        memberName: 'SellerName',
                        enabled: true
                    }];
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();

                const headerRow = fixture.debugElement.queryAll(By.directive(IgxPivotHeaderRowComponent))[0].componentInstance;
                const filtersChip = headerRow.nativeElement.querySelector('igx-chip[id="Date"]');
                expect(filtersChip).not.toBeUndefined();
                const filterIcon = filtersChip.querySelectorAll('igx-icon')[0];

                vi.spyOn(headerRow, 'onFilteringIconPointerDown');
                filterIcon.dispatchEvent(new Event('pointerdown'));
                expect(headerRow.onFilteringIconPointerDown).toHaveBeenCalledTimes(1);
            });

            it('should apply sorting for dimension via row chip', () => {
                fixture.detectChanges();
                const pivotGrid = fixture.componentInstance.pivotGrid;
                vi.spyOn(pivotGrid.dimensionsSortingExpressionsChange, 'emit');
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const rowChip = headerRow.querySelector('igx-chip[id="All"]');
                rowChip.click();
                fixture.detectChanges();
                let rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
                let expectedOrder = ['All', 'Accessories', 'Bikes', 'Clothing', 'Components'];
                let rowDimensionHeaders = rowHeaders.map(x => x.componentInstance.column.header);
                expect(rowDimensionHeaders).toEqual(expectedOrder);

                rowChip.click();
                fixture.detectChanges();
                expectedOrder = ['All', 'Components', 'Clothing', 'Bikes', 'Accessories'];
                rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
                rowDimensionHeaders = rowHeaders.map(x => x.componentInstance.column.header);
                expect(rowDimensionHeaders).toEqual(expectedOrder);

                // should have emitted event
                expect(pivotGrid.dimensionsSortingExpressionsChange.emit).toHaveBeenCalledTimes(2);
                const expectedExpressions: ISortingExpression[] = [
                    { dir: SortingDirection.Desc, fieldName: 'All', strategy: DefaultPivotSortingStrategy.instance() },
                    { dir: SortingDirection.Desc, fieldName: 'ProductCategory', strategy: DefaultPivotSortingStrategy.instance() },
                    { dir: SortingDirection.None, fieldName: 'Country', strategy: DefaultPivotSortingStrategy.instance() }
                ];
                expect(pivotGrid.dimensionsSortingExpressionsChange.emit).toHaveBeenCalledWith(expectedExpressions);
            });

            it('should apply sorting for dimension via column chip', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const colChip = headerRow.querySelector('igx-chip[id="Country"]');
                vi.spyOn(pivotGrid.dimensionsSortingExpressionsChange, 'emit');
                // sort
                colChip.click();
                fixture.detectChanges();

                let colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                let expected = ['Bulgaria', 'USA', 'Uruguay'];
                expect(colHeaders).toEqual(expected);

                // sort
                colChip.click();
                fixture.detectChanges();

                colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                expected = ['Uruguay', 'USA', 'Bulgaria'];
                expect(colHeaders).toEqual(expected);
                const expectedExpressions: ISortingExpression[] = [
                    { dir: SortingDirection.None, fieldName: 'All', strategy: DefaultPivotSortingStrategy.instance() },
                    { dir: SortingDirection.None, fieldName: 'ProductCategory', strategy: DefaultPivotSortingStrategy.instance() },
                    { dir: SortingDirection.Desc, fieldName: 'Country', strategy: DefaultPivotSortingStrategy.instance() }
                ];
                expect(pivotGrid.dimensionsSortingExpressionsChange.emit).toHaveBeenCalledWith(expectedExpressions);
                expect(pivotGrid.dimensionsSortingExpressions).toEqual(expectedExpressions);
            });

            it('should apply sorting for dimension via column chip when dimension has memberFunction', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.columns = [{
                        memberName: 'Country',
                        memberFunction: (data) => {
                            return data['Country'];
                        },
                        enabled: true
                    }];
                pivotGrid.notifyDimensionChange(true);
                fixture.detectChanges();

                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const colChip = headerRow.querySelector('igx-chip[id="Country"]');
                vi.spyOn(pivotGrid.dimensionsSortingExpressionsChange, 'emit');
                // sort
                colChip.click();
                fixture.detectChanges();

                let colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                let expected = ['Bulgaria', 'USA', 'Uruguay'];
                expect(colHeaders).toEqual(expected);

                // sort
                colChip.click();
                fixture.detectChanges();

                colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                expected = ['Uruguay', 'USA', 'Bulgaria'];
                expect(colHeaders).toEqual(expected);
                const expectedExpressions: ISortingExpression[] = [
                    { dir: SortingDirection.None, fieldName: 'All', strategy: DefaultPivotSortingStrategy.instance() },
                    { dir: SortingDirection.None, fieldName: 'ProductCategory', strategy: DefaultPivotSortingStrategy.instance() },
                    { dir: SortingDirection.Desc, fieldName: 'Country', strategy: DefaultPivotSortingStrategy.instance() }
                ];
                expect(pivotGrid.dimensionsSortingExpressionsChange.emit).toHaveBeenCalledWith(expectedExpressions);
                expect(pivotGrid.dimensionsSortingExpressions).toEqual(expectedExpressions);
            });

            it('should apply correct sorting for IgxPivotDateDimension', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;

                pivotGrid.pivotConfiguration.columns = [
                    new IgxPivotDateDimension({
                        memberName: 'Date',
                        memberFunction: (data) => {
                            return data['Date'];
                        },
                        enabled: true,
                        dataType: GridColumnDataType.Date
                    }, {
                        total: false,
                        years: false,
                        quarters: false,
                        months: false,
                        fullDate: true
                    })
                ];
                pivotGrid.notifyDimensionChange(true);
                fixture.detectChanges();

                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const colChip = headerRow.querySelector('igx-chip[id="Date"]');

                //sort asc
                colChip.click();
                fixture.detectChanges();

                let colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                let expected = ['01/05/2019', '01/06/2020', '02/19/2020', '05/12/2020', '01/01/2021', '04/07/2021', '12/08/2021'];
                expect(colHeaders).toEqual(expected);

                // sort desc
                colChip.click();
                fixture.detectChanges();

                colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                expected = ['12/08/2021', '04/07/2021', '01/01/2021', '05/12/2020', '02/19/2020', '01/06/2020', '01/05/2019'];
                expect(colHeaders).toEqual(expected);
            });

            it('should sort on column for single row dimension.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                let headerCell = GridFunctions.getColumnHeader('USA-UnitsSold', fixture);

                // sort asc
                GridFunctions.clickHeaderSortIcon(headerCell);
                fixture.detectChanges();
                expect(pivotGrid.sortingExpressions.length).toBe(1);
                let expectedOrder = [829, undefined, 240, 293, 296];
                let columnValues = pivotGrid.dataView.map(x => (x as IPivotGridRecord).aggregationValues.get('USA-UnitsSold'));
                expect(columnValues).toEqual(expectedOrder);
                expect(headerCell.attributes['aria-sort']).toBe('ascending');

                headerCell = GridFunctions.getColumnHeader('USA-UnitsSold', fixture);
                // sort desc
                GridFunctions.clickHeaderSortIcon(headerCell);
                fixture.detectChanges();
                expect(pivotGrid.sortingExpressions.length).toBe(1);
                expectedOrder = [829, 296, 293, 240, undefined];
                columnValues = pivotGrid.dataView.map(x => (x as IPivotGridRecord).aggregationValues.get('USA-UnitsSold'));
                expect(columnValues).toEqual(expectedOrder);
                expect(headerCell.attributes['aria-sort']).toBe('descending');

                // remove sort
                headerCell = GridFunctions.getColumnHeader('USA-UnitsSold', fixture);
                GridFunctions.clickHeaderSortIcon(headerCell);
                fixture.detectChanges();
                expect(pivotGrid.sortingExpressions.length).toBe(0);
                expectedOrder = [829, 296, undefined, 293, 240];
                columnValues = pivotGrid.dataView.map(x => (x as IPivotGridRecord).aggregationValues.get('USA-UnitsSold'));
                expect(columnValues).toEqual(expectedOrder);
            });

            it('should sort on column for all sibling dimensions.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.height = '1500px';
                pivotGrid.pivotConfiguration.rows = [
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    },
                    {
                        memberName: 'SellerName',
                        enabled: true
                    }
                ];
                // add a bit more data to sort.
                pivotGrid.data = [
                    {
                        ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                        Country: 'Bulgaria', Date: '01/01/2021', UnitsSold: 282
                    },
                    {
                        ProductCategory: 'Clothing', UnitPrice: 49.57, SellerName: 'Elisa',
                        Country: 'USA', Date: '01/05/2019', UnitsSold: 296
                    },
                    {
                        ProductCategory: 'Bikes', UnitPrice: 3.56, SellerName: 'Lydia',
                        Country: 'Uruguay', Date: '01/06/2020', UnitsSold: 68
                    },
                    {
                        ProductCategory: 'Accessories', UnitPrice: 85.58, SellerName: 'David',
                        Country: 'USA', Date: '04/07/2021', UnitsSold: 293
                    },
                    {
                        ProductCategory: 'Components', UnitPrice: 18.13, SellerName: 'John',
                        Country: 'USA', Date: '12/08/2021', UnitsSold: 240
                    },
                    {
                        ProductCategory: 'Clothing', UnitPrice: 68.33, SellerName: 'Larry',
                        Country: 'Uruguay', Date: '05/12/2020', UnitsSold: 456
                    },
                    {
                        ProductCategory: 'Clothing', UnitPrice: 16.05, SellerName: 'Walter',
                        Country: 'Bulgaria', Date: '02/19/2020', UnitsSold: 492
                    },
                    {
                        ProductCategory: 'Clothing', UnitPrice: 16.05, SellerName: 'Elisa',
                        Country: 'Bulgaria', Date: '02/19/2020', UnitsSold: 267
                    },
                    {
                        ProductCategory: 'Clothing', UnitPrice: 16.05, SellerName: 'Larry',
                        Country: 'Bulgaria', Date: '02/19/2020', UnitsSold: 100
                    }
                ];
                pivotGrid.pipeTrigger++;
                fixture.detectChanges();
                const headerCell = GridFunctions.getColumnHeader('Bulgaria-UnitsSold', fixture);
                // sort asc
                GridFunctions.clickHeaderSortIcon(headerCell);
                fixture.detectChanges();
                expect(pivotGrid.sortingExpressions.length).toBe(1);
                const rowDimValues = (member: string) =>
                    pivotGrid.dataView.map(x => (x as IPivotGridRecord).dimensionValues.get(member));
                // parent level (ProductCategory) is sorted by its aggregated value -> only Clothing has Bulgaria sales,
                // and the sibling child records (SellerName) within Clothing are sorted by their own values.
                let expectedOrder = [undefined, undefined, undefined, 100, 267, 282, 492];
                let columnValues = pivotGrid.dataView.map(x => (x as IPivotGridRecord).aggregationValues.get('Bulgaria-UnitsSold'));
                expect(columnValues).toEqual(expectedOrder);
                expect(rowDimValues('ProductCategory')).toEqual(['Bikes', 'Accessories', 'Components', 'Clothing', 'Clothing', 'Clothing', 'Clothing']);
                expect(rowDimValues('SellerName').slice(3)).toEqual(['Larry', 'Elisa', 'Stanley', 'Walter']);
                expect(headerCell.attributes['aria-sort']).toBe('ascending');

                // sort desc
                GridFunctions.clickHeaderSortIcon(headerCell);
                fixture.detectChanges();
                expect(pivotGrid.sortingExpressions.length).toBe(1);
                expectedOrder = [492, 282, 267, 100, undefined, undefined, undefined];
                columnValues = pivotGrid.dataView.map(x => (x as IPivotGridRecord).aggregationValues.get('Bulgaria-UnitsSold'));
                expect(columnValues).toEqual(expectedOrder);
                expect(rowDimValues('ProductCategory').slice(0, 4)).toEqual(['Clothing', 'Clothing', 'Clothing', 'Clothing']);
                expect(rowDimValues('SellerName').slice(0, 4)).toEqual(['Walter', 'Stanley', 'Elisa', 'Larry']);
                expect(rowDimValues('ProductCategory').slice(4).sort()).toEqual(['Accessories', 'Bikes', 'Components']);
                expect(headerCell.attributes['aria-sort']).toBe('descending');
            });

            it('should sort date values', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.height = '700px';
                pivotGrid.width = '1000px';
                pivotGrid.pivotConfiguration.columns = [
                    {
                        memberName: 'Date',
                        enabled: true,
                        dataType: 'date'
                    }
                ];
                pivotGrid.pivotConfiguration.rows = [
                    {
                        memberName: 'AllSeller',
                        memberFunction: () => 'All Sellers',
                        enabled: true,
                        childLevel: {
                            enabled: true,
                            memberName: 'SellerName'
                        }
                    }
                ];
                pivotGrid.notifyDimensionChange(true);
                fixture.detectChanges();

                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const colChip = headerRow.querySelector('igx-chip[id="Date"]');

                // sort asc
                colChip.click();
                fixture.detectChanges();

                let colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                let expected = ['01/05/2019', '01/06/2020', '02/19/2020', '05/12/2020', '01/01/2021', '04/07/2021', '12/08/2021'];
                expect(colHeaders).toEqual(expected);

                // sort desc
                colChip.click();
                fixture.detectChanges();

                colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                expected = ['12/08/2021', '04/07/2021', '01/01/2021', '05/12/2020', '02/19/2020', '01/06/2020', '01/05/2019'];
                expect(colHeaders).toEqual(expected);

                //remove sort
                colChip.click();
                fixture.detectChanges();

                colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
                expected = ['01/01/2021', '01/05/2019', '01/06/2020', '04/07/2021', '12/08/2021', '05/12/2020', '02/19/2020'];
                expect(colHeaders).toEqual(expected);

            });

            it('should allow changing default aggregation via value chip drop-down.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.width = '1500px';
                fixture.detectChanges();
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const valueChip = headerRow.querySelector('igx-chip[id="UnitsSold"]');
                let content = valueChip.querySelector('.igx-chip__content');
                expect(content.textContent.trim()).toBe('SUM(UnitsSold)');

                const aggregatesIcon = valueChip.querySelectorAll('igx-icon')[1];
                aggregatesIcon.click();
                fixture.detectChanges();
                const items = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`));
                expect(items.length).toBe(5);
                // select count
                items[0].triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                fixture.detectChanges();

                // check chip and row
                content = valueChip.querySelector('.igx-chip__content');
                expect(content.textContent.trim()).toBe('COUNT(UnitsSold)');
                expect(pivotGrid.gridAPI.get_cell_by_index(0, 'Bulgaria-UnitsSold').value).toBe(2);
                expect(pivotGrid.gridAPI.get_cell_by_index(0, 'USA-UnitsSold').value).toBe(3);
                expect(pivotGrid.gridAPI.get_cell_by_index(0, 'Uruguay-UnitsSold').value).toBe(2);
            });

            it('should allow showing custom aggregations via pivot configuration.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.values = [];
                pivotGrid.pivotConfiguration.values.push({
                    member: 'AmountOfSale',
                    displayName: 'Amount of Sale',
                    aggregate: {
                        key: 'SUM',
                        aggregator: IgxTotalSaleAggregate.totalSale,
                        label: 'Sum of Sale'
                    },
                    aggregateList: [{
                            key: 'SUM',
                            aggregator: IgxTotalSaleAggregate.totalSale,
                            label: 'Sum of Sale'
                        }, {
                            key: 'MIN',
                            aggregator: IgxTotalSaleAggregate.totalMin,
                            label: 'Minimum of Sale'
                        }, {
                            key: 'MAX',
                            aggregator: IgxTotalSaleAggregate.totalMax,
                            label: 'Maximum of Sale'
                        }],
                    enabled: true
                });
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const valueChip = headerRow.querySelector('igx-chip[id="Amount of Sale"]');
                let content = valueChip.querySelector('.igx-chip__content');
                expect(content.textContent.trim()).toBe('SUM(Amount of Sale)');

                const aggregatesIcon = valueChip.querySelectorAll('igx-icon')[1];
                aggregatesIcon.click();
                fixture.detectChanges();

                const items = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`));
                expect(items.length).toBe(3);
                // select min
                items[1].triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                fixture.detectChanges();
                // check chip and row values
                content = valueChip.querySelector('.igx-chip__content');
                expect(content.textContent.trim()).toBe('MIN(Amount of Sale)');
                expect(pivotGrid.gridAPI.get_cell_by_index(0, 'Bulgaria').value).toBe(3612.42);
                expect(pivotGrid.gridAPI.get_cell_by_index(0, 'USA').value).toBe(0);
                expect(pivotGrid.gridAPI.get_cell_by_index(0, 'Uruguay').value).toBe(242.08);
            });
            it('should show one aggregations drop-down at a time', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.width = '1500px';
                fixture.detectChanges();
                const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
                const valueChipUnitsSold = headerRow.querySelector('igx-chip[id="UnitsSold"]');

                const aggregatesIconUnitsSold = valueChipUnitsSold.querySelectorAll('igx-icon')[1];
                aggregatesIconUnitsSold.click();
                fixture.detectChanges();

                let dropDown = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_LIST}`));
                expect(dropDown.length).toBe(2);

                const valueChipUnitPrice = headerRow.querySelector('igx-chip[id="UnitPrice"]');

                const aggregatesIconUnitPrice = valueChipUnitPrice.querySelectorAll('igx-icon')[1];
                aggregatesIconUnitPrice.click();
                fixture.detectChanges();

                dropDown = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_LIST}`));
                expect(dropDown.length).toBe(2);
            });

            it('should allow reorder in row chip area.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.rows = [
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    },
                    {
                        memberName: 'SellerName',
                        enabled: true
                    }
                ];
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();

                const headerRow: IgxPivotHeaderRowComponent = fixture.debugElement.query(By.directive(IgxPivotHeaderRowComponent)).componentInstance;
                const chipAreas = fixture.debugElement.queryAll(By.directive(IgxChipsAreaComponent));
                const rowChipArea: IgxChipsAreaComponent = chipAreas[3].componentInstance;
                const rowChip1 = rowChipArea.chipsList.toArray()[0];
                const rowChip2 = rowChipArea.chipsList.toArray()[1];

                // start drag in row chip area.
                headerRow.onDimDragStart({} as any,rowChipArea);
                fixture.detectChanges();

                // move first chip over the second one
                headerRow.onDimDragOver({
                    dragChip: {
                        id: 'ProductCategory',
                        data: { pivotArea: 'row' }
                    },
                    owner: rowChip2,
                    originalEvent: {
                        offsetX: 100
                    }
                } as any, PivotDimensionType.Row);
                fixture.detectChanges();

                // check drop indicator has shown after the second chip
                expect((rowChip2.nativeElement.nextElementSibling as any).style.visibility).toBe('');

                // drop chip
                headerRow.onDimChipDrop({
                    dragChip: {
                        id: 'ProductCategory',
                        data: { pivotArea: 'row' }
                    },
                    owner: rowChip2
                } as any, rowChipArea, PivotDimensionType.Row);
                pivotGrid.cdr.detectChanges();
                //check chip order is updated.
                expect(rowChipArea.chipsList.toArray()[0].id).toBe(rowChip2.id);
                expect(rowChipArea.chipsList.toArray()[1].id).toBe(rowChip1.id);
                // check dimension order is updated.
                expect(pivotGrid.pivotConfiguration.rows.map(x => x.memberName)).toEqual(['SellerName', 'ProductCategory']);
            });

            it('should allow reorder in column chip area.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.columns.push({
                    memberName: 'SellerName',
                    enabled: true
                });
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();

                const headerRow: IgxPivotHeaderRowComponent = fixture.debugElement.query(By.directive(IgxPivotHeaderRowComponent)).componentInstance;
                const chipAreas = fixture.debugElement.queryAll(By.directive(IgxChipsAreaComponent));
                const colChipArea: IgxChipsAreaComponent = chipAreas[1].componentInstance;
                const colChip1 = colChipArea.chipsList.toArray()[0];
                const colChip2 = colChipArea.chipsList.toArray()[1];

                // start drag in col chip area.
                headerRow.onDimDragStart({} as any,colChipArea);
                fixture.detectChanges();

                // move first chip over the second one
                headerRow.onDimDragOver({
                    dragChip: {
                        id: 'Country',
                        data: { pivotArea: 'column' }
                    },
                    owner: colChip2,
                    originalEvent: {
                        offsetX: 100
                    }
                } as any, PivotDimensionType.Column);
                fixture.detectChanges();

                // check drop indicator has shown after the second chip
                expect((colChip2.nativeElement.nextElementSibling as any).style.visibility).toBe('');

                // drop chip
                headerRow.onDimChipDrop({
                    dragChip: {
                        id: 'Country',
                        data: { pivotArea: 'column' }
                    },
                    owner: colChip2
                } as any, colChipArea, PivotDimensionType.Column);
                pivotGrid.cdr.detectChanges();

                headerRow.onDimDragLeave({
                    owner: colChip2
                } as any);
                expect((colChip2.nativeElement.previousElementSibling as any).style.visibility).toBe('hidden');
                expect((colChip2.nativeElement.nextElementSibling as any).style.visibility).toBe('hidden');

                //check chip order is updated.
                expect(colChipArea.chipsList.toArray()[0].id).toBe(colChip2.id);
                expect(colChipArea.chipsList.toArray()[1].id).toBe(colChip1.id);
                // check dimension order is updated.
                expect(pivotGrid.pivotConfiguration.columns.map(x => x.memberName)).toEqual(['SellerName', 'Country']);
                // check columns reflect new order of dims
                const cols = pivotGrid.columns;
                expect(cols.filter(x => x.level === 0).map(x => x.field)).toEqual(['Stanley', 'Elisa', 'Lydia', 'David', 'John', 'Larry', 'Walter']);
            });
            it('should allow reorder in the value chip area', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                fixture.detectChanges();
                const headerRow: IgxPivotHeaderRowComponent = fixture.debugElement.query(By.directive(IgxPivotHeaderRowComponent)).componentInstance;
                let chipAreas = fixture.debugElement.queryAll(By.directive(IgxChipsAreaComponent));
                let valuesChipArea: IgxChipsAreaComponent = chipAreas[2].componentInstance;
                let valChip1 = valuesChipArea.chipsList.toArray()[0];
                let valChip2 = valuesChipArea.chipsList.toArray()[1];

                // move first chip over the second one
                headerRow.onDimDragOver({
                    dragChip: {
                        id: 'UnitsSold',
                        data: { pivotArea: 'value' }
                    },
                    owner: valChip2,
                    originalEvent: {
                        offsetX: 110
                    }
                } as any);
                fixture.detectChanges();

                // check drop indicator has shown after the second chip
                expect((valChip2.nativeElement.nextElementSibling as any).style.visibility).toBe('');

                // drop chip
                headerRow.onValueChipDrop({
                    dragChip: valChip1,
                    owner: valChip2
                } as any, valuesChipArea);
                pivotGrid.cdr.detectChanges();
                fixture.detectChanges();

                //check chip order is updated.
                expect(valuesChipArea.chipsList.toArray()[0].id).toBe(valChip2.id);
                expect(valuesChipArea.chipsList.toArray()[1].id).toBe(valChip1.id);
                // check dimension order is updated.
                expect(pivotGrid.pivotConfiguration.values.map(x => x.member)).toEqual(['UnitPrice', 'UnitsSold']);

                // should be able to move on the opposite side
                chipAreas = fixture.debugElement.queryAll(By.directive(IgxChipsAreaComponent));
                valuesChipArea = chipAreas[2].componentInstance;
                valChip1 = valuesChipArea.chipsList.toArray()[0];
                valChip2 = valuesChipArea.chipsList.toArray()[1];
                headerRow.onDimDragOver({
                    dragChip: {
                        id: 'UnitsSold',
                        data: { pivotArea: 'value' }
                    },
                    owner: valChip1,
                    originalEvent: {
                        offsetX: -110
                    }
                } as any);
                fixture.detectChanges();

                headerRow.onValueChipDrop({
                    dragChip: valChip2,
                    owner: valChip1
                } as any, valuesChipArea);
                pivotGrid.cdr.detectChanges();
                fixture.detectChanges();
                //check chip order is updated.
                expect(valuesChipArea.chipsList.toArray()[0].id).toBe(valChip2.id);
                expect(valuesChipArea.chipsList.toArray()[1].id).toBe(valChip1.id);
                // check dimension order is updated.
                expect(pivotGrid.pivotConfiguration.values.map(x => x.member)).toEqual(['UnitsSold', 'UnitPrice']);

                //should not be able to drag value to row
                headerRow.onDimDragOver({
                    dragChip: {
                        id: 'UnitsSold',
                        data: { pivotArea: 'value' }
                    },
                    owner: valChip2,
                    originalEvent: {
                        offsetX: 110
                    }
                } as any, PivotDimensionType.Row);
                fixture.detectChanges();

                expect(pivotGrid.pivotConfiguration.values.map(x => x.member)).toEqual(['UnitsSold', 'UnitPrice']);
                expect(pivotGrid.pivotConfiguration.rows.length).toBe(1);
            });
            it('should allow moving dimension between rows, columns and filters.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.rows = [
                    {
                        memberName: 'All',
                        memberFunction: () => 'All',
                        enabled: true,
                        width: "300px",
                        childLevel: {
                            memberName: 'ProductCategory',
                            memberFunction: (data) => data.ProductCategory,
                            enabled: true
                        }
                    }
                ];
                pivotGrid.pivotConfiguration.filters = [{
                        memberName: 'SellerName',
                        enabled: true
                    }];
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();
                const headerRow: IgxPivotHeaderRowComponent = fixture.debugElement.query(By.directive(IgxPivotHeaderRowComponent)).componentInstance;
                const chipAreas = fixture.debugElement.queryAll(By.directive(IgxChipsAreaComponent));
                const colChipArea: IgxChipsAreaComponent = chipAreas[1].componentInstance;
                const rowChipArea: IgxChipsAreaComponent = chipAreas[3].componentInstance;
                const filterChipArea: IgxChipsAreaComponent = chipAreas[0].componentInstance;
                const filterChip = filterChipArea.chipsList.first;
                // start drag in filter chip area.
                headerRow.onDimDragStart({} as any,filterChipArea);
                fixture.detectChanges();

                // check drop here chips are displayed in other areas
                expect(headerRow.notificationChips.toArray()[1].nativeElement.hidden).toBe(false);
                expect(headerRow.notificationChips.toArray()[2].nativeElement.hidden).toBe(false);

                const dropHereRowChip = headerRow.notificationChips.toArray()[2];
                // move Seller onto the drop here chip

                // drop chip
                headerRow.onDimChipDrop({
                    dragChip: filterChip,
                    owner: dropHereRowChip
                } as any, rowChipArea, PivotDimensionType.Row);
                fixture.detectChanges();
                pivotGrid.cdr.detectChanges();

                // check dimensions
                expect(pivotGrid.pivotConfiguration.filters.filter(x => x.enabled).length).toBe(0);
                expect(pivotGrid.pivotConfiguration.rows.filter(x => x.enabled).length).toBe(2);

                const rowSellerChip = rowChipArea.chipsList.toArray()[1];
                const colChip = colChipArea.chipsList.first;
                // start drag in row chip area.
                headerRow.onDimDragStart({} as any,rowChipArea);
                fixture.detectChanges();

                // drag Seller from row dimension as first chip in columns
                headerRow.onDimDragOver({
                    dragChip: rowSellerChip,
                    owner: colChip,
                    originalEvent: {
                        offsetX: 0
                    }
                } as any, PivotDimensionType.Column);
                fixture.detectChanges();
                //check drop indicator between chips
                expect((colChip.nativeElement.previousElementSibling as any).style.visibility).toBe('');
                expect((colChip.nativeElement.nextElementSibling as any).style.visibility).toBe('hidden');

                // drop chip
                headerRow.onDimChipDrop({
                    dragChip: rowSellerChip,
                    owner: colChip
                } as any, colChipArea, PivotDimensionType.Column);
                pivotGrid.cdr.detectChanges();
                fixture.detectChanges();

                // check dimensions
                expect(pivotGrid.pivotConfiguration.filters.filter(x => x.enabled).length).toBe(0);
                expect(pivotGrid.pivotConfiguration.rows.filter(x => x.enabled).length).toBe(1);
                expect(pivotGrid.pivotConfiguration.columns.filter(x => x.enabled).length).toBe(2);

                // drag Seller over filter area
                const colSellerChip = colChipArea.chipsList.toArray()[0];
                // start drag in col chip area.
                headerRow.onDimDragStart({} as any,colChipArea);
                // drop chip
                headerRow.onDimChipDrop({
                    dragChip: colSellerChip,
                    owner: {}
                } as any, filterChipArea, PivotDimensionType.Filter);
                pivotGrid.cdr.detectChanges();
                pivotGrid.pipeTrigger++;
                fixture.detectChanges();

                expect(pivotGrid.pivotConfiguration.filters.filter(x => x.enabled).length).toBe(1);
                expect(pivotGrid.pivotConfiguration.rows.filter(x => x.enabled).length).toBe(1);
                expect(pivotGrid.pivotConfiguration.columns.filter(x => x.enabled).length).toBe(1);
            });

            it('should hide drop indicators when moving out of the drop area.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.rows = [
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    },
                    {
                        memberName: 'SellerName',
                        enabled: true
                    }
                ];
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();

                const headerRow: IgxPivotHeaderRowComponent = fixture.debugElement.query(By.directive(IgxPivotHeaderRowComponent)).componentInstance;
                const chipAreas = fixture.debugElement.queryAll(By.directive(IgxChipsAreaComponent));
                const rowChipArea: IgxChipsAreaComponent = chipAreas[3].componentInstance;
                const rowChip1 = rowChipArea.chipsList.toArray()[0];
                const rowChip2 = rowChipArea.chipsList.toArray()[1];

                // start drag in row chip area.
                headerRow.onDimDragStart({} as any,rowChipArea);
                fixture.detectChanges();

                // drag second chip before prev chip
                headerRow.onDimDragOver({
                    dragChip: rowChip2,
                    owner: rowChip1,
                    originalEvent: {
                        offsetX: 0
                    }
                } as any, PivotDimensionType.Row);
                fixture.detectChanges();

                // should show the prev drop indicator for the 1st chip
                expect((rowChip1.nativeElement.previousElementSibling as any).style.visibility).toBe('');
                expect((rowChip1.nativeElement.nextElementSibling as any).style.visibility).toBe('hidden');

                // simulate drag area leave
                headerRow.onAreaDragLeave(rowChipArea);

                expect((rowChip1.nativeElement.previousElementSibling as any).style.visibility).toBe('hidden');
                expect((rowChip1.nativeElement.nextElementSibling as any).style.visibility).toBe('hidden');
            });

            it('should auto-size row dimension via the API.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const rowDimension = pivotGrid.pivotConfiguration.rows[0];
                expect(rowDimension.width).toBeUndefined();
                expect(pivotGrid.rowDimensionWidthToPixels(rowDimension)).toBe(200);
                pivotGrid.autoSizeRowDimension(rowDimension);
                fixture.detectChanges();
                expect(rowDimension.width).toBe('162px');
                expect(pivotGrid.rowDimensionWidthToPixels(rowDimension)).toBe(162);
            });

            it('should auto-size row dimension when width is set to auto.', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                let rowDimension = pivotGrid.pivotConfiguration.rows[0];
                expect(rowDimension.width).toBeUndefined();
                expect(pivotGrid.rowDimensionWidthToPixels(rowDimension)).toBe(200);
                fixture.componentInstance.pivotConfigHierarchy = {
                    columns: [{
                            memberName: 'Country',
                            enabled: true
                        },
                    ],
                    rows: [{
                            memberName: 'All',
                            memberFunction: () => 'All',
                            enabled: true,
                            width: "auto",
                            childLevel: {
                                memberName: 'ProductCategory',
                                memberFunction: (data) => data.ProductCategory,
                                enabled: true
                            }
                        }],
                    values: [
                        {
                            member: 'UnitPrice',
                            aggregate: {
                                aggregator: IgxPivotNumericAggregate.sum,
                                key: 'SUM',
                                label: 'Sum',
                            },
                            enabled: true,
                            dataType: 'currency'
                        }
                    ],
                    filters: []
                };

                fixture.detectChanges();
                // auto widths are measured in an animation frame after the grid sizes are recalculated
                await waitForAnimationFrame();
                rowDimension = pivotGrid.pivotConfiguration.rows[0];
                expect(rowDimension.autoWidth).toBe(162);
                expect(rowDimension.width).toBe('auto');
                expect(pivotGrid.rowDimensionWidthToPixels(rowDimension)).toBe(162);
            });

            it('should auto-size value columns to their content via the API.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const valueColumn = pivotGrid.columns.find(column => !column.columnGroup);
                const initialWidth = parseFloat(valueColumn.width);

                valueColumn.autosize(true);
                fixture.detectChanges();
                const autosizedWidth = valueColumn.width;
                expect(parseFloat(autosizedWidth)).toBeLessThan(initialWidth);
                const title: HTMLElement = valueColumn.headerCell.nativeElement.querySelector('.igx-grid-th__title');
                expect(title.scrollWidth - title.clientWidth).toBeLessThanOrEqual(1);

                valueColumn.autosize(true);
                fixture.detectChanges();
                expect(valueColumn.width).toBe(autosizedWidth);

                valueColumn.autosize();
                fixture.detectChanges();
                expect(parseFloat(valueColumn.width)).toBeLessThan(initialWidth);
                expect(parseFloat(valueColumn.width)).toBeGreaterThanOrEqual(parseFloat(autosizedWidth));

                valueColumn.width = '40px';
                fixture.detectChanges();
                valueColumn.autosize(true);
                fixture.detectChanges();
                expect(valueColumn.width).toBe(autosizedWidth);
            });

            it('should auto-generate pivot config when autoGenerateConfig is set to true.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration = undefined;
                pivotGrid.data = [];
                fixture.detectChanges();

                expect(pivotGrid.pivotConfiguration).toEqual({ rows: null, columns: null, values: null, filters: null });
                pivotGrid.autoGenerateConfig = true;
                fixture.detectChanges();
                expect(pivotGrid.pivotConfiguration).toEqual({ rows: null, columns: null, values: null, filters: null });

                pivotGrid.data = [{
                        ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                        Country: 'Bulgaria', Date: new Date('01/01/2021'), UnitsSold: 282
                    }];
                fixture.detectChanges();

                expect(pivotGrid.allDimensions.length).toEqual(4);
                // only date is row dimension and is enabled by default
                expect(pivotGrid.pivotConfiguration.rows.map(x => x.memberName)).toEqual(['AllPeriods']);
                expect(pivotGrid.pivotConfiguration.rows.map(x => x.enabled)).toEqual([true]);
                // all other are disabled column dimensions.
                expect(pivotGrid.pivotConfiguration.columns.map(x => x.memberName)).toEqual(['ProductCategory', 'SellerName', 'Country']);
                expect(pivotGrid.pivotConfiguration.columns.map(x => x.enabled)).toEqual([false, false, false]);
                // values are all enabled.
                expect(pivotGrid.values.length).toEqual(2);
                expect(pivotGrid.values.map(x => x.member)).toEqual(['UnitPrice', 'UnitsSold']);
                expect(pivotGrid.values.map(x => x.enabled)).toEqual([true, true]);
            });

            it('should allow creating  IgxPivotDateDimension with no base dimension and setting it later.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const dateDimension = new IgxPivotDateDimension();
                dateDimension.baseDimension = {
                    memberName: 'Date',
                    enabled: true,
                };
                dateDimension.options = {
                    fullDate: true,
                    months: false,
                    total: false,
                    years: true,
                    quarters: false
                };

                expect(dateDimension.enabled).toBe(true);

                pivotGrid.pivotConfiguration.rows = [dateDimension];
                pivotGrid.pipeTrigger++;
                fixture.detectChanges();

                expect(pivotGrid.rowList.length).toBe(10);
            });

            it('should have the correct IGridCellEventArgs when clicking on a cell', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                vi.spyOn(pivotGrid.cellClick, 'emit');
                fixture.detectChanges();

                const cell = pivotGrid.gridAPI.get_cell_by_index(0, 'Bulgaria-UnitsSold');

                const event = new Event('click');
                cell.nativeElement.dispatchEvent(event);
                fixture.detectChanges();

                const expectedCell = new IgxGridCell(pivotGrid, 0, cell.column);

                const cellClickArgs: IGridCellEventArgs = { cell: expectedCell, event };
                expect(pivotGrid.cellClick.emit).toHaveBeenCalledTimes(1);
                expect(pivotGrid.cellClick.emit).toHaveBeenCalledWith(cellClickArgs);
            });

            it('should create pivot rows through the createRow API.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const row = pivotGrid.createRow(0) as IgxPivotGridRow;

                expect(row instanceof IgxPivotGridRow).toBe(true);
                expect(row.grid).toBe(pivotGrid);
                expect(row.index).toBe(0);
                expect(row.viewIndex).toBe(0);
                expect(row.data).toBe(pivotGrid.dataView[0]);
                expect(row.key).toBe('All');
                expect(row.selected).toBe(false);

                row.selected = true;
                expect(row.selected).toBe(true);
                expect(pivotGrid.selectionService.isRowSelected('All')).toBe(true);

                row.selected = false;
                expect(row.selected).toBe(false);
                expect(pivotGrid.selectionService.isRowSelected('All')).toBe(false);

                // explicitly passed data and add row records resolve to the record they reference
                const record = pivotGrid.dataView[1];
                expect((pivotGrid.createRow(5, record) as IgxPivotGridRow).data).toBe(record);
                expect((pivotGrid.createRow(5, { addRow: true, recordRef: record }) as IgxPivotGridRow).data).toBe(record);

                // no record exists at the index
                expect(pivotGrid.createRow(pivotGrid.dataView.length + 10)).toBeUndefined();
            });

            it('should ignore grid features which are not supported by the pivot grid.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pagingMode = 'remote';
                pivotGrid.hideRowSelectors = true;
                pivotGrid.shouldGenerate = true;
                pivotGrid.rowDraggable = true;
                pivotGrid.allowAdvancedFiltering = true;
                pivotGrid.filterMode = FilterMode.excelStyleFilter;
                pivotGrid.allowFiltering = true;
                pivotGrid.page = 2;
                pivotGrid.perPage = 5;
                pivotGrid.summaryRowHeight = 50;
                pivotGrid.dragIndicatorIconTemplate = fixture.componentInstance.emptyTemplate;
                pivotGrid.rowEditable = true;
                pivotGrid.pinning = { columns: ColumnPinningPosition.End };
                pivotGrid.summaryPosition = GridSummaryPosition.top;
                pivotGrid.summaryCalculationMode = GridSummaryCalculationMode.childLevelsOnly;
                pivotGrid.showSummaryOnCollapse = true;
                pivotGrid.batchEditing = true;
                pivotGrid.totalRecords = 100;
                fixture.detectChanges();

                expect(pivotGrid.pagingMode).toBe('local');
                expect(pivotGrid.hideRowSelectors).toBe(false);
                expect(pivotGrid.shouldGenerate).toBe(false);
                expect(pivotGrid.rowDraggable).toBe(false);
                expect(pivotGrid.allowAdvancedFiltering).toBe(false);
                expect(pivotGrid.filterMode).toBe(FilterMode.quickFilter);
                expect(pivotGrid.allowFiltering).toBe(false);
                expect(pivotGrid.page).toBe(0);
                expect(pivotGrid.perPage).toBe(0);
                expect(pivotGrid.summaryRowHeight).toBe(0);
                expect(pivotGrid.dragIndicatorIconTemplate).toBeUndefined();
                expect(pivotGrid.rowEditable).toBeUndefined();
                expect(pivotGrid.pinning).toEqual({});
                expect(pivotGrid.summaryPosition).toBeUndefined();
                expect(pivotGrid.summaryCalculationMode).toBeUndefined();
                expect(pivotGrid.showSummaryOnCollapse).toBeUndefined();
                expect(pivotGrid.batchEditing).toBe(false);
                expect(pivotGrid.totalRecords).toBeUndefined();
                expect(pivotGrid.hasEditableColumns).toBeUndefined();
                expect(pivotGrid.hiddenColumnsCount).toBe(0);
                expect(pivotGrid.pinnedColumnsCount).toBe(0);
                expect(pivotGrid.pinnedRows).toBeUndefined();
                // the pivot rows are still rendered as usual
                expect(pivotGrid.rowList.length).toBe(5);
            });

            it('should not pin, hide, edit or search through the inherited grid APIs.', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const columnFields = pivotGrid.columns.map(x => x.field);
                const column = pivotGrid.columns.find(x => !x.columnGroup);

                expect(pivotGrid.pinColumn(column.field)).toBeUndefined();
                expect(pivotGrid.unpinColumn(column.field)).toBeUndefined();
                expect(pivotGrid.pinRow('All')).toBeUndefined();
                expect(pivotGrid.unpinRow('All')).toBeUndefined();
                expect(pivotGrid.isRecordPinnedByIndex(0)).toBe(false);
                expect(pivotGrid.endEdit(true)).toBeUndefined();
                expect((await pivotGrid.findNextAsync('Clothing')).matchCount).toBe(0);
                expect((await pivotGrid.findPrevAsync('Clothing')).matchCount).toBe(0);
                expect((await pivotGrid.refreshSearchAsync()).matchCount).toBe(0);
                pivotGrid.toggleColumnVisibility({ column, newValue: true });
                fixture.detectChanges();

                expect(column.pinned).toBe(false);
                expect(column.hidden).toBe(false);
                expect(pivotGrid.pinnedColumns).toEqual([]);
                expect(pivotGrid.columns.map(x => x.field)).toEqual(columnFields);
                expect(pivotGrid.unpinnedDataView).toEqual(pivotGrid.dataView);
            });

            it('should return the next and previous cell positions.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                expect(pivotGrid.getNextCell(0, 0)).toEqual({ rowIndex: 0, visibleColumnIndex: 1 });
                expect(pivotGrid.getNextCell(0, 0, col => col.field === 'USA-UnitPrice'))
                    .toEqual({ rowIndex: 0, visibleColumnIndex: pivotGrid.getColumnByName('USA-UnitPrice').visibleIndex });
                expect(pivotGrid.getPreviousCell(0, 1)).toEqual({ rowIndex: 0, visibleColumnIndex: 0 });
                expect(pivotGrid.getPreviousCell(1, 0)).toEqual({ rowIndex: 0, visibleColumnIndex: pivotGrid.visibleColumns.filter(x => !x.columnGroup).length - 1 });
            });

            it('should apply a custom pivot value clone strategy and ignore empty ones.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const defaultStrategy = pivotGrid.pivotValueCloneStrategy;
                const customStrategy: IDataCloneStrategy = {
                    clone: vi.fn().mockImplementation((data) => defaultStrategy.clone(data))
                };

                pivotGrid.pivotValueCloneStrategy = null;
                expect(pivotGrid.pivotValueCloneStrategy).toBe(defaultStrategy);

                pivotGrid.pivotValueCloneStrategy = customStrategy;
                pivotGrid.pipeTrigger++;
                fixture.detectChanges();

                expect(pivotGrid.pivotValueCloneStrategy).toBe(customStrategy);
                expect(customStrategy.clone).toHaveBeenCalled();
                expect(pivotGrid.rowList.first.cells.first.value).toBe(774);
            });

            it('should allow setting a custom id.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.id = 'custom-pivot-grid';
                fixture.detectChanges();

                expect(pivotGrid.id).toBe('custom-pivot-grid');
                expect(pivotGrid.nativeElement.getAttribute('id')).toBe('custom-pivot-grid');
            });

            it('should initialize missing dimension collections when requested by type.', async () => {
                const configFixture = TestBed.createComponent(IgxPivotGridComponent);
                const grid = configFixture.componentInstance;
                // For test fixture destroy
                grid.id = 'root1';
                grid.data = fixture.componentInstance.data;
                grid.pivotConfiguration = {
                    rows: null,
                    columns: null,
                    values: fixture.componentInstance.pivotConfigHierarchy.values
                };
                configFixture.detectChanges();
                await configFixture.whenStable();

                expect(grid.getDimensionsByType(PivotDimensionType.Row)).toEqual([]);
                expect(grid.getDimensionsByType(PivotDimensionType.Column)).toEqual([]);
                expect(grid.getDimensionsByType(PivotDimensionType.Filter)).toEqual([]);
                expect(grid.pivotConfiguration.rows).toEqual([]);
                expect(grid.pivotConfiguration.columns).toEqual([]);
                expect(grid.pivotConfiguration.filters).toEqual([]);
                expect(grid.getDimensionsByType(null)).toBeNull();
            });

            it('should allow replacing the configuration with one which has no row dimensions.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const config = fixture.componentInstance.pivotConfigHierarchy;
                expect(pivotGrid.rowList.length).toBe(5);

                expect(() => {
                    pivotGrid.pivotConfiguration = {
                        rows: null,
                        columns: config.columns,
                        values: config.values,
                        filters: config.filters
                    };
                    fixture.detectChanges();
                }).not.toThrow();

                expect(pivotGrid.rowDimensions).toEqual([]);
                expect(pivotGrid.visibleRowDimensions).toEqual([]);
                expect(pivotGrid.dimensionDataColumns.map(x => x.field)).toEqual(['Country']);
                // only the placeholder for the empty row dimensions is rendered
                const rowDimensionContents = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionContentComponent));
                expect(rowDimensionContents.map(x => x.componentInstance.dimension)).toEqual([pivotGrid.emptyRowDimension]);
                expect(pivotGrid.rowList.length).toBe(1);
                expect(pivotGrid.rowList.first.data.aggregationValues.get('Bulgaria-UnitsSold')).toBe(774);

                // row dimensions can be added back afterwards
                pivotGrid.insertDimensionAt({ memberName: 'ProductCategory', enabled: true }, PivotDimensionType.Row);
                fixture.detectChanges();
                expect(pivotGrid.rowList.length).toBe(4);
            });

            it('should recalculate sizes when superCompactMode changes after init.', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                // let the initial resize observer notifications of the grid get delivered first
                await waitForAnimationFrame();
                await waitForAnimationFrame();
                const resizeSpy = vi.spyOn(pivotGrid.resizeNotify, 'next');

                pivotGrid.ngOnChanges({ superCompactMode: new SimpleChange(false, false, true) });
                // resize observers deliver after the frame callbacks, so give them a full frame
                await frames(2);
                expect(resizeSpy).not.toHaveBeenCalled();

                pivotGrid.superCompactMode = true;
                pivotGrid.ngOnChanges({ superCompactMode: new SimpleChange(false, true, false) });
                await frames(2);
                fixture.detectChanges();

                expect(resizeSpy).toHaveBeenCalled();
                expect(pivotGrid.gridSize).toBe(ɵSize.Small);
            });

            it('should collapse and expand a column group with a single value.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.columns = [{
                    memberName: 'AllCountries',
                    memberFunction: () => 'All Countries',
                    enabled: true,
                    childLevel: {
                        memberName: 'Country',
                        enabled: true
                    }
                }];
                pivotGrid.pivotConfiguration.values = [pivotGrid.pivotConfiguration.values[0]];
                pivotGrid.notifyDimensionChange(true);
                fixture.detectChanges();

                const groupColumn = pivotGrid.columns.find(x => x.field === 'All Countries' && x.columnGroup);
                const summaryColumn = pivotGrid.columns.find(x => x.field === 'All Countries' && !x.columnGroup);
                const getVisibleLeafFields = () => pivotGrid.visibleColumns.filter(x => !x.columnGroup).map(x => x.field);
                const expandedLeafFields = getVisibleLeafFields();
                expect(groupColumn.children.toArray().map(x => x.field)).toEqual(
                    ['All Countries-Bulgaria', 'All Countries-USA', 'All Countries-Uruguay']);
                expect(expandedLeafFields).toEqual(expect.arrayContaining(
                    ['All Countries-Bulgaria', 'All Countries-USA', 'All Countries-Uruguay']));
                expect(pivotGrid.getColumnGroupExpandState(groupColumn)).toBe(false);

                // collapse - only the summary column is visible
                pivotGrid.toggleColumn(groupColumn);
                fixture.detectChanges();
                expect(pivotGrid.getColumnGroupExpandState(groupColumn)).toBe(true);
                expect(getVisibleLeafFields()).toEqual(['All Countries']);
                expect(summaryColumn.headerTemplate).toBe(pivotGrid.headerTemplate);

                // expand back
                pivotGrid.toggleColumn(groupColumn);
                fixture.detectChanges();
                expect(pivotGrid.getColumnGroupExpandState(groupColumn)).toBe(false);
                expect(getVisibleLeafFields()).toEqual(expandedLeafFields);
                expect(summaryColumn.headerTemplate).toBeUndefined();
            });

            it('should set column widths from the column dimension width.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.columns = [{
                    memberName: 'Country',
                    enabled: true,
                    width: '200px'
                }];
                pivotGrid.notifyDimensionChange(true);
                fixture.detectChanges();

                // the dimension width is applied to the column and split between the measures
                const bulgariaColumn = pivotGrid.getColumnByName('Bulgaria');
                expect(bulgariaColumn.width).toBe('200px');
                expect(pivotGrid.getColumnByName('Bulgaria-UnitsSold').width).toBe('100px');
                expect(pivotGrid.getColumnByName('Bulgaria-UnitPrice').width).toBe('100px');

                pivotGrid.pivotConfiguration.columns[0].width = '20%';
                pivotGrid.notifyDimensionChange(true);
                fixture.detectChanges();
                expect(pivotGrid.getColumnByName('Bulgaria-UnitsSold').width).toBe('10%');

                // auto width resolves to fit-content until the column is auto-sized
                pivotGrid.pivotConfiguration.columns[0].width = 'auto';
                pivotGrid.notifyDimensionChange(true);
                fixture.detectChanges();
                expect(pivotGrid.getColumnByName('Bulgaria-UnitsSold').width).toBe('fit-content');
            });

            it('should use number data type for count aggregations of currency and percent values.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const [unitsSold, unitPrice] = pivotGrid.pivotConfiguration.values;
                pivotGrid.pivotConfiguration.columns = [];
                unitsSold.aggregate = { aggregatorName: 'COUNT', key: 'count', label: 'Count' };
                unitsSold.dataType = 'percent';
                unitPrice.aggregate = { aggregatorName: 'COUNT', key: 'COUNT', label: 'Count' };
                unitPrice.dataType = 'currency';
                pivotGrid.notifyDimensionChange(true);
                fixture.detectChanges();

                expect(pivotGrid.columns.map(x => x.field)).toEqual(['UnitsSold', 'UnitPrice']);
                expect(pivotGrid.columns.map(x => x.dataType)).toEqual([GridColumnDataType.Number, GridColumnDataType.Number]);
            });

            it('should auto-generate the pivot config on init when autoGenerateConfig is set.', async () => {
                const autoFixture = TestBed.createComponent(IgxPivotGridComponent);
                const grid = autoFixture.componentInstance;
                // For test fixture destroy
                grid.id = 'root1';
                grid.autoGenerateConfig = true;
                grid.data = [{
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley',
                    Country: 'Bulgaria', Date: new Date('01/01/2021'), UnitsSold: 282
                }];
                autoFixture.detectChanges();
                await autoFixture.whenStable();
                autoFixture.detectChanges();

                expect(grid.pivotConfiguration.rows.map(x => x.memberName)).toEqual(['AllPeriods']);
                expect(grid.pivotConfiguration.columns.map(x => x.memberName)).toEqual(['ProductCategory', 'SellerName', 'Country']);
                expect(grid.values.map(x => x.member)).toEqual(['UnitPrice', 'UnitsSold']);
            });

            it('should pass the resource strings and locale to nested date dimensions.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const dateDimension = new IgxPivotDateDimension({ memberName: 'Date', enabled: true }, { months: false, quarters: false });
                expect(dateDimension.locale).toBeUndefined();
                pivotGrid.resourceStrings = { igx_grid_pivot_date_dimension_total: 'Custom total' };
                pivotGrid.pivotConfiguration = {
                    rows: [{
                        memberName: 'AllProducts',
                        memberFunction: () => 'All Products',
                        enabled: true,
                        childLevel: {
                            memberName: 'ProductCategory',
                            enabled: true,
                            childLevel: dateDimension
                        }
                    }],
                    columns: [],
                    values: fixture.componentInstance.pivotConfigHierarchy.values
                };
                fixture.detectChanges();

                expect(dateDimension.locale).toBe(pivotGrid.locale);
                expect(dateDimension.resourceStrings.igx_grid_pivot_date_dimension_total).toBe('Custom total');
            });

            it('should regenerate the date dimension columns when the resource strings change globally.', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                // The grid subscribes to resource changes only after its initial columns are generated.
                await fixture.whenStable();
                pivotGrid.pivotConfiguration = {
                    columns: [new IgxPivotDateDimension({ memberName: 'Date', enabled: true }, { years: false, months: false, fullDate: false })],
                    rows: [{ memberName: 'SellerName', enabled: true }],
                    values: [fixture.componentInstance.pivotConfigHierarchy.values[0]]
                };
                fixture.detectChanges();
                expect(pivotGrid.columns.map(x => x.header)).toEqual(['All Periods']);

                try {
                    changei18n({ igx_grid_pivot_date_dimension_total: 'Alle Perioden' });
                    // The columns are regenerated asynchronously after the resource change.
                    await vi.waitFor(() => expect(pivotGrid.columns.map(x => x.header)).toEqual(['Alle Perioden']));
                    fixture.detectChanges();

                    expect(GridFunctions.getColumnHeaderTitleByIndex(fixture, 0).innerText).toBe('Alle Perioden');
                } finally {
                    changei18n(GridResourceStringsEN);
                }
            });

            it('should sort row dimensions with date values.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotConfiguration.rows = [{
                    memberName: 'Date',
                    enabled: true,
                    dataType: 'date'
                }];
                pivotGrid.pipeTrigger++;
                fixture.detectChanges();

                const getRowDates = () => pivotGrid.dataView.map(x => x.dimensionValues.get('Date'));
                pivotGrid.sortDimension(pivotGrid.pivotConfiguration.rows[0], SortingDirection.Asc);
                fixture.detectChanges();
                expect(getRowDates()).toEqual(['01/05/2019', '01/06/2020', '02/19/2020', '05/12/2020', '01/01/2021', '04/07/2021', '12/08/2021']);

                pivotGrid.sortDimension(pivotGrid.pivotConfiguration.rows[0], SortingDirection.Desc);
                fixture.detectChanges();
                expect(getRowDates()).toEqual(['12/08/2021', '04/07/2021', '01/01/2021', '05/12/2020', '02/19/2020', '01/06/2020', '01/05/2019']);
            });

            it('should replace a previous filter of the same dimension.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const columnDimension = pivotGrid.pivotConfiguration.columns[0];

                pivotGrid.filterDimension(columnDimension, new Set(['Bulgaria']), IgxStringFilteringOperand.instance().condition('in'));
                fixture.detectChanges();
                expect(pivotGrid.columns.filter(x => x.level === 0).map(x => x.field)).toEqual(['Bulgaria']);

                pivotGrid.filterDimension(columnDimension, new Set(['USA']), IgxStringFilteringOperand.instance().condition('in'));
                fixture.detectChanges();
                expect(columnDimension.filter.filteringOperands.length).toBe(1);
                expect(pivotGrid.columns.filter(x => x.level === 0).map(x => x.field)).toEqual(['USA']);
            });

            it('should not filter or clear filters of fields which are not enabled dimensions.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const disabledFilter: IPivotDimension = { memberName: 'SellerName', enabled: false };
                pivotGrid.pivotConfiguration.filters = [disabledFilter];
                pivotGrid.pipeTrigger++;
                fixture.detectChanges();

                pivotGrid.filterDimension(disabledFilter, new Set(['Stanley']), IgxStringFilteringOperand.instance().condition('in'));
                fixture.detectChanges();
                expect(disabledFilter.filter).toBeUndefined();
                expect(pivotGrid.rowList.length).toBe(5);
                expect(pivotGrid.rowList.first.data.aggregationValues.get('USA-UnitsSold')).toBe(829);
            });

            it('should keep the dimension filters when clearing the filter of a field which is not a dimension.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const columnDimension = pivotGrid.pivotConfiguration.columns[0];
                pivotGrid.filterDimension(columnDimension, new Set(['Bulgaria']), IgxStringFilteringOperand.instance().condition('in'));
                fixture.detectChanges();
                vi.spyOn(pivotGrid, 'setupColumns');

                expect(() => pivotGrid.filteringService.clearFilter('NotADimension')).not.toThrow();
                fixture.detectChanges();
                expect(pivotGrid.setupColumns).not.toHaveBeenCalled();
                expect(columnDimension.filter.filteringOperands.length).toBe(1);
                expect(pivotGrid.columns.filter(x => x.level === 0).map(x => x.field)).toEqual(['Bulgaria']);
            });

            it('should clear the filter of a child level row dimension.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const childDimension = pivotGrid.pivotConfiguration.rows[0].childLevel;
                pivotGrid.filterDimension(childDimension, new Set(['Bikes']), IgxStringFilteringOperand.instance().condition('in'));
                fixture.detectChanges();
                expect(pivotGrid.rowList.length).toBe(2);
                vi.spyOn(pivotGrid, 'setupColumns');

                pivotGrid.filteringService.clearFilter('ProductCategory');
                fixture.detectChanges();

                expect(childDimension.filter).toBeUndefined();
                expect(pivotGrid.setupColumns).not.toHaveBeenCalled();
                expect(pivotGrid.rowList.length).toBe(5);
            });

            it('should not pin or unpin pivot rows.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const row = pivotGrid.rowList.first as unknown as IgxPivotRowComponent;

                expect(row.pin()).toBe(false);
                expect(row.unpin()).toBe(false);
                expect(row.pinned).toBe(false);
                expect(pivotGrid.pinnedRows).toBeUndefined();
            });

            it('should show the sort index of the sorted row dimensions in the row dimension headers.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotUI = { showRowHeaders: true };
                pivotGrid.pivotConfiguration.rows = [
                    { memberName: 'ProductCategory', enabled: true },
                    { memberName: 'SellerName', enabled: true }
                ];
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();

                const getSortIndex = (field: string) => fixture.debugElement.query(By.directive(IgxPivotHeaderRowComponent))
                    .queryAll(By.directive(IgxPivotRowDimensionHeaderComponent))
                    .find(x => x.componentInstance.column.field === field)
                    .componentInstance.sortIconContainer.nativeElement.getAttribute('data-sortIndex');

                pivotGrid.sortDimension(pivotGrid.pivotConfiguration.rows[1], SortingDirection.Asc);
                fixture.detectChanges();
                expect(getSortIndex('ProductCategory')).toBe('');
                expect(getSortIndex('SellerName')).toBe('1');

                pivotGrid.sortDimension(pivotGrid.pivotConfiguration.rows[0], SortingDirection.Desc);
                fixture.detectChanges();
                expect(getSortIndex('ProductCategory')).toBe('1');
                expect(getSortIndex('SellerName')).toBe('2');
            });

            it('should auto-size a row dimension including its row dimension header.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.pivotUI = { showRowHeaders: true };
                const rowDimension = pivotGrid.pivotConfiguration.rows[0];
                rowDimension.displayName = 'A very long row dimension header text';
                pivotGrid.pipeTrigger++;
                pivotGrid.setupColumns();
                fixture.detectChanges();

                pivotGrid.autoSizeRowDimension(rowDimension);
                fixture.detectChanges();

                // the header is wider than the content cells, which are 162px wide
                expect(pivotGrid.rowDimensionWidthToPixels(rowDimension)).toBeGreaterThan(162);
                expect(rowDimension.width).toBe(pivotGrid.rowDimensionWidthToPixels(rowDimension) + 'px');
            });

            it('should keep the auto width of a row dimension when auto-sizing it via the API.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const rowDimension = pivotGrid.pivotConfiguration.rows[0];
                rowDimension.width = 'auto';
                rowDimension.autoWidth = 50;
                pivotGrid.pipeTrigger++;
                fixture.detectChanges();

                pivotGrid.autoSizeRowDimension(rowDimension);
                fixture.detectChanges();

                expect(rowDimension.width).toBe('auto');
                expect(rowDimension.autoWidth).toBe(162);
                expect(pivotGrid.rowDimensionWidthToPixels(rowDimension)).toBe(162);
            });

            it('should not auto-size dimensions which are not row dimensions.', () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                const columnDimension = pivotGrid.pivotConfiguration.columns[0];

                pivotGrid.autoSizeRowDimension(columnDimension);
                fixture.detectChanges();

                expect(columnDimension.width).toBeUndefined();
                expect(columnDimension.autoWidth).toBeUndefined();
            });

            it('should auto-size row dimensions with auto width and row headers in a grid without width.', async () => {
                const pivotGrid = fixture.componentInstance.pivotGrid;
                pivotGrid.width = null;
                pivotGrid.pivotUI = { showRowHeaders: true };
                fixture.componentInstance.pivotConfigHierarchy = {
                    columns: [{
                        memberName: 'Country',
                        enabled: true
                    }],
                    rows: [{
                        memberName: 'All',
                        displayName: 'A very long row dimension header text',
                        memberFunction: () => 'All',
                        enabled: true,
                        width: 'auto',
                        childLevel: {
                            memberName: 'ProductCategory',
                            memberFunction: (data) => data.ProductCategory,
                            enabled: true
                        }
                    }],
                    values: [fixture.componentInstance.pivotConfigHierarchy.values[1]],
                    filters: []
                };
                fixture.detectChanges();
                // auto widths are measured in an animation frame after the grid sizes are recalculated
                await waitForAnimationFrame();
                fixture.detectChanges();

                const rowDimension = pivotGrid.pivotConfiguration.rows[0];
                expect(pivotGrid.isColumnWidthSum).toBe(true);
                expect(rowDimension.width).toBe('auto');
                // the row dimension header is wider than the content cells, which are 162px wide
                expect(rowDimension.autoWidth).toBeGreaterThan(162);
                expect(pivotGrid.rowDimensionWidthToPixels(rowDimension)).toBe(rowDimension.autoWidth);
            });

            describe('Header row API #pivotGrid', () => {
                let pivotGrid: IgxPivotGridComponent;
                let headerRow: IgxPivotHeaderRowComponent;
                let chipAreas: IgxChipsAreaComponent[];

                beforeEach(() => {
                    pivotGrid = fixture.componentInstance.pivotGrid;
                    headerRow = fixture.debugElement.query(By.directive(IgxPivotHeaderRowComponent)).componentInstance;
                    chipAreas = fixture.debugElement.queryAll(By.directive(IgxChipsAreaComponent)).map(x => x.componentInstance);
                });

                it('should move a value at the end when dropped over the value area.', () => {
                    const valuesChipArea = chipAreas[2];
                    const firstValueChip = valuesChipArea.chipsList.first;

                    headerRow.onValueAreaDrop({ dragData: { chip: firstValueChip } } as any);
                    fixture.detectChanges();
                    expect(pivotGrid.pivotConfiguration.values.map(x => x.member)).toEqual(['UnitPrice', 'UnitsSold']);

                    // chips which are not from the pivot areas and values which do not exist are ignored
                    headerRow.onValueAreaDrop({ dragData: { chip: { id: 'UnitPrice', data: {} } } } as any);
                    headerRow.onValueAreaDrop({ dragData: { chip: { id: 'Missing', data: { pivotArea: 'value' } } } } as any);
                    headerRow.onValueAreaDrop({ dragData: {} } as any);
                    fixture.detectChanges();
                    expect(pivotGrid.pivotConfiguration.values.map(x => x.member)).toEqual(['UnitPrice', 'UnitsSold']);
                });

                it('should not reorder values when the dropped chip is not a pivot value.', () => {
                    const valuesChipArea = chipAreas[2];
                    const valueChip = valuesChipArea.chipsList.last;
                    vi.spyOn(pivotGrid, 'moveValue');

                    headerRow.onValueChipDrop({ dragChip: { id: 'UnitsSold', data: {} }, owner: valueChip } as any, valuesChipArea);
                    headerRow.onValueChipDrop({ dragChip: { id: 'Missing', data: { pivotArea: 'value' } }, owner: valueChip } as any, valuesChipArea);

                    expect(pivotGrid.moveValue).not.toHaveBeenCalled();
                    expect(pivotGrid.pivotConfiguration.values.map(x => x.member)).toEqual(['UnitsSold', 'UnitPrice']);
                });

                it('should append a dimension chip dropped over another dimension area.', () => {
                    const columnChipArea = chipAreas[1];
                    const rowChipArea = chipAreas[3];
                    const countryChip = columnChipArea.chipsList.first;
                    vi.spyOn(pivotGrid.dimensionsChange, 'emit');

                    headerRow.onDimDragStart({} as any, columnChipArea);
                    headerRow.onDimAreaDrop({ dragData: { chip: countryChip } } as any, rowChipArea, PivotDimensionType.Row);
                    fixture.detectChanges();

                    expect(pivotGrid.pivotConfiguration.rows.map(x => x.memberName)).toEqual(['All', 'Country']);
                    expect(pivotGrid.pivotConfiguration.columns.length).toBe(0);
                    expect(pivotGrid.dimensionsChange.emit).toHaveBeenCalledWith({
                        dimensions: pivotGrid.pivotConfiguration.rows,
                        dimensionCollectionType: PivotDimensionType.Row
                    });
                    expect(headerRow.notificationChips.toArray().every(x => x.nativeElement.hidden)).toBe(true);
                });

                it('should ignore chips dropped over a dimension area which are not dimensions or pivot chips.', () => {
                    const rowChipArea = chipAreas[3];
                    const rowChip = rowChipArea.chipsList.first;
                    vi.spyOn(pivotGrid.dimensionsChange, 'emit');
                    vi.spyOn(pivotGrid, 'moveDimension');

                    // not a pivot chip
                    headerRow.onDimAreaDrop({ dragData: { chip: { id: 'Country', data: {} } } } as any, rowChipArea, PivotDimensionType.Row);
                    // a value chip
                    headerRow.onDimAreaDrop({ dragData: { chip: { id: 'UnitsSold', data: { pivotArea: 'value' } } } } as any,
                        rowChipArea, PivotDimensionType.Row);
                    headerRow.onDimChipDrop({ dragChip: { id: 'UnitsSold', data: { pivotArea: 'value' } }, owner: rowChip } as any,
                        rowChipArea, PivotDimensionType.Row);
                    headerRow.onDimChipDrop({ dragChip: { id: 'Country', data: {} }, owner: rowChip } as any,
                        rowChipArea, PivotDimensionType.Row);
                    expect(pivotGrid.moveDimension).not.toHaveBeenCalled();
                    expect(pivotGrid.dimensionsChange.emit).not.toHaveBeenCalled();

                    // a chip from the same area only notifies for the drop
                    headerRow.onDimAreaDrop({ dragData: { chip: rowChip } } as any, rowChipArea, PivotDimensionType.Row);
                    fixture.detectChanges();

                    expect(pivotGrid.moveDimension).not.toHaveBeenCalled();
                    expect(pivotGrid.dimensionsChange.emit).toHaveBeenCalledTimes(1);
                    expect(pivotGrid.pivotConfiguration.rows.map(x => x.memberName)).toEqual(['All']);
                    expect(pivotGrid.pivotConfiguration.columns.map(x => x.memberName)).toEqual(['Country']);
                });

                it('should sort dimensions through chips only when they are sortable.', () => {
                    const columnDimension = pivotGrid.pivotConfiguration.columns[0];
                    columnDimension.sortable = false;
                    headerRow.onChipSort(columnDimension);
                    expect(columnDimension.sortDirection).toBeUndefined();

                    columnDimension.sortable = true;
                    headerRow.onChipSort(columnDimension);
                    expect(columnDimension.sortDirection).toBe(SortingDirection.Asc);
                });

                it('should not open filtering menus for dimensions without a dimension column.', () => {
                    vi.spyOn(pivotGrid.filteringService, 'toggleFilterDropdown');
                    vi.spyOn(pivotGrid.filteringService, 'toggleFiltersESF');
                    const event = new MouseEvent('click');

                    headerRow.onFilteringIconClick(event, { memberName: 'Missing', enabled: true });
                    headerRow.onFiltersAreaDropdownClick(event, { memberName: 'Missing', enabled: true }, false);

                    expect(pivotGrid.filteringService.toggleFilterDropdown).not.toHaveBeenCalled();
                    expect(pivotGrid.filteringService.toggleFiltersESF).not.toHaveBeenCalled();
                });

                it('should set the active descendant to the active row dimension header.', () => {
                    pivotGrid.pivotUI = { showRowHeaders: true };
                    fixture.detectChanges();

                    const rowHeaderGroup = fixture.debugElement.query(By.directive(IgxPivotRowHeaderGroupComponent));
                    const rowHeaderGroupInstance: IgxPivotRowHeaderGroupComponent = rowHeaderGroup.componentInstance;
                    const rowHeader = rowHeaderGroup.query(By.directive(IgxPivotRowDimensionHeaderComponent));
                    expect(rowHeaderGroupInstance.selectable).toBe(false);
                    expect(rowHeaderGroupInstance.dimWidth).toBe(200);

                    rowHeader.nativeElement.dispatchEvent(new PointerEvent('pointerdown'));
                    fixture.detectChanges();

                    const navigation = pivotGrid.navigation as IgxPivotGridNavigationService;
                    expect(navigation.isRowDimensionHeaderActive).toBe(true);
                    expect(rowHeaderGroupInstance.active).toBe(true);
                    const key = rowHeaderGroupInstance.title ?? rowHeaderGroupInstance.rootDimension.memberName;
                    expect(headerRow.activeDescendant).toBe(`${pivotGrid.id}_${key}`);

                    // mouse down activates the header as well
                    navigation.isRowDimensionHeaderActive = false;
                    navigation.activeNode = {} as any;
                    rowHeaderGroup.nativeElement.dispatchEvent(new MouseEvent('mousedown'));
                    fixture.detectChanges();
                    expect(navigation.isRowDimensionHeaderActive).toBe(true);
                    expect(navigation.activeNode.row).toBe(-1);

                    // no row dimension header matches the active node
                    navigation.activeNode = { row: 3, column: 0 } as any;
                    expect(headerRow.activeDescendant).toBeNull();
                });
            });
        });
    });

    describe('IgxPivotGrid complex hierarchy #pivotGrid', () => {
        let fixture: ComponentFixture<IgxPivotGridTestComplexHierarchyComponent>;

        beforeEach(async () => {
            fixture = TestBed.createComponent(IgxPivotGridTestComplexHierarchyComponent);
            fixture.detectChanges();
        });

        it('should select/deselect the correct row', () => {
            fixture.detectChanges();
            const pivotGrid = fixture.componentInstance.pivotGrid;
            expect(pivotGrid.selectedRows).toEqual([]);
            const pivotRows = GridFunctions.getPivotRows(fixture);
            const row = pivotRows[1].componentInstance;
            const rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            const secondDimCell = rowHeaders.find(x => x.componentInstance.column.header === 'Clothing');
            secondDimCell.nativeElement.click();
            fixture.detectChanges();
            expect(row.selected).toBe(true);
            expect(pivotGrid.selectedRows).not.toBeNull();
            expect(pivotGrid.selectedRows.length).toBe(1);
            expect((pivotGrid.selectedRows[0] as IPivotGridRecord).dimensionValues.get('All cities')).toBe('All Cities');
            expect((pivotGrid.selectedRows[0] as IPivotGridRecord).dimensionValues.get('ProductCategory')).toBe('Clothing');

            //deselect
            secondDimCell.nativeElement.click();
            fixture.detectChanges();
            expect(row.selected).toBe(false);
            expect(pivotGrid.selectedRows.length).toBe(0);
        });

        it('should select/deselect the correct group of rows', () => {
            fixture.detectChanges();
            const pivotGrid = fixture.componentInstance.pivotGrid;
            const pivotRows = GridFunctions.getPivotRows(fixture);
            const rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            const firstDimCell = rowHeaders.find(x => x.componentInstance.column.header === 'All Cities');
            firstDimCell.nativeElement.click();
            fixture.detectChanges();
            for (let i = 0; i < 5; ++i) {
                expect(pivotRows[i].componentInstance.selected).toBe(true);
            }
            expect(pivotGrid.selectedRows).not.toBeNull();
            expect(pivotGrid.selectedRows.length).toBe(5);
            const dimensionValues = PivotGridFunctions.getDimensionValues(pivotGrid.selectedRows);
            const expected = [
                {
                    AllProducts: 'AllProducts', 'All cities': 'All Cities'
                },
                {
                    ProductCategory: 'Clothing', 'All cities': 'All Cities'
                },
                {
                    ProductCategory: 'Bikes', 'All cities': 'All Cities'
                },
                {
                    ProductCategory: 'Accessories', 'All cities': 'All Cities'
                },
                {
                    ProductCategory: 'Components', 'All cities': 'All Cities'
                }
            ];
            expect(dimensionValues).toEqual(expected);
        });

        it('should select/deselect the correct column', () => {
            fixture.detectChanges();
            const pivotGrid = fixture.componentInstance.pivotGrid;
            const unitsSold = pivotGrid.getColumnByName('Bulgaria-UnitsSold');
            GridFunctions.clickColumnHeaderUI('Bulgaria-UnitsSold', fixture);
            GridSelectionFunctions.verifyColumnAndCellsSelected(unitsSold);
        });

        it('should select/deselect the correct column group', () => {
            fixture.detectChanges();
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.width = '1500px';
            fixture.detectChanges();
            const group = GridFunctions.getColGroup(pivotGrid, 'Bulgaria');
            const unitsSold = pivotGrid.getColumnByName('Bulgaria-UnitsSold');
            const amountOfSale = pivotGrid.getColumnByName('Bulgaria-AmountOfSale');
            const unitsSoldUSA = pivotGrid.getColumnByName('US-UnitsSold');
            const amountOfSaleUSA = pivotGrid.getColumnByName('US-AmountOfSale');

            GridFunctions.clickColumnGroupHeaderUI('Bulgaria', fixture);
            fixture.detectChanges();

            GridSelectionFunctions.verifyColumnSelected(unitsSold);
            GridSelectionFunctions.verifyColumnSelected(amountOfSale);
            GridSelectionFunctions.verifyColumnGroupSelected(fixture, group);

            GridSelectionFunctions.verifyColumnsSelected([unitsSoldUSA, amountOfSaleUSA], false);

            GridFunctions.clickColumnGroupHeaderUI('Bulgaria', fixture);

            GridSelectionFunctions.verifyColumnSelected(unitsSold, false);
            GridSelectionFunctions.verifyColumnSelected(amountOfSale, false);
            GridSelectionFunctions.verifyColumnGroupSelected(fixture, group, false);
        });

        it('should provide value formatter column data for second value', () => {
            let correctFirstColumnData = true;
            let correctSecondColumnData = true;
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotConfiguration = {
                columns: fixture.componentInstance.pivotConfigHierarchy.columns,
                rows: fixture.componentInstance.pivotConfigHierarchy.rows,
                values: [
                    {
                        member: 'UnitsSold',
                        aggregate: {
                            aggregator: IgxPivotNumericAggregate.sum,
                            key: 'SUM',
                            label: 'Sum'
                        },
                        enabled: true,
                        formatter: (value, _row, column) => {
                            if (!column || !column.value || column.value.member !== 'UnitsSold') {
                                correctFirstColumnData = false;
                            }
                            return value;
                        }
                    },
                    {
                        member: 'AmountOfSale',
                        displayName: 'Amount of Sale',
                        aggregate: {
                            aggregator: IgxTotalSaleAggregate.totalSale,
                            key: 'TOTAL',
                            label: 'Total'
                        },
                        enabled: true,
                        formatter: (value, _row, column) => {
                            if (!column || !column.value || column.value.member !== 'AmountOfSale') {
                                correctSecondColumnData = false;
                            }
                            return value;
                        }
                    }
                ]
            };

            pivotGrid.width = '1500px';
            fixture.detectChanges();
            expect(correctFirstColumnData).toBeTruthy();
            expect(correctSecondColumnData).toBeTruthy();
        });
    });

    describe('IgxPivotGrid Resizing #pivotGrid', () => {
        let fixture: ComponentFixture<any>;

        beforeEach(async () => {
            fixture = TestBed.createComponent(IgxPivotGridTestComplexHierarchyComponent);
            fixture.detectChanges();
        });

        it('should define grid with resizable columns.', async () => {
            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));

            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.resizable).toBe(true);
            expect(rowHeaders[3].componentInstance.column.resizable).toBe(true);

            rowHeaders = dimensionContents[1].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.resizable).toBe(true);
            expect(rowHeaders[1].componentInstance.column.resizable).toBe(true);
            expect(rowHeaders[5].componentInstance.column.resizable).toBe(true);
            expect(rowHeaders[7].componentInstance.column.resizable).toBe(true);
        });

        it('should update grid after resizing a top dimension header to be bigger.', async () => {
            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));

            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[3].componentInstance.column.width).toEqual('200px');

            rowHeaders = dimensionContents[1].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[1].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[5].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[7].componentInstance.column.width).toEqual('200px');

            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            const headerResArea = GridFunctions.getHeaderResizeArea(rowHeaders[0]).nativeElement;

            // Resize first column
            useFakeClock();
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 100, 0);
            // the resize handle debounces mousedown by 200ms before it shows the resizer
            await advance(fixture, RESIZE_DEBOUNCE);
            fixture.detectChanges();

            const resizer = GridFunctions.getResizer(fixture).nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, 300, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, 300, 5);
            fixture.detectChanges();

            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('400px');
            expect(rowHeaders[3].componentInstance.column.width).toEqual('400px');

            rowHeaders = dimensionContents[1].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[1].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[5].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[7].componentInstance.column.width).toEqual('200px');
        });

        it('should update grid after resizing a child dimension header to be bigger.', async () => {
            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));

            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[3].componentInstance.column.width).toEqual('200px');

            const headerResArea = GridFunctions.getHeaderResizeArea(rowHeaders[3]).nativeElement;

            // Resize first column
            useFakeClock();
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 100, 0);
            // the resize handle debounces mousedown by 200ms before it shows the resizer
            await advance(fixture, RESIZE_DEBOUNCE);
            fixture.detectChanges();

            const resizer = GridFunctions.getResizer(fixture).nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, 300, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, 300, 5);
            fixture.detectChanges();

            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('400px');
            expect(rowHeaders[3].componentInstance.column.width).toEqual('400px');

            rowHeaders = dimensionContents[1].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[1].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[5].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[7].componentInstance.column.width).toEqual('200px');
        });

        it('should update grid after resizing with double click', async () => {
            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));

            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[3].componentInstance.column.width).toEqual('200px');

            const headerResArea = GridFunctions.getHeaderResizeArea(rowHeaders[3]).nativeElement;

            // Resize first column
            UIInteractions.simulateMouseEvent('dblclick', headerResArea, 100, 0);
            await fixture.whenStable();
            fixture.detectChanges();

            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(parseFloat(rowHeaders[0].componentInstance.column.width)).toBeGreaterThan(200);
            expect(parseFloat(rowHeaders[3].componentInstance.column.width)).toBeGreaterThan(200);

            rowHeaders = dimensionContents[1].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[1].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[5].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[7].componentInstance.column.width).toEqual('200px');
        });

        it('should update grid after resizing to equal min width', async () => {
            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));

            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[3].componentInstance.column.width).toEqual('200px');

            const headerResArea = GridFunctions.getHeaderResizeArea(rowHeaders[3]).nativeElement;

            // Resize first column
            useFakeClock();
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 100, 0);
            // the resize handle debounces mousedown by 200ms before it shows the resizer
            await advance(fixture, RESIZE_DEBOUNCE);
            fixture.detectChanges();

            const resizer = GridFunctions.getResizer(fixture).nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, -400, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, -400, 5);
            fixture.detectChanges();

            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            const minWdith = parseFloat(rowHeaders[0].componentInstance.column.defaultMinWidth);
            expect(parseFloat(rowHeaders[0].componentInstance.column.width)).toEqual(minWdith);
            expect(parseFloat(rowHeaders[3].componentInstance.column.width)).toEqual(minWdith);

            rowHeaders = dimensionContents[1].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[1].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[5].componentInstance.column.width).toEqual('200px');
            expect(rowHeaders[7].componentInstance.column.width).toEqual('200px');
        });

        it('should update grid after resizing with percentages', async () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.width = '1000px';
            pivotGrid.pivotConfiguration.rows[0].width = '20%';
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges;

            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));

            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(parseFloat(rowHeaders[0].componentInstance.column.width)).toBeGreaterThan(150);
            expect(parseFloat(rowHeaders[3].componentInstance.column.width)).toBeGreaterThan(150);
            expect(pivotGrid.pivotConfiguration.rows[0].width).toEqual('20%');

            const headerResArea = GridFunctions.getHeaderResizeArea(rowHeaders[3]).nativeElement;

            // Resize first column
            useFakeClock();
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 100, 0);
            // the resize handle debounces mousedown by 200ms before it shows the resizer
            await advance(fixture, RESIZE_DEBOUNCE);
            fixture.detectChanges();

            const resizer = GridFunctions.getResizer(fixture).nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, -100, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, -100, 5);
            fixture.detectChanges();

            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(parseFloat(rowHeaders[0].componentInstance.column.width)).toBeLessThan(150);
            expect(parseFloat(rowHeaders[3].componentInstance.column.width)).toBeLessThan(150);
            // less than 10%
            expect(parseFloat(pivotGrid.pivotConfiguration.rows[0].width)).toBeLessThan(10);


            rowHeaders = dimensionContents[1].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');
        });


        it('Should not expand columns if collapsed after sorting', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.width = '1600px';
            fixture.detectChanges();
            pivotGrid.pivotConfiguration.columns = [
                pivotGrid.pivotConfiguration.rows[1]
            ];
            pivotGrid.pivotConfiguration.rows.pop();
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();

            expect(pivotGrid.columns.length).toBe(16);
            expect(pivotGrid.rowList.first.cells.length).toBe(8);

            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const header = headerRow.querySelector('igx-grid-header-group');
            const expander = header.querySelectorAll('igx-icon')[0];
            expander.click();
            fixture.detectChanges();
            expect(pivotGrid.columnGroupStates.size).toBe(1);
            expect(pivotGrid.rowList.first.cells.length).toBe(2);

            const colChip = headerRow.querySelector('igx-chip[id="AllProducts"]');

            // sort
            colChip.click();
            fixture.detectChanges();

            expect(pivotGrid.columnGroupStates.size).toBe(1);
            expect(pivotGrid.rowList.first.cells.length).toBe(2);
        });

        it("should position correct the horizontal scrollbar", () => {
            fixture.detectChanges();
            const scrollBarPosition = fixture.nativeElement.querySelector("igx-horizontal-virtual-helper").getBoundingClientRect();
            const displayContainerPosition = fixture.nativeElement.querySelector(".igx-grid__tbody-content").getBoundingClientRect();
            expect(scrollBarPosition.x).toEqual(displayContainerPosition.x);
        });
    });

    describe('IgxPivotGrid APIs #pivotGrid', () => {
        let fixture: ComponentFixture<any>;
        let pivotGrid: IgxPivotGridComponent;

        beforeEach(async () => {
            fixture = TestBed.createComponent(IgxPivotGridTestComplexHierarchyComponent);
            fixture.detectChanges();

            pivotGrid = fixture.componentInstance.pivotGrid;
        });


        it('should allow inserting new dimension.', () => {
            //insert wtihout index
            pivotGrid.insertDimensionAt({ memberName: 'Date', enabled: true }, PivotDimensionType.Row);
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.rows[2].memberName).toBe('Date');

            // At Index
            // insert in rows
            pivotGrid.insertDimensionAt({ memberName: 'SellerName', enabled: true }, PivotDimensionType.Row, 1);
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.rows[1].memberName).toBe('SellerName');
            // check rows
            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));
            const rowHeaders = dimensionContents[1].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            const first = rowHeaders.map(x => x.componentInstance.column.header)[0];
            expect(first).toBe('Stanley Brooker');

            // insert in columns
            pivotGrid.insertDimensionAt({ memberName: 'SellerNameColumn', memberFunction: (rec) => rec.SellerName, enabled: true }, PivotDimensionType.Column, 0);
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.columns[0].memberName).toBe('SellerNameColumn');
            expect(pivotGrid.columnDimensions.length).toBe(2);
            expect(pivotGrid.columns.length).toBe(28);

            // insert in filter
            pivotGrid.insertDimensionAt({ memberName: 'SellerNameFilter', memberFunction: (rec) => rec.SellerName, enabled: true }, PivotDimensionType.Filter, 1);
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.filters.length).toBe(1);
            expect(pivotGrid.pivotConfiguration.filters[0].memberName).toBe('SellerNameFilter');

            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const chip = headerRow.querySelector('igx-chip[id="SellerNameFilter"]');
            expect(chip).not.toBeNull();
        });

        it('should allow inserting new dimension as a row.', () => {
            pivotGrid.pivotConfiguration = { rows: [], columns: [], filters: [], values: [] };
            fixture.detectChanges();

            pivotGrid.insertDimensionAt({ memberName: 'SellerName', enabled: true }, PivotDimensionType.Row, 0);

            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.rows[0].memberName).toBe('SellerName');


            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));
            expect(dimensionContents.length).toBeGreaterThan(0);
            const rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders.length).toBeGreaterThan(0);
            const first = rowHeaders.map(x => x.componentInstance.column.header)[0];
            expect(first).toBe('Stanley Brooker');
        });

        it('should allow removing dimension.', () => {
            const filter = { memberName: 'SellerNameFilter', memberFunction: (rec) => rec.SellerName, enabled: true };
            pivotGrid.pivotConfiguration.filters = [filter];
            fixture.detectChanges();

            // remove row
            pivotGrid.removeDimension(pivotGrid.pivotConfiguration.rows[0]);
            fixture.detectChanges();

            expect(pivotGrid.pivotConfiguration.rows.length).toBe(1);
            expect(pivotGrid.pivotConfiguration.rows[0].memberName).toBe('AllProducts');

            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));
            const rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            const headers = rowHeaders.map(x => x.componentInstance.column.header);
            expect(headers.length).toBe(5);

            // remove col
            pivotGrid.removeDimension(pivotGrid.pivotConfiguration.columns[0]);
            fixture.detectChanges();

            expect(pivotGrid.pivotConfiguration.columns.length).toBe(0);
            expect(pivotGrid.columnDimensions.length).toBe(0);
            expect(pivotGrid.columns.length).toBe(pivotGrid.values.length);

            // remove filter
            pivotGrid.removeDimension(filter);
            fixture.detectChanges();

            expect(pivotGrid.pivotConfiguration.filters.length).toBe(0);
            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const chip = headerRow.querySelector('igx-chip[id="SellerNameFilter"]');
            expect(chip).toBeNull();

            // remove something that is not part of the config
            pivotGrid.removeDimension({ memberName: 'Test', enabled: true });
            fixture.detectChanges();
            // nothing should change
            expect(pivotGrid.pivotConfiguration.filters.length).toBe(0);
            expect(pivotGrid.pivotConfiguration.columns.length).toBe(0);
            expect(pivotGrid.pivotConfiguration.rows.length).toBe(1);
        });

        it('should allow toggling dimension.', () => {
            const filter = { memberName: 'SellerNameFilter', memberFunction: (rec) => rec.SellerName, enabled: true };
            pivotGrid.pivotConfiguration.filters = [filter];
            fixture.detectChanges();

            // toggle row
            pivotGrid.toggleDimension(pivotGrid.pivotConfiguration.rows[0]);
            fixture.detectChanges();

            // there are still 2
            expect(pivotGrid.pivotConfiguration.rows.length).toBe(2);
            // 1 is disabled
            expect(pivotGrid.rowDimensions.length).toBe(1);

            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));
            const rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            const headers = rowHeaders.map(x => x.componentInstance.column.header);
            expect(headers.length).toBe(5);

            // toggle column
            pivotGrid.toggleDimension(pivotGrid.pivotConfiguration.columns[0]);
            fixture.detectChanges();

            expect(pivotGrid.pivotConfiguration.columns.length).toBe(1);
            expect(pivotGrid.columnDimensions.length).toBe(0);
            expect(pivotGrid.columns.length).toBe(pivotGrid.values.length);

            // toggle filter
            pivotGrid.toggleDimension(filter);
            fixture.detectChanges();

            expect(pivotGrid.pivotConfiguration.filters.length).toBe(1);
            expect(pivotGrid.filterDimensions.length).toBe(0);
            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const chip = headerRow.querySelector('igx-chip[id="SellerNameFilter"]');
            expect(chip).toBeNull();

            // toggle something that is not part of the config
            pivotGrid.toggleDimension({ memberName: 'Test', enabled: false });
            fixture.detectChanges();

            // nothing should change
            expect(pivotGrid.filterDimensions.length).toBe(0);
            expect(pivotGrid.columnDimensions.length).toBe(0);
            expect(pivotGrid.rowDimensions.length).toBe(1);

            expect(pivotGrid.pivotConfiguration.filters.length).toBe(1);
            expect(pivotGrid.pivotConfiguration.columns.length).toBe(1);
            expect(pivotGrid.pivotConfiguration.rows.length).toBe(2);

        });

        it('should allow moving dimension.', () => {
            const dim = pivotGrid.pivotConfiguration.rows[0];

            // from row to column
            pivotGrid.moveDimension(dim, PivotDimensionType.Column, 0);
            fixture.detectChanges();

            expect(pivotGrid.rowDimensions.length).toBe(1);
            expect(pivotGrid.columnDimensions.length).toBe(2);

            let dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));
            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            const headers = rowHeaders.map(x => x.componentInstance.column.header);
            expect(headers.length).toBe(5);

            expect(pivotGrid.pivotConfiguration.columns[0].memberName).toBe(dim.memberName);
            expect(pivotGrid.columnDimensions.length).toBe(2);
            expect(pivotGrid.columns.length).toBe(28);

            // from column to filter
            pivotGrid.moveDimension(dim, PivotDimensionType.Filter, 0);
            fixture.detectChanges();

            expect(pivotGrid.pivotConfiguration.columns.length).toBe(1);
            expect(pivotGrid.pivotConfiguration.filters.length).toBe(1);
            expect(pivotGrid.columns.length).toBe(15);

            const headerRow = fixture.nativeElement.querySelector('igx-pivot-header-row');
            const chip = headerRow.querySelector('igx-chip[id="All cities"]');
            expect(chip).not.toBeNull();


            // from filter to row
            pivotGrid.moveDimension(dim, PivotDimensionType.Row, 1);
            fixture.detectChanges();

            expect(pivotGrid.pivotConfiguration.rows.length).toBe(2);
            expect(pivotGrid.pivotConfiguration.rows[1].memberName).toBe('All cities');
            expect(pivotGrid.pivotConfiguration.filters.length).toBe(0);

            dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));
            rowHeaders = dimensionContents[1].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            const first = rowHeaders.map(x => x.componentInstance.column.header)[0];
            expect(first).toBe('All Cities');
        });

        it('should allow inserting new value.', () => {
            const value = {
                member: 'Date',
                aggregate: {
                    aggregator: IgxPivotDateAggregate.latest,
                    key: 'LATEST',
                    label: 'Latest'
                },
                enabled: true
            };
            // At Index
            pivotGrid.insertValueAt(value, 1);
            fixture.detectChanges();
            expect(pivotGrid.values.length).toBe(3);
            expect(pivotGrid.values[1].member).toBe('Date');
            expect(pivotGrid.columns.length).toBe(20);

            // With no Index
            pivotGrid.pivotConfiguration.values = undefined;
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();
            pivotGrid.insertValueAt({
                member: 'Date',
                displayName: 'DateNew',
                aggregate: {
                    aggregator: IgxPivotDateAggregate.earliest,
                    key: 'EARLIEST',
                    label: 'Earliest'
                },
                enabled: true
            });
            expect(pivotGrid.values.length).toBe(1);
            expect(pivotGrid.values[0].member).toBe('Date');
            expect(pivotGrid.values[0].displayName).toBe('DateNew');
            expect(pivotGrid.columns.length).toBe(5);
        });

        it('should allow removing value.', () => {
            pivotGrid.removeValue(pivotGrid.values[1]);
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.values.length).toBe(1);
            expect(pivotGrid.values[0].member).toBe('UnitsSold');
            expect(pivotGrid.columns.length).toBe(5);
        });

        it('should allow toggling value.', () => {
            // toggle off
            pivotGrid.toggleValue(pivotGrid.pivotConfiguration.values[1]);
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.values.length).toBe(2);
            expect(pivotGrid.values.length).toBe(1);
            expect(pivotGrid.values[0].member).toBe('UnitsSold');
            expect(pivotGrid.columns.length).toBe(5);
            // toggle on
            pivotGrid.toggleValue(pivotGrid.pivotConfiguration.values[1]);
            fixture.detectChanges();
            expect(pivotGrid.pivotConfiguration.values.length).toBe(2);
            expect(pivotGrid.values.length).toBe(2);
            expect(pivotGrid.values[0].member).toBe('UnitsSold');
            expect(pivotGrid.values[1].member).toBe('AmountOfSale');
            expect(pivotGrid.columns.length).toBe(15);
        });

        it('should allow moving value.', () => {
            const val = pivotGrid.pivotConfiguration.values[0];

            //should do nothing if value is not present in the configuration
            pivotGrid.moveValue({
                member: 'NotPresent',
                enabled: true,
                aggregate: {
                    aggregator: () => { },
                    key: 'Test',
                    label: 'test'
                }
            });
            fixture.detectChanges();
            expect(pivotGrid.values.length).toBe(2);
            expect(pivotGrid.values[0].member).toBe('UnitsSold');
            expect(pivotGrid.values[1].member).toBe('AmountOfSale');

            // move after
            pivotGrid.moveValue(val, 1);
            fixture.detectChanges();

            expect(pivotGrid.values[0].member).toBe('AmountOfSale');
            expect(pivotGrid.values[1].member).toBe('UnitsSold');

            let valueCols = pivotGrid.columns.filter(x => x.level === 1);
            expect(valueCols[0].header).toBe('Amount of Sale');
            expect(valueCols[1].header).toBe('UnitsSold');

            // move before
            pivotGrid.moveValue(val, 0);
            fixture.detectChanges();

            expect(pivotGrid.values[0].member).toBe('UnitsSold');
            expect(pivotGrid.values[1].member).toBe('AmountOfSale');
            valueCols = pivotGrid.columns.filter(x => x.level === 1);
            expect(valueCols[0].header).toBe('UnitsSold');
            expect(valueCols[1].header).toBe('Amount of Sale');
        });

        it('should allow changing the whole pivotConfiguration object', () => {
            pivotGrid.pivotConfiguration = {
                columns: [
                    {
                        memberName: 'City',
                        enabled: true
                    }
                ],
                rows: [
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    }
                ],
                values: [
                    {
                        member: 'UnitsSold',
                        aggregate: {
                            aggregator: IgxPivotNumericAggregate.sum,
                            key: 'SUM',
                            label: 'Sum'
                        },
                        enabled: true
                    }
                ]
            };
            fixture.detectChanges();

            //check rows
            const rows = pivotGrid.rowList.toArray();
            expect(rows.length).toBe(4);
            const expectedHeaders = ['Clothing', 'Bikes', 'Accessories', 'Components'];
            const rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            const rowDimensionHeaders = rowHeaders.map(x => x.componentInstance.column.header);
            expect(rowDimensionHeaders).toEqual(expectedHeaders);

            // check columns
            const colHeaders = pivotGrid.columns.filter(x => x.level === 0).map(x => x.header);
            const expected = ['Plovdiv', 'New York', 'Ciudad de la Costa', 'London', 'Yokohama', 'Sofia'];
            expect(colHeaders).toEqual(expected);

            // check data
            const pivotRecord = (pivotGrid.rowList.first as unknown as IgxPivotRowComponent).data;
            expect(pivotRecord.aggregationValues.get('New York')).toBe(296);

        });

        it('should allow formatting based on additional record and column data', () => {
            pivotGrid.pivotConfiguration = {
                columns: [
                    {
                        memberName: 'City',
                        enabled: true
                    }
                ],
                rows: [
                    {
                        memberName: 'ProductCategory',
                        enabled: true
                    }
                ],
                values: [
                    {
                        member: 'UnitsSold',
                        aggregate: {
                            aggregator: IgxPivotNumericAggregate.sum,
                            key: 'SUM',
                            label: 'Sum'
                        },
                        enabled: true,
                        formatter: (value, rowData: IPivotGridRecord, columnData: IPivotGridColumn) => {
                            return rowData.dimensionValues.get('ProductCategory') + '/' + columnData.dimensionValues.get('City') + ':' + value;
                        }
                    }
                ]
            };
            fixture.detectChanges();
            expect(pivotGrid.gridAPI.get_cell_by_index(0, 0).nativeElement.innerText).toBe('Clothing/Plovdiv:282');
            expect(pivotGrid.gridAPI.get_cell_by_index(0, 3).nativeElement.innerText).toBe('Clothing/London:undefined');
        });

        it('should allow filtering a dimension runtime.', () => {
            const colValues = new Set();
            colValues.add('US');
            colValues.add('UK');
            pivotGrid.filterDimension(pivotGrid.pivotConfiguration.columns[0], colValues, IgxStringFilteringOperand.instance().condition('in'));
            expect(pivotGrid.columns.length).toBe(6);
            expect(pivotGrid.columns.filter(x => x.columnGroup).map(x => x.field)).toEqual(['US', 'UK']);
            expect(pivotGrid.filteringExpressionsTree.filteringOperands.length).toEqual(1);

            const rowValues = new Set();
            rowValues.add('Clothing');
            pivotGrid.filterDimension(pivotGrid.pivotConfiguration.rows[1].childLevel, rowValues, IgxStringFilteringOperand.instance().condition('in'));
            expect(pivotGrid.rowList.length).toBe(4);
            const rowDimData = pivotGrid.rowList.map(x => (x as unknown as IgxPivotRowComponent).data.dimensionValues.get('ProductCategory'));
            expect(rowDimData).toEqual([undefined, 'Clothing', undefined, 'Clothing']);
            expect(pivotGrid.filteringExpressionsTree.filteringOperands.length).toEqual(2);
        });

        it('should update filtering on pivot configuration change.', () => {
            fixture.detectChanges();
            expect(pivotGrid.filteringExpressionsTree.filteringOperands.length).toEqual(0);
            const filterColumnExpTree = new FilteringExpressionsTree(FilteringLogic.And);
            filterColumnExpTree.filteringOperands = [
                {
                    condition: IgxStringFilteringOperand.instance().condition('in'),
                    conditionName: 'in',
                    fieldName: 'City',
                    searchVal: new Set(['Ciudad de la Costa'])
                }
            ];
            const filterRowExpTree = new FilteringExpressionsTree(FilteringLogic.And);
            filterRowExpTree.filteringOperands = [
                {
                    condition: IgxStringFilteringOperand.instance().condition('in'),
                    conditionName: 'in',
                    fieldName: 'ProductCategory',
                    searchVal: new Set(['Bikes'])
                }
            ];
            pivotGrid.pivotConfiguration = {
                columns: [
                    {
                        memberName: 'City',
                        enabled: true,
                        filter: filterColumnExpTree
                    }
                ],
                rows: [
                    {
                        memberName: 'ProductCategory',
                        enabled: true,
                        filter: filterRowExpTree
                    }
                ],
                values: [
                    {
                        member: 'UnitsSold',
                        aggregate: {
                            aggregator: IgxPivotNumericAggregate.sum,
                            key: 'SUM',
                            label: 'Sum'
                        },
                        enabled: true
                    }
                ]
            };
            fixture.detectChanges();
            expect(pivotGrid.filteringExpressionsTree.filteringOperands.length).toEqual(2);

            expect(pivotGrid.columns.length).toBe(1);
            expect(pivotGrid.columns[0].field).toEqual('Ciudad de la Costa');
            expect(pivotGrid.rowList.length).toBe(1);
            expect(pivotGrid.rowList.toArray()[0].data.dimensionValues.get('ProductCategory')).toBe('Bikes');
        });

        it('should allow setting aggregatorName instead of aggregator.', () => {
            pivotGrid.pivotConfiguration.values = [
                {
                    member: 'UnitsSold',
                    aggregate: {
                        aggregatorName: 'SUM',
                        key: 'SUM',
                        label: 'Sum',
                    },
                    enabled: true
                }
            ];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();
            const pivotRecord = (pivotGrid.rowList.first as unknown as IgxPivotRowComponent).data;
            expect(pivotRecord.aggregationValues.get('US')).toBe(296);
            expect(pivotRecord.aggregationValues.get('Bulgaria')).toBe(774);
            expect(pivotRecord.aggregationValues.get('UK')).toBe(293);
            expect(pivotRecord.aggregationValues.get('Japan')).toBe(240);
        });

        it('should use aggregatorName if both aggregatorName and aggregator are set at the same time.', () => {
            pivotGrid.pivotConfiguration.values = [
                {
                    member: 'UnitsSold',
                    aggregate: {
                        aggregatorName: 'SUM',
                        aggregator: IgxPivotNumericAggregate.average,
                        key: 'SUM',
                        label: 'Sum',
                    },
                    enabled: true
                }
            ];
            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();
            const pivotRecord = (pivotGrid.rowList.first as unknown as IgxPivotRowComponent).data;
            expect(pivotRecord.aggregationValues.get('US')).toBe(296);
            expect(pivotRecord.aggregationValues.get('Bulgaria')).toBe(774);
            expect(pivotRecord.aggregationValues.get('UK')).toBe(293);
            expect(pivotRecord.aggregationValues.get('Japan')).toBe(240);
        });
    });


    describe('IgxPivotGrid Horizontal Layout #pivotGrid', () => {
        let fixture: ComponentFixture<any>;
        let pivotGrid: IgxPivotGridComponent;

        beforeEach(async () => {
            fixture = TestBed.createComponent(IgxPivotGridTestComplexHierarchyComponent);
            fixture.detectChanges();

            pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotUI = {
                showRowHeaders: true,
                showConfiguration: true,
                rowLayout: PivotRowLayoutType.Horizontal
            };
            fixture.detectChanges();
        });

        it("should render row hierarchy horizontally.", () => {
            fixture.detectChanges();
            // check rows
            const rows = pivotGrid.rowList.toArray();
            expect(rows.length).toBe(7);
            const layoutContainer = fixture.debugElement.query(By.directive(IgxPivotRowDimensionMrlRowComponent));
            const contentRowHeaders = layoutContainer.queryAll(By.directive(IgxPivotRowDimensionContentComponent));

            // check each dimension from hierarchy is on another column.
            const rowDimensionCol1 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 1);
            let dimensions = rowDimensionCol1.map(x => x.componentInstance.dimension);
            expect(dimensions.every(x => x.memberName === "All cities")).toBeTruthy();
            const rowDimensionHeadersCol1 = rowDimensionCol1.map(x => x.componentInstance.rowDimensionColumn.header);
            expect(rowDimensionHeadersCol1).toEqual(["All Cities"]);

            const rowDimensionCol2 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 2);
            const rowDimensionHeadersCol2 = rowDimensionCol2.map(x => x.componentInstance.rowDimensionColumn.header);
            dimensions = rowDimensionCol2.map(x => x.componentInstance.dimension);
            expect(dimensions.every(x => x.memberName === "City")).toBeTruthy();
            expect(rowDimensionHeadersCol2).toEqual(['Plovdiv', 'New York', 'Ciudad de la Costa', 'London', 'Yokohama', 'Sofia']);

            const rowDimensionCol3 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 3);
            const rowDimensionHeadersCol3 = rowDimensionCol3.map(x => x.componentInstance.rowDimensionColumn.header);
            dimensions = rowDimensionCol3.map(x => x.componentInstance.dimension);
            expect(dimensions.every(x => x.memberName === "AllProducts")).toBeTruthy();
            expect(rowDimensionHeadersCol3).toEqual(["AllProducts", "AllProducts", "AllProducts", "AllProducts", "AllProducts", "AllProducts"]);

            const rowDimensionCol4 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 4);
            const rowDimensionHeadersCol4 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 4)
                .map(x => x.componentInstance.rowDimensionColumn.header);
            dimensions = rowDimensionCol4.map(x => x.componentInstance.dimension);
            expect(dimensions.every(x => x.memberName === "ProductCategory")).toBeTruthy();
            expect(rowDimensionHeadersCol4).toEqual(["Clothing", "Clothing", "Bikes",
                "Clothing", "Accessories", "Components", "Components"]);
        });

        it("should  horizontally expand/collapse on a single dimension hierarchy.", () => {
            fixture.detectChanges();
            let layoutContainer = fixture.debugElement.query(By.directive(IgxPivotRowDimensionMrlRowComponent));
            let contentRowHeaders = layoutContainer.queryAll(By.directive(IgxPivotRowDimensionContentComponent));

            // collapse All Products
            let rowDimensionCol3 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 3)[0];
            expect(rowDimensionCol3.componentInstance.layout.colStart).toEqual(3);
            expect(rowDimensionCol3.componentInstance.layout.colEnd).toEqual(4);
            let expander = rowDimensionCol3.query(By.directive(IgxIconComponent));
            expect(expander.nativeElement.innerText).toBe("expand_more");
            expander.nativeElement.click();
            fixture.detectChanges();

            // check cells are merged
            layoutContainer = fixture.debugElement.query(By.directive(IgxPivotRowDimensionMrlRowComponent));
            contentRowHeaders = layoutContainer.queryAll(By.directive(IgxPivotRowDimensionContentComponent));
            rowDimensionCol3 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 3)[0];
            expect(rowDimensionCol3.componentInstance.layout.colStart).toEqual(3);
            expect(rowDimensionCol3.componentInstance.layout.colEnd).toEqual(5);

            // check icon is updated
            expander = rowDimensionCol3.query(By.directive(IgxIconComponent));
            expect(expander.nativeElement.innerText).toBe("chevron_right");

            // toggle All Products
            expander.nativeElement.click();
            fixture.detectChanges();

            // check cell is no longer merged.
            layoutContainer = fixture.debugElement.query(By.directive(IgxPivotRowDimensionMrlRowComponent));
            contentRowHeaders = layoutContainer.queryAll(By.directive(IgxPivotRowDimensionContentComponent));
            rowDimensionCol3 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 3)[0];
            expect(rowDimensionCol3.componentInstance.layout.colStart).toEqual(3);
            expect(rowDimensionCol3.componentInstance.layout.colEnd).toEqual(4);
            expander = rowDimensionCol3.query(By.directive(IgxIconComponent));
            expect(expander.nativeElement.innerText).toBe("expand_more");
        });

        it("should collapse fully the last dimension if all parent dimensions get collapsed.", () => {
            pivotGrid.data = [{
                    ProductCategory: 'Clothing', UnitPrice: 12.81, SellerName: 'Stanley Brooker',
                    Country: 'Bulgaria', City: 'Plovdiv', Date: '01/01/2012', UnitsSold: 282
                }];
            fixture.detectChanges();
            let layoutContainer = fixture.debugElement.query(By.directive(IgxPivotRowDimensionMrlRowComponent));
            let contentRowHeaders = layoutContainer.queryAll(By.directive(IgxPivotRowDimensionContentComponent));

            const rowDimensionsCol3 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 3);
            let rowDimensionsCol4 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 4);
            expect(rowDimensionsCol4.length).toBe(1);
            // collapse all from All Products
            const expander = rowDimensionsCol3[0].query(By.directive(IgxIconComponent));
            expander.nativeElement.click();
            fixture.detectChanges();

            layoutContainer = fixture.debugElement.query(By.directive(IgxPivotRowDimensionMrlRowComponent));
            contentRowHeaders = layoutContainer.queryAll(By.directive(IgxPivotRowDimensionContentComponent));
            rowDimensionsCol4 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 4);
            // nothing is now on column 4 since all are collapsed.
            expect(rowDimensionsCol4.length).toBe(0);
        });

        it("should size the collapsed and summary row headers to all the columns they span.", () => {
            pivotGrid.pivotConfiguration.rows = [
                {
                    memberName: 'All cities',
                    memberFunction: () => 'All Cities',
                    enabled: true,
                    horizontalSummary: true,
                    childLevel: {
                        memberName: 'City',
                        enabled: true
                    }
                }, {
                    memberFunction: () => 'AllProducts',
                    memberName: 'AllProducts',
                    enabled: true,
                    horizontalSummary: true,
                    childLevel: {
                        memberFunction: (data) => data.ProductCategory,
                        memberName: 'ProductCategory',
                        enabled: true,
                        width: '120px'
                    }
                }
            ];
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();

            const getContentCells = (header: string) => fixture.debugElement
                .queryAll(By.directive(IgxPivotRowDimensionContentComponent))
                .filter(x => x.componentInstance.rowDimensionColumn.header === header);
            const expectHeadersToSpanTheirColumns = () => {
                const contentCells = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionContentComponent));
                for (const cell of contentCells) {
                    const content = cell.componentInstance as IgxPivotRowDimensionContentComponent;
                    const spannedWidth = pivotGrid.visibleRowDimensions
                        .slice(content.layout.colStart - 1, content.layout.colEnd - 1)
                        .reduce((width, dim) => width + pivotGrid.rowDimensionWidthToPixels(dim), 0);
                    const header = cell.query(By.directive(IgxPivotRowDimensionHeaderComponent)).nativeElement as HTMLElement;
                    expect(header.getBoundingClientRect().width, content.rowDimensionColumn.header).toBe(spannedWidth);
                }
            };

            // the summary headers span all columns to their right
            const citiesSummary = getContentCells('All Cities Total');
            expect(citiesSummary.length).toBe(1);
            expect(citiesSummary[0].componentInstance.layout.colStart).toBe(1);
            expect(citiesSummary[0].componentInstance.layout.colEnd).toBe(5);
            const productsSummaries = getContentCells('AllProducts Total');
            expect(productsSummaries.length).toBe(6);
            productsSummaries.forEach(x => {
                expect(x.componentInstance.layout.colStart).toBe(3);
                expect(x.componentInstance.layout.colEnd).toBe(5);
            });
            expectHeadersToSpanTheirColumns();

            // the collapsed header spans the empty ProductCategory column
            getContentCells('AllProducts')[0].query(By.directive(IgxIconComponent)).nativeElement.click();
            fixture.detectChanges();
            const collapsedProducts = getContentCells('AllProducts')[0].componentInstance.layout;
            expect(collapsedProducts.colStart).toBe(3);
            expect(collapsedProducts.colEnd).toBe(5);
            expectHeadersToSpanTheirColumns();

            // the same applies when the summaries are on top
            pivotGrid.pivotUI = { horizontalSummariesPosition: PivotSummaryPosition.Top };
            fixture.detectChanges();
            expect(getContentCells('All Cities Total')[0].componentInstance.layout.colEnd).toBe(5);
            expectHeadersToSpanTheirColumns();
        });

        it("should not widen an auto-sized row dimension to the columns its summary headers span.", async () => {
            fixture.componentInstance.pivotConfigHierarchy = {
                columns: pivotGrid.pivotConfiguration.columns,
                values: pivotGrid.pivotConfiguration.values,
                rows: [
                    {
                        memberName: 'All cities',
                        memberFunction: () => 'All Cities',
                        enabled: false,
                        width: 'auto',
                        childLevel: {
                            memberName: 'City',
                            enabled: true
                        }
                    }, {
                        memberFunction: () => 'AllProducts',
                        memberName: 'AllProducts',
                        enabled: true,
                        width: 'auto',
                        horizontalSummary: true,
                        childLevel: {
                            memberFunction: (data) => data.ProductCategory,
                            memberName: 'ProductCategory',
                            enabled: true
                        }
                    }
                ]
            };
            fixture.detectChanges();
            await waitForAnimationFrame();
            fixture.detectChanges();

            const [allCities, allProducts] = pivotGrid.pivotConfiguration.rows;
            const productsWidth = allProducts.autoWidth;
            expect(productsWidth).toBeGreaterThan(0);

            // Enabling another auto dimension reruns sizing.
            pivotGrid.toggleDimension(allCities);
            await frames(2);
            fixture.detectChanges();
            await frames(2);
            fixture.detectChanges();

            expect(allCities.autoWidth).toBeGreaterThan(0);
            expect(allProducts.autoWidth).toBe(productsWidth);
        });

        it("should render summary rows when enabled.", () => {
            pivotGrid.pivotConfiguration.rows = [
                {
                    memberName: 'All cities',
                    memberFunction: () => 'All Cities',
                    enabled: true,
                    horizontalSummary: true,
                    childLevel: {
                        memberName: 'City',
                        enabled: true
                    }
                }
            ];
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();

            // check rows
            const rows = pivotGrid.rowList.toArray();
            expect(rows.length).toBe(7);
            let layoutContainers = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionMrlRowComponent));
            expect(layoutContainers.length).toBe(2);
            const contentRowHeaders = layoutContainers[0].queryAll(By.directive(IgxPivotRowDimensionContentComponent));
            const summaryRowHeaders = layoutContainers[1].queryAll(By.directive(IgxPivotRowDimensionContentComponent));

            // check first column of data contains summary
            const summaryRowHeader = summaryRowHeaders.map(x => x.componentInstance.rowDimensionColumn.header);
            expect(summaryRowHeader).toEqual(["All Cities Total"]);

            // check summary hides on collapse
            const rowDimensionCol1 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 1);
            const expander = rowDimensionCol1[0].query(By.directive(IgxIconComponent));
            expander.nativeElement.click();
            fixture.detectChanges();

            layoutContainers = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionMrlRowComponent));
            expect(layoutContainers.length).toBe(1);
            expect(pivotGrid.rowList.toArray().length).toBe(1);
        });

        it("should render summary rows on top when enabled", () => {
            pivotGrid.pivotUI.horizontalSummariesPosition = PivotSummaryPosition.Top;
            pivotGrid.pivotConfiguration.rows = [
                {
                    memberName: 'All cities',
                    memberFunction: () => 'All Cities',
                    enabled: true,
                    horizontalSummary: true,
                    childLevel: {
                        memberName: 'City',
                        enabled: true
                    }
                }
            ];
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();

            // check rows
            const rows = pivotGrid.rowList.toArray();
            expect(rows.length).toBe(7);
            let layoutContainers = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionMrlRowComponent));
            expect(layoutContainers.length).toBe(2);

            const contentRowHeaders = layoutContainers[1].queryAll(By.directive(IgxPivotRowDimensionContentComponent));
            const summaryRowHeaders = layoutContainers[0].queryAll(By.directive(IgxPivotRowDimensionContentComponent));
            const summaryRowHeader = summaryRowHeaders.map(x => x.componentInstance.rowDimensionColumn.header);
            expect(summaryRowHeader).toEqual(["All Cities Total"]);

            // check summary hides on collapse
            const rowDimensionCol1 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 1);

            const header = rowDimensionCol1[0].query(By.directive(IgxPivotRowDimensionHeaderComponent));
            header.nativeElement.dispatchEvent(new PointerEvent('pointerdown'));
            fixture.detectChanges();

            expect(pivotGrid.navigation.activeNode.row).toEqual(1);

            const expander = rowDimensionCol1[0].query(By.directive(IgxIconComponent));
            expander.nativeElement.click();
            fixture.detectChanges();

            layoutContainers = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionMrlRowComponent));
            expect(layoutContainers.length).toBe(1);
            expect(pivotGrid.rowList.toArray().length).toBe(1);
            expect(pivotGrid.navigation.activeNode.row).toEqual(0);
        });

        it("should update active node when top summary rows on and dimension is collapsed/expanded", () => {
            pivotGrid.pivotUI.horizontalSummariesPosition = PivotSummaryPosition.Top;
            pivotGrid.pivotConfiguration.rows = [
                {
                    memberName: 'All cities',
                    memberFunction: () => 'All Cities',
                    enabled: true,
                    horizontalSummary: true,
                    childLevel: {
                        memberName: 'City',
                        enabled: true
                    }
                }
            ];
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();


            let layoutContainers = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionMrlRowComponent));
            let contentRowHeaders = layoutContainers[1].queryAll(By.directive(IgxPivotRowDimensionContentComponent));
            let rowDimensionCol1 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 1);
            const header = rowDimensionCol1[0].query(By.directive(IgxPivotRowDimensionHeaderComponent));
            header.nativeElement.dispatchEvent(new PointerEvent('pointerdown'));
            fixture.detectChanges();

            expect(pivotGrid.navigation.activeNode.row).toEqual(1);

            let expander = rowDimensionCol1[0].query(By.directive(IgxIconComponent));
            expander.nativeElement.click();
            fixture.detectChanges();

            expect(pivotGrid.rowList.toArray().length).toBe(1);
            expect(pivotGrid.navigation.activeNode.row).toEqual(0);

            layoutContainers = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionMrlRowComponent));
            contentRowHeaders = layoutContainers[0].queryAll(By.directive(IgxPivotRowDimensionContentComponent));
            rowDimensionCol1 = contentRowHeaders.filter(y => y.componentInstance.layout.colStart === 1);
            expander = rowDimensionCol1[0].query(By.directive(IgxIconComponent));
            expander.nativeElement.click();
            fixture.detectChanges();

            expect(pivotGrid.rowList.toArray().length).toBe(7);
            expect(pivotGrid.navigation.activeNode.row).toEqual(1);
        });

        it("should allow navigation in the row layouts.", async () => {
            fixture.detectChanges();
            const layoutContainer = fixture.debugElement.query(By.directive(IgxPivotRowDimensionMrlRowComponent));
            const allGroups = layoutContainer.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            const row0Col0 = allGroups[0];
            const row0Col1 = allGroups.filter(x => x.componentInstance.column.header === "Plovdiv")[0];
            const row1Col1 = allGroups.filter(x => x.componentInstance.column.header === "New York")[0];

            const row0Col2 = allGroups.filter(x => x.componentInstance.column.header === "AllProducts")[0];
            const row1Col2 = allGroups.filter(x => x.componentInstance.column.header === "AllProducts")[1];
            const row0Col3 = allGroups.filter(x => x.componentInstance.column.header === "Clothing")[0];
            const row1Col3 = allGroups.filter(x => x.componentInstance.column.header === "Clothing")[1];
            const row2Col3 = allGroups.filter(x => x.componentInstance.column.header === "Bikes")[0];
            UIInteractions.simulateClickAndSelectEvent(row0Col0);
            fixture.detectChanges();

            GridFunctions.verifyHeaderIsFocused(row0Col0.parent);
            let activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);

            UIInteractions.triggerKeyDownEvtUponElem('ArrowRight', row0Col0.nativeElement);
            await fixture.whenStable();
            fixture.detectChanges();

            GridFunctions.verifyHeaderIsFocused(row0Col1.parent);
            activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);

            UIInteractions.triggerKeyDownEvtUponElem('ArrowRight', row0Col1.nativeElement);
            await fixture.whenStable();
            fixture.detectChanges();
            GridFunctions.verifyHeaderIsFocused(row0Col2.parent);
            activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);

            UIInteractions.triggerKeyDownEvtUponElem('ArrowRight', row0Col2.nativeElement);
            await fixture.whenStable();
            fixture.detectChanges();
            GridFunctions.verifyHeaderIsFocused(row0Col3.parent);
            activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);

            UIInteractions.triggerKeyDownEvtUponElem('ArrowDown', row0Col3.nativeElement);
            await fixture.whenStable();
            fixture.detectChanges();
            GridFunctions.verifyHeaderIsFocused(row1Col3.parent);
            activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);

            UIInteractions.triggerKeyDownEvtUponElem('ArrowDown', row1Col3.nativeElement);
            await fixture.whenStable();
            fixture.detectChanges();
            GridFunctions.verifyHeaderIsFocused(row2Col3.parent);
            activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);

            UIInteractions.triggerKeyDownEvtUponElem('ArrowUp', row2Col3.nativeElement);
            await fixture.whenStable();
            fixture.detectChanges();
            GridFunctions.verifyHeaderIsFocused(row1Col3.parent);
            activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);

            UIInteractions.triggerKeyDownEvtUponElem('ArrowLeft', row1Col3.nativeElement);
            await fixture.whenStable();
            fixture.detectChanges();
            GridFunctions.verifyHeaderIsFocused(row1Col2.parent);
            activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);

            UIInteractions.triggerKeyDownEvtUponElem('ArrowLeft', row1Col2.nativeElement);
            await fixture.whenStable();
            fixture.detectChanges();
            GridFunctions.verifyHeaderIsFocused(row1Col1.parent);
            activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);

            UIInteractions.triggerKeyDownEvtUponElem('ArrowLeft', row1Col1.nativeElement);
            await fixture.whenStable();
            fixture.detectChanges();
            GridFunctions.verifyHeaderIsFocused(row0Col0.parent);
            activeCells = fixture.debugElement.queryAll(By.css(`${ACTIVE_CELL_CSS_CLASS}`));
            expect(activeCells.length).toBe(1);
        });

        it("should allow resizing the row dimension.", async () => {
            const dimensionContents = fixture.debugElement.queryAll(By.css('.igx-grid__tbody-pivot-dimension'));
            let rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('200px');

            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            const headerResArea = GridFunctions.getHeaderResizeArea(rowHeaders[0]).nativeElement;

            // Resize first column
            useFakeClock();
            UIInteractions.simulateMouseEvent('mousedown', headerResArea, 100, 0);
            // the resize handle debounces mousedown by 200ms before it shows the resizer
            await advance(fixture, RESIZE_DEBOUNCE);
            fixture.detectChanges();

            const resizer = GridFunctions.getResizer(fixture).nativeElement;
            expect(resizer).toBeDefined();
            UIInteractions.simulateMouseEvent('mousemove', resizer, 300, 5);
            UIInteractions.simulateMouseEvent('mouseup', resizer, 300, 5);
            fixture.detectChanges();

            rowHeaders = dimensionContents[0].queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent));
            expect(rowHeaders[0].componentInstance.column.width).toEqual('400px');
        });

        it("should stop the resizer of a summary row header at the minimum width of its first dimension.", async () => {
            pivotGrid.pivotConfiguration.rows = [
                {
                    memberName: 'All cities',
                    memberFunction: () => 'All Cities',
                    enabled: true,
                    childLevel: {
                        memberName: 'City',
                        enabled: true
                    }
                }, {
                    memberFunction: () => 'AllProducts',
                    memberName: 'AllProducts',
                    enabled: true,
                    horizontalSummary: true,
                    childLevel: {
                        memberFunction: (data) => data.ProductCategory,
                        memberName: 'ProductCategory',
                        enabled: true,
                        width: '120px'
                    }
                }
            ];
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();

            const summaryHeader = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderGroupComponent))
                .find(x => x.componentInstance.column.header === 'AllProducts Total');
            const allProducts = pivotGrid.pivotConfiguration.rows[1];
            const rootWidth = pivotGrid.rowDimensionWidthToPixels(allProducts);
            const minWidth = summaryHeader.componentInstance.column.minWidthPx;
            // the summary header spans the ProductCategory column as well, but only AllProducts is resized
            expect(summaryHeader.componentInstance.header.nativeElement.getBoundingClientRect().width).toBe(rootWidth + 120);
            useFakeClock();
            UIInteractions.simulateMouseEvent('mousedown', GridFunctions.getHeaderResizeArea(summaryHeader).nativeElement, 500, 0);
            await advance(fixture, RESIZE_DEBOUNCE);
            await nextFrame();
            const resizer = GridFunctions.getResizer(fixture).nativeElement;
            const startLeft = parseFloat(resizer.style.left);

            UIInteractions.simulateMouseEvent('mousemove', resizer, -500, 5);
            await frames(2);
            expect(startLeft - parseFloat(resizer.style.left)).toBe(rootWidth - minWidth);

            UIInteractions.simulateMouseEvent('mouseup', resizer, -500, 5);
            fixture.detectChanges();
            expect(allProducts.width).toBe(`${minWidth}px`);
        });

        it("should allow sorting each dimension column from the hierarchy.", () => {
            pivotGrid.pivotConfiguration.rows = [
                {
                    memberFunction: () => 'AllProducts',
                    memberName: 'AllProducts',
                    enabled: true,
                    childLevel: {
                        memberFunction: (data) => data.ProductCategory,
                        memberName: 'ProductCategory',
                        enabled: true
                    }
                }
            ];
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();
            let rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));

            const productsHeaderColumn = rowHeaders.filter(x => x.componentInstance.column.header === "ProductCategory")[0].nativeElement;
            const productRowContents = rowHeaders.filter(x => x.componentInstance.column.field === "ProductCategory");
            const productRowContentsHeaders = productRowContents.map(x => x.componentInstance.column.header);

            expect(productRowContentsHeaders).toEqual(['ProductCategory', 'Clothing', 'Bikes', 'Accessories', 'Components']);

            const sortIcon = productsHeaderColumn.querySelectorAll('igx-icon')[0];
            sortIcon.click();
            fixture.detectChanges();
            sortIcon.click();
            fixture.detectChanges();

            rowHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            const updatedProductRowContents = rowHeaders.filter(x => x.componentInstance.column.field === "ProductCategory");
            const updatedProductRowContentsHeaders = updatedProductRowContents.map(x => x.componentInstance.column.header);
            expect(updatedProductRowContentsHeaders).toEqual(['ProductCategory', 'Components', 'Clothing', 'Bikes', 'Accessories']);
        });

        it("should allow select/deselect the correct rows on row header click.", () => {
            fixture.detectChanges();
            const layoutContainer = fixture.debugElement.query(By.directive(IgxPivotRowDimensionMrlRowComponent));
            const rowHeaders = layoutContainer.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            expect(pivotGrid.selectedRows).toEqual([]);
            const pivotRows = GridFunctions.getPivotRows(fixture);
            const row = pivotRows[4].componentInstance;
            const secondDimCell = rowHeaders.find(x => x.componentInstance.column.header === 'Accessories');
            secondDimCell.nativeElement.click();
            fixture.detectChanges();
            expect(row.selected).toBe(true);
            expect(pivotGrid.selectedRows).not.toBeNull();
            expect(pivotGrid.selectedRows.length).toBe(1);
            expect((pivotGrid.selectedRows[0] as IPivotGridRecord).dimensionValues.get('ProductCategory')).toBe('Accessories');
            expect((pivotGrid.selectedRows[0] as IPivotGridRecord).dimensionValues.get('AllProducts')).toBe('AllProducts');
            expect((pivotGrid.selectedRows[0] as IPivotGridRecord).dimensionValues.get('City')).toBe('London');
            expect((pivotGrid.selectedRows[0] as IPivotGridRecord).dimensionValues.get('All cities')).toBe("All Cities");
        });

        it("should render correct rows with noop strategies.", () => {
            pivotGrid.data = [
                {
                    AllProducts: 'All Products', All: 2127, 'Bulgaria': 774, 'USA': 829, 'Uruguay': 524, 'AllProducts_records': [
                        { ProductCategory: 'Clothing', All: 1523, 'Bulgaria': 774, 'USA': 296, 'Uruguay': 456, },
                        { ProductCategory: 'Bikes', All: 68, 'Uruguay': 68 },
                        { ProductCategory: 'Accessories', All: 293, 'USA': 293 },
                        { ProductCategory: 'Components', All: 240, 'USA': 240 }
                    ]
                }
            ];
            pivotGrid.pivotConfiguration = {
                columnStrategy: NoopPivotDimensionsStrategy.instance(),
                rowStrategy: NoopPivotDimensionsStrategy.instance(),
                columns: [
                    {
                        memberName: 'Country',
                        enabled: true
                    },
                ],
                rows: [
                    {
                        memberFunction: () => 'All',
                        memberName: 'AllProducts',
                        enabled: true,
                        width: '25%',
                        childLevel: {
                            memberName: 'ProductCategory',
                            enabled: true
                        }
                    }
                ],
                values: [
                    {
                        member: 'UnitsSold',
                        aggregate: {
                            aggregator: IgxPivotNumericAggregate.sum,
                            key: 'sum',
                            label: 'Sum'
                        },
                        enabled: true
                    },
                ],
                filters: null
            };
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();

            const pivotRows = GridFunctions.getPivotRows(fixture);
            expect(pivotRows.length).toBe(4);
        });

        it("should combine the row dimension widths of a horizontal row layout.", () => {
            const mrlRow: IgxPivotRowDimensionMrlRowComponent = fixture.debugElement.query(
                By.directive(IgxPivotRowDimensionMrlRowComponent)).componentInstance;

            expect(mrlRow.rowDimensionWidthCombined([{ memberName: 'City', enabled: true, width: '100px' },
                { memberName: 'Country', enabled: true, width: '150px' }])).toBe(250);
            // auto sized dimensions which are not measured yet are sized to their content
            expect(mrlRow.rowDimensionWidthCombined([{ memberName: 'City', enabled: true, width: '100px' },
                { memberName: 'Country', enabled: true, width: 'auto' }])).toBe(-1);
            expect(mrlRow.rowDimensionWidthCombined(null)).toBe(0);
        });

        it("should auto-size a row dimension of the horizontal row layout via the API.", () => {
            const rowDimension = pivotGrid.pivotConfiguration.rows[0];
            expect(rowDimension.width).toBeUndefined();

            pivotGrid.autoSizeRowDimension(rowDimension);
            fixture.detectChanges();

            expect(rowDimension.width).toMatch(/^\d+px$/);
            expect(pivotGrid.rowDimensionWidthToPixels(rowDimension)).toBe(parseFloat(rowDimension.width));
            expect(pivotGrid.rowDimensionWidthToPixels(rowDimension)).not.toBe(200);
        });

        describe('Keyboard navigation #pivotGrid', () => {
            let pivotNav: IgxPivotGridNavigationService;

            const getRowDimensionHeader = (header: string, index = 0) => fixture.debugElement
                .queryAll(By.directive(IgxPivotRowDimensionMrlRowComponent))
                .map(x => x.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent)))
                .flat()
                .filter(x => x.componentInstance.column.header === header)[index];

            const pressKey = async (key: string, modifiers: { altKey?: boolean, ctrlKey?: boolean } = {}) => {
                await pivotNav.handleNavigation(new KeyboardEvent('keydown', { key, ...modifiers }));
                fixture.detectChanges();
            };

            beforeEach(() => {
                pivotNav = pivotGrid.navigation as IgxPivotGridNavigationService;
                fixture.detectChanges();
            });

            it("should collapse and expand a row dimension with Alt + arrow keys.", async () => {
                UIInteractions.simulateClickAndSelectEvent(getRowDimensionHeader('AllProducts'));
                fixture.detectChanges();
                expect(pivotNav.isRowHeaderActive).toBe(true);
                expect(pivotNav.activeNode.layout.colStart).toBe(3);

                await pressKey('ArrowUp', { altKey: true });
                let contentCells = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionContentComponent));
                let allProductsCell = contentCells.find(x => x.componentInstance.layout.colStart === 3);
                expect(allProductsCell.componentInstance.layout.colEnd).toBe(5);
                expect(pivotNav.activeNode.layout).toBeDefined();
                expect(pivotNav.activeNode.row).toBe(0);

                // a collapsed dimension does not collapse further
                await pressKey('ArrowLeft', { altKey: true });
                contentCells = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionContentComponent));
                allProductsCell = contentCells.find(x => x.componentInstance.layout.colStart === 3);
                expect(allProductsCell.componentInstance.layout.colEnd).toBe(5);

                await pressKey('ArrowDown', { altKey: true });
                contentCells = fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionContentComponent));
                allProductsCell = contentCells.find(x => x.componentInstance.layout.colStart === 3);
                expect(allProductsCell.componentInstance.layout.colEnd).toBe(4);
                expect(pivotGrid.rowList.length).toBe(7);
            });

            it("should move between the row dimension headers and the row dimension cells.", async () => {
                pivotNav.isRowDimensionHeaderActive = true;
                pivotNav.isRowHeaderActive = false;
                pivotNav.activeNode = { row: -1, column: 1 } as any;

                await pivotNav.headerNavigation(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
                fixture.detectChanges();

                expect(pivotNav.isRowDimensionHeaderActive).toBe(false);
                expect(pivotNav.isRowHeaderActive).toBe(true);
                expect(pivotNav.activeNode.row).toBe(0);
                expect(pivotNav.activeNode.column).toBe(1);
                expect(pivotNav.activeNode.layout.colStart).toBe(2);
                expect(pivotNav.activeNode.layout.rowStart).toBe(1);
                expect(getRowDimensionHeader('Plovdiv').parent.nativeElement.classList).toContain('igx-grid-th--active');

                // moving up from the first row returns to the row dimension headers
                await pressKey('ArrowUp');
                expect(pivotNav.isRowDimensionHeaderActive).toBe(true);
                expect(pivotNav.isRowHeaderActive).toBe(false);
                expect(pivotNav.activeNode.row).toBe(-1);
                expect(pivotNav.activeNode.column).toBe(1);
            });

            it("should keep the active row dimension cell when there is no cell in the navigation direction.", async () => {
                UIInteractions.simulateClickAndSelectEvent(getRowDimensionHeader('All Cities'));
                fixture.detectChanges();
                const firstNode = { ...pivotNav.activeNode };

                await pressKey('ArrowLeft');
                expect(pivotNav.activeNode.row).toBe(firstNode.row);
                expect(pivotNav.activeNode.column).toBe(firstNode.column);
                expect(pivotNav.activeNode.layout).toEqual(firstNode.layout);

                const lastCell = getRowDimensionHeader('Components', 1);
                UIInteractions.simulateClickAndSelectEvent(lastCell);
                fixture.detectChanges();
                const lastNode = { ...pivotNav.activeNode };

                await pressKey('ArrowDown');
                expect(pivotNav.activeNode.row).toBe(lastNode.row);
                expect(pivotNav.activeNode.column).toBe(lastNode.column);
                expect(pivotNav.activeNode.layout).toEqual(lastNode.layout);
                expect(lastCell.parent.nativeElement.classList).toContain('igx-grid-th--active');
            });

            it("should scroll to the row dimension cells outside of the view.", async () => {
                fixture.autoDetectChanges();
                pivotGrid.data = Array.from({ length: 30 }, (_, i) => ({
                    ProductCategory: 'Clothing', UnitPrice: 10, SellerName: `Seller ${i}`,
                    Country: 'Bulgaria', City: `City ${i}`, Date: '01/01/2012', UnitsSold: i
                }));
                pivotGrid.pivotConfiguration.rows = [{ memberName: 'City', enabled: true }];
                pivotGrid.pipeTrigger++;
                fixture.detectChanges();
                await nextFrame();
                fixture.detectChanges();
                const renderedRows = pivotGrid.rowDimensionMrlRowsCollection.length;
                expect(renderedRows).toBeLessThan(30);

                UIInteractions.simulateClickAndSelectEvent(getRowDimensionHeader('City 0'));
                fixture.detectChanges();

                // move down past the rendered row dimension cells one row at a time
                const targetRow = renderedRows + 2;
                for (let i = 0; i < targetRow; i++) {
                    await pressKey('ArrowDown');
                }
                await nextFrame();
                fixture.detectChanges();
                expect(pivotNav.activeNode.row).toBe(targetRow);
                expect(pivotGrid.verticalScrollContainer.state.startIndex).toBeGreaterThan(0);
                expect(getRowDimensionHeader(`City ${targetRow}`).parent.nativeElement.classList).toContain('igx-grid-th--active');

                // and back up to the first row
                for (let i = 0; i < targetRow; i++) {
                    await pressKey('ArrowUp');
                }
                await nextFrame();
                fixture.detectChanges();
                expect(pivotNav.activeNode.row).toBe(0);
                expect(pivotGrid.verticalScrollContainer.state.startIndex).toBe(0);
                expect(getRowDimensionHeader('City 0').parent.nativeElement.classList).toContain('igx-grid-th--active');
            });

            it("should jump to the first and last row dimension cells outside of the view.", async () => {
                fixture.autoDetectChanges();
                pivotGrid.data = Array.from({ length: 30 }, (_, i) => ({
                    ProductCategory: 'Clothing', UnitPrice: 10, SellerName: `Seller ${i}`,
                    Country: 'Bulgaria', City: `City ${i}`, Date: '01/01/2012', UnitsSold: i
                }));
                pivotGrid.pivotConfiguration.rows = [{ memberName: 'City', enabled: true }];
                pivotGrid.pipeTrigger++;
                fixture.detectChanges();
                await nextFrame();
                fixture.detectChanges();
                expect(pivotGrid.rowDimensionMrlRowsCollection.length).toBeLessThan(30);

                UIInteractions.simulateClickAndSelectEvent(getRowDimensionHeader('City 0'));
                fixture.detectChanges();

                await pressKey('ArrowDown', { ctrlKey: true });
                await nextFrame();
                fixture.detectChanges();
                expect(pivotNav.activeNode.row).toBe(29);
                expect(pivotGrid.verticalScrollContainer.state.startIndex).toBeGreaterThan(0);
                expect(getRowDimensionHeader('City 29').parent.nativeElement.classList).toContain('igx-grid-th--active');

                await pressKey('ArrowUp', { ctrlKey: true });
                await nextFrame();
                fixture.detectChanges();
                expect(pivotNav.activeNode.row).toBe(0);
                expect(pivotGrid.verticalScrollContainer.state.startIndex).toBe(0);
                expect(getRowDimensionHeader('City 0').parent.nativeElement.classList).toContain('igx-grid-th--active');

                await pressKey('End');
                await nextFrame();
                fixture.detectChanges();
                expect(pivotNav.activeNode.row).toBe(29);
                expect(getRowDimensionHeader('City 29').parent.nativeElement.classList).toContain('igx-grid-th--active');

                await pressKey('Home');
                await nextFrame();
                fixture.detectChanges();
                expect(pivotNav.activeNode.row).toBe(0);
                expect(getRowDimensionHeader('City 0').parent.nativeElement.classList).toContain('igx-grid-th--active');
            });
        });
    });

    describe('IgxPivotGrid Horizontal Layout zoneless #pivotGrid', () => {
        beforeEach(() => {
            TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        });

        it('should highlight the row dimension header that End and Home scroll to.', async () => {
            const fixture = TestBed.createComponent(IgxPivotGridTestComplexHierarchyComponent);
            fixture.detectChanges();
            const pivotGrid = fixture.componentInstance.pivotGrid;
            pivotGrid.pivotUI = { showRowHeaders: true, rowLayout: PivotRowLayoutType.Horizontal };
            pivotGrid.data = Array.from({ length: 40 }, (_, i) => ({
                ProductCategory: i % 2 ? 'Bikes' : 'Clothing', City: `City ${i}`, Country: 'Bulgaria', Date: '01/01/2012', UnitsSold: i
            }));
            pivotGrid.pivotConfiguration.rows = [{
                memberName: 'AllProducts', memberFunction: () => 'All Products', enabled: true, horizontalSummary: true,
                childLevel: { memberName: 'ProductCategory', enabled: true, horizontalSummary: true, childLevel: { memberName: 'City', enabled: true } }
            }];
            pivotGrid.pipeTrigger++;
            fixture.detectChanges();
            await fixture.whenStable();

            const headers = () => fixture.debugElement.queryAll(By.directive(IgxPivotRowDimensionHeaderComponent));
            const activeHeaders = () => headers()
                .filter(x => x.parent.nativeElement.classList.contains('igx-grid-th--active'))
                .map(x => x.componentInstance.column.header);
            const container = fixture.debugElement.query(By.css('.igx-grid__tbody-pivot-mrl-dimension')).nativeElement;
            const pressKey = async (key: string) => {
                const activeNodeChanged = firstValueFrom(pivotGrid.activeNodeChange);
                UIInteractions.triggerKeyDownEvtUponElem(key, container);
                await activeNodeChanged;
                await fixture.whenStable();
            };

            UIInteractions.simulateClickAndSelectEvent(headers().find(x => x.componentInstance.column.header === 'All Products'));
            await fixture.whenStable();

            await pressKey('End');
            expect(activeHeaders()).toEqual(['All Products Total']);

            await pressKey('Home');
            expect(activeHeaders()).toEqual(['All Products']);
        });
    });

    describe('Template directives #pivotGrid', () => {
        let fixture: ComponentFixture<IgxPivotGridTemplateDirectivesComponent>;

        beforeEach(async () => {
            fixture = TestBed.createComponent(IgxPivotGridTemplateDirectivesComponent);
            fixture.detectChanges();
        });

        it('should render the value chips with the igxPivotValueChip template.', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            const valueChipContents = fixture.nativeElement.querySelectorAll('igx-pivot-header-row .custom-value-chip');

            expect(pivotGrid.valueChipTemplate).toBeDefined();
            expect(Array.from(valueChipContents).map((x: HTMLElement) => x.textContent.trim()))
                .toEqual(['Value: UnitsSold', 'Value: UnitPrice']);
        });

        it('should render the row dimension headers with the igxPivotRowDimensionHeader template.', () => {
            const pivotGrid = fixture.componentInstance.pivotGrid;
            const rowDimensionHeaders = fixture.debugElement.queryAll(By.directive(IgxPivotRowHeaderGroupComponent));

            expect(pivotGrid.rowDimensionHeaderTemplate).toBeDefined();
            expect(rowDimensionHeaders.length).toBe(1);
            const customHeader = rowDimensionHeaders[0].nativeElement.querySelector('.custom-row-dimension-header');
            expect(customHeader.textContent.trim()).toBe('Dimension: All');
        });

        it('should include the template directives in the pivot grid directives collection.', () => {
            expect(IGX_PIVOT_GRID_DIRECTIVES).toContain(IgxPivotValueChipTemplateDirective);
            expect(IGX_PIVOT_GRID_DIRECTIVES).toContain(IgxPivotRowDimensionHeaderTemplateDirective);
        });

        it('should type the template contexts of the template directives.', () => {
            expect(IgxPivotValueChipTemplateDirective.ngTemplateContextGuard(null, {})).toBe(true);
            expect(IgxPivotRowDimensionHeaderTemplateDirective.ngTemplateContextGuard(null, {})).toBe(true);
        });
    });

    describe('Basic scrolling', () => {
        it('should scroll the row dimension containers together with the grid body', async () => {
            const fixture = TestBed.createComponent(IgxPivotGridTestBaseComponent);
            fixture.componentInstance.data = Array.from({ length: 40 }, (_, i) => ({
                ProductCategory: 'Clothing', UnitPrice: 10, SellerName: `Seller ${i}`,
                Country: 'Bulgaria', Date: '01/01/2021', UnitsSold: i
            }));
            fixture.componentInstance.pivotConfigHierarchy.rows = [{ memberName: 'SellerName', enabled: true }];
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();

            const pivotGrid = fixture.componentInstance.pivotGrid;
            const rowDimensionContainer = pivotGrid.verticalRowDimScrollContainers.first;
            vi.spyOn(rowDimensionContainer, 'onScroll');
            expect(rowDimensionContainer.state.startIndex).toBe(0);

            const verticalScroller = pivotGrid.verticalScrollContainer.getScroll();
            // Both containers settle their scrolled row sizes through the 40 ms resize throttle of igxFor
            useFakeClock();
            verticalScroller.scrollTop = 500;
            verticalScroller.dispatchEvent(new Event('scroll'));
            // a frame for the scroll event and one for the resize observer
            await frames(2);
            await advance(fixture, ROWS_RESIZE_THROTTLE);
            fixture.detectChanges();

            expect(rowDimensionContainer.onScroll).toHaveBeenCalled();
            expect(pivotGrid.verticalScrollContainer.state.startIndex).toBeGreaterThan(0);
            expect(rowDimensionContainer.state.startIndex).toBe(pivotGrid.verticalScrollContainer.state.startIndex);
        });

        it('should horizontally scroll when data is set after the initial render with a single value', async () => {
            const fixture = TestBed.createComponent(IgxPivotGridDelayedDataComponent);
            fixture.detectChanges();
            //await wait();
            await fixture.whenStable();

            const pivotGrid = fixture.componentInstance.pivotGrid;
            expect(pivotGrid.headerContainer).toBeUndefined();

            fixture.componentInstance.fetchData();
            fixture.detectChanges();
            await fixture.whenStable();

            const horizontalScroller = pivotGrid.headerContainer.getScroll();
            expect(horizontalScroller.scrollWidth).toBeGreaterThan(horizontalScroller.clientWidth);

            horizontalScroller.scrollLeft = horizontalScroller.scrollWidth;
            horizontalScroller.dispatchEvent(new Event('scroll'));
            await nextFrame();
            fixture.detectChanges();

            expect(pivotGrid.headerContainer.state.startIndex).toBeGreaterThan(0);
        });
    });

    describe('Destroy #pivotGrid', () => {
        let fixture: ComponentFixture<IgxPivotGridTestBaseComponent>;
        let pivotGrid: IgxPivotGridComponent;

        // Columns are created with the standalone createComponent; `destroy$` completes once their ref is destroyed.
        const trackDestroyed = (columns: IgxColumnComponent[]) => {
            const destroyed = new Set<IgxColumnComponent>();
            columns.forEach(col => col.destroy$.subscribe({ complete: () => destroyed.add(col) }));
            return destroyed;
        };

        const rowDimColumns = () => fixture.debugElement
            .queryAll(By.directive(IgxPivotRowDimensionContentComponent))
            .map(x => (x.componentInstance as IgxPivotRowDimensionContentComponent).rowDimensionColumn as IgxColumnComponent);

        // Column hierarchy plus the row dimension header columns.
        const generatedColumns = () => [...pivotGrid.columns, ...pivotGrid.dimensionDataColumns as IgxColumnComponent[]];

        beforeEach(async () => {
            fixture = TestBed.createComponent(IgxPivotGridTestBaseComponent);
            fixture.detectChanges();
            await fixture.whenStable();
            pivotGrid = fixture.componentInstance.pivotGrid;
        });

        it('should destroy replaced row dimension columns', () => {
            const oldColumns = rowDimColumns();
            const destroyed = trackDestroyed(oldColumns);
            expect(oldColumns.length).toBeGreaterThan(0);

            // Re-applying the configuration rebuilds the row records, so each row dimension column is replaced.
            pivotGrid.pivotConfiguration = { ...pivotGrid.pivotConfiguration };
            fixture.detectChanges();

            const newColumns = rowDimColumns();
            expect(newColumns.length).toBeGreaterThan(0);
            expect(newColumns.some(col => oldColumns.includes(col))).toBe(false);
            expect(destroyed.size).toBe(oldColumns.length);
            expect(trackDestroyed(newColumns).size).toBe(0);
        });

        it('should destroy row dimension columns with the grid', () => {
            const columns = rowDimColumns();
            const destroyed = trackDestroyed(columns);
            expect(columns.length).toBeGreaterThan(0);

            fixture.destroy();

            expect(destroyed.size).toBe(columns.length);
        });

        it('should destroy replaced generated columns', () => {
            const oldColumns = generatedColumns();
            const destroyed = trackDestroyed(oldColumns);
            expect(oldColumns.length).toBeGreaterThan(0);

            pivotGrid.notifyDimensionChange(true);
            fixture.detectChanges();

            const newColumns = generatedColumns();
            expect(newColumns.some(col => oldColumns.includes(col))).toBe(false);
            expect(destroyed.size).toBe(oldColumns.length);
            expect(trackDestroyed(newColumns).size).toBe(0);
        });

        it('should destroy generated columns with the grid', () => {
            const columns = generatedColumns();
            const destroyed = trackDestroyed(columns);
            expect(columns.length).toBeGreaterThan(0);

            fixture.destroy();

            expect(destroyed.size).toBe(columns.length);
        });
    });
});
