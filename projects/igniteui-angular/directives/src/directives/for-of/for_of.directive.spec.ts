import { AsyncPipe, NgClass, NgForOfContext } from '@angular/common';
import { AfterViewInit, ChangeDetectorRef, Component, Directive, Injectable, IterableDiffers, NgZone, OnInit, QueryList, TemplateRef, ViewChild, ViewChildren, ViewContainerRef, DebugElement, Pipe, PipeTransform, inject, ChangeDetectionStrategy } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BehaviorSubject, Observable } from 'rxjs';
import { IForOfState, IgxForOfDirective } from './for_of.directive';
import { UIInteractions, frames, nextFrame, wait } from '../../../../test-utils/ui-interactions.spec';
import { advance, useFakeClock } from '../../../../test-utils/helper-utils.spec';

import { IgxForOfScrollSyncService } from './for_of.sync.service';
import { PlatformUtil } from 'igniteui-angular/core';
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';

/** Content resize throttle of igxFor (`throttleTime(40)` in for_of.directive.ts). */
const CONTENT_RESIZE_THROTTLE = 40;

/** Device pixel ratio no real zoom level produces, so no probe result is cached for it. */
const UNPROBED_DPR = 1.2345;

/**
 * Waits for igxFor to remeasure its items after a content resize: two frames let the ResizeObserver
 * report (it runs after layout), then the fake clock passes the resize throttle.
 */
const remeasure = async (fix: ComponentFixture<unknown>) => {
    await frames(2);
    await advance(fix, CONTENT_RESIZE_THROTTLE);
};

describe('IgxForOf directive -', () => {
    const INACTIVE_VIRT_CONTAINER = 'igx-display-container--inactive';
    const DISPLAY_CONTAINER = 'igx-display-container';
    const VERTICAL_SCROLLER = 'igx-virtual-helper';
    let displayContainer: HTMLElement;
    let verticalScroller: HTMLElement;
    let horizontalScroller: HTMLElement;

    let dg: DataGenerator;

    beforeAll(() => {
        dg = new DataGenerator();
    });

    describe('empty virtual component', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [EmptyVirtualComponent]
            }).compileComponents();
        });

        it('should initialize empty directive', () => {
            const fix = TestBed.createComponent(EmptyVirtualComponent);
            fix.detectChanges();
            displayContainer = fix.nativeElement.querySelector(DISPLAY_CONTAINER);
            expect(displayContainer).not.toBeNull();
        });
    });

    describe('horizontal virtual component', () => {
        let fix: ComponentFixture<HorizontalVirtualComponent>;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [HorizontalVirtualComponent]
            }).compileComponents();
        });

        beforeEach(() => {
            fix = TestBed.createComponent(HorizontalVirtualComponent);
            dg.generateData(300, 5, fix.componentInstance);
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();
            displayContainer = fix.nativeElement.querySelector(DISPLAY_CONTAINER);
            verticalScroller = fix.nativeElement.querySelector(VERTICAL_SCROLLER);
            horizontalScroller = fix.nativeElement.querySelector('igx-horizontal-virtual-helper');
        });

        it('should initialize directive with horizontal virtualization', () => {
            expect(displayContainer).not.toBeNull();
            expect(verticalScroller).toBeNull();
            expect(horizontalScroller).not.toBeNull();

            fix.componentInstance.scrollLeft(150);
            fix.detectChanges();

            const firstRecChildren = displayContainer.children;
            for (let i = 0; i < firstRecChildren.length; i++) {
                expect(firstRecChildren[i].textContent)
                    .toBe(fix.componentInstance.data[0][i + 1].toString());
            }

            const secondRecChildren = fix.nativeElement.querySelectorAll(DISPLAY_CONTAINER)[1].children;
            for (let i = 0; i < secondRecChildren.length; i++) {
                expect(secondRecChildren[i].textContent)
                    .toBe(fix.componentInstance.data[1][i + 1].toString());
            }
        });

        it('should always fill available space for last chunk size calculation - horizontal virtualization', () => {
            fix.componentInstance.width = '1900px';
            fix.componentInstance.cols = [
                { field: '1', width: 100 },
                { field: '2', width: 1800 },
                { field: '3', width: 200 },
                { field: '4', width: 200 },
                { field: '5', width: 300 },
                { field: '6', width: 100 },
                { field: '7', width: 100 },
                { field: '8', width: 100 },
                { field: '9', width: 150 },
                { field: '10', width: 150 }
            ];
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();
            const firstRecChildren = displayContainer.children;

            let chunkSize = firstRecChildren.length;
            expect(chunkSize).toEqual(9);

            fix.componentInstance.width = '1900px';
            fix.componentInstance.cols = [
                { field: '1', width: 1800 },
                { field: '2', width: 100 },
                { field: '3', width: 200 },
                { field: '4', width: 200 },
                { field: '5', width: 300 },
                { field: '6', width: 100 },
                { field: '7', width: 100 },
                { field: '8', width: 100 },
                { field: '9', width: 150 },
                { field: '10', width: 150 }
            ];
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();

            chunkSize = firstRecChildren.length;
            expect(chunkSize).toEqual(10);
        });

        it('should update horizontal scroll offsets if igxForOf changes. ', () => {
            fix.componentInstance.width = '500px';
            fix.componentInstance.cols = [
                { field: '1', width: 100 },
                { field: '2', width: 200 },
                { field: '3', width: 200 },
                { field: '4', width: 200 },
                { field: '5', width: 300 }
            ];
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();

            fix.componentInstance.scrollLeft(50);
            fix.detectChanges();

            expect(parseInt(displayContainer.style.left, 10)).toEqual(-50);

            fix.componentInstance.cols = [{ field: '1', width: 100 }];
            fix.detectChanges();

            expect(parseInt(displayContainer.style.left, 10)).toEqual(0);
        });

        for (const dir of ['ltr', 'rtl']) {
            it(`should keep the horizontal scroll offset if igxForOf changes while scrolled (${dir})`, () => {
                const sign = dir === 'rtl' ? -1 : 1;
                fix.debugElement.nativeElement.dir = dir;
                fix.componentInstance.width = '500px';
                fix.componentInstance.cols = [
                    { field: '1', width: 100 },
                    { field: '2', width: 200 },
                    { field: '3', width: 200 },
                    { field: '4', width: 200 },
                    { field: '5', width: 300 }
                ];
                fix.detectChanges();

                fix.componentInstance.scrollLeft(sign * 250);
                fix.detectChanges();
                const firstDir = fix.componentInstance.childVirtDirs.first;
                expect(firstDir.state.startIndex).toBe(1);
                expect(parseFloat(displayContainer.style.left)).toBe(-sign * 150);

                // widening the last column keeps the scroll position and the start index
                fix.componentInstance.cols = [
                    ...fix.componentInstance.cols.slice(0, 4),
                    { field: '5', width: 400 }
                ];
                fix.detectChanges();

                expect(Math.abs(horizontalScroller.scrollLeft)).toBe(250);
                expect(firstDir.state.startIndex).toBe(1);
                expect(parseFloat(displayContainer.style.left)).toBe(-sign * 150);
            });
        }

        it('should allow scroll in rtl direction.', () => {
            fix.debugElement.nativeElement.dir = 'rtl';
            fix.detectChanges();

            fix.componentInstance.width = '500px';
            fix.componentInstance.cols = [
                { field: '1', width: 100 },
                { field: '2', width: 200 },
                { field: '3', width: 200 },
                { field: '4', width: 200 },
                { field: '5', width: 300 }
            ];
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();

            fix.componentInstance.scrollLeft(-50);
            fix.detectChanges();
            expect(parseInt(displayContainer.style.left, 10)).toEqual(50);

            fix.componentInstance.scrollLeft(-250);
            fix.detectChanges();
            const state = fix.componentInstance.childVirtDirs.toArray()[0].state;
            expect(state.startIndex).toBe(1);
        });

        for (const dir of ['ltr', 'rtl']) {
            it(`should keep the scrolled content in place when growing the container prepends items (${dir})`, () => {
                const sign = dir === 'rtl' ? -1 : 1;
                fix.debugElement.nativeElement.dir = dir;
                fix.componentInstance.width = '200px';
                fix.componentInstance.cols = [
                    { field: '1', width: 100 },
                    { field: '2', width: 100 },
                    { field: '3', width: 100 },
                    { field: '4', width: 100 },
                    { field: '5', width: 100 }
                ];
                fix.detectChanges();

                fix.componentInstance.scrollLeft(sign * 250);
                fix.detectChanges();
                const firstDir = fix.componentInstance.childVirtDirs.first;
                expect(firstDir.state.startIndex).toBe(2);
                expect(firstDir.state.chunkSize).toBe(3);
                expect(parseFloat(displayContainer.style.left)).toBe(-sign * 50);

                // growing by 1px adds one item but leaves the scroll position unclamped,
                // so no scroll event follows to restore the offset
                fix.componentInstance.width = '201px';
                fix.detectChanges();

                expect(Math.abs(horizontalScroller.scrollLeft)).toBe(250);
                expect(firstDir.state.startIndex).toBe(1);
                expect(firstDir.state.chunkSize).toBe(4);
                expect(parseFloat(displayContainer.style.left)).toBe(-sign * 150);
                expect(displayContainer.children[0].textContent).toBe(fix.componentInstance.data[0]['2'].toString());
            });
        }

        it('should display the correct chunk items on resizing the container', async () => {
            // initially the container's width is narrow enough to be scrollable
            fix.componentInstance.width = '200px';
            fix.componentInstance.cols = [
                { field: '1', width: 100 },
                { field: '2', width: 100 },
                { field: '3', width: 100 },
                { field: '4', width: 100 },
                { field: '5', width: 100 }
            ];
            fix.detectChanges();

            expect(displayContainer).not.toBeNull();

            // scroll the container so that at least the first col is out of view
            fix.componentInstance.scrollLeft(displayContainer.clientWidth);
            fix.detectChanges();

            fix.componentInstance.childVirtDirs.toArray().forEach(element => {
                expect(element.state.startIndex).not.toBe(0);
            });

            // the container's width is assigned as wide as to display all cols
            fix.componentInstance.width = '600px';
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();
            const secondRecChildren = fix.nativeElement.querySelectorAll(DISPLAY_CONTAINER)[1].children;
            for (let i = 0; i < secondRecChildren.length; i++) {
                expect(secondRecChildren[i].textContent)
                    .toBe(fix.componentInstance.data[1][i + 1].toString());
            }
        });
    });

    describe('vertical virtual component', () => {
        let fix: ComponentFixture<VerticalVirtualComponent>;
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    VerticalVirtualNoDataComponent, VerticalVirtualComponent
                ]
            }).compileComponents();
        });

        beforeEach(() => {
            fix = TestBed.createComponent(VerticalVirtualComponent);
            fix.componentInstance.data = dg.generateVerticalData(fix.componentInstance.cols);
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();
            displayContainer = fix.nativeElement.querySelector(DISPLAY_CONTAINER);
            verticalScroller = fix.nativeElement.querySelector(VERTICAL_SCROLLER);
            horizontalScroller = fix.nativeElement.querySelector('igx-horizontal-virtual-helper');
        });

        afterEach(() => {
            displayContainer = null;
            verticalScroller = null;
            horizontalScroller = null;
        });

        it('should mark the display container as scrolling while the items scroll', async () => {
            const SCROLLING_CLASS = 'igx-display-container--scrolling';
            expect(displayContainer.classList.contains(SCROLLING_CLASS)).toBe(false);

            fix.componentInstance.scrollTop(100);
            fix.detectChanges();
            expect(displayContainer.classList.contains(SCROLLING_CLASS)).toBe(true);

            // The class is kept for the next scrolls of the gesture.
            await wait(100);
            fix.componentInstance.scrollTop(200);
            fix.detectChanges();
            await wait(100);
            expect(displayContainer.classList.contains(SCROLLING_CLASS)).toBe(true);

            await vi.waitFor(() => expect(displayContainer.classList.contains(SCROLLING_CLASS)).toBe(false));
        });

        it('should initialize directive with vertical virtualization', async () => {
            expect(displayContainer).not.toBeNull();
            expect(verticalScroller).not.toBeNull();
            expect(horizontalScroller).toBeNull();
            /* The height of the row is set to 50px so scrolling by 100px should render the third record */
            fix.componentInstance.scrollTop(100);
            fix.detectChanges();

            const firstRecChildren = displayContainer.children[0].children;
            let i = 0;
            const thirdRecord = fix.componentInstance.data[2];
            for (const item in thirdRecord) {
                if (thirdRecord.hasOwnProperty(item)) {
                    expect(thirdRecord[item].toString())
                        .toBe(firstRecChildren[i++].textContent);
                }
            }
        });

        it('should update vertical scroll offsets if igxForOf changes. ', () => {
            fix.componentInstance.scrollTop(5);
            fix.detectChanges();
            let transform = displayContainer.style.transform;

            expect(parseInt(transform.slice(transform.indexOf('(') + 1, transform.indexOf(')')), 10)).toEqual(-5);

            vi.spyOn(fix.componentInstance.parentVirtDir.chunkLoad, 'emit');

            fix.componentInstance.data = [{ 1: 1, 2: 2, 3: 3, 4: 4 }];
            fix.detectChanges();

            transform = displayContainer.style.transform;
            expect(parseInt(transform.slice(transform.indexOf('(') + 1, transform.indexOf(')')), 10)).toEqual(0);
            expect(fix.componentInstance.parentVirtDir.chunkLoad.emit).toHaveBeenCalledTimes(1);
        });

        it('should apply the changes when itemSize is changed.', () => {
            const firstRecChildren = displayContainer.children[0].children;
            for (let i = 0; i < firstRecChildren.length; i++) {
                expect(firstRecChildren[i].clientHeight)
                    .toBe(parseInt(fix.componentInstance.parentVirtDir.igxForItemSize, 10));
            }

            fix.componentInstance.itemSize = '100px';
            fix.detectChanges();
            for (let i = 0; i < firstRecChildren.length; i++) {
                expect(firstRecChildren[i].clientHeight)
                    .toBe(parseInt(fix.componentInstance.parentVirtDir.igxForItemSize, 10));
            }
        });

        it('should not throw error when itemSize is changed while data is null/undefined.', () => {
            let errorMessage = '';
            fix.componentInstance.data = null;
            fix.detectChanges();
            try {
                fix.componentInstance.itemSize = '100px';
                fix.detectChanges();
            } catch (ex) {
                errorMessage = ex.message;
            }
            expect(errorMessage).toBe('');
        });

        it('should always fill available space for last chunk size calculation - vertical virtualization', async () => {
            useFakeClock();
            fix.componentInstance.height = '1900px';
            const virtualContainer = fix.componentInstance.parentVirtDir;
            virtualContainer.igxForSizePropName = 'height';
            fix.componentInstance.data = [
                { 1: '1', height: '100px' },
                { 1: '2', height: '1800px' },
                { 1: '3', height: '200px' },
                { 1: '4', height: '200px' },
                { 1: '5', height: '300px' },
                { 1: '6', height: '100px' },
                { 1: '7', height: '100px' },
                { 1: '8', height: '100px' },
                { 1: '9', height: '150px' },
                { 1: '10', height: '150px' }
            ];
            fix.detectChanges();
            await remeasure(fix);
            let chunkSize = (virtualContainer as any)._calcMaxChunkSize();
            expect(chunkSize).toEqual(9);

            fix.componentInstance.height = '1900px';
            fix.componentInstance.data = [
                { 1: '1', height: '1800px' },
                { 1: '2', height: '100px' },
                { 1: '3', height: '200px' },
                { 1: '4', height: '200px' },
                { 1: '5', height: '300px' },
                { 1: '6', height: '100px' },
                { 1: '7', height: '100px' },
                { 1: '8', height: '100px' },
                { 1: '9', height: '150px' },
                { 1: '10', height: '150px' }
            ];
            fix.detectChanges();
            await advance(fix, 0);
            chunkSize = (virtualContainer as any)._calcMaxChunkSize();
            expect(chunkSize).toEqual(10);
        });

        it('should take item margins into account when calculating the size cache', async () => {
            useFakeClock();
            fix.componentInstance.height = '600px';
            fix.componentInstance.itemSize = '100px';
            const virtualContainer = fix.componentInstance.parentVirtDir;
            virtualContainer.igxForSizePropName = 'height';
            fix.componentInstance.data = [
                { 1: '1', height: '100px', margin: '30px' },
                { 1: '2', height: '100px', margin: '0px' },
                { 1: '3', height: '100px', margin: '0px' },
                { 1: '4', height: '100px', margin: '0px' },
                { 1: '5', height: '100px', margin: '0px' },
                { 1: '6', height: '100px', margin: '0px' },
                { 1: '7', height: '100px', margin: '0px' },
                { 1: '8', height: '100px', margin: '30px' },
                { 1: '9', height: '100px', margin: '30px' },
                { 1: '10', height: '100px', margin: '30px' }
            ];
            fix.detectChanges();
            await remeasure(fix);
            const cache = (fix.componentInstance.parentVirtDir as any).individualSizeCache;
            expect(cache).toEqual([130, 100, 100, 100, 100, 100, 100, 100, 100, 100]);
            fix.componentInstance.scrollTop(400);
            fix.detectChanges();
            await remeasure(fix);
            expect(cache).toEqual([130, 100, 100, 100, 100, 100, 100, 130, 130, 130]);
        });

        it('should not pin the scroll to the bottom on a size update that runs before the scroll event of scrollTo()', async () => {
            useFakeClock();
            const virtualContainer = fix.componentInstance.parentVirtDir;
            // A fresh array: the generated data is shared between the tests and its items are changed here.
            const data = Array.from({ length: 100 }, (_, i) => ({ 1: `${i}`, height: '50px' }));
            fix.componentInstance.data = data;
            fix.detectChanges();
            await remeasure(fix);
            // Grids pass the container size as a number.
            virtualContainer.igxForContainerSize = 300;

            // Scroll to 20px above the bottom and let the directive handle the scroll.
            const bottomGap = 20;
            const scrollTop = verticalScroller.scrollHeight - 300 - bottomGap;
            fix.componentInstance.scrollTop(scrollTop);
            fix.detectChanges();
            await remeasure(fix);
            expect(verticalScroller.scrollTop).toBe(scrollTop);

            virtualContainer.scrollTo(0);
            expect(verticalScroller.scrollTop).toBe(0);

            // Before the scroll event arrives, an item in view shrinks by the gap and the sizes are recalculated:
            // the position before scrollTo() is now at the bottom.
            data[virtualContainer.state.startIndex].height = `${50 - bottomGap}px`;
            fix.detectChanges();
            virtualContainer.recalcUpdateSizes();

            // the scroll event
            await frames(2);
            fix.detectChanges();

            expect(verticalScroller.scrollTop).toBe(0);
            expect(virtualContainer.state.startIndex).toBe(0);
            expect(displayContainer.children[0].textContent).toBe('0');
        });

        it('should not shift the scroll on a later size change after scrollTo() pinned the scroll to the bottom', async () => {
            useFakeClock();
            const virtualContainer = fix.componentInstance.parentVirtDir;
            // A fresh array: the generated data is shared between the tests and its items are changed here.
            const data = Array.from({ length: 100 }, (_, i) => ({ 1: `${i}`, height: '50px' }));
            fix.componentInstance.data = data;
            fix.detectChanges();
            await remeasure(fix);
            // Grids pass the container size as a number.
            virtualContainer.igxForContainerSize = 300;
            fix.componentInstance.scrollTop(2000);
            fix.detectChanges();
            await remeasure(fix);

            // Before the scroll event arrives, the items in view shrink and the sizes are recalculated:
            // the scroll is pinned to the bottom, where the last item already is.
            virtualContainer.scrollTo(data.length - 1);
            const startIndex = virtualContainer.state.startIndex;
            const chunkSize = virtualContainer.state.chunkSize;
            for (let i = startIndex; i < startIndex + chunkSize; i++) {
                data[i].height = '40px';
            }
            fix.detectChanges();
            virtualContainer.recalcUpdateSizes();
            // the scroll event
            await frames(2);
            fix.detectChanges();
            await remeasure(fix);
            expect(displayContainer.children[chunkSize - 1].textContent).toBe(`${data.length - 1}`);

            verticalScroller.scrollTop = 0;
            await frames(2);
            fix.detectChanges();
            await remeasure(fix);
            expect(verticalScroller.scrollTop).toBe(0);

            // A later size change in view keeps the scroll position.
            data[0].height = '60px';
            fix.detectChanges();
            await remeasure(fix);
            await frames(2);
            fix.detectChanges();

            expect(verticalScroller.scrollTop).toBe(0);
        });

        it('should keep the item of scrollTo() in view when a size update brings its scroll position to the bottom', async () => {
            useFakeClock();
            const virtualContainer = fix.componentInstance.parentVirtDir;
            // A fresh array: the generated data is shared between the tests and its items are changed here.
            const data = Array.from({ length: 10 }, (_, i) => ({ 1: `${i}`, height: i === 0 ? '1000px' : '50px' }));
            fix.componentInstance.data = data;
            fix.detectChanges();
            await remeasure(fix);
            // Grids pass the container size as a number.
            virtualContainer.igxForContainerSize = 300;

            // Item 1 is scrolled to the end of the view.
            virtualContainer.scrollTo(1);
            expect(verticalScroller.scrollTop).toBe(750);

            // Before the scroll event arrives, item 0 shrinks and the sizes are recalculated:
            // the scroll position of scrollTo() is now at the bottom.
            data[0].height = '600px';
            fix.detectChanges();
            virtualContainer.recalcUpdateSizes();
            // the scroll event
            await frames(2);
            fix.detectChanges();
            await remeasure(fix);

            // Item 1, at 600px to 650px, is at the end of the view.
            expect(verticalScroller.scrollTop).toBe(350);
        });

        it('should keep the end of the first item at the end of the view after scrollTo(0) when the item resizes', async () => {
            useFakeClock();
            const virtualContainer = fix.componentInstance.parentVirtDir;
            // A fresh array: the generated data is shared between the tests and its items are changed here.
            const data = Array.from({ length: 20 }, (_, i) => ({ 1: `${i}`, height: i === 0 ? '600px' : '50px' }));
            fix.componentInstance.data = data;
            fix.detectChanges();
            await remeasure(fix);
            // Grids pass the container size as a number.
            virtualContainer.igxForContainerSize = 300;

            // Item 0 is taller than the view, so scrollTo(0) scrolls its end to the end of the view.
            virtualContainer.scrollTo(0);
            // the scroll event
            await frames(2);
            fix.detectChanges();
            await remeasure(fix);
            expect(verticalScroller.scrollTop).toBe(300);

            data[0].height = '700px';
            fix.detectChanges();
            await remeasure(fix);
            await frames(2);
            fix.detectChanges();

            expect(verticalScroller.scrollTop).toBe(400);
        });

        it('should not adjust the scroll to the item of scrollTo() after a scroll that the user started', async () => {
            useFakeClock();
            const virtualContainer = fix.componentInstance.parentVirtDir;
            // A fresh array: the generated data is shared between the tests and its items are changed here.
            const data = Array.from({ length: 100 }, (_, i) => ({ 1: `${i}`, height: '50px' }));
            fix.componentInstance.data = data;
            fix.detectChanges();
            await remeasure(fix);

            // No item changes its size after scrollTo().
            virtualContainer.scrollTo(50);
            await frames(2);
            fix.detectChanges();
            await remeasure(fix);
            // Item 50 ends at 2550px, at the end of the 300px view.
            expect(verticalScroller.scrollTop).toBe(2250);

            verticalScroller.scrollTop = 0;
            await frames(2);
            fix.detectChanges();
            await remeasure(fix);
            expect(verticalScroller.scrollTop).toBe(0);

            // A later size change in view keeps the scroll position.
            data[0].height = '60px';
            fix.detectChanges();
            await remeasure(fix);
            await frames(2);
            fix.detectChanges();

            expect(verticalScroller.scrollTop).toBe(0);
        });

        it('should handle a user scroll after a scrollTo() that does not scroll', async () => {
            useFakeClock();
            const virtualContainer = fix.componentInstance.parentVirtDir;
            // A fresh array: the generated data is shared between the tests and its items are changed here.
            const data = Array.from({ length: 100 }, (_, i) => ({ 1: `${i}`, height: '50px' }));
            fix.componentInstance.data = data;
            fix.detectChanges();
            await remeasure(fix);
            // Grids pass the container size as a number.
            virtualContainer.igxForContainerSize = 300;

            virtualContainer.scrollTo(50);
            // the scroll event
            await frames(2);
            fix.detectChanges();
            await remeasure(fix);
            expect(verticalScroller.scrollTop).toBe(2250);

            // Item 50 is already at the end of the view: nothing scrolls and no scroll event follows.
            virtualContainer.scrollTo(50);
            await frames(2);
            fix.detectChanges();

            verticalScroller.scrollTop = 0;
            await frames(2);
            fix.detectChanges();
            await remeasure(fix);
            expect(virtualContainer.state.startIndex).toBe(0);
            expect(displayContainer.children[0].textContent).toBe('0');

            // The user scroll dropped the item of scrollTo(): a later size change in view keeps the scroll position.
            data[0].height = '60px';
            fix.detectChanges();
            await remeasure(fix);
            await frames(2);
            fix.detectChanges();

            expect(verticalScroller.scrollTop).toBe(0);
        });

        it('should take item borders and margins into account when calculating its size', () => {
            const virtualContainer = fix.componentInstance.parentVirtDir;
            const node = document.createElement('div');
            node.style.width = '100px';
            node.style.height = '80px';
            node.style.border = '2px solid transparent';
            node.style.margin = '3px 5px 7px 11px';
            fix.nativeElement.appendChild(node);

            virtualContainer.igxForScrollOrientation = 'vertical';
            const verticalSize = node.getBoundingClientRect().height + 3 + 7;
            expect(virtualContainer.testGetNodeSize(node)).toBe(verticalSize);

            virtualContainer.igxForScrollOrientation = 'horizontal';
            virtualContainer.igxForSizePropName = 'width';
            const horizontalSize = node.getBoundingClientRect().width + 5 + 11;
            expect(virtualContainer.testGetNodeSize(node)).toBe(horizontalSize);

            node.remove();
        });

        it('should resolve the observed node from a comment-rooted view', () => {
            const virtualContainer = fix.componentInstance.parentVirtDir;
            const anchor = document.createComment('container');
            const element = document.createElement('div');
            fix.nativeElement.appendChild(anchor);
            fix.nativeElement.appendChild(element);

            // A control flow root leaves only comment anchors among the root
            // nodes; the rendered element follows the first of them.
            expect(virtualContainer.testGetViewObservedNode({ rootNodes: [anchor] })).toBe(element);

            anchor.remove();
            element.remove();
        });

        it('should resolve no observed node when the view holds no element', () => {
            const virtualContainer = fix.componentInstance.parentVirtDir;
            const orphan = document.createComment('container');
            fix.nativeElement.appendChild(orphan);

            // Nothing follows the anchor - the view was torn down before its
            // content rendered.
            expect(virtualContainer.testGetViewObservedNode({ rootNodes: [orphan] })).toBeNull();
            expect(virtualContainer.testGetViewObservedNode({ rootNodes: [] })).toBeNull();
            expect(virtualContainer.testGetViewObservedNode(null)).toBeNull();

            orphan.remove();
        });

        it('should not unobserve a view that resolves to no element', () => {
            const virtualContainer = fix.componentInstance.parentVirtDir;
            const observer = {
                observe: vi.fn(),
                unobserve: vi.fn(),
                disconnect: vi.fn()
            } as unknown as ResizeObserver;
            virtualContainer.testSetViewObserver(observer);

            // A comment anchor with no element after it - ResizeObserver.unobserve()
            // throws on anything that is not an Element.
            const orphan = document.createComment('container');
            virtualContainer.testSetEmbeddedViews([{ rootNodes: [orphan], destroy: () => { } }]);

            expect(() => virtualContainer.testRemoveLastElem()).not.toThrow();
            expect(observer.unobserve).not.toHaveBeenCalled();
        });

        it('should unobserve the element that follows a comment-rooted view', () => {
            const virtualContainer = fix.componentInstance.parentVirtDir;
            const observer = {
                observe: vi.fn(),
                unobserve: vi.fn(),
                disconnect: vi.fn()
            } as unknown as ResizeObserver;
            virtualContainer.testSetViewObserver(observer);

            const anchor = document.createComment('container');
            const element = document.createElement('div');
            fix.nativeElement.appendChild(anchor);
            fix.nativeElement.appendChild(element);
            virtualContainer.testSetEmbeddedViews([{ rootNodes: [anchor], destroy: () => { } }]);

            virtualContainer.testRemoveLastElem();
            expect(observer.unobserve).toHaveBeenCalledWith(element);

            anchor.remove();
            element.remove();
        });

        it('should preserve valid border sizes when another side cannot be parsed', () => {
            const virtualContainer = fix.componentInstance.parentVirtDir;
            const node = document.createElement('div');
            vi.spyOn(window, 'getComputedStyle').mockReturnValue({
                borderTopWidth: '',
                borderBottomWidth: '2px'
            } as CSSStyleDeclaration);

            expect(virtualContainer.testGetBorder(node, 'height')).toBe(2);
        });

        it('should render no more that initial chunk size elements when set if no containerSize', () => {
            fix.componentInstance.height = undefined;
            fix.componentInstance.initialChunkSize = 3;
            fix.detectChanges();
            expect(displayContainer).not.toBeNull();
            expect(verticalScroller).not.toBeNull();
            expect(horizontalScroller).toBeNull();
            expect(displayContainer.children.length).toBe(3);
        });
    });

    describe('vertical virtual component no data', () => {
        let fix: ComponentFixture<VerticalVirtualComponent>;
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    VerticalVirtualNoDataComponent, VerticalVirtualComponent
                ]
            }).compileComponents();
        });

        beforeEach(() => {
            fix = TestBed.createComponent(VerticalVirtualNoDataComponent);
        });

        it('should allow initially undefined value for igxForOf and then detect changes correctly once the value is updated', () => {
            expect(() => {
                fix.detectChanges();
            }).not.toThrow();
            displayContainer = fix.nativeElement.querySelector(DISPLAY_CONTAINER);
            verticalScroller = fix.nativeElement.querySelector(VERTICAL_SCROLLER);
            expect(displayContainer).not.toBeNull();
            expect(verticalScroller).not.toBeNull();

            fix.componentInstance.height = '400px';
            fix.detectChanges();
            fix.componentInstance.height = '500px';
            fix.detectChanges();

            let rowsRendered = displayContainer.querySelectorAll('div');
            expect(rowsRendered.length).toBe(0);
            fix.componentInstance.data = dg.generateVerticalData(fix.componentInstance.cols);
            fix.detectChanges();
            rowsRendered = displayContainer.querySelectorAll('div');
            expect(rowsRendered.length).not.toBe(0);
        });
    });

    describe('vertical and horizontal virtual component', () => {
        let fix: ComponentFixture<VirtualComponent>;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    VirtualComponent
                ]
            }).compileComponents();
        });

        beforeEach(() => {
            fix = TestBed.createComponent(VirtualComponent);
            dg.generateData300x50000(fix.componentInstance);
            fix.detectChanges();
            displayContainer = fix.nativeElement.querySelector(DISPLAY_CONTAINER);
            verticalScroller = fix.nativeElement.querySelector(VERTICAL_SCROLLER);
            horizontalScroller = fix.nativeElement.querySelector('igx-horizontal-virtual-helper');
            expect(displayContainer).not.toBeNull();
            expect(verticalScroller).not.toBeNull();
            expect(horizontalScroller).not.toBeNull();
        });

        afterEach(() => {
            displayContainer = null;
            verticalScroller = null;
            horizontalScroller = null;
        });

        it('should probe the max browser size once per document', () => {
            // Every row has its own igxFor; only the first may force a layout to probe.
            const [first, second] = fix.componentInstance.childVirtDirs.toArray();
            const size = first['_calcMaxBrowserSize']();
            const append = vi.spyOn(document.body, 'appendChild');

            expect(second['_calcMaxBrowserSize']()).toBe(size);
            expect(append).not.toHaveBeenCalled();
        });

        it('should probe the max browser size again when the zoom changes', () => {
            // Zoom changes the max size in CSS px; a DPR no other test uses forces a fresh probe.
            const dir = fix.componentInstance.parentVirtDir;
            vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(UNPROBED_DPR);
            const append = vi.spyOn(document.body, 'appendChild');

            dir['_calcMaxBrowserSize']();
            dir['_calcMaxBrowserSize']();

            expect(append).toHaveBeenCalledTimes(1);
        });

        it('should initialize directive with vertical and horizontal virtualization', () => {
            /* The height of the row is set to 50px so scrolling by 100px should render the third record */
            fix.componentInstance.scrollTop(100);

            const firstInnerDisplayContainer = displayContainer.children[0].querySelector(DISPLAY_CONTAINER);
            expect(firstInnerDisplayContainer).not.toBeNull();

            fix.detectChanges();

            const firstRecChildren = firstInnerDisplayContainer.children;
            for (let i = 0; i < firstRecChildren.length; i++) {
                expect(firstInnerDisplayContainer.children[i].textContent)
                    .toBe(fix.componentInstance.data[2][i].toString());
            }
        });

        it('should allow scrolling at certain amount down and then to the top renders correct rows and cols', () => {
            fix.componentInstance.scrollTop(5000);
            fix.detectChanges();

            fix.componentInstance.scrollTop(0);
            fix.detectChanges();

            const firstInnerDisplayContainer = displayContainer.children[0].querySelector(DISPLAY_CONTAINER);
            expect(firstInnerDisplayContainer).not.toBeNull();

            const firstRecChildren = firstInnerDisplayContainer.children;
            for (let i = 0; i < firstRecChildren.length; i++) {
                expect(firstInnerDisplayContainer.children[i].textContent)
                    .toBe(fix.componentInstance.data[0][i].toString());
            }
        });

        it('should scroll to bottom and correct rows and columns should be rendered', () => {
            fix.componentInstance.scrollTop(2500000);

            const rows = displayContainer.children;
            const lastInnerDisplayContainer = rows[rows.length - 1].querySelector(DISPLAY_CONTAINER);
            expect(lastInnerDisplayContainer).not.toBeNull();

            fix.detectChanges();

            const lastRecChildren = lastInnerDisplayContainer.children;
            const data = fix.componentInstance.data;
            for (let i = 0; i < lastRecChildren.length; i++) {
                expect(lastInnerDisplayContainer.children[i].textContent)
                    .toBe(data[data.length - 1][i].toString());
            }
        });

        it('should keep rows in order when the viewport grows at the bottom', async () => {
            const component = fix.componentInstance;
            // scroll 25px short of the end, so that growing by 10px does not clamp the scroll position
            const scrollTop = 50000 * 50 - 400 - 25;
            component.scrollTop(scrollTop);
            fix.detectChanges();
            await wait();

            component.height = '410px';
            fix.detectChanges();
            await wait();

            const rows = Array.from(displayContainer.children);
            const startIndex = component.data.length - rows.length;
            rows.forEach((row, index) => {
                const secondCell = row.querySelector(DISPLAY_CONTAINER)?.children[1];
                expect(secondCell?.textContent)
                    .toBe(component.data[startIndex + index]['1'].toString());
            });
            // the rows are offset so that the content at the scroll position stays in view
            expect(displayContainer.style.transform).toBe(`translateY(${startIndex * 50 - scrollTop}px)`);
        });

        it('should scroll to wheel event correctly', async () => {
            fix.componentInstance.parentVirtDir.dc.instance._scrollInertia.smoothingDuration = 0;
            /* 120 is default mousewheel on Chrome, scroll 2 records down */
            await UIInteractions.simulateWheelEvent(displayContainer, 0, -1 * 2 * 120);
            fix.detectChanges();
            await wait();

            const firstInnerDisplayContainer = displayContainer.children[0].querySelector(DISPLAY_CONTAINER);
            expect(firstInnerDisplayContainer).not.toBeNull();

            const firstRecChildren = firstInnerDisplayContainer.children;
            for (let i = 0; i < firstRecChildren.length; i++) {
                expect(firstInnerDisplayContainer.children[i].textContent)
                    .toBe(fix.componentInstance.data[2][i].toString());
            }
        });

        it('should scroll to the far right and last column should be visible', () => {
            // scroll to the last right pos
            fix.componentInstance.scrollLeft(90000);
            fix.detectChanges();

            const rowChildren = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowChildren.length; i++) {
                expect(rowChildren[i].children.length).toBe(7);
                expect(rowChildren[i].children[5].textContent)
                    .toBe(fix.componentInstance.data[i][298].toString());
                expect(rowChildren[i].children[6].textContent)
                    .toBe(fix.componentInstance.data[i][299].toString());
            }
        });

        it('should detect width change and update initially rendered columns', () => {
            let rows = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            expect(rows.length).toBe(9);
            for (let i = 0; i < rows.length; i++) {
                expect(rows[i].children.length).toBe(7);
                expect(rows[i].children[3].textContent)
                    .toBe(fix.componentInstance.data[i][3].toString());
            }

            // scroll to the last right pos
            fix.componentInstance.width = '1200px';
            fix.detectChanges();

            rows = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            expect(rows.length).toBe(9);
            for (let i = 0; i < rows.length; i++) {
                expect(rows[i].children.length).toBe(9);
                expect(rows[i].children[4].textContent)
                    .toBe(fix.componentInstance.data[i][4].toString());
            }
        });

        it('should detect height change and update initially rendered rows', () => {
            let rows = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            expect(rows.length).toBe(9);
            for (let i = 0; i < rows.length; i++) {
                expect(rows[i].children.length).toBe(7);
                expect(rows[i].children[2].textContent)
                    .toBe(fix.componentInstance.data[i][2].toString());
            }

            // scroll to the last right pos
            fix.componentInstance.height = '700px';
            fix.detectChanges();

            rows = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            expect(rows.length).toBe(15);
            for (let i = 0; i < rows.length; i++) {
                expect(rows[i].children.length).toBe(7);
                expect(rows[i].children[2].textContent)
                    .toBe(fix.componentInstance.data[i][2].toString());
            }
        });

        it('should not render vertical scrollbar when number of rows change to 5', () => {
            let rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);

            expect(displayContainer).not.toBeNull();
            expect(verticalScroller).not.toBeNull();
            expect(horizontalScroller).not.toBeNull();
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(9);

            /** Step 1. Lower the amount of rows to 5. The vertical scrollbar then should not be rendered */
            dg.generateData(300, 5, fix.componentInstance);
            fix.detectChanges();

            fix.componentInstance.scrollTop(verticalScroller.scrollTop);
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(false);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(5);

            /** Step 2. Scroll to the left. There should be no errors then and everything should be still the same */
            fix.componentInstance.scrollLeft(1000);
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(false);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(5);

            /** Step 3. Increase the amount of rows back and vertical scrollbar should be rendered back */
            dg.generateData300x50000(fix.componentInstance);
            fix.detectChanges();

            // We trigger scrollTop with the current scroll position because otherwise the scroll events are not fired during a test.
            fix.componentInstance.scrollTop(verticalScroller.scrollTop);
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            expect(horizontalScroller.scrollLeft).toBe(1000);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(9);
        });

        it('should not render vertical scrollbars when number of rows change to 0 after scrolling down', () => {
            let rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);

            expect(displayContainer).not.toBeNull();
            expect(verticalScroller).not.toBeNull();
            expect(horizontalScroller).not.toBeNull();
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(9);

            dg.generateData300x50000(fix.componentInstance);
            fix.detectChanges();

            /** Step 1. Scroll to the bottom. */
            fix.componentInstance.scrollTop(100000);
            fix.detectChanges();

            /** Step 2. Lower the amount of rows to 5. The vertical scrollbar then should not be rendered */
            fix.componentInstance.data = [];
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(false);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(0);

            /**
             * Step 3. Set the amount of rows back and vertical scrollbar should be rendered back then.
             *  It should reset the scroll position.
             */
            dg.generateData300x50000(fix.componentInstance);
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            expect(verticalScroller.scrollTop).toBe(0);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(9);
        });

        it('should not render vertical scrollbar when number of rows change to 0 after scrolling right', async () => {
            let rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            let colsRendered = rowsRendered[0].children;

            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(9);
            expect(colsRendered.length).toBe(7);

            /** Step 1. Scroll to the right. */
            fix.componentInstance.scrollLeft(1000);
            fix.detectChanges();
            await wait();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[i][5].toString());
            }

            /** Step 2. Lower the amount of cols to 0 so there would be no horizontal scrollbar */
            fix.componentInstance.data = [];
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);

            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(false);
            expect(rowsRendered.length).toBe(0);

            /** Step 3. Set the data back to and it should render both scrollbars. It should reset the scroll position */
            dg.generateData300x50000(fix.componentInstance);
            fix.detectChanges();
            await wait();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            colsRendered = rowsRendered[0].children;

            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(9);

            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[i][5].toString());
            }
        });

        it('should not render horizontal scrollbars when number of cols change to 3', () => {
            let rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            let colsRendered = rowsRendered[0].children;

            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(9);
            expect(colsRendered.length).toBe(7);

            /** Step 1. Lower the amount of cols to 3 so there would be no horizontal scrollbar */
            dg.generateData(3, 50000, fix.componentInstance);
            fix.detectChanges();

            // We trigger scrollTop with the current scroll position because otherwise the scroll events are not fired during a test.
            fix.componentInstance.scrollTop(verticalScroller.scrollTop);
            fix.detectChanges();
            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            colsRendered = rowsRendered[0].children;

            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(false);
            expect(rowsRendered.length).toBe(9);
            expect(colsRendered.length).toBe(3);

            /** Step 2. Scroll down. There should be no errors then and everything should be still the same */
            fix.componentInstance.scrollTop(1000);
            fix.detectChanges();

            // We trigger scrollTop with the current scroll position because otherwise the scroll events are not fired during a test.
            fix.componentInstance.scrollTop(verticalScroller.scrollTop);
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            colsRendered = rowsRendered[0].children;

            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(false);
            expect(rowsRendered.length).toBe(9);
            expect(colsRendered.length).toBe(3);

            /** Step 3. Set the data back to have 300 columns and the horizontal scrollbar should render now. */
            dg.generateData300x50000(fix.componentInstance);
            fix.detectChanges();

            // We trigger scrollTop with the current scroll position because otherwise the scroll events are not fired during a test.
            fix.componentInstance.scrollTop(verticalScroller.scrollTop);
            fix.detectChanges();
            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            colsRendered = rowsRendered[0].children;

            expect(verticalScroller.scrollTop).toBe(1000);
            expect(fix.componentInstance.isVerticalScrollbarVisible()).toBe(true);
            expect(fix.componentInstance.isHorizontalScrollbarVisible()).toBe(true);
            expect(rowsRendered.length).toBe(9);
            expect(colsRendered.length).toBe(7);
        });

        it('should scroll down when using touch events', async () => {
            let rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[i][1].toString());
            }

            const dcElem = fix.componentInstance.parentVirtDir.dc.instance._viewContainer.element.nativeElement;
            UIInteractions.simulateTouchStartEvent(dcElem, 200, 200);
            UIInteractions.simulateTouchMoveEvent(dcElem, 200, -300);
            fix.detectChanges();
            await wait();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[10 + i][1].toString());
            }
        });

        it('should apply inertia when swiping via touch interaction.', async () => {
            const dcElem = fix.componentInstance.parentVirtDir.dc.instance._viewContainer.element.nativeElement;
            expect(verticalScroller.scrollTop).toBe(0);

            // The touch speed is computed from Date.now() and the inertia is driven by requestAnimationFrame,
            // so both are faked to make the swipe and the inertia frames deterministic.
            vi.useFakeTimers({ toFake: ['Date', 'requestAnimationFrame', 'cancelAnimationFrame'] });
            const steps: number[] = [];
            try {
                // swipe up 50px in 20ms - 2.5px/ms average speed
                UIInteractions.simulateTouchStartEvent(dcElem, 0, 400);
                vi.setSystemTime(Date.now() + 10);
                UIInteractions.simulateTouchMoveEvent(dcElem, 0, 380);
                vi.setSystemTime(Date.now() + 10);
                UIInteractions.simulateTouchMoveEvent(dcElem, 0, 350);
                UIInteractions.simulateTouchEndEvent(dcElem, 0, 350);

                // the touch move itself scrolls the content without any inertia
                expect(verticalScroller.scrollTop).toBe(50);

                // run the inertia frames until the scroll position settles
                let prev = verticalScroller.scrollTop;
                let idleFrames = 0;
                for (let i = 0; i < 200 && idleFrames < 5; i++) {
                    vi.advanceTimersToNextFrame();
                    const current = verticalScroller.scrollTop;
                    const step = current - prev;
                    prev = current;
                    if (step === 0) {
                        idleFrames++;
                    } else {
                        idleFrames = 0;
                        steps.push(step);
                    }
                }
            } finally {
                vi.useRealTimers();
            }

            // inertiaDuration 0.5 => ~60 inertia frames
            expect(steps.length).toBeGreaterThan(55);
            steps.forEach(step => expect(step).toBeGreaterThan(0));

            // speed (2.5) * INERTIA_MULTIPLIER (15) * inertiaStep (1.5) per frame before the inertia breakpoint,
            // then an ease-out deceleration until the inertia stops
            const first = steps[0];
            const mid = steps[9];
            const end = steps[steps.length - 1];
            expect(Math.abs(first - 56.25)).toBeLessThanOrEqual(1);
            expect(Math.abs(mid - 56.25)).toBeLessThanOrEqual(1);
            expect(end).toBeLessThan(mid / 10);
            for (let i = 11; i < steps.length; i++) {
                expect(steps[i]).toBeLessThanOrEqual(steps[i - 1] + 1);
            }

            const finalScrollTop = verticalScroller.scrollTop;
            // the inertia scrolled the content much further than the swipe itself
            expect(finalScrollTop).toBeGreaterThan(50 + 10 * 56);

            // the real scroll event updates the rendered rows for the new scroll position
            const expectedStartIndex = Math.floor(finalScrollTop / 50);
            await vi.waitFor(() => {
                fix.detectChanges();
                const rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
                expect(fix.componentInstance.parentVirtDir.state.startIndex).toBe(expectedStartIndex);
                expect(rowsRendered[0].children[1].textContent)
                    .toBe(fix.componentInstance.data[expectedStartIndex][1].toString());
            });
        });

        it('should scroll left when using touch events', () => {
            let rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[i][1].toString());
            }

            const dcElem = fix.componentInstance.childVirtDirs.first.dc.instance._viewContainer.element.nativeElement;
            UIInteractions.simulateTouchStartEvent(dcElem, 200, 200);
            UIInteractions.simulateTouchMoveEvent(dcElem, -800, 0);

            // Trigger onScroll
            fix.componentInstance.scrollLeft(horizontalScroller.scrollLeft);
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[i][5].toString());
            }
        });

        it('should load next row and remove first row when using scrollNext method', () => {
            let rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[i][1].toString());
            }

            fix.componentInstance.parentVirtDir.scrollNext();
            fix.componentInstance.scrollTop(verticalScroller.scrollTop); // Trigger onScroll manually.
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[1 + i][1].toString());
            }
        });

        it('should load previous row and remove last row when using scrollPrev method', () => {
            /** Step 1. Scroll down 500px first so we then have what to load previously */
            fix.componentInstance.scrollTop(500);
            fix.detectChanges();

            let rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[10 + i][1].toString());
            }

            /** Step 2. Execute scrollPrev to load previous row */
            fix.componentInstance.parentVirtDir.scrollPrev();
            fix.componentInstance.scrollTop(verticalScroller.scrollTop); // Trigger onScroll manually.
            fix.detectChanges();

            rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < rowsRendered.length; i++) {
                // Check only the second col, no need for the others
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[9 + i][1].toString());
            }
        });

        it('should not wrap around with scrollNext and scrollPrev', async () => {
            const forOf = fix.componentInstance.parentVirtDir;

            forOf.scrollPrev();
            fix.detectChanges();
            await nextFrame();

            expect(forOf.state.startIndex).toEqual(0);

            forOf.scrollTo(forOf.igxForOf.length - 1);
            fix.detectChanges();
            await nextFrame();

            expect(forOf.state.startIndex).toEqual(forOf.igxForOf.length - forOf.state.chunkSize);

            forOf.scrollNext();
            fix.detectChanges();
            await nextFrame();

            expect(forOf.state.startIndex).toEqual(forOf.igxForOf.length - forOf.state.chunkSize);
        });

        it('should prevent scrollTo() when called with numbers outside the scope of the data records.', () => {
            fix.componentInstance.parentVirtDir.scrollTo(-1);
            expect(fix.componentInstance.parentVirtDir.state.startIndex).toBe(0);

            fix.componentInstance.parentVirtDir.scrollTo(fix.componentInstance.data.length + 1);
            expect(fix.componentInstance.parentVirtDir.state.startIndex).toBe(0);
        });

        it('should set correct left offset when scrolling to right, clearing data and then setting new data', async () => {
            /**  Scroll left 1500px */
            fix.componentInstance.scrollLeft(1500);
            fix.detectChanges();
            await wait();

            /** Timeout for scroll event to trigger during test */
            let firstRowDisplayContainer = fix.nativeElement.querySelectorAll(DISPLAY_CONTAINER)[1];
            expect(firstRowDisplayContainer.style.left).toEqual('-82px');

            dg.generateData(300, 0, fix.componentInstance);
            fix.detectChanges();

            dg.generateData300x50000(fix.componentInstance);
            fix.detectChanges();
            await wait();

            /** Offset should be equal to the offset before so there is no misalignment */
            firstRowDisplayContainer = fix.nativeElement.querySelectorAll(DISPLAY_CONTAINER)[1];
            expect(firstRowDisplayContainer.style.left).toEqual('-82px');
        });

        it('should correctly scroll to the last element when using the scrollTo method', () => {
            vi.spyOn(fix.componentInstance.parentVirtDir.chunkLoad, 'emit');

            /**  Scroll to the last 49999 row. */
            fix.componentInstance.parentVirtDir.scrollTo(49999);
            fix.componentInstance.scrollTop(verticalScroller.scrollTop);
            fix.detectChanges();

            expect(fix.componentInstance.parentVirtDir.chunkLoad.emit).toHaveBeenCalledTimes(1);

            const rowsRendered = displayContainer.querySelectorAll(DISPLAY_CONTAINER);
            for (let i = 0; i < 8; i++) {
                expect(rowsRendered[i].children[1].textContent)
                    .toBe(fix.componentInstance.data[49991 + i][1].toString());
            }
        });

        it('should return correct value for getItemCountInView API. ', async () => {
            /**  Scroll left 1500px and top 105px */

            fix.componentInstance.scrollLeft(1500);
            fix.componentInstance.scrollTop(105);
            fix.detectChanges();
            fix.componentInstance.parentVirtDir.cdr.detectChanges();
            await wait();

            expect(fix.componentInstance.parentVirtDir.getItemCountInView()).toBe(7);
            const hDirective = fix.componentInstance.childVirtDirs.toArray()[0];
            expect(hDirective.getItemCountInView()).toBe(2);
        });

        it('should emit the chunkPreload/chunkLoad only when startIndex or chunkSize have changed.', async () => {
            // The native scroll event and the ResizeObserver callbacks are delivered in the next rendering frames,
            // so wait for them rather than a macrotask, which may run before they arrive.
            const waitForFrames = async () => {
                await new Promise(r => requestAnimationFrame(r));
                await new Promise(r => requestAnimationFrame(r));
            };
            const verticalDir = fix.componentInstance.parentVirtDir;
            const chunkLoadSpy = vi.spyOn(verticalDir.chunkLoad, 'emit');
            const chunkPreLoadSpy = vi.spyOn(verticalDir.chunkPreload, 'emit');
            // scroll so that start index does not change.
            fix.componentInstance.scrollTop(1);
            fix.detectChanges();
            await waitForFrames();
            expect(chunkLoadSpy).toHaveBeenCalledTimes(0);
            expect(chunkPreLoadSpy).toHaveBeenCalledTimes(0);

            // scroll so that start index changes.
            fix.componentInstance.scrollTop(100);
            fix.detectChanges();
            await waitForFrames();

            expect(chunkLoadSpy).toHaveBeenCalledTimes(1);
            expect(chunkPreLoadSpy).toHaveBeenCalledTimes(1);

            // change size so that chunk size does not change
            fix.componentInstance.height = '399px';
            fix.detectChanges();
            await waitForFrames();

            expect(chunkLoadSpy).toHaveBeenCalledTimes(1);

            // change size so that chunk size changes
            fix.componentInstance.height = '1500px';
            fix.detectChanges();
            await waitForFrames();

            expect(chunkLoadSpy).toHaveBeenCalledTimes(2);
        });
    });

    describe('variable size component', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    VirtualVariableSizeComponent
                ]
            }).compileComponents();
        });

        it('should update display container classes when content state changes from virtualized to non-virtualized.', () => {
            const fix = TestBed.createComponent(VirtualVariableSizeComponent);
            fix.detectChanges();

            let displayContainerDebugEl: DebugElement = fix.debugElement.query(By.css(DISPLAY_CONTAINER));
            // No size and no data - display container should be inactive
            expect(displayContainerDebugEl.classes[INACTIVE_VIRT_CONTAINER]).toBeTruthy();

            // set size
            fix.componentInstance.height = '500px';
            fix.detectChanges();

            displayContainerDebugEl = fix.debugElement.query(By.css(DISPLAY_CONTAINER));
            // Has size but no data - display container should be inactive
            expect(displayContainerDebugEl.classes[INACTIVE_VIRT_CONTAINER]).toBeTruthy();

            // set data with 1 rec.
            fix.componentInstance.data = fix.componentInstance.generateData(1);
            fix.detectChanges();

            displayContainerDebugEl = fix.debugElement.query(By.css(DISPLAY_CONTAINER));
            // Has size but not enough data to be virtualized - display container should be inactive
            expect(displayContainerDebugEl.classes[INACTIVE_VIRT_CONTAINER]).toBeTruthy();

            // set data with 1000 recs.
            fix.componentInstance.data = fix.componentInstance.generateData(1000);
            fix.detectChanges();

            displayContainerDebugEl = fix.debugElement.query(By.css(DISPLAY_CONTAINER));
            // Has size and enough data to be virtualized - display container should be active.
            expect(displayContainerDebugEl.classes[INACTIVE_VIRT_CONTAINER]).toBeFalsy();
        });
    });

    describe('remote virtual component', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    RemoteVirtualizationComponent
                ]
            }).compileComponents();
        });

        it('should allow remote virtualization', async () => {
            const fix = TestBed.createComponent(RemoteVirtualizationComponent);
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();

            displayContainer = fix.nativeElement.querySelector(DISPLAY_CONTAINER);
            verticalScroller = fix.nativeElement.querySelector(VERTICAL_SCROLLER);
            // verify data is loaded
            let rowsRendered = displayContainer.children;
            let data = fix.componentInstance.data.source.getValue();
            for (let i = 0; i < rowsRendered.length; i++) {
                expect(rowsRendered[i].textContent.trim())
                    .toBe(data[i].toString());
            }

            // scroll down
            verticalScroller.scrollTop = 10000;
            fix.detectChanges();
            await wait();

            // verify data is loaded
            rowsRendered = displayContainer.children;
            data = fix.componentInstance.data.source.getValue();
            for (let i = fix.componentInstance.parentVirtDir.state.startIndex; i < rowsRendered.length; i++) {
                expect(rowsRendered[i].textContent.trim())
                    .toBe(data[i].toString());
            }
        });
    });

    describe('remote virtual component with specified igxForTotalItemCount', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    RemoteVirtCountComponent
                ]
            }).compileComponents();
        });

        it('should apply remote virtualization correctly', async () => {
            const fix = TestBed.createComponent(RemoteVirtCountComponent);
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();

            displayContainer = fix.nativeElement.querySelector(DISPLAY_CONTAINER);
            verticalScroller = fix.nativeElement.querySelector(VERTICAL_SCROLLER);
            // verify data is loaded
            let rowsRendered = displayContainer.children;
            let data = fix.componentInstance.data.source.getValue();
            for (let i = 0; i < rowsRendered.length; i++) {
                expect(rowsRendered[i].textContent.trim())
                    .toBe(data[i].toString());
            }

            // scroll down
            verticalScroller.scrollTop = 10000;
            fix.detectChanges();
            await wait();

            // verify data is loaded
            rowsRendered = displayContainer.children;
            data = fix.componentInstance.data.source.getValue();
            for (let i = fix.componentInstance.parentVirtDir.state.startIndex; i < rowsRendered.length; i++) {
                expect(rowsRendered[i].textContent.trim())
                    .toBe(data[i].toString());
            }
        });
    });

    describe('no width and height component', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoWidthAndHeightComponent
                ]
            }).compileComponents();
        });

        it('should use itemSize when no width or height are provided', () => {
            const fix = TestBed.createComponent(NoWidthAndHeightComponent);
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();

            const children = fix.componentInstance.childVirtDirs;
            const instance = fix.componentInstance;
            const expectedElementsLength = (parseInt(instance.width, 10) / instance.itemSize) + 1;
            expect(children.length).toEqual(expectedElementsLength);
        });
    });

    describe('even odd first last functions', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    LocalVariablesComponent
                ]
            }).compileComponents();
        });

        it('should differentiate even odd items', () => {
            const fix = TestBed.createComponent(LocalVariablesComponent);
            fix.detectChanges();
            const allItems: DebugElement[] = fix.debugElement.queryAll(By.css(DISPLAY_CONTAINER))[0].children;
            expect(allItems.length).toEqual(100);
            for (let i = 0; i < allItems.length; i++) {
                if (i === 0) {
                    expect(allItems[i].classes['first']).toBe(true);
                }
                if (i === allItems.length - 1) {
                    expect(allItems[i].classes['last']).toBe(true);
                }
                if (i % 2 === 0) {
                    expect(allItems[i].classes['even']).toBe(true);
                } else {
                    expect(allItems[i].classes['odd']).toBe(true);
                }
            }
        });
    });

    describe('`as` syntax', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    LocalVariablesAsComponent
                ]
            }).compileComponents();
        });

        it('should get correct data using `as` syntax', () => {
            const fix = TestBed.createComponent(LocalVariablesAsComponent);
            fix.detectChanges();
            const allItems: DebugElement[] = fix.debugElement.queryAll(By.css(DISPLAY_CONTAINER))[0].children;
            expect(allItems.length).toEqual(50);
            for (let i = 0; i < allItems.length; i++) {
                const itemElems = allItems[i].nativeElement.textContent.split(":");
                expect(itemElems[1].trim()).toEqual(itemElems[2].trim());
            }
        });
    });

    describe('on destroy', () => {
        let fix: ComponentFixture<VerticalVirtualDestroyComponent>;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    VerticalVirtualDestroyComponent
                ]
            }).compileComponents();
        });

        beforeEach(() => {
            fix = TestBed.createComponent(VerticalVirtualDestroyComponent);
            fix.componentInstance.data = dg.generateVerticalData(fix.componentInstance.cols);
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();
        });
        it('should reset scroll position if component is destroyed and recreated.', async () => {
            let scrollComponent = fix.debugElement.query(By.css(VERTICAL_SCROLLER)).componentInstance;
            expect(scrollComponent.scrollAmount).toBe(0);
            expect(scrollComponent.destroyed).toBeFalsy();

            scrollComponent.nativeElement.scrollTop = 500;
            fix.detectChanges();
            await wait();
            expect(scrollComponent.scrollAmount).toBe(500);

            fix.componentInstance.exists = false;
            fix.detectChanges();
            await wait();

            expect(scrollComponent.destroyed).toBeTruthy();

            fix.componentInstance.exists = true;
            fix.detectChanges();
            await wait();

            scrollComponent = fix.debugElement.query(By.css(VERTICAL_SCROLLER)).componentInstance;
            expect(scrollComponent.scrollAmount).toBe(0);
            expect(scrollComponent.destroyed).toBeFalsy();

            displayContainer = fix.nativeElement.querySelector(DISPLAY_CONTAINER);
            const firstInnerDisplayContainer = displayContainer.children[0];
            expect(firstInnerDisplayContainer.children[0].textContent).toBe('0');
        });
    });

    describe('on create new instance', () => {
        let fix: ComponentFixture<VerticalVirtualCreateComponent>;

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    VerticalVirtualCreateComponent
                ]
            }).compileComponents();
        });

        beforeEach(() => {
            fix = TestBed.createComponent(VerticalVirtualCreateComponent);
            fix.componentInstance.data = dg.generateVerticalData(fix.componentInstance.cols);
            fix.componentRef.hostView.detectChanges();
            fix.detectChanges();
        });

        it('should reset scroll position if new component is created.', async () => {
            const scrollComponent = fix.debugElement.query(By.css(VERTICAL_SCROLLER)).componentInstance;
            expect(scrollComponent.scrollAmount).toBe(0);
            expect(scrollComponent.destroyed).toBeFalsy();

            scrollComponent.nativeElement.scrollTop = 500;
            fix.detectChanges();
            await nextFrame();
            fix.detectChanges();
            expect(scrollComponent.scrollAmount).toBe(500);

            fix.componentInstance.exists = true;
            fix.detectChanges();
            await wait();
            const secondForOf = fix.componentInstance.secondForOfDir;
            expect(secondForOf.state.startIndex).toBe(0);
        });
    });

    describe('server platform', () => {
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [HorizontalVirtualComponent],
                providers: [{
                    provide: PlatformUtil,
                    useFactory: () => Object.assign(new PlatformUtil(), { isBrowser: false })
                }]
            }).compileComponents();
        });

        it('should render horizontally virtualized items without reading computed styles', () => {
            // Computed styles are not available during server-side rendering
            vi.spyOn(window, 'getComputedStyle').mockImplementation(() => {
                throw new ReferenceError('window is not defined');
            });
            const fix = TestBed.createComponent(HorizontalVirtualComponent);
            dg.generateData(300, 5, fix.componentInstance);
            fix.detectChanges();

            const rows = fix.nativeElement.querySelectorAll(DISPLAY_CONTAINER);
            expect(rows.length).toBe(5);
            expect(rows[1].children[1].textContent).toBe(fix.componentInstance.data[1]['1'].toString());
        });
    });
});

class DataGenerator {
    public verticalData: any[] = [];
    public data300x50000: any[] = [];
    public cols300: any[] = [];

    constructor() { }

    public generateVerticalData(cols) {
        if (this.verticalData.length !== 0) {
            return this.verticalData;
        }
        const dummyData = [];
        for (let i = 0; i < 50000; i++) {
            const obj = {};
            for (let j = 0; j < cols.length; j++) {
                const col = cols[j].field;
                obj[col] = 10 * i * j;
            }
            dummyData.push(obj);
        }

        return this.verticalData = dummyData;
    }

    public generateData(numCols: number, numRows: number, instance?) {
        const dummyData = [];
        const cols = [];
        for (let j = 0; j < numCols; j++) {
            cols.push({
                field: j.toString(),
                width: j % 8 < 2 ? 100 : Math.floor((j % 6 + 0.25) * 125)
            });
        }

        for (let i = 0; i < numRows; i++) {
            const obj = {};
            for (let j = 0; j < cols.length; j++) {
                const col = cols[j].field;
                obj[col] = 10 * i * j;
            }
            dummyData.push(obj);
        }

        if (instance) {
            instance.cols = cols;
            instance.data = dummyData;
        } else {
            return { data: dummyData, cols };
        }
    }

    public generateData300x50000(instance) {
        if (this.data300x50000.length !== 0) {
            instance.cols = this.cols300;
            instance.data = this.data300x50000;
        } else {
            const result = this.generateData(300, 50000);
            this.data300x50000 = result.data;
            this.cols300 = result.cols;

            instance.cols = this.cols300;
            instance.data = this.data300x50000;
        }
    }
}

/** igxFor for testing */
@Directive({
    selector: '[igxForTest]',
    standalone: true
})
export class TestIgxForOfDirective<T> extends IgxForOfDirective<T> {
    public viewContainer: ViewContainerRef;
    public template: TemplateRef<NgForOfContext<T>>;
    public differs: IterableDiffers;
    public changeDet: ChangeDetectorRef;
    public zone: NgZone;
    protected syncService: IgxForOfScrollSyncService;

    public scrStepArray = [];
    public scrTopArray = [];

    public override onScroll(evt) {
        const ind = this.scrTopArray.length - 1;
        const prevScrTop = ind < 0 ? 0 : this.scrTopArray[ind];
        this.scrTopArray.push(evt.target.scrollTop);
        const calcScrollStep = evt.target.scrollTop - prevScrTop;
        this.scrStepArray.push(calcScrollStep);
        super.onScroll(evt);
    }

    public testOnScroll(target) {
        const event = new Event('scroll');
        Object.defineProperty(event, 'target', { value: target, enumerable: true });
        super.onScroll(event);
    }

    public testOnHScroll(target) {
        const event = new Event('scroll');
        Object.defineProperty(event, 'target', { value: target, enumerable: true });
        super.onHScroll(event);
    }

    public testCalculateChunkSize(): number {
        return super._calculateChunkSize();
    }

    public testInitHCache(cols: any[]): number {
        return super.initSizesCache(cols);
    }

    public testGetHorizontalScroll(viewref, nodeName) {
        return super.getElement(viewref, nodeName);
    }

    public testGetHorizontalIndexAt(left, set) {
        super.getIndexAt(left, set);
    }

    public testGetNodeSize(node: Element): number {
        return super.getNodeSize(node, 0);
    }

    public testGetBorder(node: Element, dimension: string): number {
        return super.getBorder(node, dimension);
    }

    public testGetViewObservedNode(view: any): Element | null {
        return super.getViewObservedNode(view);
    }

    public testRemoveLastElem(): void {
        super.removeLastElem();
    }

    public testSetEmbeddedViews(views: any[]): void {
        this._embeddedViews = views;
    }

    public testSetViewObserver(observer: ResizeObserver): void {
        this.viewObserver = observer;
    }
}

/** Empty virtualized component */
@Component({
    template: `
        <span #container>
            <ng-template igxForTest [igxForOf]="data"></ng-template>
        </span>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective]
})
export class EmptyVirtualComponent {

    @ViewChild('container', { static: true })
    public container;
    public data = [];
}


/** Both vertically and horizontally virtualized component */
@Component({
    template: `
        <div #container [style.width]='width' [style.height]='height' [style.position]="'relative'">
            <ng-template #scrollContainer igxForTest let-rowData [igxForOf]="data"
                [igxForScrollOrientation]="'vertical'"
                [igxForContainerSize]='height'
                [igxForItemSize]='"50px"'>
                <div [style.display]="'flex'" [style.height]="'50px'">
                    <ng-template #childContainer igxForTest let-col [igxForOf]="cols"
                        [igxForScrollOrientation]="'horizontal'"
                        [igxForScrollContainer]="parentVirtDir"
                        [igxForContainerSize]='width'>
                            <div [style.min-width]='col.width + "px"'>{{rowData[col.field]}}</div>
                    </ng-template>
                </div>
            </ng-template>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective]
})
export class VirtualComponent {
    @ViewChild('container', { read: ViewContainerRef, static: true })
    public container: ViewContainerRef;

    @ViewChild('scrollContainer', { read: TestIgxForOfDirective, static: true })
    public parentVirtDir: TestIgxForOfDirective<any>;

    @ViewChildren('childContainer', { read: TestIgxForOfDirective })
    public childVirtDirs: QueryList<TestIgxForOfDirective<any>>;

    public width = '800px';
    public height = '400px';
    public cols = [];
    public data = [];

    public scrollTop(newScrollTop) {
        const verticalScrollbar = this.container.element.nativeElement.querySelector('igx-virtual-helper');
        verticalScrollbar.scrollTop = newScrollTop;

        this.parentVirtDir.testOnScroll(verticalScrollbar);
    }

    public scrollLeft(newScrollLeft) {
        const horizontalScrollbar = this.container.element.nativeElement.querySelector('igx-horizontal-virtual-helper');
        horizontalScrollbar.scrollLeft = newScrollLeft;

        this.childVirtDirs.forEach((item) => {
            item.testOnHScroll(horizontalScrollbar);
        });
    }

    public isVerticalScrollbarVisible() {
        const verticalScrollbar = this.container.element.nativeElement.querySelector('igx-virtual-helper');
        /**
         * Due to current implementation the height is set explicitly.
         * That's why we check if the content is bigger than the vertical scrollbar height
         */
        return verticalScrollbar.offsetHeight < verticalScrollbar.children[0].offsetHeight;
    }

    public isHorizontalScrollbarVisible() {
        const horizontalScrollbar = this.container.element.nativeElement.querySelector('igx-horizontal-virtual-helper');
        /**
         * The element height is set explicitly via CSS, so it is always present.
         * Visibility is determined by whether the virtual content is wider than the helper.
         */
        return horizontalScrollbar.clientWidth < horizontalScrollbar.children[0].offsetWidth;
    }
}

/** Only vertically virtualized component */
@Component({
    template: `
        <div #container [style.width]='width' [style.height]='height'>
            <ng-template #scrollContainer igxForTest let-rowData [igxForOf]="data"
                [igxForScrollOrientation]="'vertical'"
                [igxForContainerSize]='height'
                [igxForItemSize]='itemSize'
                [igxForInitialChunkSize]='initialChunkSize'>
                <div [style.display]="'flex'"
                    [style.height]="rowData.height || itemSize || '50px'"
                    [style.margin-top]="rowData.margin || '0px'">
                    <div [style.min-width]=cols[0].width>{{rowData['1']}}</div>
                    <div [style.min-width]=cols[1].width>{{rowData['2']}}</div>
                    <div [style.min-width]=cols[2].width>{{rowData['3']}}</div>
                    <div [style.min-width]=cols[3].width>{{rowData['4']}}</div>
                    <div [style.min-width]=cols[4].width>{{rowData['5']}}</div>
                </div>
            </ng-template>
        </div>
    `,
    selector: 'igx-vertical-virtual',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective]
})
export class VerticalVirtualComponent extends VirtualComponent {
    public override width = '450px';
    public override height = '300px';
    public override cols = [
        { field: '1', width: '150px' },
        { field: '2', width: '70px' },
        { field: '3', width: '50px' },
        { field: '4', width: '80px' },
        { field: '5', width: '100px' }
    ];
    public override data = [];
    public itemSize = '50px';
    public initialChunkSize;
}

@Component({
    template: `
        @if (exists) {
            <div #container [style.width]='width' [style.height]='height'>
                <ng-template #scrollContainer igxForTest let-rowData [igxForOf]="data"
                    [igxForScrollOrientation]="'vertical'"
                    [igxForContainerSize]='height'
                    [igxForItemSize]='itemSize'>
                    <div [style.display]="'flex'" [style.height]="rowData.height || itemSize || '50px'">
                        <div [style.min-width]=cols[0].width>{{rowData['1']}}</div>
                        <div [style.min-width]=cols[1].width>{{rowData['2']}}</div>
                        <div [style.min-width]=cols[2].width>{{rowData['3']}}</div>
                        <div [style.min-width]=cols[3].width>{{rowData['4']}}</div>
                        <div [style.min-width]=cols[4].width>{{rowData['5']}}</div>
                    </div>
                </ng-template>
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective]
})
export class VerticalVirtualDestroyComponent extends VerticalVirtualComponent {
    public exists = true;
}

@Component({
    template: `
    <div #container [style.width]='width' [style.height]='height'>
        <ng-template #scrollContainer igxFor let-rowData [igxForOf]="data"
            [igxForScrollOrientation]="'vertical'"
            [igxForContainerSize]='height'
            [igxForItemSize]='itemSize'>
            <div [style.display]="'flex'" [style.height]="rowData.height || itemSize || '50px'">
                <div [style.min-width]=cols[0].width>{{rowData['1']}}</div>
                <div [style.min-width]=cols[1].width>{{rowData['2']}}</div>
                <div [style.min-width]=cols[2].width>{{rowData['3']}}</div>
                <div [style.min-width]=cols[3].width>{{rowData['4']}}</div>
                <div [style.min-width]=cols[4].width>{{rowData['5']}}</div>
            </div>
        </ng-template>
    </div>
    @if (exists) {
        <div #container [style.width]='width' [style.height]='height'>
            <ng-template #scrollContainer2 igxFor let-rowData [igxForOf]="data"
                [igxForScrollOrientation]="'vertical'"
                [igxForContainerSize]='height'
                [igxForItemSize]='itemSize'>
                <div [style.display]="'flex'" [style.height]="rowData.height || itemSize || '50px'">
                    <div [style.min-width]=cols[0].width>{{rowData['1']}}</div>
                    <div [style.min-width]=cols[1].width>{{rowData['2']}}</div>
                    <div [style.min-width]=cols[2].width>{{rowData['3']}}</div>
                    <div [style.min-width]=cols[3].width>{{rowData['4']}}</div>
                    <div [style.min-width]=cols[4].width>{{rowData['5']}}</div>
                </div>
            </ng-template>
        </div>
    }
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxForOfDirective]
})
export class VerticalVirtualCreateComponent extends VerticalVirtualComponent {
    @ViewChild('scrollContainer2', { read: IgxForOfDirective, static: false })
    public secondForOfDir: IgxForOfDirective<any>;

    public exists = false;
}

/** Only horizontally virtualized component */
@Component({
    template: `
        <div [style.width]='width'>
            <div #container
                [style.width]='"calc(100% - 18px)"'
                [style.height]='"calc(100% - 18px)"'
                [style.overflow]='"hidden"'
                [style.float]='"left"'
                [style.position]='"relative"'>
                @for (rowData of data; track rowData) {
                    <div [style.display]="'flex'" [style.height]="'50px'">
                        <ng-template #childContainer igxForTest let-col [igxForOf]="cols"
                            [igxForScrollOrientation]="'horizontal'"
                            [igxForScrollContainer]="parentVirtDir"
                            [igxForContainerSize]='width'>
                            <div [style.min-width]='col.width + "px"'>{{rowData[col.field]}}</div>
                        </ng-template>
                    </div>
                }
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective]
})
export class HorizontalVirtualComponent extends VirtualComponent {
    public override width = '800px';
    public override height = '400px';
    public override cols = [];
    public override data = [];
}

/** Only vertically virtualized component */
@Component({
    template: `
        <div #container [style.height]='height'>
            <ng-template #scrollContainer igxForTest let-rowData [igxForOf]="data"
            [igxForScrollOrientation]="'vertical'"
                [igxForContainerSize]='height'
                [igxForItemSize]='"50px"'>
                <div [style.display]="'flex'" [style.height]="'50px'">
                    {{rowData}}
                </div>
            </ng-template>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective]
})
export class VirtualVariableSizeComponent {
    @ViewChild('container', { static: true })
    public container;

    @ViewChild('scrollContainer', { read: TestIgxForOfDirective, static: true })
    public parentVirtDir: TestIgxForOfDirective<any>;

    public height = '0px';
    public data = [];

    public generateData(count) {
        const dummyData = [];
        for (let i = 0; i < count; i++) {
            dummyData.push(10 * i);
        }
        return dummyData;
    }
}

/** Vertically virtualized component with no initial data */
@Component({
    template: `
        <div #container [style.width]='width' [style.height]='height'>
            <ng-template #scrollContainer let-rowData [igxForOf]="data" igxForTest
                [igxForScrollOrientation]="'vertical'"
                [igxForContainerSize]='height'
                [igxForItemSize]='"50px"'>
                <div [style.display]="'flex'" [style.height]="'50px'">
                    {{rowData['1']}}
                </div>
            </ng-template>
        </div>
    `,
    selector: 'igx-vertical-virtual-no-data',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective]
})
export class VerticalVirtualNoDataComponent extends VerticalVirtualComponent {
}

@Injectable()
export class LocalService {
    public records: Observable<any[]>;
    public count: Observable<number>;
    private _records: BehaviorSubject<any[]>;
    private dataStore: any[];
    private _count: BehaviorSubject<number>;

    constructor() {
        this.dataStore = [];
        this._records = new BehaviorSubject([]);
        this.records = this._records.asObservable();
        this._count = new BehaviorSubject(null);
        this.count = this._count.asObservable();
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

    public getCount() {
        const count = 1000;
        this._count.next(count);
    }

    public generateData(start, end) {
        const dummyData = [];
        for (let i = start; i < end; i++) {
            dummyData.push(10 * i);
        }
        return dummyData;
    }
}

/** Vertically virtualized component with remote virtualization */
@Component({
    template: `
        <div #container [style.height]='height'>
            <ng-template #scrollContainer let-rowData [igxForOf]="data | async" igxForTest
                [igxForScrollOrientation]="'vertical'"
                [igxForContainerSize]='height'
                [igxForItemSize]='"50px"'
                (chunkPreload)="dataLoading($event)">
                <div [style.display]="'flex'" [style.height]="'50px'">
                    {{rowData}}
                </div>
            </ng-template>
        </div>
    `,
    providers: [LocalService],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective, AsyncPipe]
})
export class RemoteVirtualizationComponent implements OnInit, AfterViewInit {
    private localService = inject(LocalService);

    @ViewChild('scrollContainer', { read: TestIgxForOfDirective, static: true })
    public parentVirtDir: TestIgxForOfDirective<any>;

    @ViewChild('container', { read: ViewContainerRef, static: true })
    public container: ViewContainerRef;

    public height = '500px';
    public data;
    public ngOnInit(): void {
        this.data = this.localService.records;
    }

    public ngAfterViewInit() {
        this.localService.getData(this.parentVirtDir.state, (count) => {
            this.parentVirtDir.totalItemCount = count;
        });
    }

    public dataLoading(evt) {
        this.localService.getData(evt, () => {
            this.parentVirtDir.cdr.detectChanges();
        });
    }
}

@Component({
    template: `
        <div #container [style.height]='height'>
            <ng-template #scrollContainer let-rowData [igxForOf]="data | async" igxForTest
                [igxForTotalItemCount]="count | async"
                [igxForContainerSize]='height'
                [igxForItemSize]='"50px"'
                (chunkPreload)="dataLoading($event)">
                <div [style.display]="'flex'" [style.height]="'50px'">
                    {{rowData}}
                </div>
            </ng-template>
        </div>
    `,
    providers: [LocalService],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective, AsyncPipe]
})
export class RemoteVirtCountComponent implements OnInit, AfterViewInit {
    private localService = inject(LocalService);

    @ViewChild('scrollContainer', { read: TestIgxForOfDirective, static: true })
    public parentVirtDir: TestIgxForOfDirective<any>;

    @ViewChild('container', { read: ViewContainerRef, static: true })
    public container: ViewContainerRef;

    public height = '500px';
    public data;
    public count: Observable<number>;
    public ngOnInit(): void {
        this.data = this.localService.records;
        this.count = this.localService.count;
    }

    public ngAfterViewInit() {
        this.localService.getCount();
        this.localService.getData(this.parentVirtDir.state);
    }

    public dataLoading(evt) {
        this.localService.getData(evt, () => {
            this.parentVirtDir.cdr.detectChanges();
        });
    }
}

@Component({
    template: `
    <div class="container">
        <ng-template igxForTest
            let-item [igxForOf]="items"
            [igxForScrollOrientation]="'horizontal'"
            [igxForContainerSize]='width'
            [igxForItemSize]='itemSize'>
                <div class="forOfElement" #child>{{item.text}}</div>
        </ng-template>
    </div>
    `,
    styles: [`.container {
        display: flex;
        flex-flow: column;
        position: relative;
        width: 300px;
        height: 300px;
        overflow: hidden;
        border: 1px solid #000;
    }`, `.forOfElement {
        flex: 0 0 60px;
        border-right: 1px solid #888;
    }`],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TestIgxForOfDirective]
})

export class NoWidthAndHeightComponent {
    @ViewChildren('child')
    public childVirtDirs: QueryList<any>;

    public items = [];
    public width = '300px';
    public itemSize = 60;
    public height = '300px';

    constructor() {
        for (let i = 0; i < 100; i++) {
            this.items.push({ text: i + '' });
        }
    }
}

@Component({
    template: `
    <div class='container'>
        <ng-template igxFor let-item [igxForOf]="data" #virtDirVertical
            [igxForScrollOrientation]="'vertical'"
            [igxForContainerSize]='"500px"'
            let-rowIndex="index"
            let-odd="odd"
            let-even="even"
            let-first="first"
            let-last="last">

            <div #markupItem
                [ngClass]="{
                    first: first,
                    last: last,
                    even: even,
                    odd: odd
                }">
                    {{rowIndex}} : {{item.text}}
            </div>
        </ng-template>
    </div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxForOfDirective, NgClass]
})
export class LocalVariablesComponent {
    public data = [];

    constructor() {
        for (let i = 0; i < 100; i++) {
            this.data.push({ text: i + '' });
        }
    }
}


@Pipe({
    name: "customSlice",
    standalone: true
})
export class CustomSlicePipe implements PipeTransform {
    public transform(value: any[], start: number, end: number): any[] {
        return value.slice(start, end);
    }
}

@Component({
    template: `
    <div class='container'>
        <div #markupItem
            *igxFor="let item of data | customSlice:0:50 as localData; index as rowIndex; scrollOrientation: 'vertical'; containerSize: '500px'">
            {{rowIndex}} : {{item.text}} : {{localData[rowIndex].text}}
        </div>
    </div>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxForOfDirective, CustomSlicePipe]
})
export class LocalVariablesAsComponent {
    public data = [];

    constructor() {
        for (let i = 0; i < 100; i++) {
            this.data.push({ text: i + '' });
        }
    }
}
