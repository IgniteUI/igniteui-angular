import { Component, ViewChild, DebugElement, QueryList, TemplateRef, ChangeDetectionStrategy } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { UIInteractions, wait } from '../../../test-utils/ui-interactions.spec';
import { DataParent, SampleTestData } from '../../../test-utils/sample-test-data.spec';
import { PagingComponent } from '../../../test-utils/grid-base-components.spec';

import { IgxGridComponent } from './grid.component';
import { IgxColumnComponent, IgxGridNavigationService } from 'igniteui-angular/grids/core';
import { IgxDragIndicatorIconDirective, IgxRowDragDirective, IgxRowDragGhostDirective } from 'igniteui-angular/grids/core';
import { IRowDragStartEventArgs, IRowDragEndEventArgs } from 'igniteui-angular/grids/core';
import { IDropDroppedEventArgs, IgxDropDirective } from 'igniteui-angular/directives';

import { GridSelectionMode, RowPinningPosition } from 'igniteui-angular/grids/core';
import { CellType, GridType, RowType } from 'igniteui-angular/grids/core';
import { IgxRowDirective } from 'igniteui-angular/grids/core';
import { NgStyle } from '@angular/common';
import { IgxNumberFilteringOperand, IgxStringFilteringOperand, Point, SortingDirection } from 'igniteui-angular/core';
import { IgxHierarchicalGridComponent, IgxRowIslandComponent } from 'igniteui-angular/grids/hierarchical-grid';
import { IgxTreeGridComponent } from 'igniteui-angular/grids/tree-grid';
import { IgxIconComponent } from 'igniteui-angular/icon';
import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';

const DEBOUNCE_TIME = 50;
const CSS_CLASS_DRAG_INDICATOR = '.igx-grid__drag-indicator';
const CSS_CLASS_DRAG_INDICATOR_OFF = 'igx-grid__drag-indicator--off';
const CSS_CLASS_GRID_ROW = '.igx-grid__tr';
const CSS_CLASS_DRAG_ROW = 'igx-grid__tr--drag';
const CSS_CLASS_GHOST_ROW = 'igx-grid__tr--ghost';
const CSS_CLASS_SELECTED_ROW = 'igx-grid__tr--selected';
const CSS_CLASS_SELECTION_CHECKBOX = '.igx-grid__cbx-selection';
const CSS_CLASS_VIRTUAL_HSCROLLBAR = '.igx-vhelper--horizontal';
const CSS_CLASS_LAST_PINNED_HEADER = 'igx-grid-th--pinned-last';
const CSS_CLASS_DROPPABLE_AREA = '.droppable-area';
const CSS_CLASS_NON_DROPPABLE_AREA = '.non-droppable-area';

describe('Row Drag Tests', () => {

    describe('Flat Grid #grid', () => {
        let fixture: ComponentFixture<any>;
        let dropAreaElement: Element;
        let dragIndicatorElements: DebugElement[];
        let dragIndicatorElement: Element;
        let rowDragDirective: IgxRowDragDirective;
        let startPoint: Point;
        let movePoint: Point;
        let dropPoint: Point;
        let pointerDownEvent: PointerEvent;
        let pointerMoveEvent: PointerEvent;
        let pointerUpEvent: PointerEvent;

        describe('General tests', () => {
            describe('Drag and drop tests', () => {
                let grid: IgxGridComponent;
                let nonDroppableAreaElement: Element;
                let rows: IgxRowDirective[];
                let dragRows: DebugElement[];
                let rowToDrag: IgxRowDirective;

                beforeEach(async () => {
                    await TestBed.configureTestingModule({
                        imports: [
                            NoopAnimationsModule,
                            IgxGridRowDraggableComponent
                        ]
                    }).compileComponents();
                });

                beforeEach(() => {
                    fixture = TestBed.createComponent(IgxGridRowDraggableComponent);
                    grid = fixture.componentInstance.instance;
                    fixture.detectChanges();
                    rows = grid.rowList.toArray();
                    dropAreaElement = fixture.debugElement.query(By.css(CSS_CLASS_DROPPABLE_AREA)).nativeElement;
                    nonDroppableAreaElement = fixture.debugElement.query(By.css(CSS_CLASS_NON_DROPPABLE_AREA)).nativeElement;
                    dragIndicatorElements = fixture.debugElement.queryAll(By.css(CSS_CLASS_DRAG_INDICATOR));
                    dragRows = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective));
                });

                it('should drag and drop draggable row over droppable container', () => {
                    dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                    rowToDrag = rows[1];
                    rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);

                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    movePoint = UIInteractions.getPointFromElement(rows[4].nativeElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                    pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                    vi.spyOn(grid.rowDragStart, 'emit');
                    vi.spyOn(grid.rowDragEnd, 'emit');

                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    expect(rowToDrag.dragging).toBeTruthy();
                    expect(rowToDrag.grid.rowDragging).toBeTruthy();
                    verifyRowDragStartEvent(grid, grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective);

                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    expect(rowToDrag.dragging).toBeTruthy();
                    expect(rowToDrag.grid.rowDragging).toBeTruthy();

                    rowDragDirective.onPointerUp(pointerUpEvent);
                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();
                    verifyRowDragEndEvent(grid, grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, false);
                });
                it('should be able to drag row only by drag icon', async () => {
                    dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                    rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                    rowToDrag = rows[1];
                    const rowElement = rowToDrag.nativeElement;

                    const dragIndicatorPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    const rowPoint = UIInteractions.getPointFromElement(rowElement);
                    movePoint = UIInteractions.getPointFromElement(rows[4].nativeElement);
                    vi.spyOn(grid.rowDragStart, 'emit');

                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();

                    await pointerDown(rowElement, rowPoint, fixture);
                    await pointerMove(rowElement, movePoint, fixture);
                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();
                    expect(grid.rowDragStart.emit).toHaveBeenCalledTimes(0);

                    await pointerDown(dragIndicatorElement, dragIndicatorPoint, fixture);
                    await pointerMove(dragIndicatorElement, movePoint, fixture);
                    expect(rowToDrag.dragging).toBeTruthy();
                    expect(rowToDrag.grid.rowDragging).toBeTruthy();
                    verifyRowDragStartEvent(grid, grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective);
                    await pointerUp(dragIndicatorElement, movePoint, fixture);
                });
                it('should not be able to drag grid header', () => {
                    const header = fixture.debugElement.query(By.css(CSS_CLASS_GRID_ROW));
                    const headerDragDirective = header.injector.get(IgxRowDragDirective, false);
                    expect(headerDragDirective).toBe(false);
                });
                it('should cancel dragging when ESCAPE key is pressed.', async () => {
                    dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                    const row = rows[1];
                    rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);

                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    movePoint = UIInteractions.getPointFromElement(rows[4].nativeElement);
                    vi.spyOn(grid.rowDragStart, 'emit');
                    vi.spyOn(grid.rowDragEnd, 'emit');

                    rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                    rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', movePoint));
                    expect(row.dragging).toBeTruthy();
                    expect(grid.rowDragging).toBeTruthy();
                    expect(grid.rowDragStart.emit).toHaveBeenCalledTimes(1);

                    UIInteractions.triggerKeyDownEvtUponElem('Escape', dragIndicatorElement);
                    await wait(DEBOUNCE_TIME);
                    fixture.detectChanges();
                    expect(row.dragging).toBeFalsy();
                    expect(grid.rowDragging).toBeFalsy();
                    expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                });
                it('should create ghost element upon row dragging', () => {
                    dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                    rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    movePoint = UIInteractions.getPointFromElement(rows[4].nativeElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                    pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);
                    let ghostElements: HTMLCollection;

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    ghostElements = document.getElementsByClassName(CSS_CLASS_GHOST_ROW);
                    expect(ghostElements.length).toEqual(1);

                    rowDragDirective.onPointerUp(pointerUpEvent);
                    ghostElements = document.getElementsByClassName(CSS_CLASS_GHOST_ROW);
                    expect(ghostElements.length).toEqual(0);
                });
                it('should apply drag class to row upon row dragging', () => {
                    dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                    rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                    rowToDrag = rows[1];

                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    movePoint = UIInteractions.getPointFromElement(rows[4].nativeElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                    pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();
                    expect(rowToDrag.element.nativeElement.classList.contains(CSS_CLASS_DRAG_ROW)).toBeFalsy();

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    expect(rowToDrag.dragging).toBeTruthy();
                    expect(rowToDrag.grid.rowDragging).toBeTruthy();
                    expect(rowToDrag.element.nativeElement.classList.contains(CSS_CLASS_DRAG_ROW)).toBeTruthy();

                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    rowDragDirective.onPointerUp(pointerUpEvent);
                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();
                    expect(rowToDrag.element.nativeElement.classList.contains(CSS_CLASS_DRAG_ROW)).toBeFalsy();
                });
                it('should align horizontal scrollbar with first column when column pinning is disabled', () => {
                    // has no draggable and selectable rows
                    grid.width = '400px';
                    grid.rowSelection = GridSelectionMode.none;
                    grid.rowDraggable = false;
                    fixture.detectChanges();
                    let rowSelectElement: DebugElement = fixture.debugElement.query(By.css(CSS_CLASS_SELECTION_CHECKBOX));
                    let rowDragIndicatorElement: DebugElement = fixture.debugElement.query(By.css(CSS_CLASS_DRAG_INDICATOR));
                    let horizontalScrollbarElement: DebugElement = fixture.debugElement.query(By.css(CSS_CLASS_VIRTUAL_HSCROLLBAR));
                    expect(rowSelectElement).toBeNull();
                    expect(rowDragIndicatorElement).toBeNull();

                    // has draggable rows and has no selectable rows
                    grid.rowSelection = GridSelectionMode.none;
                    grid.rowDraggable = true;
                    fixture.detectChanges();
                    rowSelectElement = fixture.debugElement.query(By.css(CSS_CLASS_SELECTION_CHECKBOX));
                    rowDragIndicatorElement = fixture.debugElement.query(By.css(CSS_CLASS_DRAG_INDICATOR));
                    horizontalScrollbarElement = fixture.debugElement.query(By.css(CSS_CLASS_VIRTUAL_HSCROLLBAR));
                    const dragIndicatorRect = rowDragIndicatorElement.nativeElement.getBoundingClientRect();
                    let horizontalScrollbarRect = horizontalScrollbarElement.nativeElement.getBoundingClientRect();
                    expect(rowSelectElement).toBeNull();
                    expect(dragIndicatorRect.right).toBe(horizontalScrollbarRect.left);

                    // has draggable and selectable rows
                    grid.rowSelection = GridSelectionMode.multiple;
                    grid.rowDraggable = true;
                    fixture.detectChanges();
                    horizontalScrollbarElement = fixture.debugElement.query(By.css(CSS_CLASS_VIRTUAL_HSCROLLBAR));
                    horizontalScrollbarRect = horizontalScrollbarElement.nativeElement.getBoundingClientRect();
                    // The horizontal scrollbar should be visible
                    expect(horizontalScrollbarRect.left).not.toBe(0);
                });
                it('should align horizontal scrollbar with first non-pinned column when column pinning is enabled', () => {
                    grid.width = '400px';
                    grid.pinColumn('ProductName');
                    fixture.detectChanges();

                    // selectable rows disabled
                    fixture.detectChanges();
                    let horizontalScrollbarElement: DebugElement = fixture.debugElement.query(By.css(CSS_CLASS_VIRTUAL_HSCROLLBAR));
                    let horizontalScrollbarRect = horizontalScrollbarElement.nativeElement.getBoundingClientRect();
                    let pinnedColumnHeaderElement: DebugElement = fixture.debugElement.query(By.css('.' + CSS_CLASS_LAST_PINNED_HEADER));
                    let pinnedColumnHeaderRect = pinnedColumnHeaderElement.nativeElement.getBoundingClientRect();

                    // The horizontal scrollbar should be visible
                    expect(horizontalScrollbarRect.left).not.toBe(0);

                    // selectable rows enabled
                    grid.rowSelection = GridSelectionMode.multiple;
                    fixture.detectChanges();
                    horizontalScrollbarElement = fixture.debugElement.query(By.css(CSS_CLASS_VIRTUAL_HSCROLLBAR));
                    horizontalScrollbarRect = horizontalScrollbarElement.nativeElement.getBoundingClientRect();
                    pinnedColumnHeaderElement = fixture.debugElement.query(By.css('.' + CSS_CLASS_LAST_PINNED_HEADER));
                    pinnedColumnHeaderRect = pinnedColumnHeaderElement.nativeElement.getBoundingClientRect();
                    expect(pinnedColumnHeaderRect.right).toBe(horizontalScrollbarRect.left);
                });
                it('should fire drag events with correct values of event arguments.', () => {
                    rowToDrag = rows[2];
                    rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
                    dragIndicatorElement = dragIndicatorElements[3].nativeElement;

                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                    pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                    vi.spyOn(grid.rowDragStart, 'emit');
                    vi.spyOn(grid.rowDragEnd, 'emit');

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    verifyRowDragStartEvent(grid, grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective);

                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    rowDragDirective.onPointerUp(pointerUpEvent);
                    verifyRowDragEndEvent(grid, grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, false);
                });
                it('should emit dragdrop events if dropping a row on a non-interactive area', () => {
                    dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                    rowToDrag = rows[1];
                    rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);

                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    movePoint = UIInteractions.getPointFromElement(rows[4].nativeElement);
                    dropPoint = UIInteractions.getPointFromElement(nonDroppableAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                    pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                    vi.spyOn(grid.rowDragStart, 'emit');
                    vi.spyOn(grid.rowDragEnd, 'emit');

                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    expect(rowToDrag.dragging).toBeTruthy();
                    expect(rowToDrag.grid.rowDragging).toBeTruthy();
                    verifyRowDragStartEvent(grid, grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective);

                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    expect(rowToDrag.dragging).toBeTruthy();
                    expect(rowToDrag.grid.rowDragging).toBeTruthy();

                    rowDragDirective.onPointerUp(pointerUpEvent);
                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();
                    verifyRowDragEndEvent(grid, grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, false);
                });
                it('should destroy the drag ghost if dropping a row on a non-interactive area when animations are enabled', () => {
                    grid.rowDragEnd.subscribe((e: IRowDragEndEventArgs) => {
                        e.animation = true;
                    });
                    dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                    rowToDrag = rows[1];
                    rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);

                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    movePoint = UIInteractions.getPointFromElement(rows[4].nativeElement);
                    dropPoint = UIInteractions.getPointFromElement(nonDroppableAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                    pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                    vi.spyOn(grid.rowDragStart, 'emit');
                    vi.spyOn(grid.rowDragEnd, 'emit');

                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    expect(rowToDrag.dragging).toBeTruthy();
                    expect(rowToDrag.grid.rowDragging).toBeTruthy();
                    verifyRowDragStartEvent(grid, grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective);

                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    expect(rowToDrag.dragging).toBeTruthy();
                    expect(rowToDrag.grid.rowDragging).toBeTruthy();

                    rowDragDirective.onPointerUp(pointerUpEvent);
                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(rowToDrag.grid.rowDragging).toBeFalsy();
                    // vi.spyOn calls through (a bare Jasmine spyOn stubbed emit), so the rowDragEnd
                    // handler above now runs and sets animation to true on the emitted args.
                    verifyRowDragEndEvent(grid, grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, true);
                    const ghostElements = document.getElementsByClassName(CSS_CLASS_GHOST_ROW);
                    expect(ghostElements.length).toEqual(0);
                    const dragIndicatorsOff = document.getElementsByClassName(CSS_CLASS_DRAG_INDICATOR_OFF);
                    expect(dragIndicatorsOff.length).toEqual(0);
                });
                it('should be able to cancel rowDragStart event.', () => {
                    grid.rowDragStart.subscribe((e: IRowDragStartEventArgs) => {
                        e.cancel = true;
                    });
                    rowToDrag = rows[2];
                    rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
                    dragIndicatorElement = dragIndicatorElements[rowToDrag.index].nativeElement;

                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                    pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                    vi.spyOn(grid.rowDragStart, 'emit');
                    vi.spyOn(grid.rowDragEnd, 'emit');
                    // Set by the application before the drag.
                    rowDragDirective.element.nativeElement.style.transitionDuration = '0.5s';

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    expect(grid.rowDragStart.emit).toHaveBeenCalledTimes(1);
                    // The removed ghost is not kept as the pointer capture target.
                    expect((rowDragDirective as any)._pointerCaptureTarget).toBeNull();
                    // The transitions of the element, disabled when the drag started, are restored.
                    expect(rowDragDirective.element.nativeElement.style.transitionDuration).toBe('0.5s');

                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    rowDragDirective.onPointerUp(pointerUpEvent);
                    expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(0);
                    const ghostElements = document.getElementsByClassName(CSS_CLASS_GHOST_ROW);
                    expect(ghostElements.length).toEqual(0);
                    // The Escape listener registered when the drag started is removed.
                    expect((rowDragDirective as any)._escapeSubscription).toBeNull();
                });

                it('should end row dragging when cancelDrag() is called during the drag.', () => {
                    rowToDrag = rows[2];
                    rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
                    dragIndicatorElement = dragIndicatorElements[rowToDrag.index].nativeElement;
                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    vi.spyOn(grid.rowDragEnd, 'emit');

                    rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                    rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                    expect(grid.rowDragging).toBe(true);
                    expect(rowToDrag.dragging).toBe(true);

                    rowDragDirective.cancelDrag();
                    fixture.detectChanges();

                    expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                    expect(grid.rowDragging).toBe(false);
                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);

                    // A later release does nothing.
                    rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                    expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                    expect(grid.rowDragging).toBe(false);
                });

                it('should keep the return animation when the row drag is cancelled and dragEnd handler calls transitionToOrigin().', async () => {
                    rowToDrag = rows[2];
                    rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
                    dragIndicatorElement = dragIndicatorElements[rowToDrag.index].nativeElement;
                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    const dragEndSub = rowDragDirective.dragEnd.subscribe(() => {
                        dragEndSub.unsubscribe();
                        rowDragDirective.transitionToOrigin({ duration: 0.3 });
                    });
                    vi.spyOn(grid.rowDragEnd, 'emit');
                    const transitionedSpy = vi.spyOn(rowDragDirective.transitioned, 'emit');

                    rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                    rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                    expect(grid.rowDragging).toBe(true);
                    const ghost = rowDragDirective.ghostElement;
                    expect(ghost).toBeTruthy();

                    rowDragDirective.cancelDrag();
                    fixture.detectChanges();
                    await wait(50);

                    // The grid state is reset right away, while the ghost still animates back.
                    expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                    expect(grid.rowDragging).toBe(false);
                    expect(rowDragDirective.ghostElement).toBe(ghost);
                    expect(rowDragDirective.animInProgress).toBe(true);
                    expect(transitionedSpy).not.toHaveBeenCalled();

                    await wait(500);
                    fixture.detectChanges();
                    expect(transitionedSpy).toHaveBeenCalledTimes(1);
                    expect(rowDragDirective.ghostElement).toBeFalsy();
                    expect(rowDragDirective.animInProgress).toBe(false);
                    expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                    expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                });

                it('should not end the return animation of the ghost on transitions of other properties or of its content.', async () => {
                    rowToDrag = rows[2];
                    rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
                    dragIndicatorElement = dragIndicatorElements[rowToDrag.index].nativeElement;
                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    dropPoint = UIInteractions.getPointFromElement(nonDroppableAreaElement);
                    const dragEndSub = rowDragDirective.dragEnd.subscribe(() => {
                        dragEndSub.unsubscribe();
                        rowDragDirective.transitionToOrigin({ duration: 0.3 });
                    });
                    const transitionedSpy = vi.spyOn(rowDragDirective.transitioned, 'emit');

                    rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                    rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                    const ghost = rowDragDirective.ghostElement;
                    expect(ghost).toBeTruthy();

                    // Released outside a drop area, so the ghost animates back.
                    rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                    fixture.detectChanges();
                    await wait(50);
                    expect(rowDragDirective.animInProgress).toBe(true);

                    // E.g. a color transition of a chip in a cell of the ghost, or of the ghost itself.
                    const ghostCell = ghost.querySelector('igx-grid-cell') as HTMLElement;
                    ghostCell.dispatchEvent(new TransitionEvent('transitionend', { propertyName: 'left', bubbles: true }));
                    ghost.dispatchEvent(new TransitionEvent('transitionend', { propertyName: 'background-color', bubbles: true }));

                    expect(rowDragDirective.ghostElement).toBe(ghost);
                    expect(rowDragDirective.animInProgress).toBe(true);
                    expect(transitionedSpy).not.toHaveBeenCalled();

                    await vi.waitFor(() => expect(transitionedSpy).toHaveBeenCalledTimes(1));
                    fixture.detectChanges();
                    expect(rowDragDirective.ghostElement).toBeFalsy();
                    expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                });

                it('should not start row dragging when cancelDrag() is called in a rowDragStart handler.', () => {
                    const rowDragStartSub = grid.rowDragStart.subscribe((e: IRowDragStartEventArgs) => {
                        rowDragStartSub.unsubscribe();
                        e.dragDirective.cancelDrag();
                    });
                    rowToDrag = rows[2];
                    rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
                    dragIndicatorElement = dragIndicatorElements[rowToDrag.index].nativeElement;
                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    vi.spyOn(grid.rowDragStart, 'emit');
                    vi.spyOn(grid.rowDragEnd, 'emit');

                    rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                    rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                    fixture.detectChanges();

                    expect(grid.rowDragStart.emit).toHaveBeenCalledTimes(1);
                    expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                    expect(grid.rowDragging).toBe(false);
                    expect(rowToDrag.dragging).toBeFalsy();
                    expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);

                    // Escape no longer reaches a row drag listener.
                    UIInteractions.triggerKeyDownEvtUponElem('Escape', dragIndicatorElement);
                    expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                });

                it('should not start row dragging when cancelled in a ghostCreate handler with a return animation.', async () => {
                    rowToDrag = rows[2];
                    rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
                    const ghostCreateSub = rowDragDirective.ghostCreate.subscribe(() => {
                        ghostCreateSub.unsubscribe();
                        rowDragDirective.cancelDrag();
                    });
                    const dragEndSub = rowDragDirective.dragEnd.subscribe(() => {
                        dragEndSub.unsubscribe();
                        rowDragDirective.transitionToOrigin({ duration: 0.1 });
                    });
                    dragIndicatorElement = dragIndicatorElements[rowToDrag.index].nativeElement;
                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    vi.spyOn(grid.rowDragStart, 'emit');
                    vi.spyOn(grid.rowDragEnd, 'emit');

                    rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                    rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                    fixture.detectChanges();

                    expect(grid.rowDragStart.emit).not.toHaveBeenCalled();
                    expect(grid.rowDragEnd.emit).not.toHaveBeenCalled();
                    expect(grid.rowDragging).toBe(false);

                    await wait(300);
                    fixture.detectChanges();
                    expect(grid.rowDragging).toBe(false);
                    expect(rowDragDirective.animInProgress).toBe(false);
                    expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                });

                it('should not throw when the drag is cancelled in a ghostCreate handler.', () => {
                    rowToDrag = rows[2];
                    rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
                    const ghostCreateSub = rowDragDirective.ghostCreate.subscribe(() => {
                        ghostCreateSub.unsubscribe();
                        rowDragDirective.cancelDrag();
                    });
                    dragIndicatorElement = dragIndicatorElements[rowToDrag.index].nativeElement;

                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    expect(() => rowDragDirective.onPointerMove(pointerMoveEvent)).not.toThrow();
                    expect(rowDragDirective.ghostElement).toBeFalsy();
                    expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                });

                describe('Destroying the dragged row or removing its record', () => {
                    const startRowDrag = (index: number) => {
                        rowToDrag = rows[index];
                        rowDragDirective = dragRows[index].injector.get(IgxRowDragDirective);
                        startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
                        dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                        rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                        rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                        fixture.detectChanges();
                        expect(grid.rowDragging).toBe(true);
                        expect(rowToDrag.dragging).toBe(true);
                        expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(1);
                        expect(document.getElementsByClassName(CSS_CLASS_DRAG_INDICATOR_OFF).length).toBeGreaterThan(0);
                    };

                    /** Removes the last record, which destroys the view of the last row. */
                    const removeLastRecord = () => {
                        const lastIndex = rows.length - 1;
                        fixture.componentInstance.data = fixture.componentInstance.data.slice(0, lastIndex);
                        fixture.detectChanges();
                        expect(grid.rowList.toArray()).not.toContain(rows[lastIndex]);
                    };

                    /** The dragged row resolves its index and cells through the dragged record, wherever it is now. */
                    const verifyDraggedRow = (dragRow: RowType, record: any) => {
                        expect(dragRow.data).toBe(record);
                        expect(dragRow.key).toBe(record.ID);
                        expect(dragRow.index).toBe(grid.dataView.indexOf(record));
                        expect(dragRow.cells.find(cell => cell.column.field === 'ID').value).toBe(record.ID);
                    };

                    const verifyRowDragEnded = () => {
                        expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                        expect(rowDragDirective.ghostElement).toBeFalsy();
                        expect(grid.rowDragging).toBe(false);
                        expect(grid.dragRowID).toBeNull();
                        expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                        expect(grid.rowDragEnd.emit).toHaveBeenCalledWith(expect.objectContaining({ dragDirective: rowDragDirective }));

                        // The window keydown listener added when the drag started is removed, so Escape does not end the drag again.
                        expect((rowDragDirective as any).subscription$.closed).toBe(true);
                        UIInteractions.triggerKeyDownEvtUponElem('Escape', document.body);
                        expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                    };

                    it('should cancel the drag when the record of the dragged row is removed during the drag.', async () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(rows.length - 1);
                        const dragEndSpy = vi.spyOn(rowDragDirective.dragEnd, 'emit');
                        const dropAreaLeaveSpy = vi.spyOn(fixture.componentInstance.dropArea.leave, 'emit');

                        removeLastRecord();
                        await wait();
                        fixture.detectChanges();

                        verifyRowDragEnded();
                        expect(dragEndSpy).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ cancelled: true }));
                        // The drop area under the ghost is left without a drop.
                        expect(dropAreaLeaveSpy).toHaveBeenCalledTimes(1);
                        // The other rows show their drag indicators again.
                        expect(document.getElementsByClassName(CSS_CLASS_DRAG_INDICATOR_OFF).length).toEqual(0);
                    });

                    it('should cancel the drag when the grid is destroyed during the drag.', async () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(1);

                        expect(() => fixture.destroy()).not.toThrow();
                        await wait();

                        verifyRowDragEnded();
                    });

                    it('should cancel the drag when row dragging is disabled during the drag.', async () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(1);

                        fixture.componentInstance.enableRowDraggable = false;
                        fixture.detectChanges();
                        expect(fixture.debugElement.queryAll(By.directive(IgxRowDragDirective)).length).toEqual(0);
                        await wait();
                        fixture.detectChanges();

                        verifyRowDragEnded();
                        expect(rowToDrag.dragging).toBe(false);
                        expect(rowToDrag.nativeElement.classList).not.toContain(CSS_CLASS_DRAG_ROW);
                    });

                    it('should remove the ghost when the dragged row is destroyed and a dragEnd handler animates it back.', async () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(rows.length - 1);
                        const dragEndSub = rowDragDirective.dragEnd.subscribe(() => {
                            dragEndSub.unsubscribe();
                            rowDragDirective.transitionToOrigin({ duration: 0.1 });
                        });

                        removeLastRecord();
                        await wait();
                        fixture.detectChanges();

                        // The row is gone, so there is no origin to animate the ghost back to.
                        verifyRowDragEnded();
                        // The pending return animation finishes without errors.
                        await wait(DEBOUNCE_TIME);
                        expect(rowDragDirective.animInProgress).toBe(false);
                        expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                    });

                    it('should end the drag when a rowDragEnd handler removes the dragged row and the ghost animates back.', async () => {
                        startRowDrag(rows.length - 1);
                        const rowDragEndSub = grid.rowDragEnd.subscribe(() => {
                            rowDragEndSub.unsubscribe();
                            removeLastRecord();
                        });
                        const dragEndSub = rowDragDirective.dragEnd.subscribe(() => {
                            dragEndSub.unsubscribe();
                            rowDragDirective.transitionToOrigin({ duration: 0.1 });
                        });
                        const transitionedSpy = vi.spyOn(rowDragDirective.transitioned, 'emit');

                        // Released outside a drop area.
                        const releasePoint = UIInteractions.getPointFromElement(nonDroppableAreaElement);
                        rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', releasePoint));
                        rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', releasePoint));
                        await wait();
                        fixture.detectChanges();

                        // The ghost finishes its return animation, which ends the row drag.
                        await vi.waitFor(() => expect(transitionedSpy).toHaveBeenCalledTimes(1));
                        fixture.detectChanges();
                        expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                        expect(grid.rowDragging).toBe(false);
                        expect(grid.dragRowID).toBeNull();
                        expect(document.getElementsByClassName(CSS_CLASS_DRAG_INDICATOR_OFF).length).toEqual(0);
                    });

                    it('should end the drag once when the dragged row is removed by a drop handler.', () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(rows.length - 1);
                        const dragEndSpy = vi.spyOn(rowDragDirective.dragEnd, 'emit');
                        fixture.componentInstance.dropArea.dropped.subscribe(() => removeLastRecord());

                        expect(() => rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint))).not.toThrow();
                        fixture.detectChanges();

                        verifyRowDragEnded();
                        // The drag is dropped, not cancelled.
                        expect(dragEndSpy).toHaveBeenCalledTimes(1);
                        expect(dragEndSpy.mock.calls[0][0].cancelled).toBeUndefined();
                        expect(document.getElementsByClassName(CSS_CLASS_DRAG_INDICATOR_OFF).length).toEqual(0);
                    });

                    it('should cancel the drag when the record of the dragged row is removed and the row shows another record.', async () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(1);
                        const draggedRecord = rowToDrag.data;
                        const dragEndSpy = vi.spyOn(rowDragDirective.dragEnd, 'emit');

                        fixture.componentInstance.data = fixture.componentInstance.data.filter(rec => rec !== draggedRecord);
                        fixture.detectChanges();
                        // The row is not destroyed, it shows the next record.
                        expect(grid.rowList.toArray()).toContain(rowToDrag);
                        expect(rowToDrag.data).not.toBe(draggedRecord);
                        await wait();
                        fixture.detectChanges();

                        verifyRowDragEnded();
                        expect(dragEndSpy).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ cancelled: true }));
                        // The event carries the dragged record, not the one the row shows now.
                        const dragRow: RowType = (grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData;
                        expect(dragRow.data).toBe(draggedRecord);
                        // The record is not in the grid, so its cells do not resolve another record.
                        expect(dragRow.index).toBe(-1);
                        expect(Array.from(dragRow.cells).every(cell => cell.value === undefined)).toBe(true);
                        // Updating a cell edits no other record.
                        expect(() => Array.from(dragRow.cells).find(cell => cell.column.field === 'ProductName').update('EDITED')).not.toThrow();
                        expect(grid.data.some(rec => rec.ProductName === 'EDITED')).toBe(false);
                        expect(document.getElementsByClassName(CSS_CLASS_DRAG_INDICATOR_OFF).length).toEqual(0);
                    });

                    it('should cancel the drag when the record of the dragged row is filtered out.', async () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(1);
                        const draggedRecord = rowToDrag.data;

                        grid.filter('ID', draggedRecord.ID, IgxNumberFilteringOperand.instance().condition('doesNotEqual'));
                        fixture.detectChanges();
                        expect(rowToDrag.data).not.toBe(draggedRecord);
                        await wait();
                        fixture.detectChanges();

                        verifyRowDragEnded();
                        expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
                    });

                    it('should keep the drag and its data when the dragged row shows another record after sorting.', async () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        const droppedSpy = vi.spyOn(fixture.componentInstance.dropArea.dropped, 'emit');
                        startRowDrag(1);
                        const draggedRecord = rowToDrag.data;

                        grid.sort({ fieldName: 'ID', dir: SortingDirection.Desc, ignoreCase: false });
                        fixture.detectChanges();
                        expect(rowToDrag.data).not.toBe(draggedRecord);
                        await wait();
                        fixture.detectChanges();

                        // The dragged record is still in the grid, so the drag goes on.
                        expect(grid.rowDragging).toBe(true);
                        expect(grid.dragRowID).toBe(draggedRecord.ID);
                        expect(grid.rowDragEnd.emit).not.toHaveBeenCalled();
                        expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(1);

                        rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                        fixture.detectChanges();

                        expect(grid.rowDragging).toBe(false);
                        expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                        // The drop and rowDragEnd carry the dragged record, not the one the row shows now.
                        expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                        expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
                        expect(droppedSpy).toHaveBeenCalledTimes(1);
                        expect((droppedSpy.mock.calls[0][0] as IDropDroppedEventArgs).dragData.data).toBe(draggedRecord);
                        verifyDraggedRow((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData, draggedRecord);
                        verifyDraggedRow((droppedSpy.mock.calls[0][0] as IDropDroppedEventArgs).dragData, draggedRecord);
                    });

                    it('should update the dragged record through the cells of the drag data after sorting.', async () => {
                        startRowDrag(1);
                        const draggedID = rowToDrag.data.ID;
                        const otherID = rows[2].data.ID;
                        fixture.componentInstance.dropArea.dropped.subscribe((args: IDropDroppedEventArgs) => {
                            args.dragData.cells.find(cell => cell.column.field === 'ProductName').update('EDITED');
                        });

                        grid.sort({ fieldName: 'ID', dir: SortingDirection.Desc, ignoreCase: false });
                        fixture.detectChanges();
                        await wait();
                        fixture.detectChanges();
                        rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                        fixture.detectChanges();

                        expect(grid.data.find(rec => rec.ID === draggedID).ProductName).toBe('EDITED');
                        expect(grid.data.filter(rec => rec.ProductName === 'EDITED').length).toBe(1);
                        expect(grid.data.find(rec => rec.ID === otherID).ProductName).not.toBe('EDITED');
                    });

                    it('should resolve the drop data through the dragged record when a rowDragEnd handler sorts the grid.', () => {
                        startRowDrag(1);
                        const draggedRecord = rowToDrag.data;
                        const droppedSpy = vi.spyOn(fixture.componentInstance.dropArea.dropped, 'emit');
                        const rowDragEndSub = grid.rowDragEnd.subscribe(() => {
                            rowDragEndSub.unsubscribe();
                            grid.sort({ fieldName: 'ID', dir: SortingDirection.Desc, ignoreCase: false });
                            fixture.detectChanges();
                        });
                        fixture.componentInstance.dropArea.dropped.subscribe((args: IDropDroppedEventArgs) => {
                            args.dragData.cells.find(cell => cell.column.field === 'ProductName').update('EDITED');
                        });

                        rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                        fixture.detectChanges();

                        verifyDraggedRow((droppedSpy.mock.calls[0][0] as IDropDroppedEventArgs).dragData, draggedRecord);
                        expect(grid.data.find(rec => rec.ID === draggedRecord.ID).ProductName).toBe('EDITED');
                        expect(grid.data.filter(rec => rec.ProductName === 'EDITED').length).toBe(1);
                    });

                    it('should not match a group row whose value equals the key of the dragged record.', async () => {
                        // A group row keeps the grouped value in its value property, which is the primary key here.
                        fixture.componentInstance.data = fixture.componentInstance.data.map(rec => ({ ...rec, value: rec.ID }));
                        grid.primaryKey = 'value';
                        fixture.detectChanges();
                        grid.groupBy({ fieldName: 'value', dir: SortingDirection.Asc, ignoreCase: false });
                        fixture.detectChanges();
                        const draggedRecord = grid.dataView.find(rec => !grid.isGroupByRecord(rec));
                        rowDragDirective = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective))
                            .map(debugEl => debugEl.injector.get(IgxRowDragDirective))
                            .find(dir => dir.data.data === draggedRecord);
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
                        dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                        rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                        rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                        fixture.detectChanges();

                        grid.sort({ fieldName: 'value', dir: SortingDirection.Desc, ignoreCase: false });
                        fixture.detectChanges();
                        await wait();
                        fixture.detectChanges();
                        expect(rowDragDirective.data.data).toBe(draggedRecord);
                        expect(rowDragDirective.data.index).toBe(grid.dataView.indexOf(draggedRecord));

                        rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                        fixture.detectChanges();
                        expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
                    });

                    it('should resolve the drag data through the dragged record when records are added or removed above it.', async () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(2);
                        const draggedRecord = rowToDrag.data;
                        const records = fixture.componentInstance.data;

                        // A record is added on top.
                        fixture.componentInstance.data = [{ ...records[3], ID: 100 }, ...records];
                        fixture.detectChanges();
                        await wait();
                        fixture.detectChanges();
                        verifyDraggedRow(rowDragDirective.data, draggedRecord);

                        // Two records above it are removed.
                        fixture.componentInstance.data = fixture.componentInstance.data.slice(2);
                        fixture.detectChanges();
                        await wait();
                        fixture.detectChanges();
                        verifyDraggedRow(rowDragDirective.data, draggedRecord);

                        rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                        fixture.detectChanges();
                        verifyDraggedRow((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData, draggedRecord);
                    });

                    it('should remove the ghost when a cancelled drag animates it back and a rowDragEnd handler removes the row.', async () => {
                        startRowDrag(rows.length - 1);
                        const dragEndSub = rowDragDirective.dragEnd.subscribe(() => {
                            dragEndSub.unsubscribe();
                            rowDragDirective.transitionToOrigin({ duration: 0.3 });
                        });
                        const rowDragEndSub = grid.rowDragEnd.subscribe(() => {
                            rowDragEndSub.unsubscribe();
                            removeLastRecord();
                        });

                        rowDragDirective.cancelDrag();
                        fixture.detectChanges();

                        // The row is gone, so the ghost does not animate back to it.
                        expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                        expect(grid.rowDragging).toBe(false);
                        await wait(500);
                        fixture.detectChanges();
                        expect(rowDragDirective.animInProgress).toBe(false);
                        expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                    });

                    it('should cancel the drag when a rowDragStart handler removes the dragged record.', async () => {
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        rowToDrag = rows[1];
                        const draggedRecord = rowToDrag.data;
                        const rowDragStartSub = grid.rowDragStart.subscribe((args: IRowDragStartEventArgs) => {
                            rowDragStartSub.unsubscribe();
                            grid.deleteRow(args.dragData.key);
                        });
                        rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                        startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
                        dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                        rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                        rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                        fixture.detectChanges();
                        // The row is not destroyed, it shows the next record.
                        expect(grid.rowList.toArray()).toContain(rowToDrag);
                        expect(rowToDrag.data).not.toBe(draggedRecord);
                        await wait();
                        fixture.detectChanges();

                        verifyRowDragEnded();
                        expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
                    });

                    it('should keep the drag when the data is replaced with remote virtualization.', async () => {
                        grid.totalItemCount = 100;
                        fixture.detectChanges();
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(1);
                        const draggedRecord = rowToDrag.data;

                        // E.g. the grid scrolls during the drag and loads another chunk.
                        fixture.componentInstance.data = fixture.componentInstance.data.map(rec => ({ ...rec, ID: rec.ID + 100 }));
                        fixture.detectChanges();
                        expect(rowToDrag.data).not.toBe(draggedRecord);
                        await wait();
                        fixture.detectChanges();

                        expect(grid.rowDragging).toBe(true);
                        expect(grid.rowDragEnd.emit).not.toHaveBeenCalled();
                        expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(1);

                        rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                        fixture.detectChanges();
                        expect(grid.rowDragging).toBe(false);
                        expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
                    });

                    it('should keep the drag of a record that has a recordRef field when the data changes.', async () => {
                        fixture.componentInstance.data[1].recordRef = { ID: 99 };
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startRowDrag(1);
                        const draggedRecord = rowToDrag.data;

                        grid.sort({ fieldName: 'ID', dir: SortingDirection.Desc, ignoreCase: false });
                        fixture.detectChanges();
                        await wait();
                        fixture.detectChanges();

                        expect(grid.rowDragging).toBe(true);
                        expect(grid.rowDragEnd.emit).not.toHaveBeenCalled();
                        rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                        fixture.detectChanges();
                        expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
                    });

                    it('should cancel the drag when the dragged record has no primary key value and is removed.', async () => {
                        fixture.componentInstance.data[1].ID = undefined;
                        fixture.componentInstance.data = [...fixture.componentInstance.data];
                        fixture.detectChanges();
                        // Group rows have no primary key value either.
                        grid.groupBy({ fieldName: 'Released', dir: SortingDirection.Asc, ignoreCase: false });
                        fixture.detectChanges();
                        const draggedRecord = fixture.componentInstance.data[1];
                        rowDragDirective = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective))
                            .map(debugEl => debugEl.injector.get(IgxRowDragDirective))
                            .find(dir => dir.data.data === draggedRecord);
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
                        dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                        rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                        rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                        fixture.detectChanges();
                        expect(grid.rowDragging).toBe(true);

                        fixture.componentInstance.data = fixture.componentInstance.data.filter(rec => rec !== draggedRecord);
                        fixture.detectChanges();
                        await wait();
                        fixture.detectChanges();

                        verifyRowDragEnded();
                        expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
                    });

                    it('should cancel the drag of the unpinned copy of a pinned row when its record is deleted.', async () => {
                        const draggedRecord = rows[1].data;
                        grid.pinRow(draggedRecord.ID);
                        fixture.detectChanges();
                        // The pinned record also has a disabled copy in the unpinned area.
                        rowDragDirective = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective))
                            .map(debugEl => debugEl.injector.get(IgxRowDragDirective))
                            .find(dir => dir.data.data === draggedRecord && (dir as any)._data.disabled);
                        expect(rowDragDirective).toBeDefined();
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
                        dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                        rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                        rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                        fixture.detectChanges();
                        expect(grid.rowDragging).toBe(true);

                        grid.deleteRow(draggedRecord.ID);
                        fixture.detectChanges();
                        await wait();
                        fixture.detectChanges();

                        verifyRowDragEnded();
                        expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
                    });

                    /** Drags the pinned row or its unpinned copy, and changes the data while the record stays in place. */
                    const verifyPinnedRowDrag = async (position: RowPinningPosition) => {
                        const draggedRecord = rows[1].data;
                        grid.pinning = { rows: position };
                        grid.pinRow(draggedRecord.ID);
                        fixture.detectChanges();
                        await wait();
                        fixture.detectChanges();
                        for (const inPinnedArea of [true, false]) {
                            rowDragDirective = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective))
                                .map(debugEl => debugEl.injector.get(IgxRowDragDirective))
                                .find(dir => dir.data.data === draggedRecord && !(dir as any)._data.disabled === inPinnedArea);
                            const index = rowDragDirective.data.index;
                            startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
                            dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                            rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                            rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                            fixture.detectChanges();

                            grid.sort({ fieldName: 'ID', dir: SortingDirection.Asc, ignoreCase: false });
                            fixture.detectChanges();
                            await wait();
                            fixture.detectChanges();
                            // The drag data resolves the dragged row, not the other row of the pinned record.
                            expect(grid.rowDragging).toBe(true);
                            expect(rowDragDirective.data.index).toBe(index);
                            expect(rowDragDirective.data.disabled).toBe(!inPinnedArea);

                            rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
                            fixture.detectChanges();
                            grid.clearSort();
                            fixture.detectChanges();
                        }
                    };

                    it('should resolve the dragged pinned row or its unpinned copy after the data changes with rows pinned on top.', async () => {
                        // The pinned row comes first in the data view.
                        await verifyPinnedRowDrag(RowPinningPosition.Top);
                    });

                    it('should resolve the dragged pinned row or its unpinned copy after the data changes with rows pinned at the bottom.', async () => {
                        // The unpinned copy comes first in the data view.
                        await verifyPinnedRowDrag(RowPinningPosition.Bottom);
                    });

                    it('should cancel the drag when the record of the dragged row is removed and a group row takes its place.', async () => {
                        grid.groupBy({ fieldName: 'ProductName', dir: SortingDirection.Asc, ignoreCase: false });
                        fixture.detectChanges();
                        // The last record of a group with other records, followed by another group.
                        const view = grid.dataView;
                        const draggedRecord = view.find((rec, i) => i > 0 && !grid.isGroupByRecord(rec) &&
                            !grid.isGroupByRecord(view[i - 1]) && grid.isGroupByRecord(view[i + 1]));
                        expect(draggedRecord).toBeDefined();
                        rowDragDirective = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective))
                            .map(debugEl => debugEl.injector.get(IgxRowDragDirective))
                            .find(dir => dir.data.data === draggedRecord);
                        vi.spyOn(grid.rowDragEnd, 'emit');
                        startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
                        dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                        rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                        rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
                        fixture.detectChanges();
                        expect(grid.rowDragging).toBe(true);

                        fixture.componentInstance.data = fixture.componentInstance.data.filter(rec => rec !== draggedRecord);
                        fixture.detectChanges();
                        // The row view is cached, not destroyed, while the group row is shown in its place.
                        expect(rowDragDirective.element.nativeElement.isConnected).toBe(false);
                        await wait();
                        fixture.detectChanges();

                        verifyRowDragEnded();
                        expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
                    });
                });
            });
            describe('Custom ghost template tests', () => {
                let grid: IgxGridComponent;
                let rows: IgxRowDirective[];
                let dragRows: DebugElement[];

                beforeEach(async () => {
                    await TestBed.configureTestingModule({
                        imports: [
                            NoopAnimationsModule,
                            IgxGridRowCustomGhostDraggableComponent
                        ]
                    }).compileComponents();
                });
                beforeEach(() => {
                    fixture = TestBed.createComponent(IgxGridRowCustomGhostDraggableComponent);
                    grid = fixture.componentInstance.instance;
                    fixture.detectChanges();
                });
                it('should correctly create custom ghost element', () => {
                    dropAreaElement = fixture.debugElement.query(By.css(CSS_CLASS_DROPPABLE_AREA)).nativeElement;
                    rows = grid.rowList.toArray();
                    dragIndicatorElements = fixture.debugElement.queryAll(By.css(CSS_CLASS_DRAG_INDICATOR));
                    dragRows = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective));
                    rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                    dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    movePoint = UIInteractions.getPointFromElement(rows[4].nativeElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    const ghostElements: HTMLCollection = document.getElementsByClassName(CSS_CLASS_GHOST_ROW);
                    expect(ghostElements.length).toEqual(1);

                    expect((rowDragDirective as any).ghostContext.data.ProductName).toEqual('NetAdvantage');
                    expect((rowDragDirective as any).ghostContext.data.ID).toEqual(2);
                    expect((rowDragDirective as any).ghostContext.grid).toEqual(grid);

                    const ghostText = document.getElementsByClassName(CSS_CLASS_GHOST_ROW)[0].textContent;
                    expect(ghostText).toEqual(' Moving a row! ');
                    pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);
                    rowDragDirective.onPointerUp(pointerUpEvent);
                });

                it('should allow setting custom drag icon and ghost element via Input.', () => {
                    dropAreaElement = fixture.debugElement.query(By.css(CSS_CLASS_DROPPABLE_AREA)).nativeElement;
                    grid.dragIndicatorIconTemplate = fixture.componentInstance.rowDragTemplate;
                    grid.dragGhostCustomTemplate = fixture.componentInstance.rowDragGhostTemplate;
                    fixture.detectChanges();
                    rows = grid.rowList.toArray();
                    dragIndicatorElements = fixture.debugElement.queryAll(By.css(CSS_CLASS_DRAG_INDICATOR));
                    dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                    dragRows = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective));
                    rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);

                    expect(dragIndicatorElement.textContent.trim()).toBe('expand_less');

                    startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                    movePoint = UIInteractions.getPointFromElement(rows[4].nativeElement);
                    dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                    pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);

                    rowDragDirective.onPointerDown(pointerDownEvent);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                    rowDragDirective.onPointerMove(pointerMoveEvent);
                    const ghostElements: HTMLCollection = document.getElementsByClassName(CSS_CLASS_GHOST_ROW);
                    expect(ghostElements.length).toEqual(1);

                    const ghostText = document.getElementsByClassName(CSS_CLASS_GHOST_ROW)[0].textContent;
                    expect(ghostText.trim()).toEqual('CUSTOM');

                    pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);
                    rowDragDirective.onPointerUp(pointerUpEvent);

                });
            });
        });

        describe('Grid feature integration tests', () => {
            let dragGrid: IgxGridComponent;
            let dropGrid: IgxGridComponent;
            let dragGridRows: IgxRowDirective[];
            let dropGridRows: IgxRowDirective[];
            let dragRows: DebugElement[];

            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        IgxGridFeaturesRowDragComponent
                    ]
                }).compileComponents();
            });
            beforeEach(() => {
                fixture = TestBed.createComponent(IgxGridFeaturesRowDragComponent);
                dragGrid = fixture.componentInstance.dragGrid;
                dropGrid = fixture.componentInstance.dropGrid;
                fixture.detectChanges();
                dragGridRows = dragGrid.rowList.toArray();
                dropAreaElement = fixture.debugElement.query(By.directive(IgxDropDirective)).nativeElement;
                dragIndicatorElements = fixture.debugElement.queryAll(By.css(CSS_CLASS_DRAG_INDICATOR));
                dragRows = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective));
            });
            const verifyDragAndDropRowCellValues = (dragRowIndex: number, dropRowIndex: number) => {
                const dragRow = dragGrid.gridAPI.get_row_by_index(dragRowIndex);
                const dragRowCells = (dragRow.cells as QueryList<CellType>).toArray();

                const dropRow = dropGrid.gridAPI.get_row_by_index(dropRowIndex);
                const dropRowCells = (dropRow.cells as QueryList<CellType>).toArray();
                for (let cellIndex = 0; cellIndex < dropRowCells.length; cellIndex++) {
                    expect(dropRowCells[cellIndex].value).toEqual(dragRowCells[cellIndex].value);
                }
            };
            it('should drop row data in the proper grid columns', () => {
                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);

                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[2].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                verifyDragAndDropRowCellValues(1, 0);
            });
            it('should be able to drag grid row when column moving is enabled', () => {
                const dragGridColumns = dragGrid.columns;
                dragGrid.moveColumn(dragGridColumns[0], dragGridColumns[2]);
                fixture.detectChanges();

                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                const row = dragGridRows[1];
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                const dragRowCells = row.cells.toArray();

                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[2].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                vi.spyOn(dragGrid.rowDragStart, 'emit');
                vi.spyOn(dragGrid.rowDragEnd, 'emit');

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(row.grid.rowDragging).toBeTruthy();
                verifyRowDragStartEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                expect(row.dragging).toBeFalsy();
                expect(row.grid.rowDragging).toBeFalsy();
                verifyRowDragEndEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective, false);

                dropGridRows = dropGrid.rowList.toArray();
                const dropRowCells = dropGridRows[0].cells.toArray();
                expect(dropRowCells[0].value).toEqual(dragRowCells[2].value);
                expect(dropRowCells[1].value).toEqual(dragRowCells[0].value);
                expect(dropRowCells[2].value).toEqual(dragRowCells[1].value);
                expect(dropRowCells[3].value).toEqual(dragRowCells[3].value);
                expect(dropRowCells[4].value).toEqual(dragRowCells[4].value);
            });
            it('should be able to drag grid row when column pinning is enabled', () => {
                dragGrid.pinColumn('ProductName');
                fixture.detectChanges();

                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                const row = dragGridRows[1];
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                const dragRowCells = row.cells.toArray();

                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[2].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                vi.spyOn(dragGrid.rowDragStart, 'emit');
                vi.spyOn(dragGrid.rowDragEnd, 'emit');

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(row.grid.rowDragging).toBeTruthy();
                verifyRowDragStartEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                expect(row.dragging).toBeFalsy();
                expect(row.grid.rowDragging).toBeFalsy();
                verifyRowDragEndEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective, false);

                dropGridRows = dropGrid.rowList.toArray();
                const dropRowCells = dropGridRows[0].cells.toArray();
                expect(dropRowCells[0].value).toEqual(dragRowCells[1].value);
                expect(dropRowCells[1].value).toEqual(dragRowCells[2].value);
                expect(dropRowCells[2].value).toEqual(dragRowCells[0].value);
                expect(dropRowCells[3].value).toEqual(dragRowCells[3].value);
                expect(dropRowCells[4].value).toEqual(dragRowCells[4].value);
            });
            it('should be able to drag grid row when column hiding is enabled', () => {
                const hiddenDragCellValue = dragGrid.getCellByColumn(1, 'Downloads').value;
                const column = dragGrid.getColumnByName('Downloads');
                column.hidden = true;

                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                const row = dragGridRows[1];
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[2].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                vi.spyOn(dragGrid.rowDragStart, 'emit');
                vi.spyOn(dragGrid.rowDragEnd, 'emit');

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(dragGrid.rowDragging).toBeTruthy();
                verifyRowDragStartEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                expect(row.dragging).toBeFalsy();
                expect(dragGrid.rowDragging).toBeFalsy();
                expect(dropGrid.rowList.length).toEqual(1);
                verifyRowDragEndEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective, false);

                const hiddenDropCellValue = dropGrid.getCellByColumn(0, 'Downloads').value;
                expect(hiddenDropCellValue).toEqual(hiddenDragCellValue);
            });
            it('should be able to drag sorted grid row', () => {
                dragGrid.sort({ fieldName: 'ProductName', dir: SortingDirection.Desc, ignoreCase: true });

                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                const row = dragGridRows[1];
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[4].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                vi.spyOn(dragGrid.rowDragStart, 'emit');
                vi.spyOn(dragGrid.rowDragEnd, 'emit');

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(row.grid.rowDragging).toBeTruthy();
                verifyRowDragStartEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective);

                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                expect(row.dragging).toBeFalsy();
                expect(row.grid.rowDragging).toBeFalsy();
                verifyRowDragEndEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective, false);
                expect(dropGrid.rowList.length).toEqual(1);
                verifyDragAndDropRowCellValues(1, 0);
            });
            it('should be able to drag filtered grid row', () => {
                dragGrid.filter('ProductName', 'Advantage', IgxStringFilteringOperand.instance().condition('contains'), true);

                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                const row = dragGridRows[1];
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[4].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                vi.spyOn(dragGrid.rowDragStart, 'emit');
                vi.spyOn(dragGrid.rowDragEnd, 'emit');

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(row.grid.rowDragging).toBeTruthy();
                verifyRowDragStartEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective);

                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                expect(row.dragging).toBeFalsy();
                expect(row.grid.rowDragging).toBeFalsy();
                verifyRowDragEndEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective, false);
                expect(dropGrid.rowList.length).toEqual(1);
                verifyDragAndDropRowCellValues(1, 0);
            });
            it('should be able to drag selected grid row', () => {
                dragGrid.rowSelection = GridSelectionMode.multiple;
                fixture.detectChanges();
                dragGrid.selectRows([2], false);
                fixture.detectChanges();

                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                const row = dragGridRows[1];
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                expect(row.selected).toBeTruthy();

                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[4].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                vi.spyOn(dragGrid.rowDragStart, 'emit');
                vi.spyOn(dragGrid.rowDragEnd, 'emit');

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(row.grid.rowDragging).toBeTruthy();
                verifyRowDragStartEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective);

                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                expect(row.dragging).toBeFalsy();
                expect(row.grid.rowDragging).toBeFalsy();
                verifyRowDragEndEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective, false);
                expect(dropGrid.rowList.length).toEqual(1);
                expect(row.selected).toBeTruthy();
            });
            it('should not apply selection class to ghost element when dragging selected grid row', () => {
                dragGrid.rowSelection = GridSelectionMode.multiple;
                fixture.detectChanges();
                dragGrid.selectRows([2], false);
                fixture.detectChanges();

                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                const row = dragGridRows[1];
                expect(row.selected).toBeTruthy();

                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[4].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(row.grid.rowDragging).toBeTruthy();

                const ghostElements = document.getElementsByClassName(CSS_CLASS_GHOST_ROW);
                const ghostElement = ghostElements[0];
                expect(ghostElements.length).toEqual(1);
                expect(ghostElement.classList.contains(CSS_CLASS_SELECTED_ROW)).toBeFalsy();

                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
            });
            it('should be able to drag grid row with selected cells', () => {
                const range = { rowStart: 1, rowEnd: 1, columnStart: 0, columnEnd: 2 };
                dragGrid.selectRange(range);
                fixture.detectChanges();

                const verifyCellSelection = () => {
                    for (let index = 0; index < rowCells.length; index++) {
                        const cellSelected = index <= 2 ? true : false;
                        expect(rowCells[index].selected).toEqual(cellSelected);
                    }
                };

                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                const row = dragGridRows[1];
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                const rowCells = row.cells.toArray();
                verifyCellSelection();

                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[4].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                vi.spyOn(dragGrid.rowDragStart, 'emit');
                vi.spyOn(dragGrid.rowDragEnd, 'emit');

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(row.grid.rowDragging).toBeTruthy();
                verifyRowDragStartEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective);

                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                expect(row.dragging).toBeFalsy();
                expect(row.grid.rowDragging).toBeFalsy();
                verifyRowDragEndEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective, false);
                expect(dropGrid.rowList.length).toEqual(1);
                verifyCellSelection();
            });
            it('should be able to drag grouped grid row', () => {
                dragGrid.groupBy({ fieldName: 'ProductName', dir: SortingDirection.Desc, ignoreCase: true });
                fixture.detectChanges();

                dragIndicatorElement = dragIndicatorElements[3].nativeElement;
                const row = dragGridRows[2];
                rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
                const rowCells = row.cells.toArray();
                const groupHeader = dragGrid.groupsRecords.find(element => element.value === rowCells[2].value);
                let groupRow = groupHeader.records.find(element => element['ID'] === rowCells[1].value);
                expect(groupHeader.records.length).toEqual(2);
                expect(groupRow).toBeDefined();

                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[4].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                vi.spyOn(dragGrid.rowDragStart, 'emit');
                vi.spyOn(dragGrid.rowDragEnd, 'emit');

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(row.grid.rowDragging).toBeTruthy();
                verifyRowDragStartEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective);

                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                expect(row.dragging).toBeFalsy();
                expect(row.grid.rowDragging).toBeFalsy();
                verifyRowDragEndEvent(dragGrid, dragGrid.getRowByIndex(row.index), row.nativeElement, rowDragDirective, false);
                expect(dropGrid.rowList.length).toEqual(1);
                expect(groupHeader.records.length).toEqual(2);
                groupRow = groupHeader.records.find(element => element['ID'] === rowCells[1].value);
                expect(groupRow).toBeDefined();
            });
            it('should exit edit mode and discard changes on row dragging', () => {
                dragGrid.rowEditable = true;
                fixture.detectChanges();

                dragIndicatorElement = dragIndicatorElements[2].nativeElement;
                rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
                const row = dragGridRows[1];

                startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
                movePoint = UIInteractions.getPointFromElement(dragGridRows[2].nativeElement);
                dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
                pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
                pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

                const dragCell = dragGrid.gridAPI.get_cell_by_index(1, 'Downloads');
                const cacheValue = dragCell.value;
                const cellElement = dragCell.nativeElement;
                let cellInput = null;

                vi.spyOn(dragGrid.gridAPI.crudService, 'endEdit');

                cellElement.dispatchEvent(new Event('focus'));
                fixture.detectChanges();

                cellElement.dispatchEvent(new Event('dblclick'));
                fixture.detectChanges();

                const newCellValue = 2000;
                cellInput = cellElement.querySelector('[igxinput]');
                cellInput.value = newCellValue;
                cellInput.dispatchEvent(new Event('input'));
                fixture.detectChanges();
                expect(row.inEditMode).toBeTruthy();
                expect(dragCell.editMode).toEqual(true);

                rowDragDirective.onPointerDown(pointerDownEvent);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                expect(row.dragging).toBeTruthy();
                expect(row.grid.rowDragging).toBeTruthy();
                expect(dragGrid.gridAPI.crudService.endEdit).toHaveBeenCalled();
                expect(row.inEditMode).toBeFalsy();
                expect(dragCell.editMode).toEqual(false);

                pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
                rowDragDirective.onPointerMove(pointerMoveEvent);
                rowDragDirective.onPointerUp(pointerUpEvent);
                fixture.detectChanges();
                expect(row.dragging).toBeFalsy();
                expect(row.grid.rowDragging).toBeFalsy();

                const dropCell = dropGrid.getCellByColumn(0, 'Downloads');
                expect(dropCell.value).toEqual(cacheValue);
                expect(dragCell.value).toEqual(cacheValue);
            });
        });

        describe('Paging', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [NoopAnimationsModule, PagingComponent]
                }).compileComponents();
            });

            it('should cancel the drag when the page changes during the drag.', async () => {
                fixture = TestBed.createComponent(PagingComponent);
                fixture.componentInstance.paging = true;
                fixture.detectChanges();
                const grid = fixture.componentInstance.grid;
                grid.rowDraggable = true;
                grid.paginator.perPage = 3;
                fixture.detectChanges();
                await wait();
                fixture.detectChanges();
                vi.spyOn(grid.rowDragEnd, 'emit');

                rowDragDirective = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective))[1].injector.get(IgxRowDragDirective);
                const draggedRecord = rowDragDirective.data.data;
                startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
                movePoint = { x: startPoint.x + 50, y: startPoint.y + 50 } as Point;
                rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
                rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', movePoint));
                fixture.detectChanges();
                expect(grid.rowDragging).toBe(true);
                expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(1);

                grid.paginator.paginate(1);
                fixture.detectChanges();
                await wait();
                fixture.detectChanges();

                expect(grid.rowDragging).toBe(false);
                expect(grid.dragRowID).toBeNull();
                expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
                expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
                expect((grid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
            });
        });
    });

    describe('Hierarchical Grid #hGrid', () => {
        let fixture: ComponentFixture<any>;
        let dropAreaElement: Element;
        let dragIndicatorElement: Element;
        let rowDragDirective: IgxRowDragDirective;
        let startPoint: Point;
        let movePoint: Point;
        let dropPoint: Point;
        let pointerDownEvent: PointerEvent;
        let pointerMoveEvent: PointerEvent;
        let pointerUpEvent: PointerEvent;
        let dragGrid: IgxHierarchicalGridComponent;
        let dragRows: DebugElement[];
        let pointerMoveToDropEvent: PointerEvent;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxHierarchicalGridTestComponent,
                    IgxHierarchicalGridCustomGhostTestComponent
                ],
                providers: [
                    IgxGridNavigationService
                ]
            }).compileComponents();
        });
        it('should keep the drag of a child grid row when its parent row is collapsed.', async () => {
            fixture = TestBed.createComponent(IgxHierarchicalGridTestComponent);
            fixture.detectChanges();
            dragGrid = fixture.componentInstance.hDragGrid;
            dropAreaElement = fixture.debugElement.query(By.directive(IgxDropDirective)).nativeElement;
            const childGrid = dragGrid.gridAPI.getChildGrids(false)[0];
            const draggedRecord = childGrid.dataView[0];
            rowDragDirective = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective))
                .map(debugEl => debugEl.injector.get(IgxRowDragDirective))
                .find(dir => dir.data.data === draggedRecord);
            vi.spyOn(childGrid.rowDragEnd, 'emit');
            startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
            dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
            rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
            rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
            fixture.detectChanges();
            expect(childGrid.rowDragging).toBe(true);

            // The child grid is cached, not destroyed, and its record is still in its data.
            dragGrid.collapseRow(dragGrid.dataView[0].ID);
            fixture.detectChanges();
            await wait();
            fixture.detectChanges();
            expect(childGrid.rowDragging).toBe(true);
            expect(childGrid.rowDragEnd.emit).not.toHaveBeenCalled();

            rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
            fixture.detectChanges();
            expect(childGrid.rowDragging).toBe(false);
            expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
            expect((childGrid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
        });

        it('should be able to drag row on every hierarchical level', () => {
            fixture = TestBed.createComponent(IgxHierarchicalGridTestComponent);
            fixture.detectChanges();
            dragGrid = fixture.componentInstance.hDragGrid;
            dropAreaElement = fixture.debugElement.query(By.directive(IgxDropDirective)).nativeElement;
            dragRows = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective));

            // first level row
            let rowToDrag = dragGrid.gridAPI.get_row_by_index(0);
            dragIndicatorElement = rowToDrag.nativeElement.querySelector(CSS_CLASS_DRAG_INDICATOR);
            rowDragDirective = dragRows[0].injector.get(IgxRowDragDirective);

            startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
            movePoint = UIInteractions.getPointFromElement(dragGrid.gridAPI.get_row_by_index(3).nativeElement);
            dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
            pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
            pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
            pointerMoveToDropEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
            pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

            vi.spyOn(dragGrid.rowDragStart, 'emit');
            vi.spyOn(dragGrid.rowDragEnd, 'emit');

            rowDragDirective.onPointerDown(pointerDownEvent);
            rowDragDirective.onPointerMove(pointerMoveEvent);
            verifyRowDragStartEvent(dragGrid, rowToDrag.grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, 1);
            // pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
            rowDragDirective.onPointerMove(pointerMoveToDropEvent);
            rowDragDirective.onPointerUp(pointerUpEvent);
            fixture.detectChanges();
            verifyRowDragEndEvent(dragGrid, rowToDrag.grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, false, 1);

            // second level row
            const childGrid = dragGrid.gridAPI.getChildGrids(false)[0];
            rowToDrag = childGrid.gridAPI.get_row_by_index(0);
            dragIndicatorElement = rowToDrag.nativeElement.querySelector(CSS_CLASS_DRAG_INDICATOR);
            rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
            startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
            pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);

            vi.spyOn(childGrid.rowDragStart, 'emit');
            vi.spyOn(childGrid.rowDragEnd, 'emit');

            rowDragDirective.onPointerDown(pointerDownEvent);
            rowDragDirective.onPointerMove(pointerMoveEvent);
            verifyRowDragStartEvent(childGrid, rowToDrag.grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, 1);
            rowDragDirective.onPointerMove(pointerMoveToDropEvent);
            rowDragDirective.onPointerUp(pointerUpEvent);
            fixture.detectChanges();
            verifyRowDragEndEvent(childGrid, rowToDrag.grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, false, 1);

            // third level row
            const nestedChildGrid = childGrid.gridAPI.getChildGrids(false)[0];
            rowToDrag = nestedChildGrid.gridAPI.get_row_by_index(0);
            dragIndicatorElement = rowToDrag.nativeElement.querySelector(CSS_CLASS_DRAG_INDICATOR);
            rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
            startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
            pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);

            vi.spyOn(nestedChildGrid.rowDragStart, 'emit');
            vi.spyOn(nestedChildGrid.rowDragEnd, 'emit');

            rowDragDirective.onPointerDown(pointerDownEvent);
            rowDragDirective.onPointerMove(pointerMoveEvent);
            verifyRowDragStartEvent(nestedChildGrid, rowToDrag.grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, 1);
            rowDragDirective.onPointerMove(pointerMoveToDropEvent);
            rowDragDirective.onPointerUp(pointerUpEvent);
            fixture.detectChanges();
            verifyRowDragEndEvent(nestedChildGrid, rowToDrag.grid.getRowByIndex(rowToDrag.index), rowToDrag.nativeElement, rowDragDirective, false, 1);
        });

        it('should correctly create custom ghost element', () => {
            fixture = TestBed.createComponent(IgxHierarchicalGridCustomGhostTestComponent);
            dragGrid = fixture.componentInstance.hDragGrid;
            fixture.detectChanges();
            dragRows = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective));

            // first level row
            let rowToDrag = dragGrid.gridAPI.get_row_by_index(0);
            dragIndicatorElement = rowToDrag.nativeElement.querySelector(CSS_CLASS_DRAG_INDICATOR);
            rowDragDirective = dragRows[0].injector.get(IgxRowDragDirective);

            startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
            movePoint = UIInteractions.getPointFromElement(dragGrid.gridAPI.get_row_by_index(3).nativeElement);
            // This fixture has no drop area, so release the row just below the grid instead of
            // relying on a drop area element left over from a previous test's fixture.
            const gridRect = dragGrid.nativeElement.getBoundingClientRect();
            dropPoint = { x: gridRect.left + 10, y: gridRect.bottom + 20 };
            pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
            pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
            pointerMoveToDropEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
            pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

            rowDragDirective.onPointerDown(pointerDownEvent);
            rowDragDirective.onPointerMove(pointerMoveEvent);
            rowDragDirective.onPointerMove(pointerMoveToDropEvent);
            rowDragDirective.onPointerUp(pointerUpEvent);
            fixture.detectChanges();
            expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);

            expect((rowDragDirective as any).ghostContext.data.ProductName).toEqual('Product: A0');
            expect((rowDragDirective as any).ghostContext.grid).toEqual(dragGrid);

            // second level row
            const childGrid = dragGrid.gridAPI.getChildGrids(false)[0];
            rowToDrag = childGrid.gridAPI.get_row_by_index(0);
            dragIndicatorElement = rowToDrag.nativeElement.querySelector(CSS_CLASS_DRAG_INDICATOR);
            rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
            startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
            pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);

            rowDragDirective.onPointerDown(pointerDownEvent);
            rowDragDirective.onPointerMove(pointerMoveEvent);
            rowDragDirective.onPointerMove(pointerMoveToDropEvent);
            rowDragDirective.onPointerUp(pointerUpEvent);
            fixture.detectChanges();

            expect((rowDragDirective as any).ghostContext.data.ProductName).toEqual('Product: A0');
            expect((rowDragDirective as any).ghostContext.data.ChildLevels).toEqual(2);
            expect((rowDragDirective as any).ghostContext.grid).toEqual(childGrid);
        });
    });

    describe('Tree Grid #tGrid', () => {
        let fixture: ComponentFixture<any>;
        let dropAreaElement: Element;
        let dragIndicatorElements: DebugElement[];
        let dragIndicatorElement: Element;
        let rowDragDirective: IgxRowDragDirective;
        let startPoint: Point;
        let movePoint: Point;
        let dropPoint: Point;
        let pointerDownEvent: PointerEvent;
        let pointerMoveEvent: PointerEvent;
        let pointerUpEvent: PointerEvent;
        let dragGrid: IgxTreeGridComponent;
        let dragRows: DebugElement[];
        let pointerMoveToDropEvent: PointerEvent;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    IgxTreeGridTestComponent
                ]
            }).compileComponents();
        });
        beforeEach(() => {
            fixture = TestBed.createComponent(IgxTreeGridTestComponent);
            fixture.detectChanges();
            dragGrid = fixture.componentInstance.treeGrid;
            dropAreaElement = fixture.debugElement.query(By.directive(IgxDropDirective)).nativeElement;
            dragIndicatorElements = fixture.debugElement.queryAll(By.css(CSS_CLASS_DRAG_INDICATOR));
            dragRows = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective));
        });

        const startTreeRowDrag = (record: any) => {
            rowDragDirective = fixture.debugElement.queryAll(By.directive(IgxRowDragDirective))
                .map(debugEl => debugEl.injector.get(IgxRowDragDirective))
                .find(dir => dir.data.data === record);
            startPoint = UIInteractions.getPointFromElement(rowDragDirective.element.nativeElement);
            dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
            rowDragDirective.onPointerDown(UIInteractions.createPointerEvent('pointerdown', startPoint));
            rowDragDirective.onPointerMove(UIInteractions.createPointerEvent('pointermove', dropPoint));
            fixture.detectChanges();
            expect(dragGrid.rowDragging).toBe(true);
        };

        it('should keep the drag when the data changes and summary rows come before the dragged row.', async () => {
            dragGrid.height = null;
            dragGrid.getColumnByName('Salary').hasSummary = true;
            fixture.detectChanges();
            await wait();
            fixture.detectChanges();
            // The summary rows before the last record place it past the record count in the data view.
            const lastDataRecord = [...dragGrid.dataView].reverse().find(rec => dragGrid.isTreeRow(rec));
            expect(dragGrid.dataView.indexOf(lastDataRecord)).toBeGreaterThanOrEqual(dragGrid.filteredSortedData.length);
            const draggedRecord = lastDataRecord.data;
            // A child of another parent with more children, so filtering it out keeps the summary rows.
            const filteredOutRecord = dragGrid.dataView.find(rec => dragGrid.isTreeRow(rec) && rec !== lastDataRecord &&
                rec.parent && rec.parent !== lastDataRecord.parent && rec.parent.children.length > 1 && !rec.children?.length).data;
            vi.spyOn(dragGrid.rowDragEnd, 'emit');
            startTreeRowDrag(draggedRecord);

            dragGrid.filter('employeeID', filteredOutRecord.employeeID, IgxNumberFilteringOperand.instance().condition('doesNotEqual'));
            fixture.detectChanges();
            // The dragged record is still in the grid, past the record count in the data view.
            expect(dragGrid.dataView.findIndex(rec => rec.data === draggedRecord)).toBeGreaterThanOrEqual(dragGrid.filteredSortedData.length);
            await wait();
            fixture.detectChanges();

            expect(dragGrid.rowDragging).toBe(true);
            expect(dragGrid.rowDragEnd.emit).not.toHaveBeenCalled();
            expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(1);

            rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
            fixture.detectChanges();
            expect(dragGrid.rowDragging).toBe(false);
            expect((dragGrid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
        });

        it('should resolve the drag data through the dragged record after sorting.', async () => {
            const draggedRecord = dragGrid.dataView[1].data;
            vi.spyOn(dragGrid.rowDragEnd, 'emit');
            startTreeRowDrag(draggedRecord);

            dragGrid.sort({ fieldName: 'employeeID', dir: SortingDirection.Desc, ignoreCase: false });
            fixture.detectChanges();
            await wait();
            fixture.detectChanges();
            expect(dragGrid.rowDragging).toBe(true);

            rowDragDirective.onPointerUp(UIInteractions.createPointerEvent('pointerup', dropPoint));
            fixture.detectChanges();
            const dragRow: RowType = (dragGrid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData;
            expect(dragRow.data).toBe(draggedRecord);
            expect(dragRow.index).toBe(dragGrid.dataView.findIndex(rec => rec.data === draggedRecord));
            expect(dragRow.cells.find(cell => cell.column.field === 'employeeID').value).toBe(draggedRecord.employeeID);
            expect(dragRow.treeRow.data).toBe(draggedRecord);
        });

        it('should cancel the drag when the parent of the dragged row is collapsed.', async () => {
            const draggedRecord = dragGrid.dataView.find(rec => rec.level === 1).data;
            vi.spyOn(dragGrid.rowDragEnd, 'emit');
            startTreeRowDrag(draggedRecord);

            dragGrid.collapseRow(draggedRecord.PID);
            fixture.detectChanges();
            await wait();
            fixture.detectChanges();

            expect(dragGrid.rowDragging).toBe(false);
            expect(dragGrid.dragRowID).toBeNull();
            expect(document.getElementsByClassName(CSS_CLASS_GHOST_ROW).length).toEqual(0);
            expect(dragGrid.rowDragEnd.emit).toHaveBeenCalledTimes(1);
            expect((dragGrid.rowDragEnd.emit as Mock).mock.calls[0][0].dragData.data).toBe(draggedRecord);
        });

        it('should be able to drag row on every hierarchical level', () => {
            // first level row
            dragIndicatorElement = dragIndicatorElements[1].nativeElement;
            let rowToDrag = dragGrid.gridAPI.get_row_by_index(0);
            rowDragDirective = dragRows[0].injector.get(IgxRowDragDirective);

            startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
            movePoint = UIInteractions.getPointFromElement(dragGrid.gridAPI.get_row_by_index(3).nativeElement);
            dropPoint = UIInteractions.getPointFromElement(dropAreaElement);
            pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);
            pointerMoveEvent = UIInteractions.createPointerEvent('pointermove', movePoint);
            pointerMoveToDropEvent = UIInteractions.createPointerEvent('pointermove', dropPoint);
            pointerUpEvent = UIInteractions.createPointerEvent('pointerup', dropPoint);

            vi.spyOn(dragGrid.rowDragStart, 'emit');
            vi.spyOn(dragGrid.rowDragEnd, 'emit');

            rowDragDirective.onPointerDown(pointerDownEvent);
            rowDragDirective.onPointerMove(pointerMoveEvent);
            verifyRowDragStartEvent(dragGrid, dragGrid.getRowByKey(rowToDrag.key), rowToDrag.nativeElement, rowDragDirective, 1);
            rowDragDirective.onPointerMove(pointerMoveToDropEvent);
            rowDragDirective.onPointerUp(pointerUpEvent);
            fixture.detectChanges();
            verifyRowDragEndEvent(dragGrid, dragGrid.getRowByKey(rowToDrag.key), rowToDrag.nativeElement, rowDragDirective, false, 1);

            // second level row
            dragIndicatorElement = dragIndicatorElements[2].nativeElement;
            rowToDrag = dragGrid.gridAPI.get_row_by_index(1);
            rowDragDirective = dragRows[1].injector.get(IgxRowDragDirective);
            startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
            pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);

            rowDragDirective.onPointerDown(pointerDownEvent);
            rowDragDirective.onPointerMove(pointerMoveEvent);
            verifyRowDragStartEvent(dragGrid, dragGrid.getRowByKey(rowToDrag.key), rowToDrag.nativeElement, rowDragDirective, 2);
            rowDragDirective.onPointerMove(pointerMoveToDropEvent);
            rowDragDirective.onPointerUp(pointerUpEvent);
            fixture.detectChanges();
            verifyRowDragEndEvent(dragGrid, dragGrid.getRowByKey(rowToDrag.key), rowToDrag.nativeElement, rowDragDirective, false, 2);

            // third level row
            dragIndicatorElement = dragIndicatorElements[3].nativeElement;
            rowToDrag = dragGrid.gridAPI.get_row_by_index(2);
            rowDragDirective = dragRows[2].injector.get(IgxRowDragDirective);
            startPoint = UIInteractions.getPointFromElement(dragIndicatorElement);
            pointerDownEvent = UIInteractions.createPointerEvent('pointerdown', startPoint);

            rowDragDirective.onPointerDown(pointerDownEvent);
            rowDragDirective.onPointerMove(pointerMoveEvent);
            verifyRowDragStartEvent(dragGrid, dragGrid.getRowByKey(rowToDrag.key), rowToDrag.nativeElement, rowDragDirective, 3);
            rowDragDirective.onPointerMove(pointerMoveToDropEvent);
            rowDragDirective.onPointerUp(pointerUpEvent);
            fixture.detectChanges();
            verifyRowDragEndEvent(dragGrid, dragGrid.getRowByKey(rowToDrag.key), rowToDrag.nativeElement, rowDragDirective, false, 3);
        });
    });
});

@Component({
    template: `
        <igx-grid #grid
            [width]='width'
            [height]='height'
            primaryKey="ID"
            [data]="data"
            [autoGenerate]="true" (columnInit)="columnsCreated($event)" (groupingDone)="groupingDoneHandler($event)"
            [rowEditable]="true" [rowDraggable]="enableRowDraggable"
            >
        </igx-grid>
        <div #dropArea class="droppable-area" igxDrop (dropped)="onRowDrop($event)"
        [ngStyle]="{width:'100px', height:'100px', backgroundColor:'red'}">
        </div>
        <div #nonDroppableArea class="non-droppable-area"
        [ngStyle]="{width:'100px', height:'100px', backgroundColor:'yellow'}">
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxDropDirective, NgStyle]
})
export class IgxGridRowDraggableComponent extends DataParent {
    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public instance: IgxGridComponent;

    @ViewChild('dropArea', { read: IgxDropDirective, static: true })
    public dropArea: IgxDropDirective;

    public width = '800px';
    public height = null;

    public enableSorting = false;
    public enableFiltering = false;
    public enableResizing = false;
    public enableEditing = true;
    public enableGrouping = true;
    public enableRowEditing = true;
    public enableRowDraggable = true;
    public currentSortExpressions;

    public columnsCreated(column: IgxColumnComponent) {
        column.sortable = this.enableSorting;
        column.filterable = this.enableFiltering;
        column.resizable = this.enableResizing;
        column.editable = this.enableEditing;
        column.groupable = this.enableGrouping;
    }
    public groupingDoneHandler(sortExpr) {
        this.currentSortExpressions = sortExpr;
    }
    public onRowDrop(args) {
        args.cancel = true;
    }
}

@Component({
    template: `
        <igx-grid #grid
            [width]='width'
            [height]='height'
            primaryKey="ID"
            [data]="data"
            [autoGenerate]="true" (columnInit)="columnsCreated($event)" (groupingDone)="groupingDoneHandler($event)"
            [rowEditable]="true" [rowDraggable]="enableRowDraggable"
            >
            <ng-template let-data igxRowDragGhost>
                <div class="dragGhost">
                    <igx-icon></igx-icon>
                        Moving a row!
                </div>
            </ng-template>
        </igx-grid>
        <div #dropArea class="droppable-area" igxDrop (dropped)="onRowDrop($event)"
        [ngStyle]="{width:'100px', height:'100px', backgroundColor:'red'}">
        </div>
        <div #nonDroppableArea class="non-droppable-area"
        [ngStyle]="{width:'100px', height:'100px', backgroundColor:'yellow'}">
        </div>

        <ng-template #rowDragGhostTemplate let-data igxRowDragGhost>
                <div class="dragGhost">
                        CUSTOM
                </div>
        </ng-template>
        <ng-template #rowDragTemplate let-data igxDragIndicatorIcon>
            <igx-icon>expand_less</igx-icon>
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxIconComponent, IgxDropDirective, IgxRowDragGhostDirective, IgxDragIndicatorIconDirective, NgStyle]
})
export class IgxGridRowCustomGhostDraggableComponent extends DataParent {
    @ViewChild(IgxGridComponent, { read: IgxGridComponent, static: true })
    public instance: IgxGridComponent;

    @ViewChild('rowDragGhostTemplate', { read: TemplateRef, static: true })
    public rowDragGhostTemplate: TemplateRef<any>;

    @ViewChild('rowDragTemplate', { read: TemplateRef, static: true })
    public rowDragTemplate: TemplateRef<any>;

    @ViewChild('dropArea', { read: IgxDropDirective, static: true })
    public dropArea: IgxDropDirective;

    public width = '800px';
    public height = null;

    public enableSorting = false;
    public enableFiltering = false;
    public enableResizing = false;
    public enableEditing = true;
    public enableGrouping = true;
    public enableRowEditing = true;
    public enableRowDraggable = true;
    public currentSortExpressions;

    public columnsCreated(column: IgxColumnComponent) {
        column.sortable = this.enableSorting;
        column.filterable = this.enableFiltering;
        column.resizable = this.enableResizing;
        column.editable = this.enableEditing;
        column.groupable = this.enableGrouping;
    }
    public groupingDoneHandler(sortExpr) {
        this.currentSortExpressions = sortExpr;
    }
    public onRowDrop(args) {
        args.cancel = true;
    }
}

@Component({
    template: `
        <igx-grid #dragGrid
            [width]="'800px'"
            [height]="'300px'"
            [data]="data"
            primaryKey="ID"
            [autoGenerate]="true" (groupingDone)="groupingDoneHandler($event)"
            [rowEditable]="true" [rowDraggable]="true"
            >
        </igx-grid>
        <div class="droppable-area" igxDrop (dropped)="onRowDrop($event)">
        <igx-grid #dropGrid [data]="newData" [primaryKey]="'ID'"
            [width]="'800px'" [height]="'300px'">
            <igx-column [field]="'Downloads'"></igx-column>
            <igx-column [field]="'ID'"></igx-column>
            <igx-column [field]="'ProductName'"></igx-column>
            <igx-column [field]="'ReleaseDate'"></igx-column>
            <igx-column [field]="'Released'"></igx-column>
        </igx-grid></div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxColumnComponent, IgxDropDirective]
})
export class IgxGridFeaturesRowDragComponent extends DataParent {
    @ViewChild('dragGrid', { read: IgxGridComponent, static: true })
    public dragGrid: IgxGridComponent;
    @ViewChild('dropGrid', { read: IgxGridComponent, static: true })
    public dropGrid: IgxGridComponent;
    public newData = [];
    public currentSortExpressions;

    public groupingDoneHandler(sortExpr) {
        this.currentSortExpressions = sortExpr;
    }
    public onRowDrop(args) {
        args.cancel = true;
        this.dropGrid.addRow(args.dragData.data);
    }
}

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalDragGrid [data]="data"
     [autoGenerate]="true" [height]="'500px'" [width]="'1500px'"
      primaryKey="ID" [expandChildren]='true' [rowDraggable]="true">
        <igx-row-island [key]="'childData'" [expandChildren]='true' [autoGenerate]="true" [rowDraggable]="true" #rowIsland>
            <igx-row-island [key]="'childData2'" [autoGenerate]="true" [rowDraggable]="true" #rowIsland2 >
            </igx-row-island>
        </igx-row-island>
    </igx-hierarchical-grid>
    <div class="droppable-area" igxDrop (dropped)="onRowDrop($event)">
        <igx-hierarchical-grid #hierarchicalDropGrid [data]="newData" [primaryKey]="'ID'"
            [width]="'1500px'" [height]="'500px'">
            <igx-column [field]="'ID'"></igx-column>
            <igx-column [field]="'ChildLevels'"></igx-column>
            <igx-column [field]="'ProductName'"></igx-column>
            <igx-column [field]="'Col1'"></igx-column>
            <igx-column [field]="'Col2'"></igx-column>
            <igx-column [field]="'Col3'"></igx-column>
        </igx-hierarchical-grid>
    </div>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxColumnComponent, IgxRowIslandComponent, IgxDropDirective]
})
export class IgxHierarchicalGridTestComponent {
    @ViewChild('hierarchicalDragGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hDragGrid: IgxHierarchicalGridComponent;
    @ViewChild('hierarchicalDropGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hDropGrid: IgxHierarchicalGridComponent;
    @ViewChild('rowIsland', { read: IgxRowIslandComponent, static: true })
    public rowIsland: IgxRowIslandComponent;
    @ViewChild('rowIsland2', { read: IgxRowIslandComponent, static: true })
    public rowIsland2: IgxRowIslandComponent;

    public data;
    public newData = [];

    constructor() {
        this.data = SampleTestData.generateHGridData(2, 3);
    }
    public onRowDrop(args) {
        args.cancel = true;
        this.hDropGrid.addRow(args.dragData.data);
    }
}

@Component({
    template: `
    <igx-hierarchical-grid #hierarchicalDragGrid [data]="data"
     [autoGenerate]="true" [height]="'500px'" [width]="'1500px'"
      primaryKey="ID" [expandChildren]='true' [rowDraggable]="true">
        <igx-row-island [key]="'childData'" [expandChildren]='true' [autoGenerate]="true" [rowDraggable]="true" #rowIsland>
            <igx-row-island [key]="'childData2'" [autoGenerate]="true" [rowDraggable]="true" #rowIsland2 >
            </igx-row-island>
            <ng-template let-data igxRowDragGhost>
            <div>
                Moving {{data.ProductName}}!
            </div>
        </ng-template>
        </igx-row-island>
        <ng-template let-data igxRowDragGhost>
            <div>
                Moving {{data.ProductName}}!
            </div>
        </ng-template>
    </igx-hierarchical-grid>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxHierarchicalGridComponent, IgxRowIslandComponent, IgxRowDragGhostDirective]
})
export class IgxHierarchicalGridCustomGhostTestComponent {
    @ViewChild('hierarchicalDragGrid', { read: IgxHierarchicalGridComponent, static: true })
    public hDragGrid: IgxHierarchicalGridComponent;
    @ViewChild('rowIsland', { read: IgxRowIslandComponent, static: true })
    public rowIsland: IgxRowIslandComponent;
    @ViewChild('rowIsland2', { read: IgxRowIslandComponent, static: true })
    public rowIsland2: IgxRowIslandComponent;

    public data;
    public newData = [];

    constructor() {
        this.data = SampleTestData.generateHGridData(2, 3);
    }
}

@Component({
    template: `
    <igx-tree-grid #treeGrid [data]="data" primaryKey="employeeID" foreignKey="PID" width="900px" height="500px" [rowDraggable]="true">
        <igx-column [field]="'employeeID'" dataType="number"></igx-column>
        <igx-column [field]="'firstName'"></igx-column>
        <igx-column [field]="'lastName'"></igx-column>
        <igx-column [field]="'Salary'" dataType="number" ></igx-column>
    </igx-tree-grid>
    <div class="droppable-area" igxDrop (dropped)="onRowDrop($event)">
    <igx-grid #dropGrid [data]="newData" [primaryKey]="'employeeID'"
        [width]="'900px'" [height]="'300px'">
        <igx-column [field]="'employeeID'" dataType="number"></igx-column>
        <igx-column [field]="'firstName'"></igx-column>
        <igx-column [field]="'lastName'"></igx-column>
        <igx-column [field]="'Salary'" dataType="number" ></igx-column>
    </igx-grid></div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxTreeGridComponent, IgxGridComponent, IgxColumnComponent, IgxDropDirective]
})
export class IgxTreeGridTestComponent {
    @ViewChild(IgxTreeGridComponent, { static: true })
    public treeGrid: IgxTreeGridComponent;
    @ViewChild(IgxGridComponent, { static: true })
    public dropGrid: IgxGridComponent;
    public data = SampleTestData.employeeScrollingData();
    public newData = [];

    public onRowDrop(args) {
        args.cancel = true;
        this.dropGrid.addRow(args.dragData.data);
    }
}

/**
 * Move pointer to the provided point and calls pointerdown event over provided element
 *
 * @param element Element to fire event on
 * @param startPoint Point on which to move the pointer to
 * @param fixture Test's ComponentFixture
 * @returns Promise with reference to the generated event
 */
const pointerDown = async (element: Element, startPoint: Point, fixture: ComponentFixture<any>): Promise<PointerEvent> => {
    const pointerEvent = UIInteractions.simulatePointerEvent('pointerdown', element, startPoint.x, startPoint.y);
    await wait(DEBOUNCE_TIME);
    fixture.detectChanges();
    return pointerEvent;
};

/**
 * Move pointer to the provided point and calls pointermove event over provided element
 *
 * @param element Element to fire event on
 * @param startPoint Point on which to move the pointer to
 * @param fixture Test's ComponentFixture
 * @returns Promise with reference to the generated event
 */
const pointerMove = async (element: Element, startPoint: Point, fixture: ComponentFixture<any>): Promise<PointerEvent> => {
    const pointerEvent = UIInteractions.simulatePointerEvent('pointermove', element, startPoint.x, startPoint.y);
    await wait(DEBOUNCE_TIME);
    fixture.detectChanges();
    return pointerEvent;
};

/**
 * Move pointer to the provided point and calls pointerup event over provided element
 *
 * @param element Element to fire event on
 * @param startPoint Point on which to move the pointer to
 * @param fixture Test's ComponentFixture
 * @returns Promise with reference to the generated event
 */
const pointerUp = async (element: Element, startPoint: Point, fixture: ComponentFixture<any>): Promise<PointerEvent> => {
    const pointerEvent = UIInteractions.simulatePointerEvent('pointerup', element, startPoint.x, startPoint.y);
    await wait(DEBOUNCE_TIME);
    fixture.detectChanges();
    return pointerEvent;
};

/**
 * Verifies weather the rowDragStart event has been emitted with the correct arguments
 *
 * @param grid IgxGrid from which a row is being dragged
 * @param dragRow Grid row which is being dragged
 * @param dragDirective IgxRowDragDirective of the dragged row
 * @param timesCalled The number of times the rowDragStart event has been emitted. Defaults to 1.
 * @param cancel Indicates weather the rowDragStart event is cancelled. Default value is false.
 */
const verifyRowDragStartEvent = (grid: GridType, dragRow: RowType, dragElement: HTMLElement, dragDirective: IgxRowDragDirective, timesCalled = 1, cancel = false) => {
    expect(grid.rowDragStart.emit).toHaveBeenCalledTimes(timesCalled);
    expect(grid.rowDragStart.emit).toHaveBeenCalledWith({
        dragData: dragRow,
        dragElement,
        dragDirective,
        cancel,
        owner: grid
    });
};

/**
 * Verifies weather the rowDragEnd event has been emitted with the correct arguments
 *
 * @param grid IgxGrid from which a row is being dragged
 * @param dragRow Grid row which is being dragged
 * @param dragDirective IgxRowDragDirective of the dragged row
 * @param timesCalled The number of times the rowDragEnd event has been emitted. Defaults to 1.
 */
const verifyRowDragEndEvent = (grid: GridType, dragRow: RowType, dragElement: HTMLElement, dragDirective: IgxRowDragDirective, animations: boolean, timesCalled = 1) => {
    expect(grid.rowDragEnd.emit).toHaveBeenCalledTimes(timesCalled);
    expect(grid.rowDragEnd.emit).toHaveBeenCalledWith({
        dragDirective,
        dragData: dragRow,
        dragElement,
        animation: animations,
        owner: grid
    });
};
