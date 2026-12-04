import { TestBed, ComponentFixture } from '@angular/core/testing';
import { FilteringExpressionsTree, FilteringLogic, IExpressionTree, IFilteringExpression, IQueryBuilderResourceStrings, IgxDateFilteringOperand, IgxDateTimeFilteringOperand, IgxNumberFilteringOperand, IgxStringFilteringOperand, IgxTimeFilteringOperand, QueryBuilderResourceStringsEN, changei18n } from 'igniteui-angular/core';
import { IBaseChipEventArgs, IgxChipComponent } from 'igniteui-angular/chips';
import { IDragBaseEventArgs } from 'igniteui-angular/directives';
import { IgxComboComponent } from 'igniteui-angular/combo';
import { IgxDropDownComponent } from 'igniteui-angular/drop-down';
import { IgxIconComponent } from 'igniteui-angular/icon';
import { IgxInputGroupComponent } from 'igniteui-angular/input-group';
import { IgxSelectComponent } from 'igniteui-angular/select';
import { IgxTimePickerComponent } from 'igniteui-angular/time-picker';
import { describe, it, expect, beforeEach, vi } from 'vitest';
;
import { Component, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { By } from '@angular/platform-browser';
import { ControlsFunction } from '../../../test-utils/controls-functions.spec';
import { QueryBuilderFunctions, SampleEntities } from './query-builder-functions.spec';
import { UIInteractions } from '../../../test-utils/ui-interactions.spec';
import { advance, useFakeClock } from '../../../test-utils/helper-utils.spec';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { NgTemplateOutlet } from '@angular/common';
import { ExpressionGroupItem, ExpressionOperandItem, QueryBuilderSelectors } from './query-builder.common';
import { IgxQueryBuilderComponent } from './query-builder.component';
import { IgxQueryBuilderTreeComponent } from './query-builder-tree.component';
import { IgxQueryBuilderHeaderComponent } from './query-builder-header.component';
import { IgxQueryBuilderSearchValueTemplateDirective } from './query-builder.directives';

describe('IgxQueryBuilder', () => {
    let fix: ComponentFixture<IgxQueryBuilderSampleTestComponent>;
    let queryBuilder: IgxQueryBuilderComponent;
    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                IgxQueryBuilderComponent,
                IgxQueryBuilderSampleTestComponent,
                IgxQueryBuilderInFormSampleTestComponent,
                IgxQueryBuilderCustomTemplateSampleTestComponent,
                IgxComboComponent
            ]
        }).compileComponents();
    });

    beforeEach(async () => {
        fix = TestBed.createComponent(IgxQueryBuilderSampleTestComponent);
        fix.detectChanges();
        queryBuilder = fix.componentInstance.queryBuilder;
    });

    describe('Basic', () => {
        it('Should render empty Query Builder properly.', async () => {
            await fix.whenStable();
            fix.detectChanges();
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER}`))[0].nativeElement;
            expect(queryBuilderElement).toBeDefined();
            expect(queryBuilderElement.children.length).toEqual(1);

            const queryTreeElement = queryBuilderElement.children[0];
            expect(queryTreeElement.classList.contains(QueryBuilderSelectors.QUERY_BUILDER_TREE)).toBe(true);

            expect(queryBuilder.expressionTree).toBeUndefined();

            expect(queryTreeElement.children.length).toEqual(2);
            const bodyElement = queryTreeElement.children[0];
            expect(bodyElement.classList.contains(QueryBuilderSelectors.QUERY_BUILDER_BODY)).toBe(true);
            expect(bodyElement.children.length).toEqual(1);

            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, false);
            QueryBuilderFunctions.verifyQueryEditModeExpressionInputValues(fix, '', '');

            // Select 'Products' entity
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, true);
            QueryBuilderFunctions.verifyQueryEditModeExpressionInputValues(fix, 'Products', 'Id, ProductName, OrderId, Released');
        });

        it('Should render Query Builder with initially set expression tree properly.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            const queryTreeElement: HTMLElement = fix.debugElement.queryAll(By.css(QueryBuilderSelectors.QUERY_BUILDER_TREE))[0].nativeElement;
            const bodyElement = queryTreeElement.children[0];
            expect(bodyElement.classList.contains(QueryBuilderSelectors.QUERY_BUILDER_BODY)).toBe(true);
            expect(bodyElement.children.length).toEqual(2);

            // Verify the operator line of the root group is an 'And' line.
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeRootGroupOperatorLine(fix) as HTMLElement, 'and');
            // all inputs should be displayed correctly
            const selectFromContainer = bodyElement.children[0];
            expect(selectFromContainer.classList.contains('igx-filter-tree__inputs')).toBe(true);
            expect(selectFromContainer.children[0].children[1].tagName).toEqual('IGX-SELECT');
            expect(selectFromContainer.children[1].children[1].tagName).toEqual('IGX-COMBO');
            const queryTreeExpressionContainer = bodyElement.children[1].children[1];
            expect(queryTreeExpressionContainer.classList.contains('igx-filter-tree')).toBe(true);
            expect(queryTreeExpressionContainer.children[1].classList.contains('igx-filter-tree__expressions')).toBe(true);

            const selectEntity = QueryBuilderFunctions.getQueryBuilderEntitySelect(fix, 0);
            expect(selectEntity.children[0].classList.contains('igx-input-group--disabled')).toBe(false);

            const fieldsCombo = QueryBuilderFunctions.getQueryBuilderFieldsCombo(fix, 0);
            expect(fieldsCombo.children[0].classList.contains('igx-input-group--disabled')).toBe(false);

            const expressionItems = queryTreeExpressionContainer.children[1].children[1].querySelectorAll(':scope > .igx-filter-tree__expression-item');
            expect(expressionItems.length).toEqual(queryBuilder.expressionTree.filteringOperands.length);
            // entity select should have proper value
            expect(queryBuilder.queryTree.selectedEntity.name).toEqual(queryBuilder.expressionTree.entity);
            // fields input should have proper value
            expect(queryBuilder.queryTree.selectedReturnFields.length).toEqual(4);
            // nested queries should be collapsed
            const nestedQueryTrees = queryTreeExpressionContainer.querySelectorAll(QueryBuilderSelectors.QUERY_BUILDER_TREE);
            for (let i = 0; i < nestedQueryTrees.length; i++) {
                expect(nestedQueryTrees[i].checkVisibility()).toBe(false);
            }
            // adding buttons should be enabled
            const buttons = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0);
            for (const button of buttons) {
                ControlsFunction.verifyButtonIsDisabled(button as HTMLElement, false);
            }
        });

        it('Should mark the condition of a unary expression chip with the unary modifier class.', async () => {
            const tree = QueryBuilderFunctions.generateExpressionTree();
            tree.filteringOperands.push({
                fieldName: 'OrderDate',
                condition: IgxDateFilteringOperand.instance().condition('today'),
                conditionName: 'today'
            });
            queryBuilder.expressionTree = tree;
            fix.detectChanges();

            const conditionSelector = '.igx-filter-tree__expression-condition';
            const unaryClass = 'igx-filter-tree__expression-condition--unary';

            // 'OrderId Greater Than 3' takes a value, so the condition is followed by the chip content.
            const valuedChip = QueryBuilderFunctions.getQueryBuilderTreeExpressionChip(fix, [1]);
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [1], 'OrderId', 'Greater Than', '3');
            expect(valuedChip.querySelector(conditionSelector).classList.contains(unaryClass)).toBe(false);
            expect(valuedChip.querySelector('.igx-chip__content').textContent.trim()).toBe('3');

            // 'OrderDate Today' takes no value, so the condition is the last text in the chip.
            const unaryChip = QueryBuilderFunctions.getQueryBuilderTreeExpressionChip(fix, [3]);
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [3], 'OrderDate', 'Today');
            expect(unaryChip.querySelector(conditionSelector).classList.contains(unaryClass)).toBe(true);
            expect(unaryChip.querySelector('.igx-chip__content').textContent.trim()).toBe('');
        });

        it('Should render combo for main entity return fields and select for nested entity return field.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'OrderId' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 10); // Select 'In' operator.

            const mainEntityContainer = QueryBuilderFunctions.getQueryBuilderEditModeContainer(fix, true, 0);
            const nestedEntityContainer = QueryBuilderFunctions.getQueryBuilderEditModeContainer(fix, true, 1);

            expect(mainEntityContainer.children[1].children[1].tagName).toBe('IGX-COMBO');
            expect(nestedEntityContainer.children[1].children[1].tagName).toBe('IGX-SELECT');
        });

        it('Should return proper fields collection without additional props.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            queryBuilder.entities[0].fields.forEach(field => {
                expect(field.filters).toBeUndefined();
                expect(field.pipeArgs).toBeUndefined();
            });
        });

        it('Should wrap deprecated fields input in a single unnamed entity.', () => {
            const fields = queryBuilder.entities[0].fields;

            queryBuilder.fields = fields;

            expect(queryBuilder.fields).toBe(fields);
            expect(queryBuilder.entities.length).toBe(1);
            expect(queryBuilder.entities[0].name).toBeNull();
            expect(queryBuilder.entities[0].fields).toBe(fields);
        });

        it('Should not throw error when entities are empty and expressionTree is set.', async () => {
            expect(() => {
                fix = TestBed.createComponent(IgxQueryBuilderInvalidSampleTestComponent);
                fix.detectChanges();
            }).not.toThrow();
        });
    });

    describe('Interactions', () => {
        it('Should correctly initialize a newly added \'And\' group.', async () => {
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1); // Select 'Orders' entity
            await fix.whenStable();
            fix.detectChanges();

            // Click the initial 'Add Condition' button.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Verify there is a new root group, which is empty.
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 0, 0);

            // Verify the operator line of the root group is an 'And' line.
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeRootGroupOperatorLine(fix) as HTMLElement, 'and');

            // Verify the enabled/disabled state of each input of the expression in edit mode.
            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, true, true, false, false, false);

            // Verify the edit inputs are empty.
            QueryBuilderFunctions.verifyQueryEditModeExpressionInputValues(fix, 'Orders', 'OrderId, OrderName, OrderDate, Delivered', '', '', '');

            // Verify adding buttons are not displayed
            expect(QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtonsContainer(fix, 0)).toBe(undefined);
        });

        it(`Should discard newly added group when clicking on the 'cancel' button of its initial condition.`, async () => {
            vi.spyOn(queryBuilder.expressionTreeChange, 'emit');
            expect(queryBuilder.expressionTreeChange.emit).toHaveBeenCalledTimes(0);

            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            expect(queryBuilder.expressionTreeChange.emit).toHaveBeenCalledTimes(1);

            // Verify there is a new root group, which is empty.
            const group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix);
            expect(group, 'There is no root group.').not.toBeNull();

            // Click on the 'cancel' button
            const closeButton = QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix);
            UIInteractions.simulateClickEvent(closeButton);
            await fix.whenStable();
            fix.detectChanges();

            // Verify there is a new root group, which is empty.
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 0, 0);
        });

        it('Should add a new condition to existing group by using add buttons.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            vi.spyOn(queryBuilder.expressionTreeChange, 'emit');

            // Verify group's children count before adding a new child.
            let group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 3, 6);


            // Add new 'expression'.
            const buttonsContainer = Array.from(group.querySelectorAll('.igx-filter-tree__buttons'))[1];
            const buttons = Array.from(buttonsContainer.querySelectorAll('button'));
            (buttons[0] as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            // Newly added condition should be empty
            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, false, false, false);
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, '', '', '');

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'OrderName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a');
            await fix.whenStable();
            fix.detectChanges();
            // Commit the populated expression.
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 4, 7);
            expect(queryBuilder.expressionTreeChange.emit).toHaveBeenCalled();
        });

        it(`Should add a new 'Or' group to existing group by using add buttons.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            vi.spyOn(queryBuilder.expressionTreeChange, 'emit');

            // Verify group's children count before adding a new child.
            let group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 3, 6);

            // Add new 'Or' group.
            const buttonsContainer = Array.from(group.querySelectorAll('.igx-filter-tree__buttons'))[1];
            const buttons = Array.from(buttonsContainer.querySelectorAll('button'));
            (buttons[1] as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            // Newly added condition should be empty
            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, false, false, false);
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, '', '', '');

            // Verify adding buttons are not displayed
            expect(QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtonsContainer(fix, 0)).toBe(undefined);

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'OrderName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a');
            await fix.whenStable();
            fix.detectChanges();
            // Commit the populated expression.
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Verify the operator line of the new group is an 'And' line.
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeGroupOperatorLine(fix, [0]) as HTMLElement, 'or');

            // adding buttons should be enabled
            const addingButtons = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0);
            expect(addingButtons.length).toBe(2);
            for (const button of addingButtons) {
                ControlsFunction.verifyButtonIsDisabled(button as HTMLElement, false);
            }

            group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 4, 8);
            expect(queryBuilder.expressionTreeChange.emit).toHaveBeenCalled();
        });

        it(`Should add a new 'And' group to existing group by using add buttons.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            vi.spyOn(queryBuilder.expressionTreeChange, 'emit');

            // Verify group's children count before adding a new child.
            let group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 3, 6);

            // Change root group to 'Or' group
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.clickContextMenuItem(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Add new 'And' group.
            const buttonsContainer = Array.from(group.querySelectorAll('.igx-filter-tree__buttons'))[1];
            const buttons = Array.from(buttonsContainer.querySelectorAll('button'));
            (buttons[1] as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            // Newly added condition should be empty
            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, false, false, false);
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, '', '', '');

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'OrderName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a');
            await fix.whenStable();
            fix.detectChanges();
            // Commit the populated expression.
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            // Verify the operator line of the new group is an 'And' line.
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeGroupOperatorLine(fix, [0]) as HTMLElement, 'and');

            group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 4, 8);
            expect(queryBuilder.expressionTreeChange.emit).toHaveBeenCalled();
        });

        it(`Should remove a condition from an existing group by using the 'close' icon of the respective chip.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            vi.spyOn(queryBuilder.expressionTreeChange, 'emit');

            // Verify tree layout before deleting chips.
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 3, 6);

            // Delete a chip and verify layout.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChipRemoveIcon(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 2, 2);
            expect(queryBuilder.expressionTreeChange.emit).toHaveBeenCalled();

            // Delete a chip and verify layout.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChipRemoveIcon(fix, [1]);
            await fix.whenStable();
            await fix.whenStable();
            fix.detectChanges();
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 1, 1);

            // Verify remaining chip's content.
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'OrderId', 'Greater Than', '3');

            // Delete the last chip and verify that the group is deleted as well.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChipRemoveIcon(fix, [0]);
            await fix.whenStable();
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 0, 0);
        });

        it('Should be able to add and define a new group through initial adding button.', async () => {
            expect(fix.componentInstance.queryBuilder.expressionTree).toBeUndefined();
            // Select an entity
            // TO DO: refactor the methods when entity and fields drop-downs are in the correct overlay
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            // Verify the enabled/disabled state of each input of the expression in edit mode.
            expect(fix.componentInstance.queryBuilder.expressionTree).toBeDefined();
            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, true, false, false, false, false);

            // Select fields (deselect 'OrderId')
            await QueryBuilderFunctions.selectFieldsInEditModeExpression(fix, [3]);
            await fix.whenStable();
            fix.detectChanges();
            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, true);

            // Click the initial 'Add Condition' button.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix);
            await fix.whenStable();
            fix.detectChanges();

            //Select Column
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1);
            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, true, true, true, true, false);

            //Select Operator
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);
            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, true, true, true, true, false);

            //Type Value
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a');
            await fix.whenStable();
            fix.detectChanges();
            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, true, true, true, true, true);

            // Verify all inputs values
            QueryBuilderFunctions.verifyQueryEditModeExpressionInputValues(fix, 'Products', 'Id, ProductName, Released', 'ProductName', 'Contains', 'a');

            //Commit the group
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "ProductName",
      "condition": {
        "name": "contains",
        "isUnary": false,
        "iconName": "filter_contains"
      },
      "conditionName": "contains",
      "ignoreCase": true,
      "searchVal": "a",
      "searchTree": null
    }
  ],
  "operator": 0,
  "entity": "Products",
  "returnFields": [
    "Id",
    "ProductName",
    "Released"
  ]
}`);
        });

        it('Value input should be disabled for unary operator.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            //Select Column
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 3);
            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, true, true, true, false, true);

            //Select Operator
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);
            QueryBuilderFunctions.verifyEditModeQueryExpressionInputStates(fix, true, true, true, true, false, true);
        });

        it('Fields dropdown should contain proper fields based on the entity.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            // Open fields dropdown and verify the items.
            QueryBuilderFunctions.clickQueryBuilderFieldsCombo(fix);
            fix.detectChanges();

            const dropdownList = Array.from(document.querySelectorAll(`.igx-drop-down__list-scroll`))
                .filter(item => (item as HTMLElement).checkVisibility())[0] as HTMLElement;
            const dropdownItems = Array.from(dropdownList.querySelectorAll('.igx-drop-down__item'));
            expect(dropdownItems.length).toBe(5);
            expect((dropdownItems[0] as HTMLElement).innerText).toBe('Select All');
            expect((dropdownItems[1] as HTMLElement).innerText).toBe('Id');
            expect((dropdownItems[2] as HTMLElement).innerText).toBe('ProductName');
            expect((dropdownItems[3] as HTMLElement).innerText).toBe('OrderId');
            expect((dropdownItems[4] as HTMLElement).innerText).toBe('Released');
        });

        it('ReturnFields should be properly calculated on entity change.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            queryBuilder.showEntityChangeDialog = false;
            fix.detectChanges();

            // Verify the returnFields
            let exprTreeReturnFields = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree.returnFields);
            expect(exprTreeReturnFields).toBe(`["*"]`);

            // Change the selected return fields (deselect all but 'OrderId')
            await QueryBuilderFunctions.selectFieldsInEditModeExpression(fix, [2, 3, 4]);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the returnFields
            exprTreeReturnFields = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree.returnFields);
            expect(exprTreeReturnFields).toBe(`["OrderId"]`);

            // Change the entity
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            // Verify the returnFields
            exprTreeReturnFields = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree.returnFields);
            expect(exprTreeReturnFields).toBe(`["*"]`);
        });

        it('ReturnFields should be properly calculated on selectAll click.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            queryBuilder.showEntityChangeDialog = false;
            fix.detectChanges();

            // Click selectAll button in order to deselect all fields
            await QueryBuilderFunctions.selectFieldsInEditModeExpression(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the returnFields
            let exprTreeReturnFields = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree.returnFields);
            expect(exprTreeReturnFields).toBe(`[]`);

            // Click selectAll button in order to select all fields
            await QueryBuilderFunctions.selectFieldsInEditModeExpression(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the returnFields
            exprTreeReturnFields = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree.returnFields);
            expect(exprTreeReturnFields).toBe(`["*"]`);
        });

        it('Column dropdown should contain proper fields based on the entity.', async () => {
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[0].nativeElement;

            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            // Open columns dropdown and verify the items.
            QueryBuilderFunctions.clickQueryBuilderColumnSelect(fix);
            fix.detectChanges();
            const dropdownItems = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement);
            expect(dropdownItems.length).toBe(4);
            expect((dropdownItems[0] as HTMLElement).innerText).toBe('OrderId');
            expect((dropdownItems[1] as HTMLElement).innerText).toBe('OrderName');
            expect((dropdownItems[2] as HTMLElement).innerText).toBe('OrderDate');
        });

        it('Operator dropdown should contain operators based on the column\'s datatype (\'string\' or \'number\' or \'date\').', async () => {
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[0].nativeElement;

            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            // Select 'string' type column ('OrderName').
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1);
            // Open the operator dropdown and verify they are 'string' specific.
            QueryBuilderFunctions.clickQueryBuilderOperatorSelect(fix);
            fix.detectChanges();
            let dropdownValues: string[] = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement).map((x: any) => x.innerText);
            let expectedValues = ['Contains', 'Does Not Contain', 'Starts With', 'Ends With', 'Equals',
                'Does Not Equal', 'Empty', 'Not Empty', 'Null', 'Not Null', 'In', 'Not In'];
            expect(dropdownValues).toEqual(expectedValues);

            // Close current dropdown by a random select.
            QueryBuilderFunctions.clickQueryBuilderSelectDropdownItem(queryBuilderElement, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Select 'number' type column ('OrderId').
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0);
            // Open the operator dropdown and verify they are 'number' specific.
            QueryBuilderFunctions.clickQueryBuilderOperatorSelect(fix);
            fix.detectChanges();
            dropdownValues = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement).map((x: any) => x.innerText);
            expectedValues = ['Equals', 'Does Not Equal', 'Greater Than', 'Less Than', 'Greater Than Or Equal To',
                'Less Than Or Equal To', 'Empty', 'Not Empty', 'Null', 'Not Null', 'In', 'Not In'];
            expect(dropdownValues).toEqual(expectedValues);

            // Close current dropdown by a random select.
            QueryBuilderFunctions.clickQueryBuilderSelectDropdownItem(queryBuilderElement, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Select 'date' type column ('OrderDate').
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 2);
            // Open the operator dropdown and verify they are 'date' specific.
            QueryBuilderFunctions.clickQueryBuilderOperatorSelect(fix);
            fix.detectChanges();
            dropdownValues = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement).map((x: any) => x.innerText);
            expectedValues = ['Equals', 'Does Not Equal', 'Before', 'After', 'Today', 'Yesterday',
                'This Month', 'Last Month', 'Next Month', 'This Year', 'Last Year',
                'Next Year', 'Empty', 'Not Empty', 'Null', 'Not Null', 'In', 'Not In'];
            expect(dropdownValues).toEqual(expectedValues);
        });

        it('Operator dropdown should contain operators based on the column\'s datatype (\'boolean\').', async () => {
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`))[0].nativeElement;

            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            // Select 'boolean' type column ('Released').
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 3);
            // Open the operator dropdown and verify they are 'boolean' specific.
            QueryBuilderFunctions.clickQueryBuilderOperatorSelect(fix);
            fix.detectChanges();
            const dropdownValues: string[] = QueryBuilderFunctions.getQueryBuilderSelectDropdownItems(queryBuilderElement).map((x: any) => x.innerText);
            const expectedValues = ['All', 'True', 'False', 'Empty', 'Not Empty', 'Null', 'Not Null', 'In', 'Not In'];
            expect(dropdownValues).toEqual(expectedValues);
        });

        it('Should correctly apply a \'string\' column condition through UI.', async () => {
            // Verify there is no expression.
            expect(queryBuilder.expressionTree).toBeUndefined();

            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'ProductName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 2); // Select 'Starts With' operator.
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            // Verify value input placeholder
            expect(input.placeholder).toEqual('Value');
            // Type Value
            UIInteractions.clickAndSendInputElementValue(input, 'a');
            await fix.whenStable();
            fix.detectChanges();

            // Commit the populated expression.
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "ProductName",
      "condition": {
        "name": "startsWith",
        "isUnary": false,
        "iconName": "filter_starts_with"
      },
      "conditionName": "startsWith",
      "ignoreCase": true,
      "searchVal": "a",
      "searchTree": null
    }
  ],
  "operator": 0,
  "entity": "Products",
  "returnFields": [
    "Id",
    "ProductName",
    "OrderId",
    "Released"
  ]
}`);
        });

        it('Should correctly apply a \'Greater Than\' with \'number\' column condition through UI.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'Id' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 2); // Select 'Greater Than' operator
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            // Verify value input placeholder
            expect(input.placeholder).toEqual('Value');
            // Type Value
            UIInteractions.clickAndSendInputElementValue(input, '5');
            await fix.whenStable();
            fix.detectChanges();

            // Commit the populated expression.
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "Id",
      "condition": {
        "name": "greaterThan",
        "isUnary": false,
        "iconName": "filter_greater_than"
      },
      "conditionName": "greaterThan",
      "ignoreCase": true,
      "searchVal": 5,
      "searchTree": null
    }
  ],
  "operator": 0,
  "entity": "Products",
  "returnFields": [
    "Id",
    "ProductName",
    "OrderId",
    "Released"
  ]
}`);
        });

        it('Should correctly apply a \'Equals\' with \'number\' column condition through UI.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'Id' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Equals' operator
            //Type Value
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '5');
            await fix.whenStable();
            fix.detectChanges();

            // Commit the populated expression.
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "Id",
      "condition": {
        "name": "equals",
        "isUnary": false,
        "iconName": "filter_equal"
      },
      "conditionName": "equals",
      "ignoreCase": true,
      "searchVal": 5,
      "searchTree": null
    }
  ],
  "operator": 0,
  "entity": "Products",
  "returnFields": [
    "Id",
    "ProductName",
    "OrderId",
    "Released"
  ]
}`);
        });

        it('Should correctly apply a \'boolean\' column condition through UI.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 3); // Select 'Released' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 1); // Select 'True' operator.

            // Verify value input placeholder
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            // Verify value input placeholder
            expect(input.placeholder).toEqual('Value');

            // Commit the populated expression.
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "Released",
      "condition": {
        "name": "true",
        "isUnary": true,
        "iconName": "filter_true"
      },
      "conditionName": "true",
      "ignoreCase": true,
      "searchVal": null,
      "searchTree": null
    }
  ],
  "operator": 0,
  "entity": "Products",
  "returnFields": [
    "Id",
    "ProductName",
    "OrderId",
    "Released"
  ]
}`);
        });

        it('Should correctly apply a \'date\' column condition through UI with unary operator.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 2); // Select 'OrderDate' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 9); // Select 'This Year' operator.

            // Verify value input placeholder
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            // Verify value input placeholder
            expect(input.placeholder).toEqual(queryBuilder.resourceStrings.igx_query_builder_date_placeholder);

            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, false, true); // Third input should be disabled for unary operators.
            // Commit the populated expression.
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "OrderDate",
      "condition": {
        "name": "thisYear",
        "isUnary": true,
        "iconName": "filter_this_year"
      },
      "conditionName": "thisYear",
      "ignoreCase": true,
      "searchVal": null,
      "searchTree": null
    }
  ],
  "operator": 0,
  "entity": "Orders",
  "returnFields": [
    "OrderId",
    "OrderName",
    "OrderDate",
    "Delivered"
  ]
}`);
        });

        it('Should correctly apply a \'date\' column condition through UI with value from calendar.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 2); // Select 'OrderDate' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Equals' operator.
            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, true, false);
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix, true) as HTMLElement;
            input.click();
            fix.detectChanges();

            // Click on 'today' item in calendar.
            const calendar = QueryBuilderFunctions.getQueryBuilderCalendar(fix);
            const todayItem = calendar.querySelector('.igx-day-item--current') as HTMLElement;
            (todayItem.firstChild as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, true, true);

            await fix.whenStable();
        });

        it('Should correctly apply an \'in\' column condition through UI.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'OrderId' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 10); // Select 'In' operator.

            // Verify operator icon
            const operatorSelectDebugElement = fix.debugElement.queryAll(By.directive(IgxSelectComponent))[2];
            const inputDebugElement = operatorSelectDebugElement.query(By.directive(IgxInputGroupComponent));
            const iconDebugElem = inputDebugElement.query(By.directive(IgxIconComponent));
            expect(iconDebugElem.componentInstance.name).toEqual('in');

            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            // Verify value input placeholder
            expect(input.placeholder).toEqual('Sub-query results');

            // Verify inputs states
            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, false, false);

            // Should render empty query builder tree
            const queryTreeElement = fix.debugElement.queryAll(By.css(QueryBuilderSelectors.QUERY_BUILDER_TREE))[0];
            const nestedTree = queryTreeElement.query(By.css(QueryBuilderSelectors.QUERY_BUILDER_TREE));
            expect(nestedTree).toBeDefined();

            await QueryBuilderFunctions.addAndValidateChildGroup(fix, 1);

            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, false, true); // Parent commit button should be enabled
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "OrderId",
      "condition": {
        "name": "inQuery",
        "isUnary": false,
        "isNestedQuery": true,
        "iconName": "in"
      },
      "conditionName": "inQuery",
      "ignoreCase": true,
      "searchVal": null,
      "searchTree": {
        "filteringOperands": [
          {
            "fieldName": "ProductName",
            "condition": {
              "name": "contains",
              "isUnary": false,
              "iconName": "filter_contains"
            },
            "conditionName": "contains",
            "ignoreCase": true,
            "searchVal": "a",
            "searchTree": null
          }
        ],
        "operator": 0,
        "entity": "Products",
        "returnFields": [
          "Id"
        ]
      }
    }
  ],
  "operator": 0,
  "entity": "Orders",
  "returnFields": [
    "OrderId",
    "OrderName",
    "OrderDate",
    "Delivered"
  ]
}`);
        });

        it('Should correctly apply a \'not-in\' column condition through UI.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'OrderId' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 11); // Select 'Not-In' operator.

            // Verify operator icon
            const operatorSelectDebugElement = fix.debugElement.queryAll(By.directive(IgxSelectComponent))[2];
            const inputDebugElement = operatorSelectDebugElement.query(By.directive(IgxInputGroupComponent));
            const iconDebugElem = inputDebugElement.query(By.directive(IgxIconComponent));
            expect(iconDebugElem.componentInstance.name).toEqual('not-in');

            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            // Verify value input placeholder
            expect(input.placeholder).toEqual('Sub-query results');

            // Verify inputs states
            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, false, false);

            // Should render empty query builder tree
            const queryTreeElement = fix.debugElement.queryAll(By.css(QueryBuilderSelectors.QUERY_BUILDER_TREE))[0];
            const nestedTree = queryTreeElement.query(By.css(QueryBuilderSelectors.QUERY_BUILDER_TREE));
            expect(nestedTree).toBeDefined();

            await QueryBuilderFunctions.addAndValidateChildGroup(fix, 1);

            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, false, true); // Parent commit button should be enabled
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "OrderId",
      "condition": {
        "name": "notInQuery",
        "isUnary": false,
        "isNestedQuery": true,
        "iconName": "not-in"
      },
      "conditionName": "notInQuery",
      "ignoreCase": true,
      "searchVal": null,
      "searchTree": {
        "filteringOperands": [
          {
            "fieldName": "ProductName",
            "condition": {
              "name": "contains",
              "isUnary": false,
              "iconName": "filter_contains"
            },
            "conditionName": "contains",
            "ignoreCase": true,
            "searchVal": "a",
            "searchTree": null
          }
        ],
        "operator": 0,
        "entity": "Products",
        "returnFields": [
          "Id"
        ]
      }
    }
  ],
  "operator": 0,
  "entity": "Orders",
  "returnFields": [
    "OrderId",
    "OrderName",
    "OrderDate",
    "Delivered"
  ]
}`);
        });

        it('Should disable value fields when isNestedQuery condition is selected', async () => {
            //Run test for all data type fields of the Order entity
            for (let i = 0; i <= 3; i++) {
                await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

                await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, i); // Select 'OrderId','OrderName','OrderDate','Delivered' column.

                let InConditionIndex;
                switch (i) {
                    case 0:
                    case 1:
                        InConditionIndex = 10;
                        break; // for string and number
                    case 2:
                        InConditionIndex = 16;
                        break; //for date
                    case 3:
                        InConditionIndex = 7;
                        break; // for boolean
                }

                //Verify 'In' disables value input and renders empty sub query
                await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, InConditionIndex); // Select 'In' operator.
                QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, false, false);
                let nestedTree = fix.debugElement.query(By.css(QueryBuilderSelectors.QUERY_BUILDER_TREE));
                expect(nestedTree).toBeDefined();

                //Verify 'NotIn' disables value input and renders empty sub query
                await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, InConditionIndex + 1); // Select 'NotIn' operator.
                QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, false, false);
                nestedTree = fix.debugElement.query(By.css(QueryBuilderSelectors.QUERY_BUILDER_TREE));
                expect(nestedTree).toBeDefined();

                const closeBtn = QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix);
                closeBtn.click();
                fix.detectChanges();
            }
        });

        it('Should correctly focus the search value input when editing the filtering expression', async () => {
            //Create dateTime filtering expression
            const tree = new FilteringExpressionsTree(FilteringLogic.And, null, 'Orders', ['OrderId']);
            tree.filteringOperands.push({
                fieldName: 'OrderDate',
                searchVal: new Date('2024-09-17T21:00:00.000Z'),
                conditionName: 'equals',
                condition: IgxDateFilteringOperand.instance().condition('equals')
            });

            queryBuilder.expressionTree = tree;
            fix.detectChanges();

            // Click the edit icon to enter edit mode of the expression.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            //Check for the active element
            const searchValueInput = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            expect(document.activeElement, 'The input should be the active element.').toBe(searchValueInput);
        });

        it('Should display add button when hovering a chip.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Verify actions container is not visible. (This container contains the 'add' button.)
            expect(QueryBuilderFunctions.getQueryBuilderTreeExpressionActionsContainer(fix, [0]), 'actions container is visible').toBeNull();

            // Hover the first chip and verify actions container is visible.
            UIInteractions.hoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [0]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getQueryBuilderTreeExpressionActionsContainer(fix, [0]), 'actions container is not visible')
                .not.toBeNull();

            // Unhover the first chip and verify actions container is not visible.
            UIInteractions.unhoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [0]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getQueryBuilderTreeExpressionActionsContainer(fix, [0]), 'actions container is visible').toBeNull();
        });

        it('Should render the add expression and group buttons with type="button" to prevent form submission.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            UIInteractions.hoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [0]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();

            const addButton = QueryBuilderFunctions.getQueryBuilderTreeExpressionActionsContainer(fix, [0]).querySelector('button');
            const groupButton = fix.nativeElement.querySelector('button.igx-filter-tree__button--and, button.igx-filter-tree__button--or');
            expect(addButton.getAttribute('type')).toBe('button');
            expect(groupButton.getAttribute('type')).toBe('button');
        });

        it('Should prevent the implicit submission of a surrounding form on Enter in the value input.', async () => {
            const formFix = TestBed.createComponent(IgxQueryBuilderInFormSampleTestComponent);
            formFix.detectChanges();
            formFix.componentInstance.queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            formFix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(formFix, [0]);
            await formFix.whenStable();
            formFix.detectChanges();

            const input = QueryBuilderFunctions.getQueryBuilderValueInput(formFix)!.querySelector('input')!;
            expect(input.form).toBe(formFix.nativeElement.querySelector('form'));
            const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, composed: true });
            input.dispatchEvent(event);
            expect(event.defaultPrevented).toBe(true);
        });

        it('Should have disabled adding buttons when an expression is in edit mode.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Verify adding buttons are enabled
            let buttons = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0);
            for (const button of buttons) {
                ControlsFunction.verifyButtonIsDisabled(button as HTMLElement, false);
            }

            // Enter edit mode
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Verify adding buttons are not displayed
            expect(QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtonsContainer(fix, 0)).toBe(undefined);

            // Exit edit mode
            const closeButton = QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix);
            UIInteractions.simulateClickEvent(closeButton);
            await fix.whenStable();
            fix.detectChanges();

            // Verify adding buttons are enabled
            buttons = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0);
            for (const button of buttons) {
                ControlsFunction.verifyButtonIsDisabled(button as HTMLElement, false);
            }
        });

        it('Clicking a condition should put it in edit mode.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();
            // Verify inputs values
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, 'OrderId', 'Greater Than', '3');
            // Edit the operator
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Equals' operator.
            // Commit the change
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();
            // Verify the chip
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [1], 'OrderId', 'Equals', '3');

            // Verify that the nested query is not expanded
            expect(fix.debugElement.query(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}--level-1`)).nativeElement.checkVisibility()).toBe(false);

            // Click the nested query chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();
            // Verify the query is expanded
            expect(fix.debugElement.query(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}--level-1`)).nativeElement.checkVisibility()).toBe(true);
            // Click a chip in the nested query three to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0], 1);
            await fix.whenStable();
            fix.detectChanges();
            // Verify inputs values
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, 'ProductName', 'Contains', 'a', 1);
            // Edit the operator
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 2, 1); // Select 'Starts With' operator.
            // Commit the change
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix, 1);
            fix.detectChanges();
            // Verify the chip
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'ProductName', 'Starts With', 'a', 1);
        });

        it('Should switch edit mode on click on chip on the same level.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0], 1);
            await fix.whenStable();
            fix.detectChanges();
            // Verify inputs values
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, 'ProductName', 'Contains', 'a', 1);

            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0], 1);
            await fix.whenStable();
            fix.detectChanges();
            // Verify inputs values
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, 'Released', 'True', '', 1);
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'ProductName', 'Contains', 'a', 1);
        });

        it('Should exit edit mode on add, change group buttons, entity and fields select click.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Click chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Hover exprssion and click add button
            UIInteractions.hoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [0]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();
            (QueryBuilderFunctions.getQueryBuilderTreeExpressionIcon(fix, [0], 'add') as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            expect(queryBuilder.queryTree.hasEditedExpression).toBe(false);

            // Click chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Click change group button
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            expect(queryBuilder.queryTree.hasEditedExpression).toBe(false);

            // Click chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Click fields select
            QueryBuilderFunctions.clickQueryBuilderFieldsCombo(fix);
            fix.detectChanges();

            expect(queryBuilder.queryTree.hasEditedExpression).toBe(false);

            // Click chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Click entity select
            QueryBuilderFunctions.clickQueryBuilderEntitySelect(fix);
            fix.detectChanges();

            expect(queryBuilder.queryTree.hasEditedExpression).toBe(false);
        });

        it('Should show add expression button when there is an expression in add mode.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Hover expression and click add button
            UIInteractions.hoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [0]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();
            (QueryBuilderFunctions.getQueryBuilderTreeExpressionIcon(fix, [0], 'add') as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            // Click 'add condition' option
            await QueryBuilderFunctions.clickQueryBuilderTreeAddOption(fix, 0);

            // Hover the first chip and verify actions container is visible.
            UIInteractions.hoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [0]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getQueryBuilderTreeExpressionActionsContainer(fix, [0]), 'actions container is not visible')
                .not.toBeNull();

            // Hover the second chip and verify actions container is visible.
            UIInteractions.hoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [1]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getQueryBuilderTreeExpressionActionsContainer(fix, [1]), 'actions container is not visible')
                .not.toBeNull();
        });

        it('Should display an alert dialog when the entity is changed and showEntityChangeDialog is true.', async () => {
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER}`))[0].nativeElement;
            const queryTreeElement = queryBuilderElement.querySelector(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`);
            const dialog = queryTreeElement.querySelector('igx-dialog');
            const dialogOutlet = document.querySelector('.igx-dialog__window');
            expect(dialog).toBeDefined();

            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            // Alert dialog should not be opened if there is no previous selection
            expect(dialog.checkVisibility()).toBe(false);

            // Select entity
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Alert dialog should be opened
            expect(dialog.checkVisibility()).toBe(true);

            // Show again checkbox should be unchecked
            const checkbox = dialogOutlet.querySelector('igx-checkbox');
            expect(checkbox).toBeDefined();
            expect(checkbox.classList.contains('igx-checkbox--checked')).toBe(false);
            expect(queryBuilder.showEntityChangeDialog).toBe(true);

            // Close dialog
            const cancelButton = Array.from(dialogOutlet.querySelectorAll('button'))[0];
            cancelButton.click();
            await fix.whenStable();
            fix.detectChanges();

            // Select entity
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Alert dialog should NOT be opened
            expect(dialog.checkVisibility()).toBe(true);
        });

        it('Should not display an alert dialog when the entity changed once showEntityChangeDialog is disabled.', async () => {
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER}`))[0].nativeElement;
            const queryTreeElement = queryBuilderElement.querySelector(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`);
            const dialog = queryTreeElement.querySelector('igx-dialog');
            const dialogOutlet = document.querySelector('.igx-dialog__window');
            expect(dialog).toBeDefined();

            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            // Alert dialog should not be opened if there is no previous selection
            expect(dialog.checkVisibility()).toBe(false);

            // Select entity
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Alert dialog should be opened
            expect(dialog.checkVisibility()).toBe(true);

            // Check show again checkbox
            const checkbox = dialogOutlet.querySelector('igx-checkbox') as HTMLElement;
            expect(checkbox).toBeDefined();

            checkbox.click();
            await fix.whenStable();
            fix.detectChanges();
            expect(checkbox.classList.contains('igx-checkbox--checked')).toBe(true);
            expect(queryBuilder.showEntityChangeDialog).toBe(false);

            // Close dialog
            const cancelButton = Array.from(dialogOutlet.querySelectorAll('button'))[0];
            cancelButton.click();
            await fix.whenStable();
            fix.detectChanges();

            // Select entity
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Alert dialog should NOT be opened
            expect(dialog.checkVisibility()).toBe(false);
        });

        it('Initially should not display an alert dialog when the entity is changed if hideEntityChangeDialog is disabled through API.', async () => {
            queryBuilder.showEntityChangeDialog = false;
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER}`))[0].nativeElement;
            const queryTreeElement = queryBuilderElement.querySelector(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}`);
            const dialog = queryTreeElement.querySelector('igx-dialog');
            expect(dialog).toBeDefined();

            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            // Alert dialog should not be opened if there is no previous selection
            expect(dialog.checkVisibility()).toBe(false);

            // Select entity
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Alert dialog should NOT be opened
            expect(dialog.checkVisibility()).toBe(false);
        });

        it('Should reset all inputs when the entity is changed.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            //Select Column
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0);

            //Select Operator
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);

            //Type Value
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '1');
            await fix.whenStable();
            fix.detectChanges();

            // Verify all inputs values
            QueryBuilderFunctions.verifyQueryEditModeExpressionInputValues(fix, 'Products', 'Id, ProductName, OrderId, Released', 'Id', 'Equals', '1');

            // Commit the change
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);

            // Change the selected entity
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Confirm the change
            const dialogOutlet: HTMLElement = fix.debugElement.queryAll(By.css(`.igx-dialog`))[0].nativeElement;
            const confirmButton = Array.from(dialogOutlet.querySelectorAll('button'))[1];
            expect(confirmButton.innerText).toEqual('Confirm');
            // The committed chip is focused; removing it on entity change fires a synchronous blur that drains
            // pending microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement)?.blur();
            confirmButton.click();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Verify all inputs
            QueryBuilderFunctions.verifyQueryEditModeExpressionInputValues(fix, 'Orders', 'OrderId, OrderName, OrderDate, Delivered', '', '', '');
        });

        it('Should NOT reset all inputs when the entity is not changed.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            //Select Column
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0);

            //Select Operator
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);

            //Type Value
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '1');
            await fix.whenStable();
            fix.detectChanges();

            // Verify all inputs values
            QueryBuilderFunctions.verifyQueryEditModeExpressionInputValues(fix, 'Products', 'Id, ProductName, OrderId, Released', 'Id', 'Equals', '1');

            // Commit the change
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);

            // Change the selected entity
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Decline the change
            const dialogOutlet: HTMLElement = fix.debugElement.queryAll(By.css(`.igx-dialog`))[0].nativeElement;
            const cancelButton = Array.from(dialogOutlet.querySelectorAll('button'))[0];
            expect(cancelButton.innerText).toEqual('Cancel');
            cancelButton.click();
            await fix.whenStable();
            fix.detectChanges();

            // Verify all inputs
            QueryBuilderFunctions.verifyQueryEditModeExpressionInputValues(fix, 'Products', 'Id, ProductName, OrderId, Released');
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'Id', 'Equals', '1');
        });

        it(`"commit" button should be enabled/disabled properly when editing an expression.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            // Click the 'OrderId' chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Verify "commit" button is enabled
            let commitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            ControlsFunction.verifyButtonIsDisabled(commitBtn as HTMLElement, false);
            // Delete the value
            let input = QueryBuilderFunctions.getQueryBuilderValueInput(fix, false).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '');
            await fix.whenStable();
            fix.detectChanges();
            // Verify "commit" button is disabled
            commitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            ControlsFunction.verifyButtonIsDisabled(commitBtn as HTMLElement);
            // Enter some value
            input = QueryBuilderFunctions.getQueryBuilderValueInput(fix, false).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '5');
            await fix.whenStable();
            fix.detectChanges();
            // Verify "commit" button is enabled
            commitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            ControlsFunction.verifyButtonIsDisabled(commitBtn as HTMLElement, false);
        });

        it(`Parent "commit" button should be enabled if a child condition is edited.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            // Click the parent chip 'Products' to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Click the child chip 'Released' to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1], 1);
            await fix.whenStable();
            fix.detectChanges();

            // Change the 'Released' operator
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 2, 1); // Select 'False' operator.

            // Verify both parent and child commit buttons are enabled
            let parentCommitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            let childCommitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix, 1);

            ControlsFunction.verifyButtonIsDisabled(parentCommitBtn as HTMLElement, false);
            ControlsFunction.verifyButtonIsDisabled(childCommitBtn as HTMLElement, false);

            // Commit the change
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix, 1);

            // Click the child chip 'ProductName' to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0], 1);
            await fix.whenStable();
            fix.detectChanges();

            // Change the 'ProductName' column to 'Id'
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0, 1);

            // Verify input values
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, 'Id', 'Equals', '', 1);

            // Verify parent and child commit buttons are disabled
            parentCommitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            childCommitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix, 1);

            ControlsFunction.verifyButtonIsDisabled(parentCommitBtn as HTMLElement, false);
            ControlsFunction.verifyButtonIsDisabled(childCommitBtn as HTMLElement);

            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0, 1);
            //Type Value
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix, false, 1).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '1');
            await fix.whenStable();
            fix.detectChanges();

            // Commit the child
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Verify parent is enabled
            parentCommitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            ControlsFunction.verifyButtonIsDisabled(parentCommitBtn as HTMLElement, false);
        });

        it(`Clicking parent "commit" button should properly exit edit mode of inner query.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            // Click the parent chip 'Products' to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Click the child chip 'Released' to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1], 1);
            await fix.whenStable();
            fix.detectChanges();

            // Change the 'Released' operator
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 2, 1); // Select 'False' operator.

            // Commit the change through the parent
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            await fix.whenStable();
            // Removing the focused element during change detection fires a synchronous blur that drains pending
            // microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement)?.blur();
            fix.detectChanges();

            // Verify the changes in the child query are commited
            let exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree.filteringOperands[0]);
            expect(exprTree).toBe(`{"fieldName":"OrderId","condition":{"name":"inQuery","isUnary":false,"isNestedQuery":true,"iconName":"in"},"conditionName":"inQuery","searchVal":null,"searchTree":{"filteringOperands":[{"fieldName":"ProductName","condition":{"name":"contains","isUnary":false,"iconName":"filter_contains"},"conditionName":"contains","searchVal":"a"},{"fieldName":"Released","condition":{"name":"false","isUnary":true,"iconName":"filter_false"},"conditionName":"false","searchVal":null,"searchTree":null}],"operator":0,"entity":"Products","returnFields":["Id"]}}`);
            // Enter edit mode again
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Click the child chip 'ProductName' to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0], 1);
            await fix.whenStable();
            fix.detectChanges();

            // Change the 'ProductName' column to 'Id'
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0, 1);

            // Verify input values
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, 'Id', 'Equals', '', 1);

            // Verify parent and child commit buttons are disabled
            const parentCommitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            const childCommitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix, 1);

            ControlsFunction.verifyButtonIsDisabled(parentCommitBtn as HTMLElement, false);
            ControlsFunction.verifyButtonIsDisabled(childCommitBtn as HTMLElement);

            // Commit the parent
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            await fix.whenStable();
            (document.activeElement as HTMLElement)?.blur();
            fix.detectChanges();

            // Verify the changes in the child query are discarded
            exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree.filteringOperands[0]);
            expect(exprTree).toBe(`{"fieldName":"OrderId","condition":{"name":"inQuery","isUnary":false,"isNestedQuery":true,"iconName":"in"},"conditionName":"inQuery","searchVal":null,"searchTree":{"filteringOperands":[{"fieldName":"ProductName","condition":{"name":"contains","isUnary":false,"iconName":"filter_contains"},"conditionName":"contains","searchVal":"a"},{"fieldName":"Released","condition":{"name":"false","isUnary":true,"iconName":"filter_false"},"conditionName":"false","searchVal":null,"searchTree":null}],"operator":0,"entity":"Products","returnFields":["Id"]}}`);
        });

        it('Should collapse nested query when it is committed.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'OrderId' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 10); // Select 'In' operator.

            await QueryBuilderFunctions.addAndValidateChildGroup(fix, 1);

            // Verify that the nested query is expanded
            expect(fix.debugElement.query(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}--level-1`)).nativeElement.checkVisibility()).toBe(true);

            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            await fix.whenStable();
            fix.detectChanges();

            // Verify that the nested query is collapsed
            expect(fix.debugElement.query(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}--level-1`)).nativeElement.checkVisibility()).toBe(false);
        });

        it(`Should discard the changes in the fields if 'close' button of nested query condition is clicked.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();
            // Verify parent chip expression
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'OrderId', 'In', 'Products / Id');

            // Click the parent chip 'Products' to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Select 'Product Name' fields
            await QueryBuilderFunctions.selectFieldsInEditModeExpression(fix, [1, 2], 1);
            const closeBtn = QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix);
            closeBtn.click();
            await fix.whenStable();
            fix.detectChanges();
            // Verify parent chip expression is not changed
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'OrderId', 'In', 'Products / Id');
        });

        it('Should be able to open edit mode on click, close the edited condition on "close" button click and not commit it.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            //Enter edit mode
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            const closeBtn = QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix);

            // Verify the enabled/disabled state of each input of the expression in edit mode.
            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, true, true);

            // Verify the edit inputs values.
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, 'OrderId', 'Greater Than', '3');

            //edit condition fields
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1); // Select 'OrderName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0); // Select 'Contains' operator.
            const value = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(value, '5');
            await fix.whenStable();
            fix.detectChanges();

            //cancel edit
            closeBtn.click();
            await fix.whenStable();
            fix.detectChanges();

            //Verify changes are reverted
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [1], 'OrderId', 'Greater Than', '3');
        });

        it(`Should focus edited expression chip after click on the 'commit'/'discard' button.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            // Click the 'OrderId' chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Click on the 'commit' button
            const commitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            commitBtn.click();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();
            // Verify focused chip
            QueryBuilderFunctions.verifyFocusedChip('OrderId', 'Greater Than', '3');

            // Click the 'OrderId' chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Click on the 'discard' button
            const closeBtn = QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix);
            closeBtn.click();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();
            // Verify focused chip
            QueryBuilderFunctions.verifyFocusedChip('OrderId', 'Greater Than', '3');
        });

        it(`Should focus proper expression chip after switching edit mode and click on the 'commit'/'discard' button.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            // Click the 'OrderDate' chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [2]);
            await fix.whenStable();
            fix.detectChanges();

            // Click the 'OrderId' chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Click on the 'commit' button
            const commitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            commitBtn.click();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();
            // Verify focused chip
            QueryBuilderFunctions.verifyFocusedChip('OrderId', 'Greater Than', '3');
        });

        it('Should focus added through group add buttons expression chip if it is commited.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            const group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;

            // Add new 'expression'.
            const buttonsContainer = Array.from(group.querySelectorAll('.igx-filter-tree__buttons'))[1];
            const buttons = Array.from(buttonsContainer.querySelectorAll('button'));
            (buttons[0] as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 3); // Select 'Delivered' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 1); // Select 'True' operator.
            await fix.whenStable();
            fix.detectChanges();

            // Click on the 'commit' button
            const commitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            commitBtn.click();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            // Verify focused chip
            QueryBuilderFunctions.verifyFocusedChip('Delivered', 'True');
        });

        it('Should NOT focus an expression chip if added expression is discarded.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            const group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;

            // Add new 'expression'.
            const buttonsContainer = Array.from(group.querySelectorAll('.igx-filter-tree__buttons'))[1];
            const buttons = Array.from(buttonsContainer.querySelectorAll('button'));
            (buttons[0] as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            // Click on the 'close' button
            const closeBtn = QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix);
            closeBtn.click();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            // Verify chip is not focused
            expect(document.activeElement.tagName).toEqual('BODY');
        });

        it('Should not make bug where existing inner query is leaking to a newly created one.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            await fix.whenStable();
            fix.detectChanges();

            const group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;

            // Add new 'expression'.
            const buttonsContainer = Array.from(group.querySelectorAll('.igx-filter-tree__buttons'))[1];
            const buttons = Array.from(buttonsContainer.querySelectorAll('button'));
            (buttons[0] as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            // Add condition with 'in' operator to open inner query
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'OrderName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 10); // Select 'Contains' operator.
            await fix.whenStable();
            fix.detectChanges();

            //New empty inner query should be displayed
            const queryBuilderElement: HTMLElement = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER}`))[0].nativeElement;
            const bodyElement = queryBuilderElement.children[0].children[0];
            const actionArea = bodyElement.children[0].querySelector('.igx-query-builder__root-actions');
            expect(actionArea).toBeNull();
            expect(bodyElement.children[1].children[1].children[1].children[1].children[6].children[1].classList.contains(QueryBuilderSelectors.QUERY_BUILDER_TREE)).toBe(true);
            expect(bodyElement.children[1].children[1].children[1].children[1].children[6].children[1].children.length).toEqual(2);
            const tree = bodyElement.children[1].children[1].children[1].children[1].children[6].children[1].querySelector('.igx-filter-tree__expression');
            expect(tree).toBeNull();
        });

        it('canCommit should return the correct validity state of currently edited condition.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit()).toBe(true);

            // Verify the Query Builder validity state while editing a condition.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1);
            expect(queryBuilder.canCommit()).toBe(false);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);
            expect(queryBuilder.canCommit()).toBe(false);
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a');
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit()).toBe(true);
        });

        it('canCommit should return the correct validity state of currently added condition.', async () => {
            // Verify the Query Builder validity state while adding a condition.
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1); // Select 'Orders' entity
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit(), 'Entity selected').toBe(true);

            // Click the 'Add condition' button.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit(), 'Add condition clicked').toBe(true);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1);
            expect(queryBuilder.canCommit(), 'Column selected').toBe(false);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);
            expect(queryBuilder.canCommit(), 'Operator contains selected').toBe(false);
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a');
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit(), 'Search value filled').toBe(true);

            // Click on the 'cancel' button
            const closeButton = QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix);
            UIInteractions.simulateClickEvent(closeButton);
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit(), 'Entity remains selected').toBe(true);

            // Verify the Query Builder validity state for UNARY condition.
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(fix, 0);
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit(), 'Add condition clicked again').toBe(true);
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 3);
            expect(queryBuilder.canCommit(), 'Column selected again').toBe(true);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 1);
            expect(queryBuilder.canCommit(), 'Unary operator selected').toBe(true);
        });

        it('Should be able to commit nested query without where condition.', async () => {
            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 1);

            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0); // Select 'OrderId' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 10); // Select 'In' operator.

            let commitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            ControlsFunction.verifyButtonIsDisabled(commitBtn as HTMLElement, true);

            // Enter values in the nested query
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 0, 1); // Select 'Products' entity
            await fix.whenStable();
            fix.detectChanges();

            // Change return field from preselected 'OrderId' to 'Id'
            await QueryBuilderFunctions.selectFieldsInEditModeExpression(fix, [0], 1);
            await fix.whenStable();
            fix.detectChanges();

            commitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            ControlsFunction.verifyButtonIsDisabled(commitBtn as HTMLElement, false);

            QueryBuilderFunctions.verifyEditModeExpressionInputStates(fix, true, true, false, true); // Parent commit button should be enabled
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "OrderId",
      "condition": {
        "name": "inQuery",
        "isUnary": false,
        "isNestedQuery": true,
        "iconName": "in"
      },
      "conditionName": "inQuery",
      "ignoreCase": true,
      "searchVal": null,
      "searchTree": {
        "filteringOperands": [],
        "operator": 0,
        "entity": "Products",
        "returnFields": [
          "Id"
        ]
      }
    }
  ],
  "operator": 0,
  "entity": "Orders",
  "returnFields": [
    "OrderId",
    "OrderName",
    "OrderDate",
    "Delivered"
  ]
}`);
        });

        it(`Should be able to enter edit mode from condition in an inner query.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Click the child chip 'Released' to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1], 1);
            await fix.whenStable();
            fix.detectChanges();

            // Verify both parent and child commit buttons are enabled
            const parentCommitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix);
            const childCommitBtn = QueryBuilderFunctions.getQueryBuilderExpressionCommitButton(fix, 1);

            ControlsFunction.verifyButtonIsDisabled(parentCommitBtn as HTMLElement, false);
            ControlsFunction.verifyButtonIsDisabled(childCommitBtn as HTMLElement, false);

            // Verify inputs values on both levels
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, 'OrderId', 'In', '', 0);
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, 'Released', 'True', '', 1);
        });

        it(`Should be able to switch group condition and ungroup from group context menu.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTreeWithSubGroup();
            fix.detectChanges();

            // Verify there is one subgroup
            expect(queryBuilder.expressionTree.filteringOperands.filter(o => o instanceof FilteringExpressionsTree).length).toBe(1);

            // Verify the operator of the subgroup is an 'And' line.
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeRootGroupOperatorLine(fix) as HTMLElement, 'and');
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeGroupOperatorLine(fix, [0]) as HTMLElement, 'or');

            // Click the 'OR' subgroup button
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 2);
            await fix.whenStable();
            fix.detectChanges();

            // Click the 'Switch to AND' drop down item
            QueryBuilderFunctions.clickContextMenuItem(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Verify the operator of the subgroup is an 'And' line.
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeGroupOperatorLine(fix, [0]) as HTMLElement, 'and');

            // Click the 'AND' subgroup button
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 2);
            await fix.whenStable();
            fix.detectChanges();

            // Click the 'Ungroup' drop down item
            QueryBuilderFunctions.clickContextMenuItem(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Verify there are no subgroups anymore
            expect(queryBuilder.expressionTree.filteringOperands.filter(o => o instanceof FilteringExpressionsTree).length).toBe(0);
        });

        it('Should disable changing a selected entity when "disableEntityChange"=true', () => {
            queryBuilder.disableEntityChange = true;
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTreeWithSubGroup();
            fix.detectChanges();

            const selectEntity = QueryBuilderFunctions.getQueryBuilderEntitySelect(fix, 0);
            expect(selectEntity.children[0].classList.contains('igx-input-group--disabled')).toBe(true);
        });

        it('Should disable changing a selected entity when "disableEntityChange"=true only after initial selection', async () => {
            queryBuilder.disableEntityChange = true;
            fix.detectChanges();

            const selectEntity = QueryBuilderFunctions.getQueryBuilderEntitySelect(fix, 0);
            expect(selectEntity.children[0].classList.contains('igx-input-group--disabled')).toBe(false);
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 0, 0);

            expect(selectEntity.children[0].classList.contains('igx-input-group--disabled')).toBe(true);
        });

        it('Should disable changing the selected fields when "disableReturnFieldsChange"=true', () => {
            queryBuilder.disableReturnFieldsChange = true;
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTreeWithSubGroup();
            fix.detectChanges();

            const fieldsCombo = QueryBuilderFunctions.getQueryBuilderFieldsCombo(fix, 0);
            expect(fieldsCombo.children[0].classList.contains('igx-input-group--disabled')).toBe(true);
        });

        it(`Should show 'Ungroup' as disabled in root group context menu.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTreeWithSubGroup();
            fix.detectChanges();

            // Click the 'AND' root group button
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 0);
            await fix.whenStable();
            fix.detectChanges();

            // Verify 'Ungroup' is disabled
            QueryBuilderFunctions.verifyContextMenuItemDisabled(fix, 1, true);

            // Click the 'OR' subgroup button
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 2);
            await fix.whenStable();
            fix.detectChanges();

            // Verify 'Ungroup' is enabled
            QueryBuilderFunctions.verifyContextMenuItemDisabled(fix, 1, false);
        });

        it('Should close the open group context menu when its button is clicked.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTreeWithSubGroup();
            fix.detectChanges();
            const dropDown: IgxDropDownComponent = QueryBuilderFunctions.getQueryBuilderGroupContextMenus(fix)[2]
                .query(By.directive(IgxDropDownComponent)).componentInstance;

            const opened = firstValueFrom(dropDown.opened);
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 2);
            fix.detectChanges();
            await opened;
            expect(queryBuilder.isContextMenuVisible).toBe(true);

            const closed = firstValueFrom(dropDown.closed);
            const opening = vi.fn();
            dropDown.opening.subscribe(opening);
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 2);
            fix.detectChanges();
            await closed;
            fix.detectChanges();

            expect(opening).not.toHaveBeenCalled();
            expect(queryBuilder.isContextMenuVisible).toBe(false);
        });

        it(`Should insert a reversed group after the expression when 'Add group' is chosen from its add menu.`, async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Hover expression and click add button
            UIInteractions.hoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [1]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();
            (QueryBuilderFunctions.getQueryBuilderTreeExpressionIcon(fix, [1], 'add') as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();

            // Click 'add group' option
            await QueryBuilderFunctions.clickQueryBuilderTreeAddOption(fix, 1);

            const rootGroup = queryBuilder.queryTree.rootGroup;
            const newGroup = rootGroup.children[2] as ExpressionGroupItem;
            expect(newGroup).toBeInstanceOf(ExpressionGroupItem);
            expect(newGroup.operator).toBe(FilteringLogic.Or);
            expect(newGroup.children.length).toBe(1);
            expect((rootGroup.children[1] as ExpressionOperandItem).inAddMode).toBe(true);

            // The new group's initial condition is in edit mode and empty
            QueryBuilderFunctions.verifyEditModeExpressionInputValues(fix, '', '', '');
        });

        it('Should exit add mode when another expression is edited.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            UIInteractions.hoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [1]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();
            (QueryBuilderFunctions.getQueryBuilderTreeExpressionIcon(fix, [1], 'add') as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();
            await QueryBuilderFunctions.clickQueryBuilderTreeAddOption(fix, 0);

            const addModeExpression = queryBuilder.queryTree.rootGroup.children[1] as ExpressionOperandItem;
            expect(addModeExpression.inAddMode).toBe(true);

            // Click the last chip to enter its edit mode
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [2]);
            await fix.whenStable();
            fix.detectChanges();

            expect(addModeExpression.inAddMode).toBe(false);
            // The empty condition added after the expression is discarded
            expect(queryBuilder.queryTree.rootGroup.children.length).toBe(3);
        });

        it('Should move add mode to the expression a condition is added after.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            const [, firstExpression, secondExpression] = queryBuilder.queryTree.rootGroup.children as ExpressionOperandItem[];

            // Add a condition after the second expression and discard it
            const firstItem = QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [1]) as HTMLElement;
            UIInteractions.hoverElement(firstItem);
            await fix.whenStable();
            fix.detectChanges();
            (QueryBuilderFunctions.getQueryBuilderTreeExpressionIcon(fix, [1], 'add') as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();
            await QueryBuilderFunctions.clickQueryBuilderTreeAddOption(fix, 0);
            UIInteractions.simulateClickEvent(QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix));
            await fix.whenStable();
            fix.detectChanges();
            UIInteractions.unhoverElement(firstItem);
            await fix.whenStable();
            fix.detectChanges();

            // Add a condition after the third expression
            UIInteractions.hoverElement(QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [2]) as HTMLElement);
            await fix.whenStable();
            fix.detectChanges();
            (QueryBuilderFunctions.getQueryBuilderTreeExpressionIcon(fix, [2], 'add') as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();
            await QueryBuilderFunctions.clickQueryBuilderTreeAddOption(fix, 0);

            expect(firstExpression.inAddMode).toBe(false);
            expect(secondExpression.inAddMode).toBe(true);
            expect(queryBuilder.queryTree.rootGroup.children.indexOf(secondExpression)).toBe(2);
            expect(queryBuilder.queryTree.rootGroup.children.length).toBe(4);
        });

        it('Should emit inEditModeChange from a nested query when a condition is added in it.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Enter edit mode of the nested query condition to expand it
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            const innerTree = fix.debugElement.queryAll(By.directive(IgxQueryBuilderTreeComponent))[1].componentInstance as IgxQueryBuilderTreeComponent;
            vi.spyOn(innerTree.inEditModeChange, 'emit');

            // Hover the first nested expression and click its add button
            const innerItem = QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [0], 1) as HTMLElement;
            UIInteractions.hoverElement(innerItem);
            await fix.whenStable();
            fix.detectChanges();
            const addIcon = Array.from(innerItem.querySelectorAll('.igx-filter-tree__expression-actions igx-icon'))
                .find(icon => (icon as HTMLElement).innerText === 'add') as HTMLElement;
            addIcon.click();
            await fix.whenStable();
            fix.detectChanges();
            await QueryBuilderFunctions.clickQueryBuilderTreeAddOption(fix, 0);

            expect(innerTree.inEditModeChange.emit).toHaveBeenCalledWith(queryBuilder.queryTree.rootGroup.children[0] as ExpressionOperandItem);
            expect((innerTree.rootGroup.children[0] as ExpressionOperandItem).inAddMode).toBe(true);
            expect(innerTree.rootGroup.children.length).toBe(3);
            expect((queryBuilder.queryTree.rootGroup.children[0] as ExpressionOperandItem).inEditMode).toBe(true);
        });

        it('Should remove a newly added group when its only condition is discarded.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Add new 'Or' group.
            const group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;
            const buttonsContainer = Array.from(group.querySelectorAll('.igx-filter-tree__buttons'))[1];
            (Array.from(buttonsContainer.querySelectorAll('button'))[1] as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 4, 7);

            // Discard the group's initial condition
            UIInteractions.simulateClickEvent(QueryBuilderFunctions.getQueryBuilderExpressionCloseButton(fix));
            await fix.whenStable();
            fix.detectChanges();

            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 3, 6);
            expect(queryBuilder.queryTree.rootGroup.children.some(c => c instanceof ExpressionGroupItem)).toBe(false);
        });

        it('Should close the expression add menu when its button loses focus.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            const treeItem = QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [1]) as HTMLElement;
            treeItem.dispatchEvent(new FocusEvent('focusin'));
            UIInteractions.hoverElement(treeItem);
            await fix.whenStable();
            fix.detectChanges();
            const expression = queryBuilder.queryTree.rootGroup.children[1] as ExpressionOperandItem;
            expect(expression.focused).toBe(true);

            const addButton = (QueryBuilderFunctions.getQueryBuilderTreeExpressionIcon(fix, [1], 'add') as HTMLElement).closest('button');
            addButton.click();
            await fix.whenStable();
            fix.detectChanges();
            const addMenu = Array.from(document.querySelectorAll(`.${QueryBuilderSelectors.DROP_DOWN_LIST_SCROLL}`))
                .find(list => (list as HTMLElement).checkVisibility());
            expect(addMenu).toBeDefined();

            addButton.dispatchEvent(new FocusEvent('blur'));
            await fix.whenStable();
            fix.detectChanges();

            expect(expression.focused).toBe(false);
            expect((addMenu as HTMLElement).checkVisibility()).toBe(false);
        });

        it('Should unfocus an expression when focus leaves it after another expression lost focus.', () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            const [, firstExpression, secondExpression] = queryBuilder.queryTree.rootGroup.children as ExpressionOperandItem[];
            const firstItem = QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [1]) as HTMLElement;
            const secondItem = QueryBuilderFunctions.getQueryBuilderTreeItem(fix, [2]) as HTMLElement;

            firstItem.dispatchEvent(new FocusEvent('focusin'));
            firstItem.dispatchEvent(new FocusEvent('focusout'));
            // The first blur has no previously focused container to compare with
            expect(firstExpression.focused).toBe(true);

            secondItem.dispatchEvent(new FocusEvent('focusin'));
            expect(firstExpression.focused).toBe(false);
            expect(secondExpression.focused).toBe(true);

            secondItem.dispatchEvent(new FocusEvent('focusout'));
            expect(secondExpression.focused).toBe(false);
        });

        it('Should select all return fields when an expression is committed with none selected.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            queryBuilder.showEntityChangeDialog = false;
            fix.detectChanges();

            // Click selectAll button in order to deselect all fields
            await QueryBuilderFunctions.selectFieldsInEditModeExpression(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.expressionTree.returnFields).toEqual([]);

            // Edit an existing expression and commit it
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fix);
            await fix.whenStable();
            // Removing the focused element during change detection fires a synchronous blur that drains pending
            // microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement)?.blur();
            fix.detectChanges();

            const allFields = ['OrderId', 'OrderName', 'OrderDate', 'Delivered'];
            expect(queryBuilder.queryTree.selectedReturnFields).toEqual(allFields);
            expect(queryBuilder.expressionTree.returnFields).toEqual(allFields);
        });

        it('Should use matching operands, formats and editors for time, date-time, currency, percent and untyped fields.', async () => {
            fix.componentInstance.entities = [
                {
                    name: 'Shifts', fields: [
                        { field: 'Start', dataType: 'time' },
                        { field: 'Updated', dataType: 'dateTime' },
                        { field: 'Rate', dataType: 'currency' },
                        { field: 'Share', dataType: 'percent' },
                        { field: 'Note' }
                    ]
                }
            ];
            fix.detectChanges();

            await QueryBuilderFunctions.selectEntityAndClickInitialAddCondition(fix, 0);

            const [start, updated, rate, share, note] = queryBuilder.queryTree.fields;
            expect(start.filters).toBe(IgxTimeFilteringOperand.instance());
            expect(start.pipeArgs.format).toBe('mediumTime');
            expect(updated.filters).toBe(IgxDateTimeFilteringOperand.instance());
            expect(updated.pipeArgs.format).toBe('medium');
            expect(rate.filters).toBe(IgxNumberFilteringOperand.instance());
            expect(share.filters).toBe(IgxNumberFilteringOperand.instance());
            expect(note.filters).toBe(IgxStringFilteringOperand.instance());

            // A time field is edited with a time picker which opens on Enter
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0);
            const timePicker = fix.debugElement.query(By.directive(IgxTimePickerComponent));
            expect(timePicker).not.toBeNull();
            const timePickerInstance = timePicker.componentInstance as IgxTimePickerComponent;
            expect(timePickerInstance.collapsed).toBe(true);

            UIInteractions.triggerKeyDownEvtUponElem('Enter', timePicker.nativeElement);
            await fix.whenStable();
            fix.detectChanges();
            expect(timePickerInstance.collapsed).toBe(false);

            timePickerInstance.close();
            await fix.whenStable();
            fix.detectChanges();

            // A field without data type falls back to string conditions
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 4);
            expect(queryBuilder.queryTree.selectedField.filters).toBe(IgxStringFilteringOperand.instance());
            expect(queryBuilder.queryTree.selectedCondition).toBe('equals');
        });

        it('Should apply the operator switched before the first condition is committed.', async () => {
            // A single unnamed entity (as in the grid's advanced filtering) starts without an expression tree.
            const singleEntityFix = TestBed.createComponent(IgxQueryBuilderSingleEntitySampleTestComponent);
            singleEntityFix.detectChanges();
            const singleEntityQueryBuilder = singleEntityFix.componentInstance.queryBuilder;
            expect(singleEntityQueryBuilder.expressionTree).toBeUndefined();

            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(singleEntityFix);
            await singleEntityFix.whenStable();
            singleEntityFix.detectChanges();
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeRootGroupOperatorLine(singleEntityFix) as HTMLElement, 'and');

            // Switch the operator through the group context menu. The first switch discards the still empty condition,
            // the following ones only change the operator the first condition will be created with.
            for (const [operator, line] of [[FilteringLogic.Or, 'or'], [FilteringLogic.And, 'and'], [FilteringLogic.Or, 'or']] as const) {
                QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(singleEntityFix, 0);
                await singleEntityFix.whenStable();
                singleEntityFix.detectChanges();
                QueryBuilderFunctions.clickContextMenuItem(singleEntityFix, 0);
                await singleEntityFix.whenStable();
                singleEntityFix.detectChanges();

                expect(singleEntityQueryBuilder.expressionTree).toBeFalsy();
                expect(singleEntityQueryBuilder.queryTree.initialOperator).toBe(operator);
                QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeRootGroupOperatorLine(singleEntityFix) as HTMLElement, line);
            }

            // Add and commit the first condition
            QueryBuilderFunctions.clickQueryBuilderInitialAddConditionBtn(singleEntityFix);
            await singleEntityFix.whenStable();
            singleEntityFix.detectChanges();
            await QueryBuilderFunctions.selectColumnInEditModeExpression(singleEntityFix, 1); // Select 'OrderName' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(singleEntityFix, 0); // Select 'Contains' operator.
            UIInteractions.clickAndSendInputElementValue(QueryBuilderFunctions.getQueryBuilderValueInput(singleEntityFix).querySelector('input'), 'a');
            await singleEntityFix.whenStable();
            singleEntityFix.detectChanges();
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(singleEntityFix);
            await singleEntityFix.whenStable();
            // Removing the focused element during change detection fires a synchronous blur that drains pending
            // microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement)?.blur();
            singleEntityFix.detectChanges();

            expect(singleEntityQueryBuilder.expressionTree.operator).toBe(FilteringLogic.Or);
            expect(singleEntityQueryBuilder.expressionTree.filteringOperands.length).toBe(1);
            QueryBuilderFunctions.verifyOperatorLine(QueryBuilderFunctions.getQueryBuilderTreeRootGroupOperatorLine(singleEntityFix) as HTMLElement, 'or');
        });

        it('Should handle selecting an entity without fields.', async () => {
            fix.componentInstance.entities = [...fix.componentInstance.entities, { name: 'Empty' }];
            fix.detectChanges();

            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 2);
            await fix.whenStable();
            fix.detectChanges();

            expect(queryBuilder.queryTree.fields).toEqual([]);
            expect(queryBuilder.queryTree.selectedReturnFields).toEqual([]);
            expect(queryBuilder.expressionTree.entity).toBe('Empty');
        });

        it('Should show all fields or a truncated list of the return fields in nested query chips.', () => {
            let tree = QueryBuilderFunctions.generateExpressionTree();
            (tree.filteringOperands[0] as IFilteringExpression).searchTree.returnFields = ['Id', 'ProductName', 'OrderId', 'Released'];
            queryBuilder.expressionTree = tree;
            fix.detectChanges();

            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'OrderId', 'In',
                `Products / ${queryBuilder.resourceStrings.igx_query_builder_all_fields}`);

            tree = QueryBuilderFunctions.generateExpressionTree();
            (tree.filteringOperands[0] as IFilteringExpression).searchTree.returnFields = ['ProductName', 'OrderId', 'Released'];
            queryBuilder.expressionTree = tree;
            fix.detectChanges();

            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'OrderId', 'In', 'Products / ProductName, OrderId, Rel ...');
        });
    });

    describe('API', () => {
        beforeEach(async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            vi.spyOn(queryBuilder.expressionTreeChange, 'emit');
        });

        it(`Should commit the changes in a valid edited condition when the 'commit' method is called.`, async () => {
            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Change the current condition
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1);
            expect(queryBuilder.canCommit()).toBe(false);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);
            expect(queryBuilder.canCommit()).toBe(false);
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a');
            await fix.whenStable();
            fix.detectChanges();

            // Apply the changes
            queryBuilder.commit();
            await fix.whenStable();
            fix.detectChanges();

            // Verify expression is commited
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [1], 'OrderName', 'Contains', 'a');

            // Verify event is not fired
            expect(queryBuilder.expressionTreeChange.emit).toHaveBeenCalledTimes(0);
        });

        it(`Should discard the changes in a valid edited condition when the 'discard' method is called.`, async () => {
            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1]);
            await fix.whenStable();
            fix.detectChanges();

            // Change the current condition
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1);
            expect(queryBuilder.canCommit()).toBe(false);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0);
            expect(queryBuilder.canCommit()).toBe(false);
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, 'a');
            await fix.whenStable();
            fix.detectChanges();

            // Discard the changes
            queryBuilder.discard();
            await fix.whenStable();
            fix.detectChanges();

            // Verify expression is not commited
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [1], 'OrderId', 'Greater Than', '3');

            // Verify event is not fired
            expect(queryBuilder.expressionTreeChange.emit).toHaveBeenCalledTimes(0);
        });

        it('Should properly commit/discard changes in nested query.', async () => {
            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit()).toBe(true);

            // Start editing expression in the nested query
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [1], 1);
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit()).toBe(true);
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0, 1);
            expect(queryBuilder.canCommit()).toBe(false);

            // Discard the changes
            queryBuilder.discard();
            await fix.whenStable();
            fix.detectChanges();

            // Verify the nested query is collapsed
            expect(fix.debugElement.query(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}--level-1`)).nativeElement.checkVisibility()).toBe(false);

            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Start editing expression in the nested query
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0], 1);
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit()).toBe(true);
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 0, 1);
            expect(queryBuilder.canCommit()).toBe(false);
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fix, 0, 1);
            expect(queryBuilder.canCommit()).toBe(false);
            const input = QueryBuilderFunctions.getQueryBuilderValueInput(fix, false, 1).querySelector('input');
            UIInteractions.clickAndSendInputElementValue(input, '1');
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.canCommit()).toBe(true);

            // Apply the changes
            queryBuilder.commit();
            await fix.whenStable();
            fix.detectChanges();

            // Verify the nested query is collapsed
            expect(fix.debugElement.query(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_TREE}--level-1`)).nativeElement.checkVisibility()).toBe(false);

            // Expand the nested query by putting it in edit mode
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Verify edited expressions
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'Id', 'Equals', '1', 1);
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [1], 'Released', 'True', undefined, 1);

            // close chip
            queryBuilder.discard();
            await fix.whenStable();
            fix.detectChanges();

            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1, 1);
            await fix.whenStable();
            fix.detectChanges();

            // Confirm the change
            const dialogOutlet: HTMLElement = fix.debugElement.queryAll(By.css(`.igx-dialog`))[0].nativeElement;
            const confirmButton = Array.from(dialogOutlet.querySelectorAll('button'))[1];
            expect(confirmButton.innerText).toEqual('Confirm');
            confirmButton.click();
            await fix.whenStable();
            fix.detectChanges();

            // Discard the changes
            queryBuilder.discard();
            await fix.whenStable();
            fix.detectChanges();

            // Expand the nested query by putting it in edit mode
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [0]);
            await fix.whenStable();
            fix.detectChanges();

            // Verify edited expressions
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [0], 'Id', 'Equals', '1', 1);
            QueryBuilderFunctions.verifyExpressionChipContent(fix, [1], 'Released', 'True', undefined, 1);
        });

        it('Should NOT throw errors when an invalid condition is committed through API.', async () => {
            vi.spyOn(console, 'error');
            // Click the existing chip to enter edit mode.
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fix, [2]);
            await fix.whenStable();
            fix.detectChanges();

            // Change the current condition
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fix, 1);
            expect(queryBuilder.canCommit()).toBe(false);

            let errMessage = '';
            // Apply the changes
            try {
                queryBuilder.commit();
                await fix.whenStable();
                fix.detectChanges();
            } catch (err) {
                errMessage = err.message;
            }

            expect(errMessage).toBe("Expression tree can't be committed in the current state. Use `canCommit` method to check if the current state is valid.");
        });

        it('isContextMenuVisible should reflect the group context menu visibility.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTreeWithSubGroup();
            fix.detectChanges();

            // Open the subgroup context menu.
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix, 2);
            await fix.whenStable();
            fix.detectChanges();

            expect(queryBuilder.isContextMenuVisible).toBe(true);
        });

        it('Should recreate the expression tree when entities are reassigned.', () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Simulate an expression restored from serialized state: no condition logic and an ISO date string.
            const dateExpr = queryBuilder.expressionTree.filteringOperands
                .find(o => (o as IFilteringExpression).fieldName === 'OrderDate') as IFilteringExpression;
            dateExpr.condition = { name: 'after' } as IFilteringExpression['condition'];
            dateExpr.searchVal = '2024-01-15T00:00:00.000Z';

            // Reassign a new entities reference while an expression tree is set.
            queryBuilder.entities = [...queryBuilder.entities];
            fix.detectChanges();

            expect(dateExpr.condition).toBe(IgxDateFilteringOperand.instance().condition('after'));
            expect(dateExpr.condition.logic).toEqual(expect.any(Function));
            expect(dateExpr.searchVal).toEqual(expect.any(Date));
            expect(queryBuilder.expressionTree.entity).toBe('Orders');
        });

        it(`Should remove an empty edited condition when the 'commit' method is called.`, async () => {
            // Add a new condition to the root group
            const group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;
            const buttonsContainer = Array.from(group.querySelectorAll('.igx-filter-tree__buttons'))[1];
            (Array.from(buttonsContainer.querySelectorAll('button'))[0] as HTMLElement).click();
            await fix.whenStable();
            fix.detectChanges();
            expect(queryBuilder.queryTree.hasEditedExpression).toBe(true);
            expect(queryBuilder.canCommit()).toBe(true);

            queryBuilder.commit();
            await fix.whenStable();
            fix.detectChanges();

            expect(queryBuilder.queryTree.hasEditedExpression).toBe(false);
            expect(QueryBuilderFunctions.getQueryBuilderEditModeContainer(fix, false)).toBeUndefined();
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 3, 6);
            expect(queryBuilder.expressionTree.filteringOperands.length).toBe(3);
        });

        it(`Should focus the root group's 'Add condition' button when 'setAddButtonFocus' is called.`, () => {
            const group = QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement;
            const buttonsContainer = Array.from(group.querySelectorAll('.igx-filter-tree__buttons'))[1];
            const addConditionButton = Array.from(buttonsContainer.querySelectorAll('button'))[0] as HTMLElement;

            queryBuilder.setAddButtonFocus();

            expect(document.activeElement).toBe(addConditionButton);
        });
    });

    describe('Keyboard navigation', () => {
        it('Should navigate with Tab/Shift+Tab through entity and fields inputs, chips, their respective drop & delete icons and operator drop-down button', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            QueryBuilderFunctions.verifyQueryBuilderTabbableElements(fix);
        });

        it('Should navigate with Tab/Shift+Tab through chips" "edit", "cancel" buttons, fields of a condition in edit mode.', async () => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            const chip = fix.debugElement.queryAll(By.directive(IgxChipComponent))[0];

            await QueryBuilderFunctions.hitKeyUponElementAndDetectChanges(fix, ' ', chip.nativeElement);

            // const chipActions = fix.debugElement.query(By.css('.igx-filter-tree__expression-actions'));
            // QueryBuilderFunctions.verifyTabbableChipActions(chipActions);

            // // Open Edit mode and check condition line elements
            // await QueryBuilderFunctions.hitKeyUponElementAndDetectChanges(fix, ' ', chipActions.children[0].nativeElement, 200);

            const editLine = fix.debugElement.queryAll(By.css('.igx-filter-tree__inputs'))[1];
            QueryBuilderFunctions.verifyTabbableConditionEditLineElements(editLine);

            const editDialog = fix.debugElement.queryAll(By.css(`.${QueryBuilderSelectors.QUERY_BUILDER_BODY}`))[1];
            QueryBuilderFunctions.verifyTabbableInConditionDialogElements(editDialog);
        });

        it('Should start editing a condition when pressing \'Enter\' on its respective chip.', async () => {
            //!Both Enter and Space should work
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            const chip = fix.debugElement.queryAll(By.directive(IgxChipComponent))[0];

            await QueryBuilderFunctions.hitKeyUponElementAndDetectChanges(fix, ' ', chip.nativeElement);

            let editLine = fix.debugElement.queryAll(By.css('.igx-filter-tree__inputs'))[1];
            QueryBuilderFunctions.verifyTabbableConditionEditLineElements(editLine);

            // Discard the changes
            queryBuilder.discard();
            await fix.whenStable();
            fix.detectChanges();

            await QueryBuilderFunctions.hitKeyUponElementAndDetectChanges(fix, 'Enter', chip.nativeElement);

            editLine = fix.debugElement.queryAll(By.css('.igx-filter-tree__inputs'))[1];
            QueryBuilderFunctions.verifyTabbableConditionEditLineElements(editLine);
        });

        it('Should remove a chip in when pressing \'Enter\' on its \'remove\' icon.', async () => {
            //!Both Enter and Space should work
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();

            // Verify there are three chip expressions.
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 3, 6);

            // Press 'Enter' on the remove icon of the second chip.
            const chip = QueryBuilderFunctions.getQueryBuilderTreeExpressionChip(fix, [1]);
            const removeIcon = ControlsFunction.getChipRemoveButton(chip as HTMLElement);
            await QueryBuilderFunctions.hitKeyUponElementAndDetectChanges(fix, 'Enter', removeIcon);
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 2, 5);

            // Press 'Space' on the remove icon of the second chip.
            const chip2 = QueryBuilderFunctions.getQueryBuilderTreeExpressionChip(fix, [0]);
            const removeIcon2 = ControlsFunction.getChipRemoveButton(chip2 as HTMLElement);
            await QueryBuilderFunctions.hitKeyUponElementAndDetectChanges(fix, ' ', removeIcon2);
            QueryBuilderFunctions.verifyRootAndSubGroupExpressionsCount(fix, 1, 1);
        });
    });

    describe('Templates', () => {
        let fixture: ComponentFixture<IgxQueryBuilderCustomTemplateSampleTestComponent>;
        beforeEach(async () => {
            fixture = TestBed.createComponent(IgxQueryBuilderCustomTemplateSampleTestComponent);
            fixture.detectChanges();
            queryBuilder = fixture.componentInstance.queryBuilder;
        });

        it('Should render custom header properly.', () => {
            expect(QueryBuilderFunctions.getQueryBuilderHeaderText(fixture)).toBe('Custom Title');
        });

        it('Should allow setting the search value template through the input setter.', () => {
            const directiveTemplate = queryBuilder.searchValueTemplate;
            expect(directiveTemplate).toBeDefined();

            // The explicitly set template must take precedence over the content-projected directive's template.
            const customTemplate = {} as typeof directiveTemplate;
            queryBuilder.searchValueTemplate = customTemplate;

            expect(queryBuilder.searchValueTemplate).toBe(customTemplate);
            expect(queryBuilder.searchValueTemplate).not.toBe(directiveTemplate);
        });

        it('Should merge custom header resource strings with defaults.', () => {
            const header = fixture.debugElement.query(By.directive(IgxQueryBuilderHeaderComponent)).componentInstance as IgxQueryBuilderHeaderComponent;
            const defaultResources = header.resourceStrings;
            const customAndLabel = 'Custom AND';

            expect(defaultResources).toBeDefined();
            const defaultOrLabel = defaultResources.igx_query_builder_or_label;

            // Provide only a partial set of strings; the setter must fill the rest from the defaults.
            header.resourceStrings = { igx_query_builder_and_label: customAndLabel } as IQueryBuilderResourceStrings;

            expect(header.resourceStrings.igx_query_builder_and_label).toBe(customAndLabel);
            expect(header.resourceStrings.igx_query_builder_or_label).toBe(defaultOrLabel);
        });

        it('Should accept the search value template context.', () => {
            expect(IgxQueryBuilderSearchValueTemplateDirective.ngTemplateContextGuard(
                {} as IgxQueryBuilderSearchValueTemplateDirective,
                {}
            )).toBe(true);
        });

        it('Should render custom input template properly.', async () => {
            //Enter edit mode
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fixture, [0]);
            await fixture.whenStable();
            fixture.detectChanges();

            const editModeContainer = QueryBuilderFunctions.getQueryBuilderEditModeContainer(fixture, false);
            const input = editModeContainer.querySelector('input.custom-class') as HTMLInputElement;
            const selectedField = editModeContainer.querySelector('p.selectedField') as HTMLInputElement;
            const selectedCondition = editModeContainer.querySelector('p.selectedCondition') as HTMLInputElement;

            expect(input).toBeDefined();
            expect(input.value).toBe('3');
            expect(selectedField).toBeDefined();
            expect(selectedField.innerText).toBe('OrderId');
            expect(selectedCondition).toBeDefined();
            expect(selectedCondition.innerText).toBe('greaterThan');

            //Edit input value
            UIInteractions.clickAndSendInputElementValue(input, '5');
            await fixture.whenStable();
            fixture.detectChanges();

            // Commit the populated expression.
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fixture);
            await fixture.whenStable();
            fixture.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fixture.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "OrderId",
      "condition": {
        "name": "greaterThan",
        "isUnary": false,
        "iconName": "filter_greater_than"
      },
      "conditionName": "greaterThan",
      "searchVal": 5,
      "searchTree": null,
      "ignoreCase": true
    }
  ],
  "operator": 0,
  "entity": "Orders",
  "returnFields": [
    "OrderId",
    "OrderName",
    "OrderDate",
    "Delivered"
  ]
}`);
        });

        it('Should apply field formatter properly.', async () => {
            // Add new expression
            const btn = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fixture, 0)[0] as HTMLElement;
            btn.click();
            fixture.detectChanges();

            // Populate edit inputs.
            await QueryBuilderFunctions.selectColumnInEditModeExpression(fixture, 0); // Select 'OrderId' column.
            await QueryBuilderFunctions.selectOperatorInEditModeExpression(fixture, 0); // Select 'Equals' operator.

            // Verify combo template is displayed
            let editModeContainer = Array.from(QueryBuilderFunctions.getQueryBuilderExpressionsContainer(fixture).querySelectorAll('.igx-filter-tree__inputs'))[1];
            let combo = editModeContainer.querySelector('.igx-combo');
            expect(combo).toBeDefined();

            // Open the combo
            (combo.querySelector('igx-input-group') as HTMLElement).click();
            await fixture.whenStable();
            fixture.detectChanges();
            // Select item
            const outlet = Array.from(document.querySelectorAll(`.igx-drop-down__list-scroll`))
                .filter(item => (item as HTMLElement).checkVisibility())[0] as HTMLElement;

            const comboItem = outlet.querySelectorAll(`.igx-drop-down__item`)[0] as HTMLElement;
            comboItem.click();
            await fixture.whenStable();
            fixture.detectChanges();

            // Commit the expression
            QueryBuilderFunctions.clickQueryBuilderExpressionCommitButton(fixture);
            fixture.detectChanges();
            // Verify chips
            QueryBuilderFunctions.verifyExpressionChipContent(fixture, [0], 'OrderId', 'Greater Than', '3');
            QueryBuilderFunctions.verifyExpressionChipContent(fixture, [1], 'OrderId', 'Equals', '0');

            // Enter edit mode
            QueryBuilderFunctions.clickQueryBuilderTreeExpressionChip(fixture, [1]);
            await fixture.whenStable();
            fixture.detectChanges();
            // Verify inputs values
            editModeContainer = Array.from(QueryBuilderFunctions.getQueryBuilderExpressionsContainer(fixture).querySelectorAll('.igx-filter-tree__inputs'))[1];
            const selects = Array.from(editModeContainer.querySelectorAll('igx-select'));
            combo = editModeContainer.querySelector('.igx-combo');
            expect(selects[0].querySelector('input').value).toBe('OrderId');
            expect(selects[1].querySelector('input').value).toBe('Equals');
            expect(combo.querySelector('input').value).toBe('A');
        });
    });

    describe('Localization', () => {
        it('Should correctly change resource strings for Query Builder.', async () => {
            queryBuilder.resourceStrings = Object.assign({}, queryBuilder.resourceStrings, {
                igx_query_builder_filter_operator_and: 'My and',
                igx_query_builder_filter_operator_or: 'My or',
                igx_query_builder_and_label: 'My and',
                igx_query_builder_or_label: 'My or',
                igx_query_builder_switch_group: 'My switch to {0}',
                igx_query_builder_add_condition_root: 'My condition',
                igx_query_builder_add_group_root: 'My group',
                igx_query_builder_ungroup: 'My ungroup',
                igx_query_builder_dialog_title: 'My Confirmation',
                igx_query_builder_dialog_message: 'My changing entity message',
                igx_query_builder_dialog_checkbox_text: 'My do not show this dialog again',
                igx_query_builder_dialog_cancel: 'My Cancel',
                igx_query_builder_dialog_confirm: 'My Confirm',
                igx_query_builder_drop_ghost_text: 'My Drop here to insert'
            });
            fix.detectChanges();

            // Select 'Orders' entity
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 1);
            await fix.whenStable();
            fix.detectChanges();

            expect((QueryBuilderFunctions.getQueryBuilderInitialAddConditionBtn(fix, 0) as HTMLElement).querySelector('span').innerText)
                .toBe('My condition');

            // Click the 'My and' group button
            QueryBuilderFunctions.clickQueryBuilderGroupContextMenu(fix);
            await fix.whenStable();
            fix.detectChanges();

            expect((QueryBuilderFunctions.getQueryBuilderGroupContextMenuDropDownItems(fix)[0]).querySelector('span').innerText)
                .toBe('My switch to MY OR');
            expect((QueryBuilderFunctions.getQueryBuilderGroupContextMenuDropDownItems(fix)[1]).querySelector('span').innerText)
                .toBe('My ungroup');

            // Show changing entity alert dialog
            await QueryBuilderFunctions.selectEntityInEditModeExpression(fix, 0);
            await fix.whenStable();
            fix.detectChanges();
            const dialogOutlet = document.querySelector('.igx-dialog__window');
            expect(dialogOutlet).toBeDefined();

            expect(dialogOutlet.querySelector('.igx-dialog__window-title').textContent.trim()).toBe('My Confirmation');
            expect(dialogOutlet.querySelector('.igx-query-builder-dialog').children[0].textContent.trim()).toBe('My changing entity message');
            expect(dialogOutlet.querySelector('.igx-query-builder-dialog').children[1].textContent.trim()).toBe('My do not show this dialog again');
            expect(dialogOutlet.querySelector('.igx-dialog__window-actions').children[0].textContent.trim()).toBe('My Cancel');
            expect(dialogOutlet.querySelector('.igx-dialog__window-actions').children[1].textContent.trim()).toBe('My Confirm');

            //Drag ghost text check
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTree();
            fix.detectChanges();
            const draggedChip = fix.debugElement.queryAll(By.directive(IgxChipComponent))[3].componentInstance;
            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 10, 10, false);
            const dropGhost = QueryBuilderFunctions.getDropGhost(fix) as HTMLElement;
            expect(draggedChip.dragDirective.ghostElement).toBeTruthy();
            expect(dropGhost).toBeDefined();
            expect(dropGhost.innerText).toBe('My Drop here to insert');
        });
    });

    describe('Drag and drop', () => {
        const ROW_HEIGHT = 40;
        const DROP_CONDITION_HERE = "Drop here to insert";
        let chipComponents = [];
        // Post-drop chip focus timeout (DEFAULT_CHIP_FOCUS_DELAY in query-builder-tree.component.ts)
        const CHIP_FOCUS_DELAY = 50;
        // A mouse drag in progress keeps an RxJS sampleTime() timer alive in the drag service, so the fixture
        // does not become stable until the drag ends. Specs calling this install a fake clock first and
        // advance it past the post-drop chip focus timeout instead of fix.whenStable().
        const waitForMouseDragToSettle = (ms = CHIP_FOCUS_DELAY) => advance(fix, ms);
        // Mouse drags a condition over another condition's chip, keeping the pointer down
        const dragOverChip = async (draggedChip: IgxChipComponent, targetChip: IgxChipComponent) => {
            const dragDir = draggedChip.dragDirective;
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(draggedChip.chipArea.nativeElement);
            dragDir.onPointerDown({ pointerId: 1, pageX: draggedChipCenter.X, pageY: draggedChipCenter.Y } as PointerEvent);
            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X + 10, draggedChipCenter.Y + 10);
            fix.detectChanges();

            // The dragged condition collapses and the drop ghost is rendered, so the target is measured after each move
            for (let i = 0; i < 2; i++) {
                const targetChipCenter = QueryBuilderFunctions.getElementCenter(targetChip.chipArea.nativeElement);
                await QueryBuilderFunctions.dragMove(dragDir, targetChipCenter.X, targetChipCenter.Y);
                fix.detectChanges();
            }
        };
        // Releases the pointer over the target chip, so the drop is executed by the target chip (dragDrop)
        // before the dragged chip ends its move (moveEnd)
        const releaseOverChip = (draggedChip: IgxChipComponent, targetChip: IgxChipComponent) => {
            const targetChipCenter = QueryBuilderFunctions.getElementCenter(targetChip.chipArea.nativeElement);
            draggedChip.dragDirective.onPointerUp({ pointerId: 1, pageX: targetChipCenter.X, pageY: targetChipCenter.Y } as PointerEvent);
            fix.detectChanges();
        };
        beforeEach(() => {
            queryBuilder.expressionTree = QueryBuilderFunctions.generateExpressionTreeWithSubGroup();
            fix.detectChanges();

            chipComponents = fix.debugElement.queryAll(By.directive(IgxChipComponent));
        });

        it('Should render ghost when mouse drag operation starts.', () => {
            const draggedChip = chipComponents[1].componentInstance;

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 100, 10, false);
            const dropGhost = QueryBuilderFunctions.getDropGhost(fix) as HTMLElement;

            expect(draggedChip.dragDirective.ghostElement).toBeTruthy();
            expect(dropGhost).toBeDefined();
            expect(dropGhost.innerText).toBe(DROP_CONDITION_HERE);
        });

        it('Should collapse the condition when mouse drag operation starts.', () => {
            const secondChip = chipComponents[1].componentInstance;

            UIInteractions.moveDragDirective(fix, secondChip.dragDirective, 100, 10, false);
            expect(chipComponents[1].nativeElement.getBoundingClientRect().height).toBe(0);
        });

        it('Should render drop ghost properly when mouse dragged down on the left.', async () => {
            const draggedChip = chipComponents[1].componentInstance;
            await QueryBuilderFunctions.verifyGhostPositionOnMouseDrag(fix, draggedChip, 100, 75, true);
        });

        it('Should render drop ghost properly when mouse dragged up on the left.', async () => {
            const draggedChip = chipComponents[1].componentInstance;
            await QueryBuilderFunctions.verifyGhostPositionOnMouseDrag(fix, draggedChip, 100, 75 + 350, false);
        });

        it('Should render drop ghost properly when mouse dragged down on the right.', async () => {
            const draggedChip = chipComponents[1].componentInstance;
            await QueryBuilderFunctions.verifyGhostPositionOnMouseDrag(fix, draggedChip, 500, 75, true);
        });

        it('Should render drop ghost properly when mouse dragged up on the right.', async () => {
            const draggedChip = chipComponents[1].componentInstance;
            await QueryBuilderFunctions.verifyGhostPositionOnMouseDrag(fix, draggedChip, 500, 75 + 350, false);
        });

        it('Should position drop ghost below the target condition on dragging down.', async () => {
            // The drag stays in progress; a fake clock keeps its sampled ghost mousemove timer from firing in later tests
            useFakeClock();

            const draggedChip = chipComponents[0].componentInstance;
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(draggedChip.chipArea.nativeElement);
            const dragDir = draggedChip.dragDirective;

            //pickup chip
            dragDir.onPointerDown({ pointerId: 1, pageX: draggedChipCenter.X, pageY: draggedChipCenter.Y });
            fix.detectChanges();

            //trigger ghost
            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X, draggedChipCenter.Y + 10);
            fix.detectChanges();

            const dropGhost = QueryBuilderFunctions.getDropGhost(fix);

            expect(dropGhost).not.toBe(null);
            const dropGhostBounds = dropGhost.getBoundingClientRect();
            const targetChipBounds = chipComponents[1].nativeElement.getBoundingClientRect();
            expect(dropGhostBounds.x).toBe(targetChipBounds.x);
            expect(dropGhostBounds.y).toBeCloseTo(targetChipBounds.y + ROW_HEIGHT);
        });

        it('Should position drop ghost above the target condition on dragging up.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[1].componentInstance;
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(draggedChip.chipArea.nativeElement);
            const dragDir = draggedChip.dragDirective;

            //pickup chip
            dragDir.onPointerDown({ pointerId: 1, pageX: draggedChipCenter.X, pageY: draggedChipCenter.Y });
            fix.detectChanges();

            //trigger ghost
            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X, draggedChipCenter.Y - 30);
            await waitForMouseDragToSettle();
            fix.detectChanges();

            const dropGhost = QueryBuilderFunctions.getDropGhost(fix);

            expect(dropGhost).not.toBe(null);
            const dropGhostBounds = dropGhost.getBoundingClientRect();
            const targetChipBounds = chipComponents[0].nativeElement.getBoundingClientRect();
            expect(dropGhostBounds.x).toBe(targetChipBounds.x);
            expect(dropGhostBounds.y).toBeCloseTo(targetChipBounds.y + ROW_HEIGHT);
        });

        it('Should position drop ghost at the top inside the inner group when dragged over the first inner level condition.', () => {
            const secondChip = chipComponents[0].componentInstance;
            const secondChipElem = secondChip.chipArea.nativeElement;

            const dragDir = secondChip.dragDirective;
            UIInteractions.moveDragDirective(fix, dragDir, 100, 4 * secondChipElem.offsetHeight, false);

            const dropGhostBounds = QueryBuilderFunctions.getDropGhostBounds(fix);
            const targetChipBounds = chipComponents[4].nativeElement.getBoundingClientRect();
            expect(dropGhostBounds.x).toBe(targetChipBounds.x);
            expect(dropGhostBounds.y).toBeCloseTo(targetChipBounds.y + ROW_HEIGHT);
        });

        it('Should position drop ghost outside the inner group aligned with the outer level conditions when the top inner level condition is dragged up.', async () => {
            // The drag stays in progress; a fake clock keeps its sampled ghost mousemove timer from firing in later tests
            useFakeClock();

            const draggedChip = chipComponents[4].componentInstance; // "OrderName Ends With a" chip
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(draggedChip.chipArea.nativeElement);
            const dragDir = draggedChip.dragDirective;

            //pickup chip
            dragDir.onPointerDown({ pointerId: 1, pageX: draggedChipCenter.X, pageY: draggedChipCenter.Y });
            fix.detectChanges();

            //drag
            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X, draggedChipCenter.Y - 2 * ROW_HEIGHT, false);
            fix.detectChanges();

            const dropGhostBounds = QueryBuilderFunctions.getDropGhostBounds(fix);
            const targetChipBounds = chipComponents[1].nativeElement.getBoundingClientRect(); // "OrderId in Products/OrderId" chip
            expect(dropGhostBounds.x).toBe(targetChipBounds.x);
            expect(dropGhostBounds.y).toBeCloseTo(targetChipBounds.y + ROW_HEIGHT);
        });

        it('Should position drop ghost below the inner group aligned with the outer level conditions when the bottom inner level condition is dragged down.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[5].componentInstance; // "OrderDate Today" chip
            const dragDir = draggedChip.dragDirective;
            const dragService = queryBuilder.queryTree.dragService;
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(draggedChip.chipArea.nativeElement);
            const getInnerGroupBounds = () => QueryBuilderFunctions.getQueryBuilderTreeChildGroups(
                QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement)[0].getBoundingClientRect();

            //pickup chip
            dragDir.onPointerDown({ pointerId: 1, pageX: draggedChipCenter.X, pageY: draggedChipCenter.Y });
            fix.detectChanges();

            //trigger ghost - the dragged condition gets collapsed, so the inner group shrinks
            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X, draggedChipCenter.Y + 10);
            fix.detectChanges();
            expect(chipComponents[5].nativeElement.getBoundingClientRect().height).toBe(0);
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBe(null);

            // drag down below the inner group, where the outer level "Add condition" button now is
            const innerGroupBottom = getInnerGroupBounds().bottom;
            const addConditionButton = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0)[0] as HTMLElement;
            const addConditionCenter = QueryBuilderFunctions.getElementCenter(addConditionButton);
            expect(addConditionCenter.Y).toBeGreaterThan(innerGroupBottom);
            expect(addConditionCenter.Y).toBeGreaterThan(draggedChipCenter.Y);

            await QueryBuilderFunctions.dragMove(dragDir, addConditionCenter.X, addConditionCenter.Y);
            fix.detectChanges();

            const dropGhost = QueryBuilderFunctions.getDropGhost(fix);
            expect(dropGhost).not.toBe(null);
            expect((dropGhost as HTMLElement).innerText).toBe(DROP_CONDITION_HERE);
            const dropGhostBounds = dropGhost.getBoundingClientRect();
            const previousLevelChipBounds = chipComponents[1].nativeElement.getBoundingClientRect(); // "OrderId in Products/OrderId" chip
            expect(dropGhostBounds.x).toBe(previousLevelChipBounds.x);
            const innerGroupBounds = getInnerGroupBounds();
            expect(dropGhostBounds.top).toBeGreaterThanOrEqual(innerGroupBounds.bottom);
            expect(Math.abs(dropGhostBounds.top - innerGroupBounds.bottom)).toBeLessThan(20);
            // the drop ghost is not inside the inner group
            const innerGroup = QueryBuilderFunctions.getQueryBuilderTreeChildGroups(QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement)[0];
            expect(innerGroup.contains(dropGhost)).toBe(false);

            // drop it there - the condition is moved out of the inner group, after it
            await QueryBuilderFunctions.dragMove(dragDir, addConditionCenter.X, addConditionCenter.Y, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();

            expect(QueryBuilderFunctions.getDropGhost(fix)).toBe(null);
            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(chipComponents.length).toBe(4);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderName  Ends With  a");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[3].nativeElement)).toBe("OrderDate  Today");
            const droppedChipBounds = chipComponents[3].nativeElement.getBoundingClientRect();
            expect(droppedChipBounds.x).toBe(chipComponents[1].nativeElement.getBoundingClientRect().x);
            expect(droppedChipBounds.top).toBeGreaterThanOrEqual(getInnerGroupBounds().bottom);
            const rootOperands = queryBuilder.expressionTree.filteringOperands;
            expect(rootOperands.length).toBe(4);
            expect((rootOperands[2] as FilteringExpressionsTree).filteringOperands.length).toBe(1);
            expect((rootOperands[3] as IFilteringExpression).fieldName).toBe('OrderDate');

            // the drag is over, so the drag service no longer tracks the mouse over the drag ghost
            expect((dragService as any)._ghostChipMousemoveSubscription$.closed).toBe(true);
        });

        it('Should hide drop ghost on dragging the mouse far down outside the query builder.', () => {
            const draggedChip = chipComponents[0].componentInstance;
            const draggedChipElem = draggedChip.chipArea.nativeElement;

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, 10 * draggedChipElem.offsetHeight, false);

            const dropGhost = QueryBuilderFunctions.getDropGhost(fix);
            expect(dropGhost).toBe(null);
            expect(QueryBuilderFunctions.getVisibleChips(fix).length).toBe(3);
        });

        it('Should drop the condition above the target condition on dragging up.', async () => {
            const secondChip = chipComponents[1].componentInstance; // "OrderId In Products/ OrderId" chip

            expect(QueryBuilderFunctions.getChipContent(chipComponents[0].nativeElement)).toBe("OrderName  Equals  foo");
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(secondChip.chipArea.nativeElement);
            const dragDir = secondChip.dragDirective;

            //pickup chip
            dragDir.onPointerDown({ pointerId: 1, pageX: draggedChipCenter.X, pageY: draggedChipCenter.Y });
            fix.detectChanges();

            //trigger ghost
            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X + 50, draggedChipCenter.Y - 50);
            fix.detectChanges();

            //drag
            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X + 50, draggedChipCenter.Y - 50, true);
            fix.detectChanges();

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[0].nativeElement)).toBe("OrderId  In Products / OrderId");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[1].nativeElement)).toBe("OrderName  Equals  foo");
        });

        it('Should drop the condition below the target condition on dragging down.', async () => {
            useFakeClock();

            const secondChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const secondChipElem = secondChip.nativeElement;

            expect(QueryBuilderFunctions.getChipContent(chipComponents[0].nativeElement)).toBe("OrderName  Equals  foo");

            UIInteractions.moveDragDirective(fix, secondChip.dragDirective, 0, secondChipElem.offsetHeight, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            QueryBuilderFunctions.verifyFocusedChip('OrderName', 'Equals', 'foo');

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[0].nativeElement)).toBe("OrderId  In Products / OrderId");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[1].nativeElement)).toBe("OrderName  Equals  foo");
        });

        it('Should drop the condition inside the inner group when dropped over the group.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const draggedChipElem = draggedChip.nativeElement;

            const dragDir = draggedChip.dragDirective;
            UIInteractions.moveDragDirective(fix, dragDir, 50, 2 * draggedChipElem.offsetHeight + 25, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            QueryBuilderFunctions.verifyFocusedChip('OrderName', 'Equals', 'foo');

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            const droppedChipBounds = chipComponents[1].nativeElement.getBoundingClientRect();
            const targetChipBounds = chipComponents[2].nativeElement.getBoundingClientRect();
            expect(droppedChipBounds.x).toBe(targetChipBounds.x);
            expect(droppedChipBounds.y).toBeCloseTo(targetChipBounds.y - ROW_HEIGHT);

            expect(QueryBuilderFunctions.getChipContent(chipComponents[0].nativeElement)).toBe("OrderId  In Products / OrderId");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[1].nativeElement)).toBe("OrderName  Equals  foo");
        });

        it('Should drop the condition outside the inner group aligned with the outer level conditions when dropped above the inner group.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[5].componentInstance; // "OrderDate  Today" chip
            const draggedChipElem = draggedChip.nativeElement;

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, -3.5 * draggedChipElem.offsetHeight, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            QueryBuilderFunctions.verifyFocusedChip('OrderDate', 'Today');

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            const droppedChipBounds = chipComponents[2].nativeElement.getBoundingClientRect();
            const targetChipBounds = chipComponents[1].nativeElement.getBoundingClientRect(); // "OrderId in Products/OrderId" chip
            expect(droppedChipBounds.x).toBe(targetChipBounds.x);
            expect(droppedChipBounds.y).toBeCloseTo(targetChipBounds.y + ROW_HEIGHT);

            expect(QueryBuilderFunctions.getChipContent(chipComponents[0].nativeElement)).toBe("OrderName  Equals  foo");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[1].nativeElement)).toBe("OrderId  In Products / OrderId");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderDate  Today");
        });

        it('Should drop the condition at the last position of the root group when dropped above the buttons.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[5].componentInstance; // "OrderDate  Today" chip
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(draggedChip.chipArea.nativeElement);
            const dragDir = draggedChip.dragDirective;

            //pickup chip
            dragDir.onPointerDown({ pointerId: 1, pageX: draggedChipCenter.X, pageY: draggedChipCenter.Y });
            fix.detectChanges();

            //trigger ghost
            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X + 10, draggedChipCenter.Y + 10);
            fix.detectChanges();

            vi.spyOn(dragDir.ghostElement, 'dispatchEvent');

            const addConditionButton = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0)[0] as HTMLElement;
            const addConditionButtonCenter = QueryBuilderFunctions.getElementCenter(addConditionButton);

            //move over +Condition
            await QueryBuilderFunctions.dragMove(dragDir, addConditionButtonCenter.X, addConditionButtonCenter.Y);
            fix.detectChanges();

            const dropGhost = QueryBuilderFunctions.getDropGhost(fix) as HTMLElement;
            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getElementCenter(dropGhost).Y).toBeGreaterThan(QueryBuilderFunctions.getElementCenter(chipComponents[2].nativeElement).Y);
            expect(QueryBuilderFunctions.getElementCenter(dropGhost).Y).toBeLessThan(QueryBuilderFunctions.getElementCenter(addConditionButton).Y);

            //drop condition
            dragDir.onPointerUp({ pointerId: 1, pageX: addConditionButtonCenter.X, pageY: addConditionButtonCenter.Y });
            await waitForMouseDragToSettle();
            fix.detectChanges();

            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "OrderName",
      "condition": {
        "name": "equals",
        "isUnary": false,
        "iconName": "filter_equal"
      },
      "conditionName": "equals",
      "searchVal": "foo"
    },
    {
      "fieldName": "OrderId",
      "condition": {
        "name": "inQuery",
        "isUnary": false,
        "isNestedQuery": true,
        "iconName": "in"
      },
      "conditionName": "inQuery",
      "searchTree": {
        "filteringOperands": [
          {
            "fieldName": "Id",
            "condition": {
              "name": "equals",
              "isUnary": false,
              "iconName": "filter_equal"
            },
            "conditionName": "equals",
            "searchVal": 123
          },
          {
            "fieldName": "ProductName",
            "condition": {
              "name": "equals",
              "isUnary": false,
              "iconName": "filter_equal"
            },
            "conditionName": "equals",
            "searchVal": "abc"
          }
        ],
        "operator": 0,
        "entity": "Products",
        "returnFields": [
          "OrderId"
        ]
      }
    },
    {
      "filteringOperands": [
        {
          "fieldName": "OrderName",
          "condition": {
            "name": "endsWith",
            "isUnary": false,
            "iconName": "filter_ends_with"
          },
          "conditionName": "endsWith",
          "searchVal": "a"
        }
      ],
      "operator": 1,
      "entity": "Orders",
      "returnFields": [
        "*"
      ]
    },
    {
      "fieldName": "OrderDate",
      "condition": {
        "name": "today",
        "isUnary": true,
        "iconName": "filter_today"
      },
      "conditionName": "today"
    }
  ],
  "operator": 0,
  "entity": "Orders",
  "returnFields": [
    "*"
  ]
}`);
        });

        it('Should remove the inner group when the last condition is dragged out.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[5].componentInstance; // "OrderDate  Today" chip
            const heightOffset = draggedChip.nativeElement.offsetHeight;

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, -4 * heightOffset, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            QueryBuilderFunctions.verifyFocusedChip('OrderDate', 'Today');

            // Removing the focused chip during change detection fires a synchronous blur that drains pending
            // microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement).blur();
            UIInteractions.moveDragDirective(fix, chipComponents[4].componentInstance.dragDirective, 0, -4 * heightOffset, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            QueryBuilderFunctions.verifyFocusedChip('OrderName', 'Ends With', 'a');

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);

            const firstChipBounds = chipComponents[0].nativeElement.getBoundingClientRect();
            const droppedChipBounds = chipComponents[3].nativeElement.getBoundingClientRect();
            expect(QueryBuilderFunctions.getQueryBuilderTreeChildGroups(QueryBuilderFunctions.getQueryBuilderTreeRootGroup(fix) as HTMLElement).length).toBe(0);
            expect(droppedChipBounds.x).toBeCloseTo(firstChipBounds.x);
            expect(chipComponents.length).toBe(4);
        });

        it('Should drop the condition above the currently edited condition on dragging up.', async () => {
            useFakeClock();

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            const draggedChip = chipComponents[3].componentInstance; // "OrderDate  Today" chip
            const draggedChipElem = draggedChip.nativeElement;

            chipComponents[2].nativeElement.click();

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, -2.5 * draggedChipElem.offsetHeight, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            QueryBuilderFunctions.verifyFocusedChip('OrderDate', 'Today');

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderDate  Today");
        });

        it('Should be able to drag a top-level condition while a sub-query is expanded.', () => {
            chipComponents[1].nativeElement.click();

            const draggedChip = chipComponents[0].componentInstance;
            const draggedChipElem = draggedChip.nativeElement;

            expect(draggedChip.draggable).toBe(true);
            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, draggedChipElem.offsetHeight, false);
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBe(null);
        });

        it('Should allow dragging a sub-query condition while a sub-query is expanded.', () => {
            chipComponents[1].nativeElement.click();

            const draggedChip = chipComponents[2].componentInstance;
            const draggedChipElem = draggedChip.nativeElement;

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, draggedChipElem.offsetHeight, false);
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBe(null);
        });

        it('Should successfully rearrange sub-query conditions via mouse drag.', async () => {
            useFakeClock();

            chipComponents[1].nativeElement.click();

            const draggedChip = chipComponents[2].componentInstance;
            const draggedChipElem = draggedChip.nativeElement;

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, draggedChipElem.offsetHeight, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            QueryBuilderFunctions.verifyFocusedChip('Id', 'Equals', '123');

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(chipComponents.length).toBe(5);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[1].nativeElement)).toBe("ProductName  Equals  abc");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("Id  Equals  123");
        });

        it('Should not allow dragging a sub-query condition outside the sub-query.', () => {
            chipComponents[1].nativeElement.click();

            const draggedChip = chipComponents[2].componentInstance;
            const draggedChipElem = draggedChip.nativeElement;

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, -10 * draggedChipElem.offsetHeight, false);

            expect(QueryBuilderFunctions.getVisibleChips(fix).length).toBe(4);
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBe(null);
        });

        it('Should successfully drop a condition inside a newly created group.', async () => {
            useFakeClock();

            var addGroupButton = QueryBuilderFunctions.getQueryBuilderTreeRootGroupButtons(fix, 0).pop();
            QueryBuilderFunctions.verifyGroupLineCount(fix, 2, 1);

            (addGroupButton as HTMLElement).click();
            const draggedChip = chipComponents.pop().componentInstance;
            const draggedChipElem = draggedChip.nativeElement;
            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, 3 * draggedChipElem.offsetHeight, true);
            await waitForMouseDragToSettle(300);
            fix.detectChanges();
            QueryBuilderFunctions.verifyFocusedChip('OrderDate', 'Today');

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(chipComponents.length).toBe(4);
            QueryBuilderFunctions.verifyGroupLineCount(fix, 2, 2);
            const newGroup = QueryBuilderFunctions.getQueryBuilderAllGroups(fix).pop();
            const newGroupConditions = newGroup.querySelectorAll('igx-chip');
            expect(newGroupConditions.length).toBe(1);
            expect(QueryBuilderFunctions.getChipContent(newGroupConditions[0])).toBe("OrderDate  Today");
        });

        it('Should render drop ghost properly when keyboard dragged.', async () => {
            const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[1];
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));

            draggedIndicator.triggerEventHandler('focus', {});
            draggedIndicator.nativeElement.focus();

            vi.spyOn(tree.nativeElement, 'dispatchEvent');
            const dropGhostContent = QueryBuilderFunctions.GetChipsContentAsArray(fix)[1];

            //pass 1 down to bottom
            let key = 'ArrowDown';
            for (let i = 0; i <= 5; i++) {
                tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key }));
                await fix.whenStable();
                fix.detectChanges();

                const [dropGhost, prevElement, nextElement, newChipContents] = QueryBuilderFunctions.getDropGhostAndItsSiblings(fix);

                switch (true) {
                    case i === 0:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toBeNull();
                        expect(nextElement).toEqual('OrderName  Ends With  a');
                        expect(newChipContents[4]).toBe(dropGhostContent);
                        break;
                    case i === 1:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('OrderName  Ends With  a');
                        expect(nextElement).toEqual('OrderDate  Today');
                        expect(newChipContents[5]).toBe(dropGhostContent);
                        break;
                    case i === 2:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('OrderDate  Today');
                        expect(nextElement).toBeNull();
                        expect(newChipContents[6]).toBe(dropGhostContent);
                        break;
                    case i >= 3:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('or  OrderName  Ends With  a  OrderDate  Today');
                        expect(nextElement).toBeNull();
                        expect(newChipContents[6]).toBe(dropGhostContent);
                        break;
                }
            }

            //pass 2 up to top
            key = 'ArrowUp';
            for (let i = 0; i <= 10; i++) {
                tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key }));
                await fix.whenStable();
                fix.detectChanges();

                const [dropGhost, prevElement, nextElement, newChipContents] = QueryBuilderFunctions.getDropGhostAndItsSiblings(fix);

                switch (true) {
                    case i === 0:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('OrderDate  Today');
                        expect(nextElement).toBeNull();
                        expect(newChipContents[6]).toBe(dropGhostContent);
                        break;
                    case i === 1:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('OrderName  Ends With  a');
                        expect(nextElement).toEqual('OrderDate  Today');
                        expect(newChipContents[5]).toBe(dropGhostContent);
                        break;
                    case i === 2:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toBeNull();
                        expect(nextElement).toEqual('OrderName  Ends With  a');
                        expect(newChipContents[4]).toBe(dropGhostContent);
                        break;
                    case i === 3:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('OrderName  Equals  foo');
                        expect(nextElement).toEqual('or  OrderName  Ends With  a  OrderDate  Today');
                        expect(newChipContents[1]).toBe(dropGhostContent);
                        break;
                    case i >= 4:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toBeNull();
                        expect(nextElement).toEqual('OrderName  Equals  foo');
                        expect(newChipContents[0]).toBe(dropGhostContent);
                        break;
                }
            }

            //pass 3 down to bottom again
            key = 'ArrowDown';
            for (let i = 0; i <= 10; i++) {
                tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key }));
                await fix.whenStable();
                fix.detectChanges();

                const [dropGhost, prevElement, nextElement, newChipContents] = QueryBuilderFunctions.getDropGhostAndItsSiblings(fix);

                switch (true) {
                    case i === 0:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('OrderName  Equals  foo');
                        expect(nextElement).toEqual('or  OrderName  Ends With  a  OrderDate  Today');
                        expect(newChipContents[1]).toBe(dropGhostContent);
                        break;
                    case i === 1:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toBeNull();
                        expect(nextElement).toEqual('OrderName  Ends With  a');
                        expect(newChipContents[4]).toBe(dropGhostContent);
                        break;
                    case i === 2:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('OrderName  Ends With  a');
                        expect(nextElement).toEqual('OrderDate  Today');
                        expect(newChipContents[5]).toBe(dropGhostContent);
                        break;
                    case i === 3:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('OrderDate  Today');
                        expect(nextElement).toBeNull();
                        expect(newChipContents[6]).toBe(dropGhostContent);
                        break;
                    case i >= 4:
                        expect(dropGhost).toBeDefined();
                        expect(prevElement).toEqual('or  OrderName  Ends With  a  OrderDate  Today');
                        expect(nextElement).toBeNull();
                        expect(newChipContents[6]).toBe(dropGhostContent);
                        break;
                }
            }
        });

        it('Should commit drop upon hitting \'Enter\' when keyboard dragged.', async () => {
            const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));

            draggedIndicator.triggerEventHandler('focus', {});
            draggedIndicator.nativeElement.focus();

            vi.spyOn(tree.nativeElement, 'dispatchEvent');

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
            await fix.whenStable();
            fix.detectChanges();

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            await fix.whenStable();
            // Removing the focused element during change detection fires a synchronous blur that drains pending
            // microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement)?.blur();
            fix.detectChanges();

            //Verify that expressionTree is correct
            const exprTree = JSON.stringify(fix.componentInstance.queryBuilder.expressionTree, null, 2);
            expect(exprTree).toBe(`{
  "filteringOperands": [
    {
      "fieldName": "OrderName",
      "condition": {
        "name": "equals",
        "isUnary": false,
        "iconName": "filter_equal"
      },
      "conditionName": "equals",
      "searchVal": "foo"
    },
    {
      "fieldName": "OrderId",
      "condition": {
        "name": "inQuery",
        "isUnary": false,
        "isNestedQuery": true,
        "iconName": "in"
      },
      "conditionName": "inQuery",
      "searchTree": {
        "filteringOperands": [
          {
            "fieldName": "Id",
            "condition": {
              "name": "equals",
              "isUnary": false,
              "iconName": "filter_equal"
            },
            "conditionName": "equals",
            "searchVal": 123
          },
          {
            "fieldName": "ProductName",
            "condition": {
              "name": "equals",
              "isUnary": false,
              "iconName": "filter_equal"
            },
            "conditionName": "equals",
            "searchVal": "abc"
          }
        ],
        "operator": 0,
        "entity": "Products",
        "returnFields": [
          "OrderId"
        ]
      }
    },
    {
      "filteringOperands": [
        {
          "fieldName": "OrderDate",
          "condition": {
            "name": "today",
            "isUnary": true,
            "iconName": "filter_today"
          },
          "conditionName": "today"
        },
        {
          "fieldName": "OrderName",
          "condition": {
            "name": "endsWith",
            "isUnary": false,
            "iconName": "filter_ends_with"
          },
          "conditionName": "endsWith",
          "searchVal": "a"
        }
      ],
      "operator": 1,
      "entity": "Orders",
      "returnFields": [
        "*"
      ]
    }
  ],
  "operator": 0,
  "entity": "Orders",
  "returnFields": [
    "*"
  ]
}`);
        });

        it('Should commit drop upon hitting Space when keyboard dragged.', async () => {
            const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));

            draggedIndicator.triggerEventHandler('focus', {});
            draggedIndicator.nativeElement.focus();

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
            await fix.whenStable();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
            await fix.whenStable();
            // Removing the focused element during change detection fires a synchronous blur that drains pending
            // microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement)?.blur();
            fix.detectChanges();

            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderDate  Today");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[3].nativeElement)).toBe("OrderName  Ends With  a");
        });

        it('Should not delete the dragged expression when Space or Enter is hit before a drop location is chosen.', async () => {
            const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));
            const treeBefore = JSON.stringify(queryBuilder.expressionTree);

            draggedIndicator.triggerEventHandler('focus', {});
            draggedIndicator.nativeElement.focus();

            for (const key of [' ', 'Enter']) {
                tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key }));
                await fix.whenStable();
                fix.detectChanges();
            }

            expect(JSON.stringify(queryBuilder.expressionTree)).toBe(treeBefore);
            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderName  Ends With  a");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[3].nativeElement)).toBe("OrderDate  Today");

            // Keyboard drag is still usable afterwards.
            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
            await fix.whenStable();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();
        });

        it('Should cancel drop upon hitting \'Escape\' when keyboard dragged.', async () => {
            const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));

            draggedIndicator.triggerEventHandler('focus', {});
            draggedIndicator.nativeElement.focus();

            vi.spyOn(tree.nativeElement, 'dispatchEvent');

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
            await fix.whenStable();
            fix.detectChanges();

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            await fix.whenStable();
            fix.detectChanges();

            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderName  Ends With  a");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[3].nativeElement)).toBe("OrderDate  Today");
        });

        describe('Keyboard drag keys', () => {
            let tree: HTMLElement;
            const chipTexts = () => QueryBuilderFunctions.getVisibleChips(fix)
                .map(chip => QueryBuilderFunctions.getChipContent(chip.nativeElement));
            const pressKey = async (key: string, init?: KeyboardEventInit) => {
                const event = new KeyboardEvent('keydown', { key, cancelable: true, ...init });
                tree.dispatchEvent(event);
                await fix.whenStable();
                fix.detectChanges();
                return event;
            };

            beforeEach(async () => {
                const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
                tree = fix.debugElement.query(By.css('.igx-filter-tree')).nativeElement;
                draggedIndicator.triggerEventHandler('focus', {});
                draggedIndicator.nativeElement.focus();

                await pressKey('ArrowDown');
                expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();
            });

            it('Should prevent a held arrow key but move the drop ghost only once.', async () => {
                const afterFirstMove = chipTexts();

                const repeated = await pressKey('ArrowDown', { repeat: true });

                expect(repeated.defaultPrevented).toBe(true);
                expect(chipTexts()).toEqual(afterFirstMove);
            });

            it('Should keep Tab and Shift + Tab from moving the focus away from the drop ghost.', async () => {
                expect((await pressKey('Tab')).defaultPrevented).toBe(true);
                expect((await pressKey('Tab', { shiftKey: true })).defaultPrevented).toBe(true);
            });

            it('Should not move or drop the drop ghost with the keys pressed with a modifier.', async () => {
                const afterFirstMove = chipTexts();

                for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const) {
                    for (const key of ['ArrowDown', 'ArrowUp', 'Enter', ' ']) {
                        const event = await pressKey(key, { [modifier]: true });

                        expect(event.defaultPrevented, `${modifier} + ${key}`).toBe(false);
                        expect(chipTexts(), `${modifier} + ${key}`).toEqual(afterFirstMove);
                        expect(QueryBuilderFunctions.getDropGhost(fix), `${modifier} + ${key}`).not.toBeNull();
                    }
                }
            });
        });

        it('Should ignore drag events while no drag operation is in progress.', () => {
            const dragService = queryBuilder.queryTree.dragService;
            const rootGroup = queryBuilder.queryTree.rootGroup;
            const chipElement = chipComponents[0].nativeElement;
            const treeBefore = JSON.stringify(queryBuilder.expressionTree);

            dragService.onChipEnter(chipElement, rootGroup.children[0]);
            dragService.onChipOver(chipElement);
            dragService.onChipLeave();
            dragService.onGroupRootOver(chipElement, rootGroup);
            dragService.onAddConditionEnter(chipElement, rootGroup);
            dragService.onChipDropped();
            dragService.onMoveEnd();
            fix.detectChanges();

            expect(dragService.dropGhostExpression).toBeFalsy();
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect(JSON.stringify(queryBuilder.expressionTree)).toBe(treeBefore);
        });

        it('Should move the drop ghost when another chip is entered without leaving the previous one.', () => {
            const dragService = queryBuilder.queryTree.dragService;
            const rootGroup = queryBuilder.queryTree.rootGroup;
            const innerGroup = rootGroup.children.find(c => c instanceof ExpressionGroupItem) as ExpressionGroupItem;
            const [firstTarget, secondTarget] = [rootGroup.children[1], innerGroup.children[0]];
            const getChipElement = (item) => queryBuilder.queryTree.expressionsChips.find(c => c.data === item).nativeElement;

            // Start a mouse drag of the first chip
            const draggedChip = chipComponents[0].componentInstance;
            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 100, 10, false);

            dragService.onChipEnter(getChipElement(firstTarget), firstTarget);
            fix.detectChanges();
            expect(dragService.dropGhostExpression.parent).toBe(rootGroup);

            dragService.onChipEnter(getChipElement(secondTarget), secondTarget);
            fix.detectChanges();
            const dropGhostExpression = dragService.dropGhostExpression;
            expect(dropGhostExpression.parent).toBe(innerGroup);
            expect(fix.debugElement.queryAll(By.css(`div.${QueryBuilderSelectors.FILTER_TREE_EXPRESSION_ITEM_DROP_GHOST}`)).length).toBe(1);

            // Entering the drop ghost itself keeps it in place
            dragService.onChipEnter(getChipElement(dropGhostExpression), dropGhostExpression);
            fix.detectChanges();
            expect(dragService.dropGhostExpression).toBe(dropGhostExpression);
            expect(innerGroup.children).toContain(dropGhostExpression);
        });

        it('Should restore the dragged chip when it is released outside of a drop area.', async () => {
            useFakeClock();

            const chipsBefore = QueryBuilderFunctions.GetChipsContentAsArray(fix);
            const treeBefore = JSON.stringify(queryBuilder.expressionTree);
            const draggedChip = chipComponents[0].componentInstance;

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 2000, 2000, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();

            expect(queryBuilder.queryTree.dragService.dropGhostExpression).toBeFalsy();
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            const draggedItem = chipComponents[0].nativeElement.closest(`.${QueryBuilderSelectors.FILTER_TREE_EXPRESSION_ITEM}`) as HTMLElement;
            expect(draggedItem.style.display).toBe('');
            expect(QueryBuilderFunctions.GetChipsContentAsArray(fix)).toEqual(chipsBefore);
            expect(JSON.stringify(queryBuilder.expressionTree)).toBe(treeBefore);
        });

        it('Should ignore arrow keys after a mouse drop completes.', async () => {
            useFakeClock();

            chipComponents[1].nativeElement.click();

            const draggedChip = chipComponents[2].componentInstance;
            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, draggedChip.nativeElement.offsetHeight, true);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            const chipsAfterDrop = QueryBuilderFunctions.GetChipsContentAsArray(fix);

            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));
            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect(QueryBuilderFunctions.GetChipsContentAsArray(fix)).toEqual(chipsAfterDrop);
        });

        it('Should cancel keyboard drag when the drag indicator loses focus before moving.', async () => {
            const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));

            draggedIndicator.triggerEventHandler('focus', {});
            draggedIndicator.triggerEventHandler('focusout', {});

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
            await fix.whenStable();
            fix.detectChanges();

            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderName  Ends With  a");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[3].nativeElement)).toBe("OrderDate  Today");
        });

        it('Should ignore arrow keys, Enter and Space while a mouse drag is in progress.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const dragDir = draggedChip.dragDirective;
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(dragDir.element.nativeElement);
            const treeBefore = JSON.stringify(queryBuilder.expressionTree);

            // Mouse drag until a drop ghost is shown, keeping the pointer down
            UIInteractions.moveDragDirective(fix, dragDir, 100, 10, false);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();
            const chipsDuringDrag = QueryBuilderFunctions.GetChipsContentAsArray(fix);

            // Focus another chip's drag indicator (e.g. with Tab) so the keys are dispatched inside the tree
            const otherIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator')).pop();
            otherIndicator.triggerEventHandler('focus', {});
            otherIndicator.nativeElement.focus();
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));
            for (const key of ['ArrowUp', 'ArrowDown', 'Enter', ' ']) {
                tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key }));
                fix.detectChanges();
                await waitForMouseDragToSettle(20);
                fix.detectChanges();

                expect(QueryBuilderFunctions.GetChipsContentAsArray(fix), `after '${key}'`).toEqual(chipsDuringDrag);
            }
            expect(queryBuilder.queryTree.dragService.isKeyboardDrag).toBe(false);
            expect(JSON.stringify(queryBuilder.expressionTree)).toBe(treeBefore);

            // Releasing the pointer still drops at the pointer location
            dragDir.onPointerUp({ pointerId: 1, pageX: draggedChipCenter.X + 100, pageY: draggedChipCenter.Y + 10 });
            // Removing the focused element during change detection fires a synchronous blur that drains pending
            // microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement)?.blur();
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect((queryBuilder.expressionTree.filteringOperands[0] as IFilteringExpression).fieldName).toBe('OrderId');
            expect((queryBuilder.expressionTree.filteringOperands[1] as IFilteringExpression).fieldName).toBe('OrderName');
        });

        it('Should not start a keyboard drag when a drag indicator is focused while a mouse drag is in progress.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const dragDir = draggedChip.dragDirective;
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(dragDir.element.nativeElement);
            const draggedItem = chipComponents[0].nativeElement.closest(`.${QueryBuilderSelectors.FILTER_TREE_EXPRESSION_ITEM}`) as HTMLElement;
            const treeBefore = JSON.stringify(queryBuilder.expressionTree);

            // Mouse drag away from any drop area, so there is no drop ghost yet
            UIInteractions.moveDragDirective(fix, dragDir, 2000, 2000, false);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();

            const otherIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator')).pop();
            otherIndicator.triggerEventHandler('focus', {});
            otherIndicator.nativeElement.focus();
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(queryBuilder.queryTree.dragService.isKeyboardDrag).toBe(false);
            expect(draggedItem.style.display).toBe('none');

            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));
            for (const key of ['ArrowUp', ' ']) {
                tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key }));
                fix.detectChanges();
                await waitForMouseDragToSettle(20);
                fix.detectChanges();
            }
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect(JSON.stringify(queryBuilder.expressionTree)).toBe(treeBefore);

            // Releasing the pointer outside of a drop area ends the mouse drag without changes
            dragDir.onPointerUp({ pointerId: 1, pageX: draggedChipCenter.X + 2000, pageY: draggedChipCenter.Y + 2000 });
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(draggedItem.style.display).toBe('');
            expect(JSON.stringify(queryBuilder.expressionTree)).toBe(treeBefore);

            // The drag indicator focused during the mouse drag can start a keyboard drag now
            expect(document.activeElement).toBe(otherIndicator.nativeElement);
            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(queryBuilder.queryTree.dragService.isKeyboardDrag).toBe(true);
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();
        });

        it('Should start a keyboard drag from the drag indicator focused during a mouse drag cancelled with Escape.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 100, 10, false);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

            const otherIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator')).pop();
            otherIndicator.triggerEventHandler('focus', {});
            otherIndicator.nativeElement.focus();
            await waitForMouseDragToSettle(20);
            fix.detectChanges();
            expect(queryBuilder.queryTree.dragService.isKeyboardDrag).toBe(false);

            document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            await waitForMouseDragToSettle(20);
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect(document.activeElement).toBe(otherIndicator.nativeElement);

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(queryBuilder.queryTree.dragService.isKeyboardDrag).toBe(true);
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

            // The keyboard dragged condition (the last one) can be dropped
            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
            // Removing the focused element during change detection fires a synchronous blur that drains pending
            // microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement)?.blur();
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderDate  Today");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[3].nativeElement)).toBe("OrderName  Ends With  a");
        });

        it('Should cancel the mouse drag on Escape without dropping the condition.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const dragDir = draggedChip.dragDirective;
            const draggedItem = chipComponents[0].nativeElement.closest(`.${QueryBuilderSelectors.FILTER_TREE_EXPRESSION_ITEM}`) as HTMLElement;
            const treeBefore = JSON.stringify(queryBuilder.expressionTree);
            const moveEndSpy = vi.spyOn(draggedChip.moveEnd, 'emit');

            UIInteractions.moveDragDirective(fix, dragDir, 100, 10, false);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

            // While mouse dragging the focus is on the body, so Escape does not reach the tree
            const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
            document.body.dispatchEvent(escapeEvent);
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(escapeEvent.defaultPrevented).toBe(true);
            expect(moveEndSpy).toHaveBeenCalledTimes(1);
            expect(((moveEndSpy.mock.lastCall[0] as IBaseChipEventArgs).originalEvent as IDragBaseEventArgs).cancelled).toBe(true);
            expect(dragDir.ghostElement).toBeFalsy();
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect(queryBuilder.queryTree.dragService.dropGhostExpression).toBeFalsy();
            expect(draggedItem.style.display).toBe('');
            expect(JSON.stringify(queryBuilder.expressionTree)).toBe(treeBefore);

            // Releasing the pointer afterwards does not drop the condition
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(dragDir.element.nativeElement);
            dragDir.onPointerUp({ pointerId: 1, pageX: draggedChipCenter.X + 100, pageY: draggedChipCenter.Y + 10 });
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(moveEndSpy).toHaveBeenCalledTimes(1);
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect(JSON.stringify(queryBuilder.expressionTree)).toBe(treeBefore);
        });

        it('Should not drop the condition when the mouse drag is cancelled with cancelDrag().', async () => {
            useFakeClock();

            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const dragDir = draggedChip.dragDirective;
            const draggedItem = chipComponents[0].nativeElement.closest(`.${QueryBuilderSelectors.FILTER_TREE_EXPRESSION_ITEM}`) as HTMLElement;
            const treeBefore = JSON.stringify(queryBuilder.expressionTree);

            UIInteractions.moveDragDirective(fix, dragDir, 100, 10, false);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

            dragDir.cancelDrag();
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect(queryBuilder.queryTree.dragService.dropGhostExpression).toBeFalsy();
            expect(draggedItem.style.display).toBe('');
            expect(JSON.stringify(queryBuilder.expressionTree)).toBe(treeBefore);
        });

        it('Should drop the condition on a mouse drag that follows a cancelled one.', async () => {
            useFakeClock();

            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const dragDir = draggedChip.dragDirective;
            const draggedChipCenter = QueryBuilderFunctions.getElementCenter(dragDir.element.nativeElement);

            UIInteractions.moveDragDirective(fix, dragDir, 100, 10, false);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            await waitForMouseDragToSettle(20);
            fix.detectChanges();
            expect((queryBuilder.expressionTree.filteringOperands[0] as IFilteringExpression).fieldName).toBe('OrderName');

            // Drag the first condition below the second one and release
            dragDir.onPointerDown({ pointerId: 1, pageX: draggedChipCenter.X, pageY: draggedChipCenter.Y });
            fix.detectChanges();
            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X, draggedChipCenter.Y + 10);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

            await QueryBuilderFunctions.dragMove(dragDir, draggedChipCenter.X, draggedChipCenter.Y + 10, true);
            await waitForMouseDragToSettle(20);
            fix.detectChanges();

            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect((queryBuilder.expressionTree.filteringOperands[0] as IFilteringExpression).fieldName).toBe('OrderId');
            expect((queryBuilder.expressionTree.filteringOperands[1] as IFilteringExpression).fieldName).toBe('OrderName');
        });

        it('Should stop listening to the drag ghost and the keyboard when a condition is dropped on another condition.', async () => {
            useFakeClock();

            const dragService = queryBuilder.queryTree.dragService;
            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const targetChip = chipComponents[1].componentInstance; // "OrderId In Products / OrderId" chip
            const targetChipDropSpy = vi.spyOn(targetChip.dragDrop, 'emit');
            const moveEndSpy = vi.spyOn(draggedChip.moveEnd, 'emit');

            await dragOverChip(draggedChip, targetChip);
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();
            const ghostMousemoveSubscription = (dragService as any)._ghostChipMousemoveSubscription$;
            const keyboardObserver = (dragService as any)._treeObserver;
            const keyboardObserverUnsubscribeSpy = vi.spyOn(keyboardObserver, 'unsubscribe');
            expect(ghostMousemoveSubscription.closed).toBe(false);

            releaseOverChip(draggedChip, targetChip);
            await waitForMouseDragToSettle();
            fix.detectChanges();

            expect(targetChipDropSpy).toHaveBeenCalledTimes(1);
            expect(moveEndSpy).toHaveBeenCalledTimes(1);
            expect(targetChipDropSpy.mock.invocationCallOrder[0]).toBeLessThan(moveEndSpy.mock.invocationCallOrder[0]);
            expect((queryBuilder.expressionTree.filteringOperands[0] as IFilteringExpression).fieldName).toBe('OrderId');
            expect((queryBuilder.expressionTree.filteringOperands[1] as IFilteringExpression).fieldName).toBe('OrderName');
            expect(ghostMousemoveSubscription.closed).toBe(true);
            expect(keyboardObserverUnsubscribeSpy).toHaveBeenCalled();
            expect((dragService as any)._treeObserver).toBeUndefined();
        });

        it('Should let the application become stable after a condition is dropped on another condition.', async () => {
            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const targetChip = chipComponents[1].componentInstance; // "OrderId In Products / OrderId" chip
            const targetChipDropSpy = vi.spyOn(targetChip.dragDrop, 'emit');

            await dragOverChip(draggedChip, targetChip);
            releaseOverChip(draggedChip, targetChip);
            expect(targetChipDropSpy).toHaveBeenCalledTimes(1);

            // Only the post-drop chip focus timeout is left, the sampled drag ghost mousemove timer is gone
            await vi.waitFor(() => expect(fix.isStable()).toBe(true), { timeout: 1000 });
            expect((queryBuilder.expressionTree.filteringOperands[0] as IFilteringExpression).fieldName).toBe('OrderId');
        });

        it('Should listen to the drag ghost of a mouse drag that follows a drop on another condition.', async () => {
            useFakeClock();

            const dragService = queryBuilder.queryTree.dragService;
            const firstChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip
            const secondChip = chipComponents[1].componentInstance; // "OrderId In Products / OrderId" chip
            const secondChipDropSpy = vi.spyOn(secondChip.dragDrop, 'emit');

            // Drop the first condition on the second one
            await dragOverChip(firstChip, secondChip);
            releaseOverChip(firstChip, secondChip);
            await waitForMouseDragToSettle();
            fix.detectChanges();
            expect(secondChipDropSpy).toHaveBeenCalledTimes(1);
            const previousGhostMousemoveSubscription = (dragService as any)._ghostChipMousemoveSubscription$;

            // Drag the condition that is first now (the "OrderId" one) over the next one
            const draggedChip = QueryBuilderFunctions.getVisibleChips(fix)[0].componentInstance as IgxChipComponent;
            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, draggedChip.nativeElement.offsetHeight, false);
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

            const ghostMousemoveSubscription = (dragService as any)._ghostChipMousemoveSubscription$;
            expect(ghostMousemoveSubscription).not.toBe(previousGhostMousemoveSubscription);
            expect(ghostMousemoveSubscription.closed).toBe(false);

            // A mouse move over the new drag ghost is sampled and checked against the drop ghost
            const chipLeaveSpy = vi.spyOn(dragService, 'onChipLeave');
            draggedChip.dragDirective.ghostElement.dispatchEvent(new MouseEvent('mousemove'));
            await advance(fix, 100);
            expect(chipLeaveSpy).toHaveBeenCalled();
        });

        it('Should stop listening to the drag ghost and the keyboard when destroyed during a mouse drag.', async () => {
            useFakeClock();

            const dragService = queryBuilder.queryTree.dragService;
            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, draggedChip.nativeElement.offsetHeight, false);
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();
            const ghostMousemoveSubscription = (dragService as any)._ghostChipMousemoveSubscription$;
            const keyboardObserverUnsubscribeSpy = vi.spyOn((dragService as any)._treeObserver, 'unsubscribe');
            const chipLeaveSpy = vi.spyOn(dragService, 'onChipLeave');

            // A mouse move over the drag ghost that is still to be sampled when the query builder is destroyed
            draggedChip.dragDirective.ghostElement.dispatchEvent(new MouseEvent('mousemove'));
            fix.destroy();
            await vi.advanceTimersByTimeAsync(200);

            expect(ghostMousemoveSubscription.closed).toBe(true);
            expect(keyboardObserverUnsubscribeSpy).toHaveBeenCalled();
            expect(chipLeaveSpy).not.toHaveBeenCalled();
        });

        it('Should remove the drop ghost when leaving a condition after the drag ghost is gone.', () => {
            const dragService = queryBuilder.queryTree.dragService;
            const draggedChip = chipComponents[0].componentInstance; // "OrderName Equals foo" chip

            UIInteractions.moveDragDirective(fix, draggedChip.dragDirective, 0, draggedChip.nativeElement.offsetHeight, false);
            expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

            draggedChip.dragDirective.ghostElement.remove();
            expect(() => dragService.onChipLeave()).not.toThrow();
            fix.detectChanges();

            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            expect(dragService.dropGhostExpression).toBeFalsy();
        });

        it('Should prevent the browser default action of the keys that move or drop a keyboard dragged condition.', async () => {
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));
            const dispatchKey = async (key: string, repeat = false) => {
                const event = new KeyboardEvent('keydown', { key, repeat, cancelable: true });
                tree.nativeElement.dispatchEvent(event);
                await fix.whenStable();
                // Removing the focused element during change detection fires a synchronous blur that drains pending
                // microtasks mid change detection (not the case in an unfocused test window).
                if (key === ' ' || key === 'Enter') {
                    (document.activeElement as HTMLElement)?.blur();
                }
                fix.detectChanges();
                return event;
            };

            for (const dropKey of [' ', 'Enter']) {
                const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
                draggedIndicator.triggerEventHandler('focus', {});
                draggedIndicator.nativeElement.focus();

                // Arrow keys (including held ones) move the drop ghost and must not scroll
                expect((await dispatchKey('ArrowDown')).defaultPrevented, 'ArrowDown').toBe(true);
                expect((await dispatchKey('ArrowDown', true)).defaultPrevented, 'repeated ArrowDown').toBe(true);
                expect((await dispatchKey('ArrowUp')).defaultPrevented, 'ArrowUp').toBe(true);
                expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

                // Space/Enter drop the condition and must not scroll
                expect((await dispatchKey(dropKey)).defaultPrevented, `'${dropKey}'`).toBe(true);
                expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            }
        });

        it('Should ignore Tab and Shift+Tab while a keyboard dragged condition has a drop ghost.', async () => {
            const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));
            const dispatchTab = async (shiftKey: boolean) => {
                const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, cancelable: true, bubbles: true });
                document.activeElement.dispatchEvent(event);
                await fix.whenStable();
                fix.detectChanges();
                return event;
            };

            draggedIndicator.triggerEventHandler('focus', {});
            draggedIndicator.nativeElement.focus();

            // No drop ghost yet => Tab navigates as usual
            expect((await dispatchTab(false)).defaultPrevented).toBe(false);

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
            fix.detectChanges();
            await fix.whenStable();
            const dropGhost = QueryBuilderFunctions.getDropGhost(fix);
            expect(dropGhost).not.toBeNull();
            expect(dropGhost.contains(document.activeElement)).toBe(true);

            // With a drop ghost, Tab/Shift+Tab can't move the focus away from it
            expect((await dispatchTab(false)).defaultPrevented, 'Tab').toBe(true);
            expect((await dispatchTab(true)).defaultPrevented, 'Shift+Tab').toBe(true);
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBe(dropGhost);

            // The drag goes on and can be completed
            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
            await fix.whenStable();
            // Removing the focused element during change detection fires a synchronous blur that drains pending
            // microtasks mid change detection (not the case in an unfocused test window).
            (document.activeElement as HTMLElement)?.blur();
            fix.detectChanges();
            expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();
            chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
            expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderDate  Today");
            expect(QueryBuilderFunctions.getChipContent(chipComponents[3].nativeElement)).toBe("OrderName  Ends With  a");
        });

        it('Should move focus to the drag indicator of the drop ghost when keyboard dragged.', async () => {
            const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));

            draggedIndicator.triggerEventHandler('focus', {});
            draggedIndicator.nativeElement.focus();

            tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
            // Render the drop ghost before its focus timeout runs, as change detection does in an app
            fix.detectChanges();
            await fix.whenStable();

            const dropGhost = QueryBuilderFunctions.getDropGhost(fix);
            expect(dropGhost).not.toBeNull();
            expect(document.activeElement).not.toBe(draggedIndicator.nativeElement);
            expect(document.activeElement.classList).toContain(QueryBuilderSelectors.DRAG_INDICATOR);
            expect(dropGhost.contains(document.activeElement)).toBe(true);
        });

        it('Should cancel keyboard drag only when focus leaves the drag indicators of the tree.', async () => {
            const draggedIndicator = fix.debugElement.queryAll(By.css('.igx-drag-indicator'))[4];
            const tree = fix.debugElement.query(By.css('.igx-filter-tree'));
            const outsideButton = document.createElement('button');
            document.body.appendChild(outsideButton);

            try {
                draggedIndicator.triggerEventHandler('focus', {});
                draggedIndicator.nativeElement.focus();

                tree.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
                // Render the drop ghost before its focus timeout runs, as change detection does in an app
                fix.detectChanges();
                await fix.whenStable();
                expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

                // Focus is on the drop ghost's drag indicator => the drag continues
                expect(document.activeElement.classList).toContain(QueryBuilderSelectors.DRAG_INDICATOR);
                tree.nativeElement.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
                await fix.whenStable();
                fix.detectChanges();
                expect(QueryBuilderFunctions.getDropGhost(fix)).not.toBeNull();

                // Focus moves outside of the tree => the drag is cancelled
                outsideButton.focus();
                tree.nativeElement.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
                await fix.whenStable();
                fix.detectChanges();
                expect(QueryBuilderFunctions.getDropGhost(fix)).toBeNull();

                chipComponents = QueryBuilderFunctions.getVisibleChips(fix);
                expect(QueryBuilderFunctions.getChipContent(chipComponents[2].nativeElement)).toBe("OrderName  Ends With  a");
                expect(QueryBuilderFunctions.getChipContent(chipComponents[3].nativeElement)).toBe("OrderDate  Today");
            } finally {
                outsideButton.remove();
            }
        });
    });

    describe('Resource Strings', () => {
        it('should return full resource strings when partial resourceStrings are set', () => {
            queryBuilder.resourceStrings = { igx_query_builder_date_placeholder: 'Pick date' };
            fix.detectChanges();

            expect(queryBuilder.resourceStrings.igx_query_builder_date_placeholder).toBe('Pick date');
            expect(queryBuilder.resourceStrings.igx_query_builder_filter_operator_and).toBe('And');
            expect(queryBuilder.resourceStrings.igx_query_builder_add_condition).toBe('Add condition');
        });

        it('should update non-overridden resource strings when global i18n changes', () => {
            queryBuilder.resourceStrings = { igx_query_builder_date_placeholder: 'Custom date' };
            fix.detectChanges();

            try {
                changei18n({ igx_query_builder_filter_operator_and: 'Und' });
                fix.detectChanges();

                expect(queryBuilder.resourceStrings.igx_query_builder_date_placeholder).toBe('Custom date');
                expect(queryBuilder.resourceStrings.igx_query_builder_filter_operator_and).toBe('Und');
                expect(queryBuilder.resourceStrings.igx_query_builder_add_condition).toBe('Add condition');
            } finally {
                changei18n(QueryBuilderResourceStringsEN);
            }
        });

        it('should update default resource strings when global i18n changes and no custom strings are set', () => {
            try {
                changei18n({ igx_query_builder_filter_operator_and: 'Und' });
                fix.detectChanges();

                expect(queryBuilder.resourceStrings.igx_query_builder_filter_operator_and).toBe('Und');
                expect(queryBuilder.resourceStrings.igx_query_builder_add_condition).toBe('Add condition');
            } finally {
                changei18n(QueryBuilderResourceStringsEN);
            }
        });

        it('should update the header default resource strings when global i18n changes', () => {
            const fixture = TestBed.createComponent(IgxQueryBuilderCustomTemplateSampleTestComponent);
            fixture.detectChanges();
            const header = fixture.debugElement.query(By.directive(IgxQueryBuilderHeaderComponent)).componentInstance as IgxQueryBuilderHeaderComponent;
            const defaultOrLabel = header.resourceStrings.igx_query_builder_or_label;

            try {
                changei18n({ igx_query_builder_and_label: 'und' });
                fixture.detectChanges();

                expect(header.resourceStrings.igx_query_builder_and_label).toBe('und');
                expect(header.resourceStrings.igx_query_builder_or_label).toBe(defaultOrLabel);
            } finally {
                changei18n(QueryBuilderResourceStringsEN);
            }
        });
    });
});

@Component({
    template: `
     <igx-query-builder #queryBuilder [entities]="this.entities">
     </igx-query-builder>
    `,
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IgxQueryBuilderComponent
    ]
})
export class IgxQueryBuilderSampleTestComponent implements OnInit {
    @ViewChild(IgxQueryBuilderComponent)
    public queryBuilder: IgxQueryBuilderComponent;
    public entities: Array<any>;

    public ngOnInit(): void {
        this.entities = SampleEntities.map(a => ({ ...a }));
    }
}

@Component({
    template: `
     <form (submit)="$event.preventDefault()">
        <igx-query-builder #queryBuilder [entities]="this.entities">
        </igx-query-builder>
        <button type="submit">Submit</button>
     </form>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IgxQueryBuilderComponent
    ]
})
export class IgxQueryBuilderInFormSampleTestComponent {
    @ViewChild(IgxQueryBuilderComponent)
    public queryBuilder!: IgxQueryBuilderComponent;
    public entities: Array<any> = SampleEntities.map(a => ({ ...a }));
}

@Component({
    template: `
     <igx-query-builder #queryBuilder [entities]="this.entities">
     </igx-query-builder>
    `,
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IgxQueryBuilderComponent
    ]
})
export class IgxQueryBuilderSingleEntitySampleTestComponent {
    @ViewChild(IgxQueryBuilderComponent)
    public queryBuilder: IgxQueryBuilderComponent;
    public entities: Array<any> = [{ name: null, fields: SampleEntities[1].fields.map(f => ({ ...f })) }];
}

@Component({
    template: `
     <igx-query-builder #queryBuilder [entities]="this.entities" [expressionTree]="this.expressionTree">
     </igx-query-builder>
    `,
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IgxQueryBuilderComponent
    ]
})
export class IgxQueryBuilderInvalidSampleTestComponent implements OnInit {
    @ViewChild(IgxQueryBuilderComponent)
    public queryBuilder: IgxQueryBuilderComponent;
    public entities: Array<any>;
    public expressionTree: IExpressionTree;

    public ngOnInit(): void {
        this.entities = [];
        this.expressionTree = QueryBuilderFunctions.generateExpressionTree();
    }
}

@Component({
    template: `
     <igx-query-builder #queryBuilder [entities]="this.entities" [expressionTree]="this.expressionTree">
         <igx-query-builder-header [title]="'Custom Title'"></igx-query-builder-header>
         <ng-template #searchValueTemplate
                        igxQueryBuilderSearchValue
                        let-searchValue
                        let-selectedField = "selectedField"
                        let-selectedCondition = "selectedCondition"
                        let-defaultSearchValueTemplate = "defaultSearchValueTemplate">
            @if (selectedField?.field === 'OrderId' && selectedCondition === 'greaterThan'){
                <input type="text" class="custom-class" required [(ngModel)]="searchValue.value"/>
                <p class="selectedField">{{selectedField.field}}</p>
                <p class="selectedCondition">{{selectedCondition}}</p>
            } @else if (selectedField?.field === 'OrderId' && selectedCondition === 'equals') {
                <igx-combo [data]="comboData" [(ngModel)]="searchValue.value" [displayKey]="'field'">
                </igx-combo>
            } @else {
                <ng-container #defaultTemplate *ngTemplateOutlet="defaultSearchValueTemplate"></ng-container>
            }
        </ng-template>
     </igx-query-builder>
    `,
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IgxQueryBuilderComponent,
        IgxQueryBuilderHeaderComponent,
        IgxQueryBuilderSearchValueTemplateDirective,
        IgxComboComponent,
        NgTemplateOutlet,
        FormsModule
    ]
})
export class IgxQueryBuilderCustomTemplateSampleTestComponent implements OnInit {
    @ViewChild(IgxQueryBuilderComponent)
    public queryBuilder: IgxQueryBuilderComponent;
    @ViewChild('searchValueTemplate', { read: IgxQueryBuilderSearchValueTemplateDirective, static: true })
    public searchValueTemplate: IgxQueryBuilderSearchValueTemplateDirective;
    public entities: Array<any>;
    public expressionTree: IExpressionTree;
    public comboData: any[];


    public ngOnInit(): void {
        this.entities = SampleEntities.map(a => ({ ...a }));
        this.entities[1].fields[0].formatter = (value: any, rowData: any) => rowData === 'equals' ? (Array.from(value)[0] as any).id : value;

        const tree = new FilteringExpressionsTree(FilteringLogic.And, null, 'Orders', ['*']);
        tree.filteringOperands.push({
            fieldName: 'OrderId',
            condition: IgxNumberFilteringOperand.instance().condition('greaterThan'),
            conditionName: 'greaterThan',
            searchVal: 3,
            ignoreCase: true
        });

        this.expressionTree = tree;

        this.comboData = [
            { id: 0, field: 'A' },
            { id: 1, field: 'B' }
        ];
    }
}
