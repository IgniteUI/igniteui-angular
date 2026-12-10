import type { Mock } from "vitest";
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { IgxGridComponent } from './grid.component';
import { UIInteractions, nextFrame, wait } from '../../../test-utils/ui-interactions.spec';
import { GridFunctions } from '../../../test-utils/grid-functions.spec';
import { IgxGridAdvancedFilteringColumnGroupComponent, IgxGridAdvancedFilteringComponent, IgxGridExternalAdvancedFilteringComponent, IgxGridAdvancedFilteringBindingComponent, IgxGridAdvancedFilteringDynamicColumnsComponent, IgxGridAdvancedFilteringSerializedTreeComponent, IgxGridAdvancedFilteringWithToolbarComponent } from '../../../test-utils/grid-samples.spec';
import { IgxHierarchicalGridExportComponent, IgxHierarchicalGridTestBaseComponent, IgxHierGridExternalAdvancedFilteringComponent } from '../../../test-utils/hierarchical-grid-components.spec';
import { SampleTestData } from '../../../test-utils/sample-test-data.spec';
import { By } from '@angular/platform-browser';
import { QueryBuilderFunctions } from '../../../query-builder/src/query-builder/query-builder-functions.spec';
import { IFilteringEventArgs, IgxGridNavigationService, IgxGridToolbarAdvancedFilteringComponent } from 'igniteui-angular/grids/core';
import { changei18n, FilteringExpressionsTree, FilteringLogic, FormattedValuesFilteringStrategy, GridResourceStringsEN, IGridResourceStrings, IgxNumberFilteringOperand, IgxStringFilteringOperand } from 'igniteui-angular/core';
import { QueryBuilderSelectors } from 'igniteui-angular/query-builder/src/query-builder/query-builder.common';
import { IgxDateTimeEditorDirective } from 'igniteui-angular/directives';
import { IGridCreatedEventArgs, IgxHierarchicalGridComponent, IgxRowIslandComponent } from 'igniteui-angular/grids/hierarchical-grid';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ViewChild, inject, signal, viewChild } from '@angular/core';
import { IgxColumnComponent } from 'igniteui-angular/grids/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('IgxGrid - Advanced Filtering #grid - ', () => {
    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                IgxGridAdvancedFilteringColumnGroupComponent,
                IgxGridAdvancedFilteringComponent,
                IgxGridExternalAdvancedFilteringComponent,
                IgxGridAdvancedFilteringBindingComponent,
                IgxHierGridExternalAdvancedFilteringComponent,
                IgxGridAdvancedFilteringDynamicColumnsComponent,
                IgxGridAdvancedFilteringWithToolbarComponent,
                IgxHierarchicalGridTestBaseComponent,
                IgxHierarchicalGridExportComponent,
                IgxHGridRemoteOnDemandComponent,
                IgxGridAdvancedFilteringConditionalComponent
            ],
            providers: [
                IgxGridNavigationService
            ]
        }).compileComponents();
    });

    describe('General tests - ', () => {
        let fix: ComponentFixture<IgxGridAdvancedFilteringComponent>;
        let grid: IgxGridComponent;

        beforeEach(async () => {
            fix = TestBed.createComponent(IgxGridAdvancedFilteringComponent);
            grid = fix.componentInstance.grid;
            fix.detectChanges();
        });

        it('Should show/hide Advanced Filtering button in toolbar based on respective input.', async () => {
            // Verify Advanced Filtering button in toolbar is visible.
            let advFilterButton = GridFunctions.getAdvancedFilteringButton(fix);
            expect(advFilterButton !== null && advFilterButton !== undefined, 'Adv.Filter button is not visible.').toBe(true);

            grid.allowAdvancedFiltering = false;
            fix.detectChanges();

            // Verify Advanced Filtering button in toolbar is not visible.
            advFilterButton = GridFunctions.getAdvancedFilteringButton(fix);
            expect(advFilterButton !== null && advFilterButton !== undefined, 'Adv.Filter button is visible.').toBe(false);

            grid.allowAdvancedFiltering = true;
            fix.detectChanges();

            // Verify Advanced Filtering button in toolbar is visible.
            advFilterButton = GridFunctions.getAdvancedFilteringButton(fix);
            expect(advFilterButton !== null && advFilterButton !== undefined, 'Adv.Filter button is not visible.').toBe(true);
        });

        it('Should detach the Advanced Filtering dialog when the grid is destroyed while the dialog is opened.', async () => {
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();
            await fix.whenStable();
            expect(GridFunctions.getAdvancedFilteringComponent(fix)).not.toBeNull();

            fix.destroy();
            await nextFrame();

            expect(document.querySelector('.igx-advanced-filter')).toBeNull();
        });

        it('Should not warn about a wrong overlay id when the grid is destroyed while the dialog is opened - issue #17962', async () => {
            const conditionalFix = TestBed.createComponent(IgxGridAdvancedFilteringConditionalComponent);
            conditionalFix.detectChanges();
            await conditionalFix.whenStable();
            const warnSpy = vi.spyOn(console, 'warn');

            conditionalFix.componentInstance.grid()!.openAdvancedFilteringDialog();
            conditionalFix.detectChanges();
            await conditionalFix.whenStable();
            expect(document.querySelector('.igx-advanced-filter')).not.toBeNull();

            conditionalFix.componentInstance.showGrid.set(false);
            conditionalFix.detectChanges();
            await conditionalFix.whenStable();

            expect(conditionalFix.componentInstance.grid()).toBeUndefined();
            expect(document.querySelector('.igx-advanced-filter')).toBeNull();
            expect(warnSpy).not.toHaveBeenCalledWith('igxOverlay.detach was called with wrong id: ', expect.anything());
        });

        it('Should correctly initialize the Advanced Filtering dialog.', async () => {
            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            const advFilteringDialog = GridFunctions.getAdvancedFilteringComponent(fix);

            // Verify AF dialog is opened.
            expect(advFilteringDialog).not.toBeNull();
            expect(advFilteringDialog.querySelector('igx-query-builder')).not.toBeNull();

            // Verify there are not filters present and that the default text is shown.
            expect(grid.advancedFilteringExpressionsTree).toBeUndefined();
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 0, 0);

            // Close Advanced Filtering dialog.
            GridFunctions.clickAdvancedFilteringCancelButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify AF dialog is closed.
            expect(GridFunctions.getAdvancedFilteringComponent(fix)).toBeNull();
        });

        it('Should apply the query builder background and border radius to the Advanced Filtering dialog.', async () => {
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();
            await fix.whenStable();

            const dialog = GridFunctions.getAdvancedFilteringComponent(fix);
            const queryBuilder = dialog.querySelector('igx-query-builder');
            const dialogStyles = getComputedStyle(dialog);

            // The footer sits outside the query builder and shows the dialog's own background.
            expect(dialogStyles.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
            expect(dialogStyles.backgroundColor).toBe(getComputedStyle(queryBuilder).backgroundColor);
            expect(dialogStyles.borderTopLeftRadius).not.toBe('0px');
        });

        it('Should derive the Advanced Filtering dialog background from the grid background.', async () => {
            grid.nativeElement.style.setProperty('--ig-grid-background', 'rgb(255, 0, 0)');
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();
            await fix.whenStable();

            const dialog = GridFunctions.getAdvancedFilteringComponent(fix);
            expect(getComputedStyle(dialog).backgroundColor).toBe('rgb(255, 0, 0)');
        });

        it('Should open/close Advanced Filtering dialog through API.', async () => {
            // Open dialog through API.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Verify AF dialog is opened.
            expect(GridFunctions.getAdvancedFilteringComponent(fix)).not.toBeNull();

            // Close dialog through API.
            grid.closeAdvancedFilteringDialog(false);
            await fix.whenStable();
            fix.detectChanges();

            // Verify AF dialog is closed.
            expect(GridFunctions.getAdvancedFilteringComponent(fix)).toBeNull();
        });

        it('Should close Advanced Filtering dialog through API by respecting \'applyChanges\' argument.', async () => {
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 2); // Select 'Starts With' operator.
            let input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'ign', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Close dialog through API.
            grid.closeAdvancedFilteringDialog(true);
            await fix.whenStable();
            fix.detectChanges();

            // Verify AF dialog is closed.
            expect(GridFunctions.getAdvancedFilteringComponent(fix)).toBeNull();
            // Verify the filter changes are applied.
            expect(grid.filteredData.length).toEqual(2);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('Ignite UI for Angular');

            // Open the dialog again.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();
            // Edit the filter value.
            input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'some non-existing value', fix); // Type filter value.
            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Close dialog through API.
            grid.closeAdvancedFilteringDialog(false);
            await fix.whenStable();
            fix.detectChanges();

            // Verify AF dialog is closed.
            expect(GridFunctions.getAdvancedFilteringComponent(fix)).toBeNull();
            // Verify the filter changes are NOT applied.
            expect(grid.filteredData.length).toEqual(2);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('Ignite UI for Angular');
        });

        it('Should update the Advanced Filtering button in toolbar when (filtering)/(clear filtering).', async () => {
            // Verify that the advanced filtering button indicates there are no filters.
            let advFilterBtn = GridFunctions.getAdvancedFilteringButton(fix);
            expect(Array.from(advFilterBtn.children).some(c => (c as any).classList.contains('igx-adv-filter--column-number')), 'Button indicates there is active filtering.').toBe(false);

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'angular', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Apply the filters.
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            fix.detectChanges();

            // Verify that the advanced filtering button indicates there are filters.
            advFilterBtn = GridFunctions.getAdvancedFilteringButton(fix);
            expect(Array.from(advFilterBtn.children).some(c => (c as any).classList.contains('igx-adv-filter--column-number')), 'Button indicates there is no active filtering.').toBe(true);

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Clear the filters.
            GridFunctions.clickAdvancedFilteringClearFilterButton(fix);
            fix.detectChanges();

            // Close the dialog.
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            fix.detectChanges();

            // Verify that the advanced filtering button indicates there are no filters.
            advFilterBtn = GridFunctions.getAdvancedFilteringButton(fix);
            expect(Array.from(advFilterBtn.children).some(c => (c as any).classList.contains('igx-adv-filter--column-number')), 'Button indicates there is active filtering.').toBe(false);
        });

        it('The Clear/Cancel/Apply buttons type should be set to "button"', async () => {
            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Get Clear/Cancel/Apply buttons types.
            const clearButtonType = GridFunctions.getAdvancedFilteringClearFilterButton(fix).getAttributeNode('type').value;
            const cancelButtonType = GridFunctions.getAdvancedFilteringCancelButton(fix).getAttributeNode('type').value;
            const applyButtonType = GridFunctions.getAdvancedFilteringApplyButton(fix).getAttributeNode('type').value;

            const expectedButtonType = 'button';

            // Verify buttons type is set to "button".
            expect(clearButtonType, 'Clear button type is not "button"').toBe(expectedButtonType);
            expect(cancelButtonType, 'Cancel button type is not "button"').toBe(expectedButtonType);
            expect(applyButtonType, 'Apply button type is not "button"').toBe(expectedButtonType);
        });

        it('Should emit the filtering event when applying filters.', async () => {
            vi.spyOn(grid.filtering, 'emit');

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'angular', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Apply the filters.
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Ensure that filtering event was emitted with expected arguments
            expect(grid.filtering.emit).toHaveBeenCalledWith(expect.objectContaining({
                owner: grid,
                filteringExpressions: grid.advancedFilteringExpressionsTree,
                cancel: false
            }));
        });

        it('Should cancel filtering if cancel is set to true.', async () => {
            vi.spyOn(grid.filtering, 'emit').mockImplementation((args: IFilteringEventArgs) => {
                args.cancel = true;
            });

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'angular', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Apply the filters.
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Ensure that cancel flag is true
            expect(grid.filtering.emit).toHaveBeenCalled();
            const emittedArgs: IFilteringEventArgs = vi.mocked((grid.filtering.emit as Mock)).mock.lastCall[0];
            expect(emittedArgs.cancel).toBe(true);

            // Ensure that grid.filteredData is null
            expect(grid.filteredData).toEqual(null);
        });

        it('Should emit the filteringDone event when applying filters.', async () => {
            vi.spyOn(grid.filteringDone, 'emit');

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'angular', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Apply the filters.
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // filteringDone is emitted in a requestAnimationFrame callback
            await vi.waitFor(() => expect(grid.filteringDone.emit).toHaveBeenCalledWith(grid.advancedFilteringExpressionsTree));
            expect(grid.nativeElement.querySelector('.igx-adv-filter--column-number').textContent).toContain('1');
        });

        it('Applying/Clearing filter through the API should correctly update the UI and correctly show number of filtered columns', async () => {
            grid.height = '800px';
            fix.detectChanges();
            await fix.whenStable();

            // Verify the initial state of the grid and that no filters are present.
            expect(grid.filteredData).toBeNull();
            expect(grid.nativeElement.querySelector('.igx-adv-filter--column-number')).toBeNull();

            // Apply advanced filter through API.
            const tree = new FilteringExpressionsTree(FilteringLogic.And);
            tree.filteringOperands.push({
                fieldName: 'Downloads', searchVal: 100, condition: IgxNumberFilteringOperand.instance().condition('greaterThan'),
                conditionName: 'greaterThan'
            });
            const orTree = new FilteringExpressionsTree(FilteringLogic.Or);
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'angular', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'script', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            tree.filteringOperands.push(orTree);
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Verify the state of the grid after filtering.
            expect(grid.filteredData.length).toBe(2);
            expect(grid.nativeElement.querySelector('.igx-adv-filter--column-number').textContent).toContain('(2)');
            expect(GridFunctions.getExcelFilterIconFiltered(fix, 'ProductName')).toBeDefined();
            expect(GridFunctions.getExcelFilterIconFiltered(fix, 'Downloads')).toBeDefined();

            // Clear filters through API.
            grid.advancedFilteringExpressionsTree = null;
            fix.detectChanges();

            // Verify there are not filters present and that the default text is shown.
            expect(grid.advancedFilteringExpressionsTree).toBeNull();
            expect(grid.nativeElement.querySelector('.igx-adv-filter--column-number')).toBeNull();
        });

        it('Applying/Clearing filter through the API should correctly update the UI.', async () => {
            // Test prerequisites
            grid.height = '800px';
            fix.detectChanges();
            await fix.whenStable();

            // Verify the initial state of the grid and that no filters are present.
            expect(grid.filteredData).toBeNull();
            expect(grid.rowList.length).toBe(8);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('NetAdvantage');

            // Apply advanced filter through API.
            const tree = new FilteringExpressionsTree(FilteringLogic.And);
            tree.filteringOperands.push({
                fieldName: 'Downloads', searchVal: 100, condition: IgxNumberFilteringOperand.instance().condition('greaterThan'),
                conditionName: 'greaterThan'
            });
            const orTree = new FilteringExpressionsTree(FilteringLogic.Or);
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'angular', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'script', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            tree.filteringOperands.push(orTree);
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Verify the state of the grid after filtering.
            expect(grid.filteredData.length).toBe(2);
            expect(grid.rowList.length).toBe(2);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('Some other item with Script');

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Verify there is a root group with 'And' operator line and 2 children.
            const rootGroup = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix);
            expect(rootGroup).not.toBeNull();
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeRootGroupOperatorLine(fix) as HTMLElement, 'and');
            expect(QueryBuilderFunctions.getQueryBuilderTreeChildItems(rootGroup as HTMLElement).length).toBe(2);

            // Verify the content of the first child (expression) of the root group.
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [1], 'Downloads', 'Greater Than', '100');

            // Verify the content of the second child (group) of the root group.
            const group = QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [0]);
            expect(QueryBuilderFunctions.getQueryBuilderTreeChildItems(group as HTMLElement, false).length).toBe(2);
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0, 0], 'ProductName', 'Contains', 'angular');
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0, 1], 'ProductName', 'Contains', 'script');
            // Verify the operator line of the child group.
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeGroupOperatorLine(fix, [0]) as HTMLElement, 'or');

            // Close Advanced Filtering dialog.
            GridFunctions.clickAdvancedFilteringCancelButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Clear filters through API.
            grid.advancedFilteringExpressionsTree = null;
            fix.detectChanges();

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Verify there are not filters present and that the default text is shown.
            expect(grid.advancedFilteringExpressionsTree).toBeNull();
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 0, 0);
        });

        it('Applying/Clearing filter through the UI should correctly update the API.', async () => {
            // Test prerequisites
            grid.height = '800px';
            fix.detectChanges();
            await fix.whenStable();

            // Verify the initial state of the grid and that no filters are present.
            expect(grid.advancedFilteringExpressionsTree).toBeUndefined();
            expect(grid.filteredData).toBeNull();
            expect(grid.rowList.length).toBe(8);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('NetAdvantage');

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'script', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Apply the filters.
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the state of the grid after the filtering.
            expect(grid.advancedFilteringExpressionsTree !== null && grid.advancedFilteringExpressionsTree !== undefined).toBe(true);
            expect(grid.filteredData.length).toBe(2);
            expect(grid.rowList.length).toBe(2);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('Some other item with Script');

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            await fix.whenStable();
            fix.detectChanges();

            // Clear the filters.
            GridFunctions.clickAdvancedFilteringClearFilterButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify that no filters are present.
            expect(grid.advancedFilteringExpressionsTree).toBeNull();
            expect(grid.filteredData).toBeNull();
            expect(grid.rowList.length).toBe(8);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('NetAdvantage');
        });

        it('Should apply filters on Apply button click without prior Commit button click', async () => {
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 2); // Select 'Starts With' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'ign', fix); // Type filter value.

            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the filter results.
            expect(grid.filteredData.length).toEqual(2);
            expect(grid.rowList.length).toBe(2);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('Ignite UI for Angular');
        });

        it('Should close the dialog on Apply button click if not all expression inputs are set', async () => {
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the dialog is closed an no records are filtered
            expect(GridFunctions.getAdvancedFilteringComponent(fix)).toBeNull();
            expect(grid.filteredData).toBe(null);

            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.

            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            expect(GridFunctions.getAdvancedFilteringComponent(fix)).toBeNull();
            expect(grid.filteredData).toBe(null);

            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 2); // Select 'Starts With' operator.

            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            expect(GridFunctions.getAdvancedFilteringComponent(fix)).toBeNull();
            expect(grid.filteredData).toBe(null);
        });

        it('Column dropdown should contain only filterable columns.', async () => {
            // Make the 'Downloads', 'Released' and 'ReleaseDate' columns non-filterable.
            grid.getColumnByName('Downloads').filterable = false;
            grid.getColumnByName('Released').filterable = false;
            grid.getColumnByName('ReleaseDate').filterable = false;
            grid.cdr.detectChanges();
            await fix.whenStable();

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[0].nativeElement;

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Open column dropdown and verify that only filterable columns are present.
            QueryBuilderFunctions.clickQueryBuilderColumnSelect(fix);
            fix.detectChanges();
            const dropdownItems = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement);
            expect(dropdownItems.length).toBe(4);
            expect((dropdownItems[0] as HTMLElement).innerText).toBe('HeaderID');
            expect((dropdownItems[1] as HTMLElement).innerText).toBe('ProductName');
            expect((dropdownItems[2] as HTMLElement).innerText).toBe('Another Field');
            expect((dropdownItems[3] as HTMLElement).innerText).toBe('ReleaseTime');
        });

        it('Should scroll the adding buttons into view when the add icon of a chip is clicked.', async () => {
            // Apply advanced filter through API.
            const tree = new FilteringExpressionsTree(FilteringLogic.Or);
            for (let index = 0; index < 30; index++) {
                tree.filteringOperands.push({
                    fieldName: 'Downloads', searchVal: index, condition: IgxNumberFilteringOperand.instance().condition('equals'), conditionName: 'equals'
                });
            }
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Open Advanced Filtering dialog.
            GridFunctions.clickAdvancedFilteringButton(fix);
            fix.detectChanges();

            // Scroll to the top.
            const exprContainer = QueryBuilderFunctions.getQueryBuilderExpressionsContainer(fix);
            await fix.whenStable();
            exprContainer.scrollTop = 0;

            // Hover the last visible expression chip
            const expressionItem = fix.nativeElement.querySelectorAll(`.${QueryBuilderSelectors.FILTER_TREE_EXPRESSION_ITEM}`)[9];
            expressionItem.dispatchEvent(new MouseEvent('mouseenter'));
            await fix.whenStable();
            fix.detectChanges();

            // Click the add icon to display the adding buttons.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChipIcon(fix, [9], 'add');
            fix.detectChanges();
            await fix.whenStable();

            // Verify the adding buttons are in view.
            const addingButtons = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0);
            for (const addingButton of addingButtons) {
                verifyElementIsInExpressionsContainerView(fix, addingButton as HTMLElement);
            }
        });

        it('Should scroll the newly added expression into view when the respective add button is clicked.', async () => {
            // Apply advanced filter through API.
            const tree = new FilteringExpressionsTree(FilteringLogic.Or);
            for (let index = 0; index < 30; index++) {
                tree.filteringOperands.push({
                    fieldName: 'Downloads', searchVal: index, condition: IgxNumberFilteringOperand.instance().condition('equals'), conditionName: 'equals'
                });
            }
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Open Advanced Filtering dialog.
            GridFunctions.clickAdvancedFilteringButton(fix);
            fix.detectChanges();

            // Scroll to the top.
            const exprContainer = QueryBuilderFunctions.getQueryBuilderExpressionsContainer(fix);
            await fix.whenStable();
            exprContainer.scrollTop = 0;

            // Hover the previous to last visible expression chip.
            const expressionItem = fix.nativeElement.querySelectorAll(`.${QueryBuilderSelectors.FILTER_TREE_EXPRESSION_ITEM}`)[9];
            expressionItem.dispatchEvent(new MouseEvent('mouseenter'));
            await fix.whenStable();
            fix.detectChanges();

            // Click the add icon to display the adding buttons.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChipIcon(fix, [9], 'add');
            fix.detectChanges();
            await fix.whenStable();

            // Click the 'add condition' button.
            const addCondButton = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0)[0] as HTMLElement;
            addCondButton.click();
            fix.detectChanges();

            // Verify the edit mode container (the one with the editing inputs) is in view.
            verifyElementIsInExpressionsContainerView(fix, QueryBuilderFunctions.getQueryBuilderEditModeContainer(fix, false) as HTMLElement);
        });

        it('Should scroll to the expression when entering its edit mode.', async () => {
            // Apply advanced filter through API.
            const tree = new FilteringExpressionsTree(FilteringLogic.Or);
            for (let index = 0; index < 30; index++) {
                tree.filteringOperands.push({
                    fieldName: 'Downloads', searchVal: index, condition: IgxNumberFilteringOperand.instance().condition('equals'), conditionName: 'equals'
                });
            }
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Open Advanced Filtering dialog.
            GridFunctions.clickAdvancedFilteringButton(fix);
            fix.detectChanges();

            // Scroll to the top.
            const exprContainer = QueryBuilderFunctions.getQueryBuilderExpressionsContainer(fix);
            await fix.whenStable();
            exprContainer.scrollTop = 0;

            // Hover the last visible expression chip
            const expressionItem = fix.nativeElement.querySelectorAll(`.${QueryBuilderSelectors.FILTER_TREE_EXPRESSION_ITEM}`)[9];
            expressionItem.dispatchEvent(new MouseEvent('mouseenter'));
            await fix.whenStable();
            fix.detectChanges();

            // Click the chip to enter edit mode of the expression.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [9]);
            fix.detectChanges();
            await fix.whenStable();

            // Verify the edit mode container (the one with the editing inputs) is in view.
            verifyElementIsInExpressionsContainerView(fix, QueryBuilderFunctions.getQueryBuilderEditModeContainer(fix, false) as HTMLElement);
        });

        it('Should clear all conditions and groups when the \'clear filter\' button is clicked.', async () => {
            // Apply advanced filter through API.
            const tree = new FilteringExpressionsTree(FilteringLogic.And);
            tree.filteringOperands.push({
                fieldName: 'Downloads', searchVal: 100, condition: IgxNumberFilteringOperand.instance().condition('greaterThan'),
                conditionName: 'greaterThan'
            });
            const orTree = new FilteringExpressionsTree(FilteringLogic.Or);
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'angular', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'script', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            tree.filteringOperands.push(orTree);
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Verify there are filters in the dialog.
            expect(QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix)).not.toBeNull();

            // Clear the filters.
            GridFunctions.clickAdvancedFilteringClearFilterButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify there are no filters in the dialog.
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 0, 0);
        });

        it('Should keep edited conditions and groups inside AF dialog when applying and opening it again.', async () => {
            // Apply advanced filter through API.
            const tree = new FilteringExpressionsTree(FilteringLogic.And);
            tree.filteringOperands.push({
                fieldName: 'Downloads', searchVal: 100, condition: IgxNumberFilteringOperand.instance().condition('greaterThan'),
                conditionName: 'greaterThan'
            });
            const orTree = new FilteringExpressionsTree(FilteringLogic.Or);
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'angular', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'script', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            tree.filteringOperands.push(orTree);
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Verify the current filter state.
            expect(grid.filteredData.length).toBe(2);
            expect(grid.rowList.length).toBe(2);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('Some other item with Script');

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Verify the content of the first expression in the inner 'or' group.
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0, 0], 'ProductName', 'Contains', 'angular');

            // Edit the first expression in the inner 'or' group.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0, 0]); // Click the chip
            await fix.whenStable();
            fix.detectChanges();
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Apply the filters.
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the new current filter state.
            expect(grid.filteredData.length).toBe(3);
            expect(grid.rowList.length).toBe(3);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('NetAdvantage');

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Verify the content of the first expression in the inner 'or' group.
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0, 0], 'ProductName', 'Contains', 'a');
        });

        it('Should not keep changes over edited conditions and groups inside AF dialog when canceling and opening it again.', async () => {
            // Apply advanced filter through API.
            const tree = new FilteringExpressionsTree(FilteringLogic.And);
            tree.filteringOperands.push({
                fieldName: 'Downloads', searchVal: 100, condition: IgxNumberFilteringOperand.instance().condition('greaterThan'),
                conditionName: 'greaterThan'
            });
            const orTree = new FilteringExpressionsTree(FilteringLogic.Or);
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'angular', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            orTree.filteringOperands.push({
                fieldName: 'ProductName', searchVal: 'script', condition: IgxStringFilteringOperand.instance().condition('contains'),
                conditionName: 'contains',
                ignoreCase: true
            });
            tree.filteringOperands.push(orTree);
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Verify the current filter state.
            expect(grid.filteredData.length).toBe(2);
            expect(grid.rowList.length).toBe(2);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('Some other item with Script');

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Verify the content of the first expression in the inner 'or' group.
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0, 0], 'ProductName', 'Contains', 'angular');

            // Edit the first expression in the inner 'or' group.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0, 0]); // Click the chip
            await fix.whenStable();
            fix.detectChanges();
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Cancel the filters.
            GridFunctions.clickAdvancedFilteringCancelButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the new filter state remains unchanged.
            expect(grid.filteredData.length).toBe(2);
            expect(grid.rowList.length).toBe(2);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('Some other item with Script');

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Verify the content of the first expression in the inner 'or' group.
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0, 0], 'ProductName', 'Contains', 'angular');
        });

        it('Should not close the AF dialog when clicking outside of it.', async () => {
            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Verify that the Advanced Filtering dialog is opened.
            expect(GridFunctions.getAdvancedFilteringComponent(fix), 'Advanced Filtering dialog is not opened.').not.toBeNull();

            grid.nativeElement.click();
            await fix.whenStable();
            fix.detectChanges();

            // Verify that the Advanced Filtering dialog remains opened.
            expect(GridFunctions.getAdvancedFilteringComponent(fix), 'Advanced Filtering dialog is not opened.').not.toBeNull();
        });

        it('Should filter by cells formatted data when using FormattedValuesFilteringStrategy', async () => {
            const formattedStrategy = new FormattedValuesFilteringStrategy(['Downloads']);
            grid.filterStrategy = formattedStrategy;
            const downloadsFormatter = (val: number): number => {
                if (!val || val > 0 && val < 100) {
                    return 1;
                } else if (val >= 100 && val < 500) {
                    return 2;
                } else {
                    return 3;
                }
            };
            grid.columnList.get(2).formatter = downloadsFormatter;
            fix.detectChanges();

            grid.openAdvancedFilteringDialog();
            await fix.whenStable();
            fix.detectChanges();

            // Add root group.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Add a new expression
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 2); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '1', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            await fix.whenStable();
            fix.detectChanges();
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            const rows = GridFunctions.getRows(fix);
            expect(rows.length, 'Wrong filtered rows count').toEqual(3);
        });

        it('Should filter by cells formatted data when using FormattedValuesFilteringStrategy with rowData', async () => {
            const formattedStrategy = new FormattedValuesFilteringStrategy(['ProductName']);
            grid.filterStrategy = formattedStrategy;
            const anotherFieldFormatter = (value: any, rowData: any) => rowData.ID + ':' + value;
            grid.columnList.get(1).formatter = anotherFieldFormatter;
            fix.detectChanges();

            grid.openAdvancedFilteringDialog();
            await fix.whenStable();
            fix.detectChanges();

            // Add root group.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Add a new expression
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '1:', fix); // Type filter value.

            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            await fix.whenStable();
            fix.detectChanges();
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            const rows = GridFunctions.getRows(fix);
            expect(rows.length, 'Wrong filtered rows count').toEqual(1);
        });

        it('DateTime: Should set editorOptions.dateTimeFormat prop as inputFormat for the filter value editor', async () => {
            const releaseDateColumn = grid.getColumnByName('ReleaseDate');
            releaseDateColumn.dataType = 'dateTime';
            releaseDateColumn.editorOptions = {
                dateTimeFormat: 'dd-MM-yyyy HH:mm aaaaa'
            };
            fix.detectChanges();

            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[0].nativeElement;
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderColumnSelect(fix);
            fix.detectChanges();
            const dropdownItems = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement);
            expect((dropdownItems[4] as HTMLElement).innerText).toBe('ReleaseDate');

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 4); // Select 'ReleaseDate' column
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);

            const dateTimeEditor = fix.debugElement.query(By.directive(IgxDateTimeEditorDirective))
                .injector.get(IgxDateTimeEditorDirective);
            expect(dateTimeEditor.inputFormat.normalize('NFKC')).toMatch(releaseDateColumn.editorOptions.dateTimeFormat);
            expect(dateTimeEditor.displayFormat.normalize('NFKC')).toMatch(releaseDateColumn.pipeArgs.format);
            expect(dateTimeEditor.locale).toMatch(grid.locale);
        });

        it('DateTime: Should set pipeArgs.format as inputFormat for the filter editor if numeric and editorOptions.dateTimeFormat not set', async () => {
            const releaseDateColumn = grid.getColumnByName('ReleaseDate');
            releaseDateColumn.dataType = 'dateTime';
            releaseDateColumn.pipeArgs = {
                format: 'dd-MM-yyyy HH:mm aaaaa'
            };
            fix.detectChanges();

            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderColumnSelect(fix);
            fix.detectChanges();

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 4);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);

            const dateTimeEditor = fix.debugElement.query(By.directive(IgxDateTimeEditorDirective))
                .injector.get(IgxDateTimeEditorDirective);
            expect(dateTimeEditor.inputFormat.normalize('NFKC')).toMatch(releaseDateColumn.pipeArgs.format);
            expect(dateTimeEditor.displayFormat.normalize('NFKC')).toMatch(releaseDateColumn.pipeArgs.format);
        });

        it('Time: Should set editorOptions.dateTimeFormat prop as inputFormat for the filter value editor', async () => {
            const releaseTimeColumn = grid.getColumnByName('ReleaseTime');
            releaseTimeColumn.editorOptions = {
                dateTimeFormat: 'hh:mm'
            };
            fix.detectChanges();

            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderColumnSelect(fix);
            fix.detectChanges();

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 6);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);

            const dateTimeEditor = fix.debugElement.query(By.directive(IgxDateTimeEditorDirective))
                .injector.get(IgxDateTimeEditorDirective);
            expect(dateTimeEditor.inputFormat.normalize('NFKC')).toMatch(releaseTimeColumn.editorOptions.dateTimeFormat);
        });

        it('Time: Should set pipeArgs.format as inputFormat for the filter editor if numeric and editorOptions.dateTimeFormat not set', async () => {
            const releaseTimeColumn = grid.getColumnByName('ReleaseTime');
            releaseTimeColumn.pipeArgs = {
                format: 'hh:mm'
            };
            fix.detectChanges();

            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderColumnSelect(fix);
            fix.detectChanges();

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 6);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);

            const dateTimeEditor = fix.debugElement.query(By.directive(IgxDateTimeEditorDirective))
                .injector.get(IgxDateTimeEditorDirective);
            expect(dateTimeEditor.inputFormat.normalize('NFKC')).toMatch(releaseTimeColumn.pipeArgs.format);
        });

        it('should handle advanced filtering correctly when grid columns and data are dynamically changed', async () => {
            const fixture = TestBed.createComponent(IgxGridAdvancedFilteringDynamicColumnsComponent);
            grid = fixture.componentInstance.grid;
            fixture.detectChanges();

            expect(grid.filteredData).toBeNull();
            expect(grid.rowList.length).toBe(8);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('NetAdvantage');

            // Open Advanced Filtering dialog
            GridFunctions.clickAdvancedFilteringButton(fixture);
            fixture.detectChanges();

            // Click the initial 'Add Condition' button
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fixture, 0);
            await fixture.whenStable();
            fixture.detectChanges();

            // Populate edit inputs
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fixture, 1);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fixture, 2);
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fixture).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'ign', fixture);

            // Commit the populated expression
            clickQueryBuilderExpressionCommitButton(fixture);
            fixture.detectChanges();

            // Apply the filters
            GridFunctions.clickAdvancedFilteringApplyButton(fixture);
            fixture.detectChanges();

            // Verify the filter results
            expect(grid.filteredData.length).toEqual(2);
            expect(grid.rowList.length).toBe(2);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
            expect(GridFunctions.getCurrentCellFromGrid(grid, 1, 1).value).toBe('Ignite UI for Angular');

            // Change the grid's columns collection
            fixture.componentInstance.columns = [
                { field: 'ID', header: 'ID', width: '200px', type: 'string' },
                { field: 'CompanyName', header: 'Company Name', width: '200px', type: 'string' },
                { field: 'ContactName', header: 'Contact Name', width: '200px', type: 'string' },
                { field: 'ContactTitle', header: 'Contact Title', width: '200px', type: 'string' },
                { field: 'City', header: 'City', width: '200px', type: 'string' },
                { field: 'Country', header: 'Country', width: '200px', type: 'string' },
            ];
            fixture.detectChanges();
            await fixture.whenStable();

            // Change the grid's data collection
            grid.data = SampleTestData.contactInfoDataFull();
            fixture.detectChanges();
            await fixture.whenStable();

            // Spy for error messages in the console
            const consoleSpy = vi.spyOn(console, 'error');

            // Open Advanced Filtering dialog
            GridFunctions.clickAdvancedFilteringButton(fixture);
            fixture.detectChanges();
            await fixture.whenStable();

            // Verify the filters are cleared
            expect(grid.filteredData).toEqual([]);
            expect(grid.rowList.length).toBe(0);

            // Check for error messages in the console
            expect(consoleSpy).not.toHaveBeenCalled();
        });
    });

    describe('Advanced filtering with toolbar', () => {
        let fix: ComponentFixture<IgxGridAdvancedFilteringWithToolbarComponent>;
        let grid: IgxGridComponent;

        beforeEach(async () => {
            fix = TestBed.createComponent(IgxGridAdvancedFilteringWithToolbarComponent);
            grid = fix.componentInstance.grid;
            fix.detectChanges();
        });

        it('Should update toolbar when advancedFilteringExpressionsTreeChange emits a new value', async () => {
            // Set initial filtering expressions tree
            const tree = new FilteringExpressionsTree(FilteringLogic.And);
            tree.filteringOperands.push({
                fieldName: 'ProductName',
                condition: IgxStringFilteringOperand.instance().condition('contains'),
                searchVal: 'angular',
                ignoreCase: true
            });

            // Apply the initial filtering tree
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Create a new filtering tree with more filters
            const updatedTree = new FilteringExpressionsTree(FilteringLogic.And);
            updatedTree.filteringOperands.push({
                fieldName: 'Downloads',
                condition: IgxStringFilteringOperand.instance().condition('equals'),
                searchVal: 10,
                ignoreCase: true
            });
            updatedTree.filteringOperands.push({
                fieldName: 'ProductName',
                condition: IgxStringFilteringOperand.instance().condition('contains'),
                searchVal: 'angular',
                ignoreCase: true
            });
            updatedTree.filteringOperands.push({
                fieldName: 'Category',
                condition: IgxStringFilteringOperand.instance().condition('equals'),
                searchVal: 'electronics',
                ignoreCase: false
            });

            // Update the filtering expressions tree
            grid.advancedFilteringExpressionsTree = updatedTree;
            fix.detectChanges();

            // Verify the correct number of filters
            const toolbarDebugElement = fix.debugElement.query(By.directive(IgxGridToolbarAdvancedFilteringComponent));
            const toolbarComponent = toolbarDebugElement.componentInstance as IgxGridToolbarAdvancedFilteringComponent;
            const numberOfFilters = (toolbarComponent as any).numberOfColumns;

            expect(grid.advancedFilteringExpressionsTree.filteringOperands.length).toEqual(3);
            expect(numberOfFilters).toEqual(3);
        });
    });

    describe('Localization - ', () => {
        it('Should correctly change resource strings for Advanced Filtering dialog.', async () => {
            const fix = TestBed.createComponent(IgxGridAdvancedFilteringComponent);
            const grid: IgxGridComponent = fix.componentInstance.grid;
            const myResourceStrings: IGridResourceStrings = {
                igx_grid_filter_operator_and: 'My and',
                igx_grid_filter_operator_or: 'My or',
                igx_grid_advanced_filter_title: 'My advanced filter',
                igx_grid_advanced_filter_end_group: 'My end group',
                igx_grid_advanced_filter_create_and_group: 'My create and group',
                igx_grid_advanced_filter_and_label: 'My and',
                igx_grid_advanced_filter_or_label: 'My or',
                igx_grid_advanced_filter_add_condition: 'Add my condition',
                igx_grid_advanced_filter_add_condition_root: 'My condition',
                igx_grid_advanced_filter_add_group_root: 'My group',
                igx_grid_advanced_filter_add_group: 'Add my group',
                igx_grid_advanced_filter_ungroup: 'My ungroup',
                igx_grid_advanced_filter_switch_group: 'My switch to {0}',
                igx_grid_advanced_filter_delete_filters: 'My delete filters'
            };

            grid.resourceStrings = {
                ...grid.resourceStrings,
                ...myResourceStrings
            };

            const tree = new FilteringExpressionsTree(FilteringLogic.And);
            tree.filteringOperands.push({
                fieldName: 'ProductName',
                condition: IgxStringFilteringOperand.instance().condition('contains'),
                searchVal: 'angular',
                ignoreCase: true
            });

            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Open Advanced Filtering dialog.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            expect(QueryBuilderFunctions.getQueryBuilderHeaderText(fix).trim()).toBe('My advanced filter');
            expect((QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0)[0] as HTMLElement).querySelector('span').innerText)
                .toBe('My condition');
            expect((QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0)[1] as HTMLElement).querySelector('span').innerText)
                .toBe('My group');

            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            const groupDDLItems = QueryBuilderFunctions.getQueryBuilderGroupContextMenuDropDownItems(fix);
            expect(groupDDLItems[0].innerText).toBe('My switch to MY OR');
            expect(groupDDLItems[1].innerText).toBe('My ungroup');

            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Hover the condition chip to show the add button
            const expressionItem = fix.nativeElement.querySelectorAll(`.${QueryBuilderSelectors.FILTER_TREE_EXPRESSION_ITEM}`)[0];
            expressionItem.dispatchEvent(new MouseEvent('mouseenter'));
            await fix.whenStable();
            fix.detectChanges();

            // Click the add icon to display the adding buttons and verify their content.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChipIcon(fix, [0], 'add');
            fix.detectChanges();
            await fix.whenStable();

            const addingButtons: any = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0);
            expect(addingButtons[0].innerText).toBe('add\nMy condition');
            expect(addingButtons[1].innerText).toBe('add\nMy group');
        });

        it('Should update the opened Advanced Filtering dialog when the resource strings change globally.', async () => {
            const fix = TestBed.createComponent(IgxGridAdvancedFilteringComponent);
            const grid: IgxGridComponent = fix.componentInstance.grid;
            const tree = new FilteringExpressionsTree(FilteringLogic.And);
            tree.filteringOperands.push({
                fieldName: 'ProductName',
                condition: IgxStringFilteringOperand.instance().condition('contains'),
                searchVal: 'angular',
                ignoreCase: true
            });
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            grid.openAdvancedFilteringDialog();
            fix.detectChanges();
            const getAddConditionButtonText = () =>
                (QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0)[0] as HTMLElement).querySelector('span').innerText;
            expect(getAddConditionButtonText()).toBe('Condition');

            try {
                // The dialog passes the grid's advanced filtering strings to the query builder as custom strings,
                // which the query builder does not refresh by itself.
                changei18n({ igx_grid_advanced_filter_add_condition_root: 'Bedingung' });
                fix.detectChanges();

                expect(getAddConditionButtonText()).toBe('Bedingung');
            } finally {
                changei18n(GridResourceStringsEN);
            }
        });
    });

    describe('Column groups - ', () => {
        let fix;
        let grid: IgxGridComponent;
        beforeEach(async () => {
            fix = TestBed.createComponent(IgxGridAdvancedFilteringColumnGroupComponent);
            grid = fix.componentInstance.grid;
            fix.detectChanges();
        });

        it('Should not display column groups in advanced filtering dialog.', async () => {
            // Open dialog through API.
            grid.openAdvancedFilteringDialog();
            fix.detectChanges();

            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[0].nativeElement;

            // Click the initial 'Add Condition' button.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Open column dropdown and verify that there are no column groups present.
            QueryBuilderFunctions.clickQueryBuilderColumnSelect(fix);
            fix.detectChanges();
            const dropdownValues = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement).map((x: any) => x.innerText);
            const expectedValues = ['ID', 'ProductName', 'Downloads', 'Released', 'ReleaseDate', 'Another Field', 'DateTimeCreated'];
            expect(expectedValues).toEqual(dropdownValues);
        });
    });

    describe('External - ', () => {
        let fix;
        let grid: IgxGridComponent;
        beforeEach(async () => {
            fix = TestBed.createComponent(IgxGridExternalAdvancedFilteringComponent);
            grid = fix.componentInstance.grid;
            fix.detectChanges();
        });

        it('Should allow hosting Advanced Filtering dialog outside of the grid.', async () => {
            // Add a root 'and' group.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 2); // Select 'Downloads' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 2); // Select 'Greater Than' operator.
            let input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '100', fix); // Type filter value.
            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Add new expression to the root group.
            const addExpressionBtn = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0)[0] as HTMLElement;
            addExpressionBtn.click();
            await fix.whenStable();
            fix.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'ignite', fix); // Type filter value.
            // Commit the populated expression.
            clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Apply the filters.
            GridFunctions.clickAdvancedFilteringApplyButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the state of the grid after the filtering.
            expect(grid.advancedFilteringExpressionsTree).toBeTruthy();
            expect(grid.filteredData.length).toBe(1);
            expect(grid.rowList.length).toBe(1);
            expect(GridFunctions.getCurrentCellFromGrid(grid, 0, 1).value).toBe('Ignite UI for JavaScript');
        });

        it('Should allow hosting Advanced Filtering dialog outside of the hierarchical grid without any console errors.', async () => {
            fix = TestBed.createComponent(IgxHierGridExternalAdvancedFilteringComponent);
            const hgrid: IgxHierarchicalGridComponent = fix.componentInstance.hgrid;
            fix.detectChanges();
            vi.spyOn(console, 'error');

            const advFilterDialog = fix.nativeElement.querySelector('.igx-advanced-filter');
            const applyFilterButton: any = Array.from(advFilterDialog.querySelectorAll('button'))
                .find((b: any) => b.innerText.toLowerCase() === 'apply');

            applyFilterButton.click();
            await fix.whenStable();
            fix.detectChanges();

            UIInteractions.simulatePointerEvent('pointerenter', hgrid.nativeElement.querySelectorAll('igx-hierarchical-grid-cell')[0], 5, 5);
            fix.detectChanges();

            expect(console.error).not.toHaveBeenCalled();
        });

    });

    describe('Expression tree bindings - ', () => {
        let fix;
        let grid: IgxGridComponent;
        beforeEach(async () => {
            fix = TestBed.createComponent(IgxGridAdvancedFilteringBindingComponent);
            fix.detectChanges();
            grid = fix.componentInstance.grid;
        });

        it('should correctly filter with \'advancedFilteringExpressionsTree\' binding', async () => {
            // Verify initially filtered in Advanced Filtering - 'Downloads > 200'
            expect(grid.filteredData.length).toEqual(3);
            expect(grid.rowList.length).toBe(3);

            // Verify filtering expressions tree binding state
            expect(grid.advancedFilteringExpressionsTree).toBe(fix.componentInstance.filterTree);

            // Clear filter
            grid.advancedFilteringExpressionsTree = null;
            fix.detectChanges();

            // Verify filtering expressions tree binding state
            expect(grid.advancedFilteringExpressionsTree).toBe(fix.componentInstance.filterTree);

            // Verify no filtered data
            expect(grid.filteredData).toBe(null);
            expect(grid.rowList.length).toBe(8);
        });

        it('should correctly set filteredData if advancedFilteringExpressionsTree is empty', async () => {
            // Verify filtering expressions tree binding state
            expect(grid.advancedFilteringExpressionsTree).toBe(fix.componentInstance.filterTree);

            const tree = new FilteringExpressionsTree(FilteringLogic.And);
            tree.filteringOperands = [];

            // Clear filter
            grid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Verify filtering expressions tree binding state
            expect(grid.advancedFilteringExpressionsTree).toBe(tree);

            // Verify no filtered data
            expect(grid.filteredData).toBe(null);
        });

    });

    describe('Expression tree rehydration - ', () => {
        let fix: ComponentFixture<IgxGridAdvancedFilteringSerializedTreeComponent>;
        let grid: IgxGridComponent;

        beforeEach(async () => {
            fix = TestBed.createComponent(IgxGridAdvancedFilteringSerializedTreeComponent);
            grid = fix.componentInstance.grid;
            fix.detectChanges();
        });

        it('should correctly filter with a deserialized expression tree.', async () => {
            const errorSpy = vi.spyOn(console, 'error');

            expect(errorSpy).not.toHaveBeenCalled();

            // Verify filtered data
            expect(grid.filteredData.length).toEqual(3);
            expect(grid.rowList.length).toBe(3);
        });

        it('should correctly filter with a declared IFilteringExpressionsTree object.', async () => {
            const errorSpy = vi.spyOn(console, 'error');
            fix.componentInstance.grid.advancedFilteringExpressionsTree = fix.componentInstance.filterTreeObject;
            fix.detectChanges();
            expect(errorSpy).not.toHaveBeenCalled();

            // Verify filtered data
            expect(grid.filteredData.length).toEqual(2);
            expect(grid.rowList.length).toBe(2);
        });

        it('should correctly filter when binding to a declared IFilteringExpressionsTree object.', async () => {
            const errorSpy = vi.spyOn(console, 'error');
            fix.componentInstance.filterTree = fix.componentInstance.filterTreeObject;
            fix.detectChanges();

            expect(errorSpy).not.toHaveBeenCalled();

            // Verify filtered data
            expect(grid.filteredData.length).toEqual(2);
            expect(grid.rowList.length).toBe(2);
        });
    });

    describe('Hierarchical grid advanced filtering - ', () => {
        let fix: ComponentFixture<IgxHierarchicalGridTestBaseComponent>;
        let hgrid: IgxHierarchicalGridComponent;

        beforeEach(async () => {
            fix = TestBed.createComponent(IgxHierarchicalGridTestBaseComponent);
            hgrid = fix.componentInstance.hgrid;
            hgrid.allowAdvancedFiltering = true;
            fix.detectChanges();

            // Open Advanced Filtering dialog.
            hgrid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Click the initial 'Add Condition' button of the query builder.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();
        });

        it(`Should have 'In'/'Not-In' operators for fields with chilld entities.`, async () => {
            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'ID' column.

            // Open the operator dropdown and verify they are 'string' specific + 'In'/'Not In'.
            QueryBuilderFunctions.clickQueryBuilderOperatorSelect(fix);
            fix.detectChanges();
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[0].nativeElement;
            const dropdownValues: string[] = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement).map((x: any) => x.innerText);
            const expectedValues = ['Contains', 'Does Not Contain', 'Starts With', 'Ends With', 'Equals',
                'Does Not Equal', 'Empty', 'Not Empty', 'Null', 'Not Null', 'In', 'Not In'];
            expect(dropdownValues).toEqual(expectedValues);

            // Close Advanced Filtering dialog.
            hgrid.closeAdvancedFilteringDialog(false);
            await fix.whenStable();
            fix.detectChanges();
        });

        it(`Should NOT have 'In'/'Not-In' operators for fields without chilld entities.`, async () => {
            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'ID' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 10); // Select 'In' operator.

            // Select entity in nested level
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0, 1);
            // Populate edit inputs on level 1.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0, 1); // Select 'ID' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 11, 1); // Select 'Not In' operator.

            // Select entity in nested level
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0, 2);
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0, 2); // Select 'ID' column.
            // Open the operator dropdown and verify they are 'string' specific + 'In'/'Not In'.
            QueryBuilderFunctions.clickQueryBuilderOperatorSelect(fix, 2);
            fix.detectChanges();
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[2].nativeElement;
            const dropdownValues: string[] = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement).map((x: any) => x.innerText);
            const expectedValues = ['Contains', 'Does Not Contain', 'Starts With', 'Ends With', 'Equals',
                'Does Not Equal', 'Empty', 'Not Empty', 'Null', 'Not Null'];
            expect(dropdownValues).toEqual(expectedValues);

            // Close Advanced Filtering dialog.
            hgrid.closeAdvancedFilteringDialog(false);
            await fix.whenStable();
            fix.detectChanges();
        });

        it('Should have correct entities depending on the hierarchy level.', async () => {
            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'ID' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 10); // Select 'In' operator.

            QueryBuilderFunctions.clickQueryBuilderEntitySelect(fix, 1);
            fix.detectChanges();
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[1].nativeElement;
            const dropdownValues: string[] = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement).map((x: any) => x.innerText);
            const expectedValues = ['childData'];
            expect(dropdownValues).toEqual(expectedValues);

            // Close Advanced Filtering dialog.
            hgrid.closeAdvancedFilteringDialog(false);
            await fix.whenStable();
            fix.detectChanges();
        });

        it(`Should apply 'In'/'Not-In' operators for each level properly.`, async () => {
            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'ID' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 10); // Select 'In' operator.
            await fix.whenStable();
            fix.detectChanges();

            // When there is one entity, it should be selected by default
            const entityInputGroup = QueryBuilderFunctions.getQueryBuilderEntitySelect(fix, 1).querySelector('input');
            expect(entityInputGroup.value).toBe('childData');

            const fieldInputGroup = QueryBuilderFunctions.getQueryBuilderFieldsCombo(fix, 1).querySelector('input');
            expect(fieldInputGroup.value).toBe('ID');

            // Click the initial 'Add Condition' button.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();
            // Populate edit inputs on level 1.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0, 1); // Select 'ID' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0, 1); // Select 'Contains' operator.

            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix, false, 1).querySelector('input');
            // Type Value
            UIInteractions.clickAndSendInputElementValue(input, '39');
            await fix.whenStable();
            fix.detectChanges();

            clickQueryBuilderExpressionCommitButton(fix, 1);
            fix.detectChanges();
            clickQueryBuilderExpressionCommitButton(fix, 0);
            fix.detectChanges();
            // Close Advanced Filtering dialog.
            hgrid.closeAdvancedFilteringDialog(true);
            await fix.whenStable();
            fix.detectChanges();

            // Veify grid data
            expect(hgrid.filteredData.length).toEqual(5);
            expect(hgrid.rowList.length).toBe(5);
        });

        it(`Should have correct return fields in the child query when there are multiple child entities.`, async () => {
            const fixture = TestBed.createComponent(IgxHierarchicalGridExportComponent);
            const hierarchicalGrid = fixture.componentInstance.hGrid;
            fixture.componentInstance.shouldDisplayArtist = true;
            hierarchicalGrid.allowAdvancedFiltering = true;
            fixture.detectChanges();

            hierarchicalGrid.openAdvancedFilteringDialog();
            fixture.detectChanges();

            // Click the initial 'Add Condition' button.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fixture, 0);
            await fixture.whenStable();
            fixture.detectChanges();
            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fixture, 0); // Select 'Artist' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fixture, 10); // Select 'In' operator.
            await fixture.whenStable();
            fixture.detectChanges();

            await QueryBuilderFunctions.selectEntityInEditModeExpression(fixture, 0, 1);
            await fixture.whenStable();
            fixture.detectChanges();

            const fieldInputGroup = QueryBuilderFunctions.getQueryBuilderFieldsCombo(fixture, 1).querySelector('input');
            expect(fieldInputGroup.value).toBe('Artist');
        });

        it('Should correctly apply filtering expressions tree to the hgrid component through API.', async () => {
            // Close Advanced Filtering dialog.
            hgrid.closeAdvancedFilteringDialog(false);
            await fix.whenStable();
            fix.detectChanges();
            // Spy for error messages in the console
            const consoleSpy = vi.spyOn(console, 'error');
            // Apply advanced filter through API.
            const innerTree = new FilteringExpressionsTree(0, undefined, 'childData', ['ID']);
            innerTree.filteringOperands.push({
                fieldName: 'ID',
                ignoreCase: false,
                conditionName: IgxStringFilteringOperand.instance().condition('contains').name,
                searchVal: '39'
            });

            const tree = new FilteringExpressionsTree(0, undefined, 'rootData', ['ID']);
            tree.filteringOperands.push({
                fieldName: 'ID',
                conditionName: IgxStringFilteringOperand.instance().condition('inQuery').name,
                ignoreCase: false,
                searchTree: innerTree
            });

            hgrid.advancedFilteringExpressionsTree = tree;
            fix.detectChanges();

            // Check for error messages in the console
            expect(consoleSpy).not.toHaveBeenCalled();
            expect(hgrid.filteredData.length).toBe(5);
        });

        it('Should correctly apply JSON filtering expressions tree to the hgrid correctly.', async () => {
            // Close Advanced Filtering dialog.
            hgrid.closeAdvancedFilteringDialog(false);
            await fix.whenStable();
            fix.detectChanges();
            // Spy for error messages in the console
            const consoleSpy = vi.spyOn(console, 'error');

            const innerTree = new FilteringExpressionsTree(0, undefined, 'childData', ['ID']);
            innerTree.filteringOperands.push({
                fieldName: 'ID',
                ignoreCase: false,
                conditionName: IgxStringFilteringOperand.instance().condition('contains').name,
                searchVal: '39'
            });

            const tree = new FilteringExpressionsTree(0, undefined, 'rootData', ['ID']);
            tree.filteringOperands.push({
                fieldName: 'ID',
                conditionName: IgxStringFilteringOperand.instance().condition('inQuery').name,
                ignoreCase: false,
                searchTree: innerTree
            });

            hgrid.advancedFilteringExpressionsTree = JSON.parse(JSON.stringify(tree));
            fix.detectChanges();

            // Check for error messages in the console
            expect(consoleSpy).not.toHaveBeenCalled();
            expect(hgrid.filteredData.length).toBe(5);
        });

        it('Should have proper fields in UI when schema is defined with load on demand.', async () => {
            const fixture = TestBed.createComponent(IgxHGridRemoteOnDemandComponent);
            const hierarchicalGrid = fixture.componentInstance.instance;
            hierarchicalGrid.allowAdvancedFiltering = true;
            hierarchicalGrid.schema = [
                {
                    name: 'rootLevel',
                    fields: [
                        { field: 'ID', dataType: 'string' },
                        { field: 'ChildLevels', dataType: 'number' },
                        { field: 'ProductName', dataType: 'string' },
                        { field: 'Col1', dataType: 'number' },
                        { field: 'Col2', dataType: 'number' },
                        { field: 'Col3', dataType: 'number' }
                    ],
                    childEntities: [
                        {
                            name: 'childData',
                            fields: [
                                { field: 'ID', dataType: 'string' },
                                { field: 'ProductName', dataType: 'string' }
                            ],
                            childEntities: [
                                {
                                    name: 'childData2',
                                    fields: [
                                        { field: 'ID', dataType: 'string' },
                                        { field: 'ProductName', dataType: 'string' }
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ];
            fixture.detectChanges();

            hierarchicalGrid.openAdvancedFilteringDialog();
            fixture.detectChanges();

            // Click the initial 'Add Condition' button.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fixture, 0);
            await fixture.whenStable();
            fixture.detectChanges();
            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fixture, 0); // Select 'ID' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fixture, 10); // Select 'In' operator.
            await fixture.whenStable();
            fixture.detectChanges();

            const entityInputGroup = QueryBuilderFunctions.getQueryBuilderEntitySelect(fixture, 1).querySelector('input');
            expect(entityInputGroup.value).toBe('childData');

            const fieldInputGroup = QueryBuilderFunctions.getQueryBuilderFieldsCombo(fixture, 1).querySelector('input');
            expect(fieldInputGroup.value).toBe('ID');

            // Verify entities
            QueryBuilderFunctions.clickQueryBuilderEntitySelect(fixture, 1);
            fixture.detectChanges();
            const queryBuilderElement: HTMLElement = fixture.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[1].nativeElement;
            let dropdownValues: string[] = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement).map((x: any) => x.innerText);
            let expectedValues = ['childData'];
            expect(dropdownValues).toEqual(expectedValues);

            // Verify return fileds
            QueryBuilderFunctions.clickQueryBuilderFieldsCombo(fixture, 1);
            fixture.detectChanges();
            await wait();
            fixture.detectChanges();
            // The entity drop-down is closed (and its overlay content removed) when the fields one opens
            dropdownValues = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement, 0).map((x: any) => x.innerText);
            expectedValues = ['ID', 'ProductName'];
            expect(dropdownValues).toEqual(expectedValues);
        });

        it('Should have proper fields in UI when auto-generated child data is loaded on demand without a schema.', async () => {
            const fixture = TestBed.createComponent(IgxHGridAutoGenerateOnDemandComponent);
            const hierarchicalGrid = fixture.componentInstance.hGrid;
            hierarchicalGrid.allowAdvancedFiltering = true;
            fixture.detectChanges();

            // There is no child data yet, but the child entities are generated from the row islands.
            const [childEntity] = hierarchicalGrid.schema[0].childEntities;
            expect(childEntity.name).toBe('childData');
            expect(childEntity.fields).toEqual([]);
            expect(childEntity.childEntities.map(e => e.name)).toEqual(['childData2']);

            // Load the child data on demand.
            hierarchicalGrid.expandRow('0');
            fixture.detectChanges();
            await fixture.componentInstance.childDataLoaded;
            fixture.detectChanges();
            await fixture.whenStable();

            hierarchicalGrid.openAdvancedFilteringDialog();
            fixture.detectChanges();

            // Click the initial 'Add Condition' button.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fixture, 0);
            await fixture.whenStable();
            fixture.detectChanges();
            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fixture, 0); // Select 'ID' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fixture, 10); // Select 'In' operator.
            await fixture.whenStable();
            fixture.detectChanges();

            const entityInputGroup = QueryBuilderFunctions.getQueryBuilderEntitySelect(fixture, 1).querySelector('input');
            expect(entityInputGroup.value).toBe('childData');

            // Verify return fields
            const queryBuilderElement: HTMLElement = fixture.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[1].nativeElement;
            QueryBuilderFunctions.clickQueryBuilderFieldsCombo(fixture, 1);
            fixture.detectChanges();
            const dropdownValues = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement, 0).map((x: any) => x.innerText);
            expect(dropdownValues).toEqual(['ID', 'ProductName', 'Price']);
        });

        it('Should correctly change resource strings for hierarchical Advanced Filtering dialog.', async () => {
            hgrid.closeAdvancedFilteringDialog(false);
            await fix.whenStable();
            fix.detectChanges();

            const innerTree = new FilteringExpressionsTree(0, undefined, 'childData', ['ID']);
            innerTree.filteringOperands.push({
                fieldName: 'ID',
                ignoreCase: false,
                conditionName: IgxStringFilteringOperand.instance().condition('contains').name,
                searchVal: '39'
            });

            const tree = new FilteringExpressionsTree(0, undefined, 'rootData', ['ID']);
            tree.filteringOperands.push({
                fieldName: 'ID',
                conditionName: IgxStringFilteringOperand.instance().condition('inQuery').name,
                ignoreCase: false,
                searchTree: innerTree
            });

            hgrid.advancedFilteringExpressionsTree = tree;

            const myResourceStrings: IGridResourceStrings = {
                igx_grid_filter_operator_and: 'My and',
                igx_grid_filter_operator_or: 'My or',
                igx_grid_advanced_filter_title: 'My advanced filter',
                igx_grid_advanced_filter_end_group: 'My end group',
                igx_grid_advanced_filter_create_and_group: 'My create and group',
                igx_grid_advanced_filter_and_label: 'My and',
                igx_grid_advanced_filter_or_label: 'My or',
                igx_grid_advanced_filter_add_condition: 'Add my condition',
                igx_grid_advanced_filter_add_condition_root: 'My condition',
                igx_grid_advanced_filter_add_group_root: 'My group',
                igx_grid_advanced_filter_add_group: 'Add my group',
                igx_grid_advanced_filter_ungroup: 'My ungroup',
                igx_grid_advanced_filter_switch_group: 'My switch to {0}',
                igx_grid_advanced_filter_delete_filters: 'My delete filters',
                igx_grid_advanced_filter_from_label: 'My from',
                igx_grid_advanced_filter_query_value_placeholder: 'My sub-query results',
                igx_grid_advanced_filter_select_entity: 'Select my entity',
                igx_grid_advanced_filter_select_return_field_single: 'Select my return fields',
                igx_grid_filter_in: 'My In',
                igx_grid_filter_notIn: 'My Not In'
            };

            hgrid.resourceStrings = {
                ...hgrid.resourceStrings,
                ...myResourceStrings
            };

            fix.detectChanges();

            // Open Advanced Filtering dialog.
            hgrid.openAdvancedFilteringDialog();
            fix.detectChanges();

            // Open up the sub-query
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            const valueInput: any = QueryBuilderFunctions.getQueryBuilderValueInput(fix);
            expect(valueInput.querySelector('input').placeholder).toBe('My sub-query results');

            const entitySelect = QueryBuilderFunctions.getQueryBuilderEntitySelect(fix, 1);
            const selectLabel = entitySelect.previousElementSibling as HTMLSpanElement;
            expect(selectLabel.innerText).toBe('My from');
            expect(entitySelect.querySelector('input').placeholder).toBe('Select my entity');
            const fieldsCombo = QueryBuilderFunctions.getQueryBuilderFieldsCombo(fix, 1);
            expect(fieldsCombo.querySelector('input').placeholder).toBe('Select my return fields');

            var operatorSelect = QueryBuilderFunctions.getQueryBuilderOperatorSelect(fix, 0);
            expect(operatorSelect.querySelector('input').value).toBe('My In');
            expect(Array.from(operatorSelect.querySelectorAll('igx-select-item')).pop().textContent).toBe('My Not In');
        });

        it('Should not throw an error when some child data is missing.', async () => {
            const fixture = TestBed.createComponent(IgxHierarchicalGridMissingChildDataComponent);
            const hierarchicalGrid = fixture.componentInstance.hGrid;
            hierarchicalGrid.allowAdvancedFiltering = true;
            fixture.detectChanges();

            // Open Advanced Filtering dialog.
            expect(() => {
                hierarchicalGrid.openAdvancedFilteringDialog();
                fixture.detectChanges();
            }).not.toThrow();
        });
    });
});


/**
 * Clicks the commit button of the expression that is currently in edit mode.
 * The focused editor is blurred first (as the mousedown of a real click would do), so its focusout is not
 * dispatched while change detection removes the edit inputs from the DOM. A focusout dispatched in the middle
 * of change detection would flush pending microtasks (ngModel writes) and cause NG0100 errors.
 */
const clickQueryBuilderExpressionCommitButton = (fix: ComponentFixture<any>, level = 0) => {
    const commitButton = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix, level) as HTMLElement;
    (document.activeElement as HTMLElement)?.blur();
    commitButton.click();
};

const verifyElementIsInExpressionsContainerView = (fix, element: HTMLElement) => {
    const elementRect = element.getBoundingClientRect();
    const exprContainer: HTMLElement = QueryBuilderFunctions.getQueryBuilderExpressionsContainer(fix) as HTMLElement;
    const exprContainerRect = exprContainer.getBoundingClientRect();
    expect(elementRect.top >= exprContainerRect.top, 'top is not in view').toBe(true);
    expect(elementRect.bottom <= exprContainerRect.bottom, 'bottom is not in view').toBe(true);
    expect(elementRect.left >= exprContainerRect.left, 'left is not in view').toBe(true);
    expect(elementRect.right <= exprContainerRect.right, 'right is not in view').toBe(true);
};

// NOTE: These components are intentionally declared locally instead of being imported from
// hierarchical-grid.spec.ts - importing a spec file registers (and runs) all of its suites here as well.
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
class IgxHGridRemoteOnDemandComponent {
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
    <igx-hierarchical-grid #hGrid [data]="data" [primaryKey]="'ID'" [autoGenerate]="true" [height]="'600px'">
        <igx-row-island [key]="'childData'" [autoGenerate]="true" (gridCreated)="gridCreated($event)">
            <igx-row-island [key]="'childData2'" [autoGenerate]="true"></igx-row-island>
        </igx-row-island>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxRowIslandComponent]
})
class IgxHGridAutoGenerateOnDemandComponent {
    @ViewChild('hGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hGrid: IgxHierarchicalGridComponent;

    public data = [
        { ID: '0', ProductName: 'Product: A0' },
        { ID: '1', ProductName: 'Product: A1' }
    ];

    /** Resolved when the on demand child data is assigned to the created child grid. */
    public childDataLoaded: Promise<void>;

    public gridCreated(event: IGridCreatedEventArgs) {
        this.childDataLoaded = new Promise(resolve => setTimeout(() => {
            event.grid.data = [{ ID: 10, ProductName: 'Child: A0', Price: 5 }];
            event.grid.cdr.detectChanges();
            resolve();
        }));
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
class IgxHierarchicalGridMissingChildDataComponent {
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
    @if (showGrid()) {
        <igx-grid [data]="data" height="500px">
            <igx-column field="ProductName" dataType="string"></igx-column>
        </igx-grid>
    }`,
    imports: [IgxGridComponent, IgxColumnComponent]
})
class IgxGridAdvancedFilteringConditionalComponent {
    public grid = viewChild(IgxGridComponent);
    public showGrid = signal(true);
    public data = SampleTestData.excelFilteringData();
}
