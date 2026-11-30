import type { Mock } from "vitest";
import { Component, ViewChild, OnInit, ElementRef, ViewChildren, QueryList, ChangeDetectorRef, DOCUMENT, ChangeDetectionStrategy, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { IgxToggleActionDirective, IgxToggleDirective } from '../../../directives/src/directives/toggle/toggle.directive';
import { IgxDropDownItemComponent } from './drop-down-item.component';
import { IgxDropDownComponent, IgxDropDownItemNavigationDirective } from './public_api';
import { ISelectionEventArgs } from './drop-down.common';
import { IgxVirtualItemDirective, IgxVirtualScrollComponent, VirtualDataWindow } from 'igniteui-angular/virtual-scroll';
import { createDropDownVirtualization, IgxDropDownVirtualization } from './drop-down-virtualization';
import { IgxTabContentComponent, IgxTabHeaderComponent, IgxTabItemComponent, IgxTabsComponent } from 'igniteui-angular/tabs';
import { UIInteractions, frames, nextFrame } from '../../../test-utils/ui-interactions.spec';
import { advance, useFakeClock } from '../../../test-utils/helper-utils.spec';
import { CancelableEventArgs, IBaseCancelableBrowserEventArgs, THEME_TOKEN } from 'igniteui-angular/core';
import { take } from 'rxjs/operators';
import { IgxDropDownGroupComponent } from './drop-down-group.component';
import { IgxForOfDirective } from '../../../directives/src/directives/for-of/for_of.directive';
import { IgxDropDownItemBaseDirective } from './drop-down-item.base';
import { IgxSelectionAPIService } from 'igniteui-angular/core';
import { IgxButtonDirective } from '../../../directives/src/directives/button/button.directive';
import { ConnectedPositioningStrategy, HorizontalAlignment, OverlaySettings, VerticalAlignment } from 'igniteui-angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';

const CSS_CLASS_LIST = 'igx-drop-down';
const CSS_CLASS_SCROLL = 'igx-drop-down__list-scroll';
const CSS_CLASS_ITEM = 'igx-drop-down__item';
const CSS_CLASS_INNER_SPAN = 'igx-drop-down__inner';
const CSS_CLASS_GROUP_ITEM = 'igx-drop-down__group';
const CSS_CLASS_FOCUSED = 'igx-drop-down__item--focused';
const CSS_CLASS_SELECTED = 'igx-drop-down__item--selected';
const CSS_CLASS_DISABLED = 'igx-drop-down__item--disabled';
const CSS_CLASS_HEADER = 'igx-drop-down__header';
const CSS_CLASS_TABS = '.igx-tab-header';

/** Content resize throttle of igxFor (`throttleTime(40)` in for_of.directive.ts). */
const CONTENT_RESIZE_THROTTLE = 40;

/**
 * Waits for igxFor to remeasure its items after a content resize: two frames let the ResizeObserver
 * report (it runs after layout), then the fake clock passes the resize throttle.
 */
const remeasure = async (fix: ComponentFixture<unknown>) => {
    await frames(2);
    await advance(fix, CONTENT_RESIZE_THROTTLE);
};

describe('IgxDropDown ', () => {
    let fixture;
    let dropdown: IgxDropDownComponent;
    describe('Unit tests', () => {
        const data = [
            { value: 'Item0', index: 0 } as IgxDropDownItemComponent,
            { value: 'Item1', index: 1 } as IgxDropDownItemComponent,
            { value: 'Item2', index: 2 } as IgxDropDownItemComponent,
            { value: 'Item3', index: 3 } as IgxDropDownItemComponent,
            { value: 'Item4', index: 4 } as IgxDropDownItemComponent,
            { value: 'Item5', index: 5 } as IgxDropDownItemComponent
        ];
        const mockSelection: {
            [key: string]: Mock;
        } = {
            get: vi.fn().mockName("IgxSelectionAPIService.get"),
            set: vi.fn().mockName("IgxSelectionAPIService.set"),
            add_items: vi.fn().mockName("IgxSelectionAPIService.add_items"),
            select_items: vi.fn().mockName("IgxSelectionAPIService.select_items"),
            delete: vi.fn().mockName("IgxSelectionAPIService.delete")
        };
        const mockCdr = {
            markForCheck: vi.fn().mockName("ChangeDetectorRef.markForCheck"),
            detectChanges: vi.fn().mockName("ChangeDetectorRef.detectChanges")
        };
        mockSelection.get.mockReturnValue(new Set([]));
        const virtualization = {
            itemAt: (index: number) => data[index],
            isIndexLoaded: (index: number) => Number.isInteger(index) && index >= 0 && index < data.length,
            disconnect: () => { }
        };
        const mockDocument = {
            'defaultView': { getComputedStyle: () => null }
        };

        beforeEach(async () => {
            await TestBed.configureTestingModule({
                providers: [
                    { provide: ElementRef, useValue: { nativeElement: null } },
                    { provide: ChangeDetectorRef, useValue: mockCdr },
                    { provide: DOCUMENT, useValue: mockDocument },
                    IgxSelectionAPIService,
                    IgxDropDownComponent
                ]
            }).compileComponents();

            dropdown = TestBed.inject(IgxDropDownComponent);
        });
        it('should notify when selection has changed', () => {
            (dropdown as any).virtualization = virtualization;
            vi.spyOn(dropdown, 'items', 'get').mockReturnValue(data);
            vi.spyOn(dropdown.selectionChanging, 'emit');

            dropdown.selectItem(data[0]);
            expect(dropdown.selectedItem).toEqual(data[0]);
            expect(dropdown.selectionChanging.emit).toHaveBeenCalledTimes(1);

            dropdown.selectItem(data[4]);
            expect(dropdown.selectedItem).toEqual(data[4]);
            expect(dropdown.selectionChanging.emit).toHaveBeenCalledTimes(2);
        });
        it('should fire selectionChanging with correct args', () => {
            (dropdown as any).virtualization = virtualization;
            vi.spyOn(dropdown, 'items', 'get').mockReturnValue(data);
            vi.spyOn(dropdown.selectionChanging, 'emit');

            const selectionArgs: ISelectionEventArgs = {
                newSelection: dropdown.items[1],
                oldSelection: null,
                cancel: false,
                owner: dropdown
            };
            dropdown.selectItem(data[1]);
            expect(dropdown.selectionChanging.emit).toHaveBeenCalledWith(selectionArgs);

            const newSelectionArgs: ISelectionEventArgs = {
                newSelection: dropdown.items[4],
                oldSelection: dropdown.items[1],
                cancel: false,
                owner: dropdown
            };
            dropdown.selectItem(data[4]);
            expect(dropdown.selectionChanging.emit).toHaveBeenCalledWith(newSelectionArgs);
        });
        it('should notify when selection is cleared', () => {
            (dropdown as any).virtualization = virtualization;
            vi.spyOn(dropdown, 'items', 'get').mockReturnValue(data);
            vi.spyOn(dropdown.selectionChanging, 'emit');
            vi.spyOn(dropdown.closed, 'emit');

            dropdown.selectItem(data[1]);
            const selected = dropdown.selectedItem;
            expect(dropdown.selectedItem).toEqual(data[1]);
            expect(dropdown.selectionChanging.emit).toHaveBeenCalledTimes(1);
            let args: ISelectionEventArgs = {
                oldSelection: null,
                newSelection: data[1],
                cancel: false,
                owner: dropdown
            };
            expect(dropdown.selectionChanging.emit).toHaveBeenCalledWith(args);

            dropdown.clearSelection();
            expect(dropdown.selectedItem).toBeNull();
            expect(dropdown.selectionChanging.emit).toHaveBeenCalledTimes(2);
            args = {
                oldSelection: selected,
                newSelection: null,
                cancel: false,
                owner: dropdown
            };
            expect(dropdown.selectionChanging.emit).toHaveBeenCalledWith(args);
        });
        it('setSelectedItem should return selected item', () => {
            (dropdown as any).virtualization = virtualization;
            vi.spyOn(dropdown, 'items', 'get').mockReturnValue(data);

            expect(dropdown.selectedItem).toBeNull();

            dropdown.setSelectedItem(3);
            const selectedItem = dropdown.selectedItem;
            expect(selectedItem).toBeTruthy();
            expect(selectedItem.index).toEqual(3);
            expect(selectedItem.value).toBe(data[3]);
        });
        it('setSelectedItem should return null when selection is cleared', () => {
            (dropdown as any).virtualization = virtualization;
            vi.spyOn(dropdown, 'items', 'get').mockReturnValue(data);

            dropdown.setSelectedItem(3);
            expect(dropdown.selectedItem).toBeTruthy();
            expect(dropdown.selectedItem.index).toEqual(3);
            expect(dropdown.selectedItem.value).toBe(data[3]);

            dropdown.clearSelection();
            expect(dropdown.selectedItem).toBeNull();
        });
        it('toggle should call open method when dropdown is collapsed', () => {
            (dropdown as any).virtualization = virtualization;
            vi.spyOn(dropdown, 'items', 'get').mockReturnValue(data);
            vi.spyOn(dropdown, 'collapsed', 'get').mockReturnValue(true);
            vi.spyOn(dropdown, 'open').mockImplementation(() => { });

            dropdown.toggle();
            expect(dropdown.open).toHaveBeenCalledTimes(1);
        });
        it('toggle should call close method when dropdown is opened', () => {
            (dropdown as any).virtualization = virtualization;
            const mockToggle = {
                open: vi.fn().mockName("IgxToggleDirective.open"),
                isClosing: false
            };
            (dropdown as any).toggleDirective = mockToggle;
            vi.spyOn(dropdown, 'items', 'get').mockReturnValue(data);
            vi.spyOn(dropdown, 'collapsed', 'get').mockReturnValue(false);
            vi.spyOn(dropdown, 'close').mockImplementation(() => { });

            dropdown.toggle();
            expect(dropdown.close).toHaveBeenCalledTimes(1);
        });
        it('should remove selection on destroy', () => {
            const selectionService = TestBed.inject(IgxSelectionAPIService);
            const selectionDeleteSpy = vi.spyOn(selectionService, 'delete');
            dropdown.ngOnDestroy();
            expect(selectionDeleteSpy).toHaveBeenCalled();
        });
    });
    describe('User interaction tests', () => {
        describe('Selection & key navigation', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        IgxDropDownTestComponent
                    ]
                }).compileComponents();
            });
            beforeEach(() => {
                fixture = TestBed.createComponent(IgxDropDownTestComponent);
                fixture.detectChanges();
                dropdown = fixture.componentInstance.dropdown;
            });
            it('should toggle drop down on open/close methods call', async () => {
                vi.spyOn(dropdown, 'onToggleOpening');
                vi.spyOn(dropdown, 'onToggleOpened');
                vi.spyOn(dropdown, 'onToggleClosing');
                vi.spyOn(dropdown, 'onToggleClosed');

                expect(dropdown.collapsed).toBeTruthy();
                dropdown.open();
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.collapsed).toBeFalsy();
                expect(dropdown.onToggleOpening).toHaveBeenCalledTimes(1);
                expect(dropdown.onToggleOpened).toHaveBeenCalledTimes(1);

                dropdown.close();
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.collapsed).toBeTruthy();
                expect(dropdown.onToggleClosing).toHaveBeenCalledTimes(1);
                expect(dropdown.onToggleClosed).toHaveBeenCalledTimes(1);
            });
            it('#3810 - should not emit events when calling open on opened dropdown', async () => {
                vi.spyOn(dropdown.opening, 'emit');
                vi.spyOn(dropdown.opened, 'emit');

                dropdown.open();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(dropdown.opening.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.opened.emit).toHaveBeenCalledTimes(1);

                dropdown.open();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(dropdown.opening.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.opened.emit).toHaveBeenCalledTimes(1);
            });
            it('should use default overlay settings if none are provided', () => {
                const toggle: IgxToggleDirective = (dropdown as any).toggleDirective;

                vi.spyOn(toggle, 'open');

                dropdown.open();
                fixture.detectChanges();
                expect(toggle.open).toHaveBeenCalledTimes(1);

                const appliedSettings = vi.mocked((toggle.open as Mock)).mock.lastCall[0];
                expect(appliedSettings.closeOnOutsideClick).toBe(true);
                expect(appliedSettings.modal).toBe(false);
                expect(appliedSettings.positionStrategy instanceof ConnectedPositioningStrategy).toBe(true);

                const positionStrategy = appliedSettings.positionStrategy as ConnectedPositioningStrategy;
                expect(positionStrategy.settings.horizontalStartPoint).toBe(HorizontalAlignment.Left);
                expect(positionStrategy.settings.verticalStartPoint).toBe(VerticalAlignment.Bottom);
                expect(positionStrategy.settings.horizontalDirection).toBe(HorizontalAlignment.Right);
                expect(positionStrategy.settings.verticalDirection).toBe(VerticalAlignment.Bottom);
            });
            it('should apply custom overlay settings if provided', () => {
                const toggle: IgxToggleDirective = (dropdown as any).toggleDirective;
                const customOverlaySettings: OverlaySettings = {
                    closeOnOutsideClick: false,
                    modal: true,
                    positionStrategy: new ConnectedPositioningStrategy({
                        horizontalStartPoint: HorizontalAlignment.Right,
                        verticalStartPoint: VerticalAlignment.Top,
                        horizontalDirection: HorizontalAlignment.Left,
                        verticalDirection: VerticalAlignment.Top
                    })
                };

                vi.spyOn(toggle, 'open');

                dropdown.open(customOverlaySettings);
                fixture.detectChanges();
                expect(toggle.open).toHaveBeenCalledTimes(1);

                const appliedSettings = vi.mocked((toggle.open as Mock)).mock.lastCall[0];
                expect(appliedSettings.closeOnOutsideClick).toBe(customOverlaySettings.closeOnOutsideClick);
                expect(appliedSettings.modal).toBe(customOverlaySettings.modal);
                expect(appliedSettings.positionStrategy instanceof ConnectedPositioningStrategy).toBe(true);

                const positionStrategy = appliedSettings.positionStrategy as ConnectedPositioningStrategy;
                expect(positionStrategy.settings.horizontalStartPoint).toBe(HorizontalAlignment.Right);
                expect(positionStrategy.settings.verticalStartPoint).toBe(VerticalAlignment.Top);
                expect(positionStrategy.settings.horizontalDirection).toBe(HorizontalAlignment.Left);
                expect(positionStrategy.settings.verticalDirection).toBe(VerticalAlignment.Top);
            });
            it('#2798 - should allow canceling of open/close through opening/closing events', async () => {
                const toggle: IgxToggleDirective = (dropdown as any).toggleDirective;
                const onOpeningSpy = vi.spyOn(dropdown.opening, 'emit');
                const onOpenedSpy = vi.spyOn(dropdown.opened, 'emit');
                vi.spyOn(dropdown.closing, 'emit');
                vi.spyOn(dropdown.closed, 'emit');

                dropdown.closing.pipe(take(1)).subscribe((e: CancelableEventArgs) => e.cancel = true);

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(dropdown.opening.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.opened.emit).toHaveBeenCalledTimes(1);

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(dropdown.closing.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.closed.emit).toHaveBeenCalledTimes(0);

                toggle.close();
                fixture.detectChanges();
                onOpeningSpy.mockClear();
                onOpenedSpy.mockClear();

                dropdown.opening.pipe(take(1)).subscribe((e: CancelableEventArgs) => e.cancel = true);
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.opening.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.opened.emit).toHaveBeenCalledTimes(0);
            });
            it('should select item by SPACE/ENTER keys', async () => {
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                let focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(0);
                expect(dropdown.collapsed).toEqual(false);

                let dropdownElement = fixture.debugElement.query(By.css('igx-drop-down'));
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem).toBeDefined();
                expect(focusedItem.componentInstance.itemIndex).toEqual(1);
                expect(dropdown.selectedItem).toBeFalsy();

                UIInteractions.triggerEventHandlerKeyDown('Space', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.selectedItem).toEqual(dropdown.items[1]);
                expect(dropdown.collapsed).toEqual(true);

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                dropdownElement = fixture.debugElement.query(By.css('igx-drop-down'));
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();

                UIInteractions.triggerEventHandlerKeyDown('Enter', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.collapsed).toEqual(true);
                expect(dropdown.selectedItem).toEqual(dropdown.items[2]);

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.collapsed).toEqual(false);
            });
            it('should close the dropdown and not change selection by pressing ESC key', async () => {
                vi.spyOn(dropdown.selectionChanging, 'emit');
                vi.spyOn(dropdown.opening, 'emit');
                vi.spyOn(dropdown.opened, 'emit');
                vi.spyOn(dropdown.closing, 'emit');
                vi.spyOn(dropdown.closed, 'emit');

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                let focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem).toBeDefined();

                const dropdownElement = fixture.debugElement.query(By.css('igx-drop-down'));
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', dropdownElement);
                fixture.detectChanges();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem).toBeDefined();
                expect(focusedItem.componentInstance.itemIndex).toEqual(1);

                UIInteractions.triggerEventHandlerKeyDown('Escape', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.collapsed).toEqual(true);
                expect(dropdown.opening.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.opened.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.selectionChanging.emit).toHaveBeenCalledTimes(0);
                expect(dropdown.closing.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.closed.emit).toHaveBeenCalledTimes(1);
            });
            it('should navigate through items using Up/Down/Home/End keys', async () => {
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                const dropdownElement = fixture.debugElement.query(By.css('igx-drop-down'));
                dropdownElement.triggerEventHandler('keydown', UIInteractions.getKeyboardEvent('keydown', 'ArrowDown'));
                await fixture.whenStable();
                fixture.detectChanges();
                let focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(1);

                UIInteractions.triggerEventHandlerKeyDown('End', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(14);

                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(13);

                UIInteractions.triggerEventHandlerKeyDown('Home', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(0);
            });
            it('should not change selection when setting it to non-existing item', async () => {
                dropdown.toggle();
                fixture.detectChanges();
                dropdown.setSelectedItem(0);
                fixture.detectChanges();
                let selectedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_SELECTED}`));
                expect(selectedItem.componentInstance.itemIndex).toEqual(0);

                dropdown.setSelectedItem(-4);
                fixture.detectChanges();
                expect(dropdown.items[0].selected).toBeTruthy();
                selectedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_SELECTED}`));
                expect(selectedItem.componentInstance.itemIndex).toEqual(0);

                dropdown.setSelectedItem(24);
                fixture.detectChanges();
                expect(dropdown.items[0].selected).toBeTruthy();
                selectedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_SELECTED}`));
                expect(selectedItem.componentInstance.itemIndex).toEqual(0);

                dropdown.setSelectedItem(5);
                fixture.detectChanges();
                expect(dropdown.items[5].selected).toBeTruthy();
                selectedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_SELECTED}`));
                expect(selectedItem.componentInstance.itemIndex).toEqual(5);

                // Verify selecting the already selected element is not affecting selection
                dropdown.setSelectedItem(5);
                fixture.detectChanges();
                expect(dropdown.items[5].selected).toBeTruthy();
                selectedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_SELECTED}`));
                expect(selectedItem.componentInstance.itemIndex).toEqual(5);
            });
            it('should report the selected state of the items with aria-selected', async () => {
                dropdown.toggle();
                fixture.detectChanges();
                dropdown.setSelectedItem(2);
                fixture.detectChanges();

                expect(dropdown.items.length).toBeGreaterThan(2);
                dropdown.items.forEach((item, index) =>
                    expect(item.element.nativeElement.getAttribute('aria-selected')).toEqual(String(index === 2)));
            });
            it('should focus the first enabled item by pressing HOME key', async () => {
                dropdown.items[0].disabled = true;
                dropdown.items[1].isHeader = true;
                dropdown.items[3].disabled = true;
                dropdown.items[4].isHeader = true;
                dropdown.items[7].disabled = true;
                dropdown.items[10].selected = true;
                fixture.detectChanges();
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();

                const selectedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_SELECTED}`));
                expect(selectedItem.componentInstance.itemIndex).toEqual(10);
                const dropdownElement = fixture.debugElement.query(By.css('igx-drop-down'));
                UIInteractions.triggerEventHandlerKeyDown('Home', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.items[1].focused).toBeTruthy();
                const focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(1);
            });
            it('should set isSelected via igxDropDownIteComponent', async () => {
                dropdown.toggle();
                fixture.detectChanges();
                expect(dropdown.selectedItem).toBeNull();

                const items = dropdown.items as IgxDropDownItemComponent[];
                items[2].selected = true;
                fixture.detectChanges();
                expect(items[2].selected).toBeTruthy();
                expect(dropdown.selectedItem.itemIndex).toEqual(2);

                items[1].selected = true;
                fixture.detectChanges();
                expect(items[2].selected).toBeFalsy();
                expect(items[1].selected).toBeTruthy();
                expect(dropdown.selectedItem.itemIndex).toEqual(1);

                dropdown.toggle();
                fixture.detectChanges();
                expect(dropdown.selectedItem.itemIndex).toEqual(1);
            });
            it('should not set isSelected via igxDropDownItemBase on header items', async () => {
                dropdown.items[0].disabled = true;
                dropdown.items[1].isHeader = true;
                dropdown.items[3].disabled = true;
                dropdown.items[4].isHeader = true;
                dropdown.items[7].disabled = true;
                dropdown.items[10].isHeader = true;
                fixture.detectChanges();
                dropdown.toggle();
                fixture.detectChanges();

                expect(dropdown.selectedItem).toBeNull();
                const items = dropdown.items as IgxDropDownItemComponent[];
                const headerItems = dropdown.headers as IgxDropDownItemComponent[];

                // Try to select header item
                headerItems[0].selected = true;
                fixture.detectChanges();
                expect(headerItems[0].selected).toBeFalsy();
                expect(dropdown.selectedItem).toBeNull();

                // Try to select disabled item
                items[2].selected = true;
                fixture.detectChanges();
                expect(items[2].selected).toBeTruthy();
                expect(dropdown.selectedItem.itemIndex).toEqual(2);

                // Try to select header item
                headerItems[1].selected = true;
                expect(headerItems[1].selected).toBeFalsy();
                expect(dropdown.selectedItem.itemIndex).toEqual(2);

                dropdown.toggle();
                fixture.detectChanges();
                expect(dropdown.selectedItem.itemIndex).toEqual(2);
            });
            it('should return the proper eventArgs if selection has been cancelled', async () => {
                vi.spyOn(dropdown.selectionChanging, 'emit');

                dropdown.toggle();
                fixture.detectChanges();

                let selectedItem = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`))[3];
                selectedItem.triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                fixture.detectChanges();
                const selectionArgs: ISelectionEventArgs = {
                    oldSelection: null,
                    newSelection: dropdown.items[3],
                    cancel: false,
                    owner: dropdown
                };
                expect(dropdown.selectionChanging.emit).toHaveBeenCalledWith(selectionArgs);

                dropdown.selectionChanging.pipe(take(1)).subscribe((e: CancelableEventArgs) => e.cancel = true);
                selectedItem = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`))[1];
                selectedItem.triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                fixture.detectChanges();
                const canceledSelectionArgs: ISelectionEventArgs = {
                    oldSelection: dropdown.items[3],
                    newSelection: dropdown.items[1],
                    cancel: true,
                    owner: dropdown
                };
                expect(dropdown.selectionChanging.emit).toHaveBeenCalledWith(canceledSelectionArgs);
            });
            it('should provide correct event argument when closing through keyboard', async () => {
                vi.spyOn(dropdown.closing, 'emit');
                const dropdownElement = fixture.debugElement.query(By.css('igx-drop-down'));

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                let focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem).toBeDefined();

                let eventArgs: IBaseCancelableBrowserEventArgs;
                dropdown.closing.pipe(take(1)).subscribe((args: IBaseCancelableBrowserEventArgs) => {
                    eventArgs = args;
                });

                UIInteractions.triggerEventHandlerKeyDown('escape', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.closing.emit).toHaveBeenCalledTimes(1);
                expect(eventArgs.event).toBeDefined();
                expect((eventArgs.event as KeyboardEvent).type).toEqual('keydown');
                expect((eventArgs.event as KeyboardEvent).key).toEqual('escape');

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem).toBeDefined();

                dropdown.closing.pipe(take(1)).subscribe((args: IBaseCancelableBrowserEventArgs) => {
                    eventArgs = args;
                });

                UIInteractions.triggerEventHandlerKeyDown('enter', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.closing.emit).toHaveBeenCalledTimes(2);
                expect(eventArgs.event).toBeDefined();
                expect((eventArgs.event as KeyboardEvent).type).toEqual('keydown');
                expect((eventArgs.event as KeyboardEvent).key).toEqual('enter');
            });
            it('should be able to change selection when manipulating ISelectionEventArgs', async () => {
                expect(dropdown.selectedItem).toEqual(null);
                dropdown.toggle();
                fixture.detectChanges();

                // Overwrite selection args
                let expectedSelected = dropdown.items[4];
                const calledSelected = dropdown.items[1];
                const subscription = dropdown.selectionChanging.subscribe((e: ISelectionEventArgs) => {
                    expect(e.newSelection).toEqual(calledSelected);
                    e.newSelection = expectedSelected;
                });
                dropdown.selectItem(calledSelected);
                expect(dropdown.selectedItem).toEqual(expectedSelected);

                // Clear selection
                expectedSelected = null;
                dropdown.selectItem(calledSelected);
                expect(dropdown.selectedItem).toEqual(expectedSelected);

                // Set header - error
                dropdown.toggle();
                fixture.detectChanges();

                expectedSelected = dropdown.items[4];
                dropdown.items[4].isHeader = true;

                vi.spyOn(dropdown, 'selectItem');
                expect(() => {
                    dropdown.selectItem(calledSelected);
                }).toThrow();

                // Set non-IgxDropDownItemBaseDirective
                expectedSelected = 7 as any;
                expect(() => {
                    dropdown.selectItem(calledSelected);
                }).toThrow();

                subscription.unsubscribe();
            });
            it('should not take focus when allowItemsFocus is set to false', async () => {
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                const focusedItem = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`))[0].nativeElement;
                expect(document.activeElement).toEqual(focusedItem);

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();

                dropdown.allowItemsFocus = false;
                await fixture.whenStable();
                fixture.detectChanges();

                const button = fixture.debugElement.query(By.css('button')).nativeElement;
                button.focus();
                button.click();
                await fixture.whenStable();
                fixture.detectChanges();
                expect(document.activeElement).toEqual(button);
            });
            it('should not be able to select disabled and header items', async () => {
                dropdown.items[2].isHeader = true;
                dropdown.items[4].disabled = true;
                fixture.detectChanges();

                dropdown.toggle();
                fixture.detectChanges();
                const currentItem = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_DISABLED}`))[0];
                const headerItem = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_HEADER}`))[0];
                expect(currentItem.componentInstance.itemIndex).toEqual(4);
                expect(headerItem.componentInstance).toEqual(dropdown.headers[0]);

                currentItem.triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                fixture.detectChanges();
                expect(dropdown.selectedItem).toBeNull();

                headerItem.triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                fixture.detectChanges();
                expect(dropdown.selectedItem).toBeNull();

                // clicking on header item should not close the drop down
                expect(dropdown.collapsed).toEqual(false);
            });
            it('should be possible to enable/disable items at runtime', async () => {
                dropdown.items[3].disabled = true;
                dropdown.items[7].disabled = true;
                dropdown.items[11].disabled = true;
                fixture.detectChanges();

                dropdown.toggle();
                fixture.detectChanges();
                let disabledItems = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_DISABLED}`));
                expect(disabledItems.length).toEqual(3);
                expect(dropdown.items[4].disabled).toBeFalsy();

                dropdown.items[4].disabled = true;
                fixture.detectChanges();
                disabledItems = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_DISABLED}`));
                expect(disabledItems.length).toEqual(4);
                expect(dropdown.items[4].disabled).toBeTruthy();
            });
            it('should focus the last enabled item by pressing END key', async () => {
                dropdown.items[0].disabled = true;
                dropdown.items[1].isHeader = true;
                dropdown.items[3].disabled = true;
                dropdown.items[4].isHeader = true;
                dropdown.items[7].disabled = true;
                dropdown.items[10].selected = true;
                dropdown.items[12].disabled = true;
                fixture.detectChanges();
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();

                const selectedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_SELECTED}`));
                expect(selectedItem.componentInstance.itemIndex).toEqual(10);

                const dropdownElement = fixture.debugElement.query(By.css('igx-drop-down'));
                UIInteractions.triggerEventHandlerKeyDown('End', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.items[11].focused).toBeTruthy();
                let focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(11);

                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.items[11].focused).toBeTruthy();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(11);
            });
            it('should skip disabled/header items on key navigation', async () => {
                dropdown.items[0].disabled = true;
                dropdown.items[1].isHeader = true;
                dropdown.items[3].disabled = true;
                dropdown.items[8].isHeader = true;
                dropdown.items[9].disabled = true;
                dropdown.items[10].selected = true;
                dropdown.items[12].disabled = true;
                fixture.detectChanges();
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();

                const dropdownElement = fixture.debugElement.query(By.css('igx-drop-down'));
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.items[11].focused).toBeTruthy();
                let focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(11);

                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.items[10].focused).toBeTruthy();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(10);

                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.items[8].focused).toBeTruthy();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(8);

                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', dropdownElement);
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.items[7].focused).toBeTruthy();
                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`));
                expect(focusedItem.componentInstance.itemIndex).toEqual(7);
            });
            it('should select disabled items via code behind', async () => {
                dropdown.items[0].disabled = true;
                dropdown.items[1].isHeader = true;
                fixture.detectChanges();
                dropdown.setSelectedItem(0);
                fixture.detectChanges();
                dropdown.toggle();
                fixture.detectChanges();
                expect(dropdown.items[0].selected).toBeTruthy();
            });
            it('should not move the focus when clicking a disabled item', async () => {
                dropdown.items[0].disabled = true;
                dropdown.items[1].isHeader = true;
                dropdown.items[3].disabled = true;
                dropdown.items[4].isHeader = true;
                dropdown.items[7].disabled = true;
                dropdown.items[10].selected = true;
                fixture.detectChanges();
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.items[10].focused).toEqual(true);

                const dropdownElement = fixture.debugElement.query(By.css('igx-drop-down'));
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', dropdownElement);
                fixture.detectChanges();
                expect(dropdown.items[11].focused).toEqual(true);

                const firstItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_ITEM}`));
                firstItem.triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                fixture.detectChanges();
                expect(dropdown.items[11].focused).toEqual(true);

                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', dropdownElement);
                fixture.detectChanges();
                expect(dropdown.items[12].focused).toEqual(true);
            });
        });
        describe('Other', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        DoubleIgxDropDownComponent,
                        InputWithDropDownDirectiveComponent
                    ]
                }).compileComponents();
            });
            it('should call preventDefault on a mousedown event when allowItemsFocus is disabled', () => {
                fixture = TestBed.createComponent(InputWithDropDownDirectiveComponent);
                fixture.detectChanges();

                dropdown = fixture.componentInstance.dropdown;
                dropdown.allowItemsFocus = false;
                fixture.detectChanges();

                dropdown.open();
                fixture.detectChanges();

                const itemToClick = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`))[0];

                const event = new Event('mousedown', {});
                vi.spyOn(event, 'preventDefault');
                itemToClick.triggerEventHandler('mousedown', event);

                fixture.detectChanges();
                expect(event.preventDefault).toHaveBeenCalled();
            });
            it('should properly handle OnEnterKeyDown when the dropdown is not visible', async () => {
                fixture = TestBed.createComponent(InputWithDropDownDirectiveComponent);
                fixture.detectChanges();
                dropdown = fixture.componentInstance.dropdown;
                const input = fixture.debugElement.query(By.css('input'));
                vi.spyOn(dropdown, 'selectItem');

                expect(dropdown).toBeDefined();
                expect(dropdown.focusedItem).toEqual(null);
                expect(dropdown.selectedItem).toEqual(null);
                expect(dropdown.selectItem).toHaveBeenCalledTimes(0);
                expect(dropdown.collapsed).toEqual(true);

                input.triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.collapsed).toEqual(true);
                expect(dropdown.selectItem).toHaveBeenCalledTimes(0);
                expect(dropdown.focusedItem).toEqual(null);

                UIInteractions.triggerEventHandlerKeyDown('Enter', input);
                await fixture.whenStable();
                fixture.detectChanges();
                // does not attempt to select item on keydown if DD is closed;
                expect(dropdown.selectItem).toHaveBeenCalledTimes(0);
                expect(dropdown.selectedItem).toEqual(null);
                expect(dropdown.collapsed).toEqual(true);

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.collapsed).toEqual(false);
                expect(dropdown.focusedItem).toEqual(dropdown.items[0]);

                const dropdownItem = dropdown.items[0];
                input.triggerEventHandler('keydown', UIInteractions.getKeyboardEvent('keydown', 'Enter'));
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.selectItem).toHaveBeenCalledTimes(1);
                expect(dropdown.selectItem).toHaveBeenCalledWith(dropdownItem, UIInteractions.getKeyboardEvent('keydown', 'Enter'));
                expect(dropdown.selectedItem).toEqual(dropdownItem);
                expect(dropdown.collapsed).toEqual(true);
            });
            it('should keep selection per instance', () => {
                fixture = TestBed.createComponent(DoubleIgxDropDownComponent);
                fixture.detectChanges();
                const dropdown1 = fixture.componentInstance.dropdown1;
                const dropdown2 = fixture.componentInstance.dropdown2;
                dropdown1.setSelectedItem(1);
                expect(dropdown1.selectedItem).toEqual(dropdown1.items[1]);
                expect(dropdown2.selectedItem).toEqual(null);
                dropdown2.setSelectedItem(3);
                expect(dropdown1.selectedItem).toEqual(dropdown1.items[1]);
                expect(dropdown2.selectedItem).toEqual(dropdown2.items[3]);
                dropdown1.setSelectedItem(5);
                expect(dropdown1.selectedItem).toEqual(dropdown1.items[5]);
                expect(dropdown2.selectedItem).toEqual(dropdown2.items[3]);
            });
        });
    });
    describe('Virtualization tests', () => {
        let scroll: IgxForOfDirective<any>;
        let items;
        beforeEach(async () => {
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    VirtualizedDropDownComponent
                ]
            }).compileComponents();
            TestBed.inject(THEME_TOKEN);
        });
        beforeEach(() => {
            fixture = TestBed.createComponent(VirtualizedDropDownComponent);
            fixture.detectChanges();
            dropdown = fixture.componentInstance.dropdown;
            scroll = fixture.componentInstance.virtualScroll;
            items = fixture.componentInstance.dropdownItems;
        });
        it('should properly scroll when virtualized', async () => {
            dropdown.toggle();
            fixture.detectChanges();
            await nextFrame();
            const allItems = fixture.componentInstance.dropdownItems.toArray();
            expect(allItems.some(i => i.element.nativeElement.textContent.trim() === 'Item 1')).toBe(true);
            scroll.scrollTo(fixture.componentInstance.items.length - 1);
            fixture.detectChanges();
            await nextFrame();
            expect(scroll.state.startIndex).toEqual(fixture.componentInstance.items.length - scroll.state.chunkSize);
            const allItemsAfter = fixture.componentInstance.dropdownItems.toArray();
            expect(allItemsAfter.some(i => i.element.nativeElement.textContent.trim() === 'Item 2000')).toBe(true);
        });
        it('Should properly handle keyboard navigation when virtualized', async () => {
            const toggleBtn: HTMLElement = fixture.componentInstance.toggleButton.nativeElement;
            const total = fixture.componentInstance.items.length;
            const pressKey = (key: string) => {
                toggleBtn.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
                fixture.detectChanges();
            };
            const focusedRows = () => Array.from<HTMLElement>(
                fixture.nativeElement.querySelectorAll(`.${CSS_CLASS_FOCUSED}`));
            // The focused index is scrolled into view asynchronously (on the next chunk load of the igxFor)
            const expectFocusedIndex = async (index: number) => {
                await vi.waitFor(() => {
                    fixture.detectChanges();
                    expect(dropdown.focusedItem?.index).toEqual(index);
                    const rendered = items.toArray().find(i => i.index === index);
                    expect(rendered, `item ${index} should be rendered`).toBeTruthy();
                    expect(rendered.focused).toEqual(true);
                    const focused = focusedRows();
                    expect(focused.length).toEqual(1);
                    expect(focused[0]).toBe(rendered.element.nativeElement);
                    expect(focused[0].textContent.trim()).toEqual(`Item ${index + 1}`);
                    // the navigation target reports the focused row as its active descendant
                    expect(toggleBtn.getAttribute('aria-activedescendant')).toEqual(rendered.id);
                });
            };

            dropdown.toggle();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(dropdown.collapsed).toEqual(false);
            const chunkSize = scroll.state.chunkSize;

            // Home - first item
            pressKey('Home');
            await expectFocusedIndex(0);
            expect(scroll.state.startIndex).toEqual(0);

            // End - last item, which requires scrolling to the end of the virtualized data
            pressKey('End');
            await expectFocusedIndex(total - 1);
            expect(scroll.state.startIndex).toEqual(total - chunkSize);

            // ArrowUp - previous item, which is already in view, so no scrolling is needed
            pressKey('ArrowUp');
            await expectFocusedIndex(total - 2);
            expect(scroll.state.startIndex).toEqual(total - chunkSize);

            // ArrowDown - back to the last item
            pressKey('ArrowDown');
            await expectFocusedIndex(total - 1);
            expect(scroll.state.startIndex).toEqual(total - chunkSize);

            // ArrowDown on the last item - focus stays there
            pressKey('ArrowDown');
            await expectFocusedIndex(total - 1);

            // Home again - scrolls back to the top
            pressKey('Home');
            await expectFocusedIndex(0);
            expect(scroll.state.startIndex).toEqual(0);

            // ArrowUp on the first item - focus stays there
            pressKey('ArrowUp');
            await expectFocusedIndex(0);
            expect(dropdown.collapsed).toEqual(false);
        });
        it('should persist selection on scrolling', async () => {
            dropdown.toggle();
            expect(dropdown.selectedItem).toBe(null);
            dropdown.selectItem(dropdown.items[5]);
            fixture.detectChanges();
            expect(dropdown.selectedItem.value).toEqual({ name: fixture.componentInstance.items[5].name, id: 5 });
            expect(dropdown.items[5].selected).toBeTruthy();
            scroll.scrollTo(412);
            await nextFrame();
            fixture.detectChanges();
            expect(items.toArray()[5].selected).toBeFalsy();
            expect(document.getElementsByClassName(CSS_CLASS_SELECTED).length).toEqual(0);
            scroll.scrollTo(0);
            await nextFrame();
            fixture.detectChanges();
            expect(items.toArray()[5].selected).toBeTruthy();
            expect(document.getElementsByClassName(CSS_CLASS_SELECTED).length).toEqual(1);
        });
        it('should properly select items both inside and outside of the virtual view', async () => {
            dropdown.toggle();
            expect(dropdown.selectedItem).toBe(null);
            let selectedItem = { value: fixture.componentInstance.items[5], index: 5 } as IgxDropDownItemBaseDirective;
            dropdown.selectItem(selectedItem);
            fixture.detectChanges();
            expect(dropdown.selectedItem as any).toEqual(selectedItem);
            expect(items.toArray()[5].selected).toEqual(true);
            selectedItem = { value: fixture.componentInstance.items[412], index: 412 } as IgxDropDownItemBaseDirective;
            dropdown.selectItem(selectedItem);
            fixture.detectChanges();
            expect(dropdown.selectedItem as any).toEqual(selectedItem);
            expect(items.toArray()[5].selected).toEqual(false);
            scroll.scrollTo(412);
            await nextFrame();
            fixture.detectChanges();
            const selectedEntry = items.find(e => e.value === selectedItem.value && e.index === selectedItem.index);
            expect(selectedEntry).toBeTruthy();
            expect(selectedEntry.selected).toBeTruthy();
        });
        it('should scroll selected item into view when virtualized', async () => {
            useFakeClock();
            dropdown.toggle();
            expect(dropdown.selectedItem).toBe(null);
            const virtualScroll = fixture.componentInstance.virtualScroll;
            const selectedItem = { value: fixture.componentInstance.items[1000], index: 1000 } as IgxDropDownItemBaseDirective;
            dropdown.selectItem(selectedItem);
            fixture.detectChanges();
            dropdown.toggle();
            await remeasure(fixture);
            dropdown.toggle();
            await remeasure(fixture);
            const chunkSize = virtualScroll.state.chunkSize;
            const expectedScroll = virtualScroll.getScrollForIndex(selectedItem.index)
                - (chunkSize / 2 - 1) * parseFloat(virtualScroll.igxForItemSize);
            const acceptableDelta = parseFloat(virtualScroll.igxForItemSize) * chunkSize;
            const scrollTop = virtualScroll.getScroll().scrollTop;
            expect(expectedScroll - acceptableDelta < scrollTop && expectedScroll + acceptableDelta > scrollTop).toBe(true);
        });
    });
    describe('Projected virtual scroll lifecycle', () => {
        let host: DynamicVirtualScrollDropDownComponent;

        const settle = async () => {
            await fixture.whenStable();
            const scroll = host.scrolls.first;
            if (scroll) {
                await scroll.layoutComplete;
            }
            await fixture.whenStable();
        };

        const focusedRow = () =>
            fixture.nativeElement.querySelector('.igx-drop-down__item--focused');

        beforeEach(async () => {
            TestBed.resetTestingModule();
            await TestBed.configureTestingModule({
                imports: [NoopAnimationsModule, DynamicVirtualScrollDropDownComponent],
                providers: [provideZonelessChangeDetection()]
            }).compileComponents();

            fixture = TestBed.createComponent(DynamicVirtualScrollDropDownComponent);
            host = fixture.componentInstance;
            dropdown = host.dropdown;
            await settle();
        });

        it('should navigate a virtual scroll projected after initialization', async () => {
            dropdown.open();
            await settle();

            host.show.set(true);
            await settle();

            dropdown.navigateLast();
            await settle();

            expect(dropdown.focusedItem?.value).toBe(99);
            expect(focusedRow()?.textContent).toContain('99');
        });

        it('should not mark for check while the active descendant is unchanged', async () => {
            dropdown.open();
            await settle();
            host.show.set(true);
            await settle();

            dropdown.navigateFirst();
            await settle();
            const markForCheck = vi.spyOn((dropdown as any).cdr, 'markForCheck');

            // A page arriving into the same window renders the same focused row.
            (dropdown as any).refreshActiveDescendant();

            expect(markForCheck).not.toHaveBeenCalled();
        });

        it('should navigate again after the virtual scroll is removed and projected once more', async () => {
            dropdown.open();
            host.show.set(true);
            await settle();

            host.show.set(false);
            await settle();

            host.show.set(true);
            await settle();

            dropdown.navigateLast();
            await settle();

            expect(dropdown.focusedItem?.value).toBe(99);
            expect(focusedRow()?.textContent).toContain('99');
        });

        it('should navigate the replacement when the projected instance changes', async () => {
            dropdown.open();
            host.show.set(true);
            await settle();

            const first = host.scrolls.first;

            // A different instance for the same slot, over a different collection.
            host.useSecond.set(true);
            await settle();

            expect(host.scrolls.first).not.toBe(first);

            dropdown.navigateLast();
            await settle();

            expect(dropdown.focusedItem?.value).toBe(199);
            expect(focusedRow()?.textContent).toContain('199');
        });

        it('should drive the element the replacement actually renders in', async () => {
            dropdown.open();
            host.show.set(true);
            await settle();

            const originalElement = host.elements.first.nativeElement;
            expect((dropdown as any).virtualization.scrollElement).toBe(originalElement);

            host.useSecond.set(true);
            await settle();

            const replacementElement = host.elements.first.nativeElement;
            expect(replacementElement).not.toBe(originalElement);
            expect(originalElement.isConnected).toBe(false);
            expect(replacementElement.isConnected).toBe(true);

            // The two queries do not refresh together.
            expect((dropdown as any).virtualization.scrollElement).toBe(replacementElement);
        });

        it('should reset the viewport the replacement renders in', async () => {
            dropdown.open();
            host.show.set(true);
            await settle();

            host.useSecond.set(true);
            await settle();
            dropdown.navigateLast();
            await settle();

            const element = host.elements.first.nativeElement;
            expect(dropdown.focusedItem?.value).toBe(199);
            expect(element.scrollTop).toBeGreaterThan(0);
            expect(dropdown.selectedItem).toBeNull();

            // Also reached through open(), so it has to act on the viewport on screen.
            dropdown.updateScrollPosition();

            expect(element.scrollTop).toBe(0);
        });

        it('should disconnect the adapter it replaces', async () => {
            dropdown.open();
            host.show.set(true);
            await settle();

            const previous = (dropdown as any).virtualization;
            const disconnect = vi.spyOn(previous, 'disconnect');

            host.useSecond.set(true);
            await settle();

            expect(disconnect).toHaveBeenCalledTimes(1);
        });

        it('should stop window callbacks once an adapter is disconnected', async () => {
            dropdown.open();
            host.show.set(true);
            await settle();

            const adapter = createDropDownVirtualization(
                undefined, host.scrolls.first, host.elements.first);
            const callback = vi.fn();
            adapter.onWindowChange(callback);

            const state = { startIndex: 0, endIndex: 0, viewportSize: 200, totalSize: 2800 } as any;
            host.scrolls.first.stateChange.emit(state);
            expect(callback).toHaveBeenCalledTimes(1);

            adapter.disconnect();
            host.scrolls.first.stateChange.emit(state);

            expect(callback).toHaveBeenCalledTimes(1);
        });
    });

    describe('Windowed virtual scroll', () => {
        let host: WindowedVirtualScrollDropDownComponent;

        const settle = async () => {
            await fixture.whenStable();
            await host.scroll.layoutComplete;
            await fixture.whenStable();
        };

        beforeEach(async () => {
            TestBed.resetTestingModule();
            await TestBed.configureTestingModule({
                imports: [NoopAnimationsModule, WindowedVirtualScrollDropDownComponent],
                providers: [provideZonelessChangeDetection()]
            }).compileComponents();

            fixture = TestBed.createComponent(WindowedVirtualScrollDropDownComponent);
            host = fixture.componentInstance;
            dropdown = host.dropdown;
            await settle();
        });

        it('should select a loaded global index before its row is rendered', async () => {
            const page = { ...host.pageAt(400), totalCount: 1000 };
            host.window.set(page);
            dropdown.open();
            await settle();
            await host.scroll.scrollToIndex(400);
            await settle();

            const viewport = fixture.nativeElement.querySelector('igx-virtual-scroll') as HTMLElement;
            expect(viewport.querySelector('[data-index="419"]')).toBeNull();
            const emit = vi.spyOn(dropdown.selectionChanging, 'emit');

            dropdown.setSelectedItem(419);
            await settle();

            expect(dropdown.selectedItem?.index).toBe(419);
            expect(dropdown.selectedItem?.value).toBe(page.items[19]);
            expect(emit).toHaveBeenCalledExactlyOnceWith({
                oldSelection: null,
                newSelection: { value: page.items[19], index: 419 } as IgxDropDownItemBaseDirective,
                cancel: false,
                owner: dropdown
            });

            await host.scroll.scrollToIndex(419);
            await settle();
            const selected = viewport.querySelector<HTMLElement>(`.${CSS_CLASS_SELECTED}`);
            expect(selected?.textContent).toContain('Item 419');
            expect(selected?.getAttribute('aria-selected')).toBe('true');
            expect(selected?.closest('[data-index]').getAttribute('data-index')).toBe('419');
        });

        it('should allow cancelling selection of a loaded global index', async () => {
            const page = { ...host.pageAt(400), totalCount: 1000 };
            host.window.set(page);
            await settle();
            dropdown.selectItem({ value: page.items[0], index: 400 } as IgxDropDownItemBaseDirective);
            const previous = dropdown.selectedItem;
            const changing = vi.fn((args: ISelectionEventArgs) => {
                args.cancel = true;
            });
            dropdown.selectionChanging.subscribe(changing);

            dropdown.setSelectedItem(419);
            await settle();

            expect(changing).toHaveBeenCalledExactlyOnceWith({
                oldSelection: previous,
                newSelection: { value: page.items[19], index: 419 } as IgxDropDownItemBaseDirective,
                cancel: true,
                owner: dropdown
            });
            expect(dropdown.selectedItem).toBe(previous);
        });

        it('should ignore invalid or unloaded selection indices without emitting', async () => {
            const page = { ...host.pageAt(400), totalCount: 1000 };
            host.window.set(page);
            dropdown.open();
            await settle();
            await host.scroll.scrollToIndex(400);
            await settle();
            dropdown.selectItem({ value: page.items[0], index: 400 } as IgxDropDownItemBaseDirective);
            const previous = dropdown.selectedItem;
            const emit = vi.spyOn(dropdown.selectionChanging, 'emit');

            for (const index of [-1, 0, 1.5, NaN, Infinity, 420, 1000]) {
                expect(() => dropdown.setSelectedItem(index)).not.toThrow();
                expect(dropdown.selectedItem, `index ${index}`).toBe(previous);
            }
            await settle();
            expect(emit).not.toHaveBeenCalled();
        });

        it('should allow falsy values in a loaded page', async () => {
            const items = [0, false, '', null];
            host.window.set({ items, startIndex: 0, totalCount: items.length });
            await settle();

            for (let index = 0; index < items.length; index++) {
                dropdown.setSelectedItem(index);
                await settle();
                expect(dropdown.selectedItem?.index).toBe(index);
                expect(dropdown.selectedItem?.value).toBe(items[index]);
            }
        });

        [
            { start: 40, total: 100, expectedStart: 40, expectedTotal: 100 },
            { start: 40, total: 10, expectedStart: 40, expectedTotal: 60 }
        ].forEach(({ start, total, expectedStart, expectedTotal }) => {
            it(`should use the rendered indices for a page at ${start} with total ${total}`, async () => {
                const items = host.pageAt(expectedStart).items;
                host.window.set({ items, startIndex: start, totalCount: total });
                dropdown.open();
                await settle();
                await host.scroll.scrollToIndex(expectedStart);
                await settle();

                const adapter = (dropdown as any).virtualization as IgxDropDownVirtualization;
                expect(adapter.startIndex).toBe(expectedStart);
                expect(adapter.length).toBe(expectedTotal);
                expect(adapter.itemAt(expectedStart)).toBe(items[0]);
                expect(adapter.itemAt(expectedStart - 1)).toBeUndefined();
                expect(adapter.itemAt(expectedStart + items.length)).toBeUndefined();
                expect(adapter.findIndex(item => item === items[0])).toBe(expectedStart);
                expect(adapter.findIndex(item => item === items.at(-1))).toBe(expectedStart + items.length - 1);
                expect(adapter.findIndex(() => false)).toBe(-1);

                const viewport = fixture.nativeElement.querySelector('igx-virtual-scroll') as HTMLElement;
                expect(viewport.querySelector<HTMLElement>('.igx-virtual-scroll__track').style.height).toBe(`${expectedTotal * 28}px`);
                expect(viewport.querySelector(`[data-index="${expectedStart}"]`)?.textContent).toContain(items[0]);

                dropdown.navigateItem(expectedStart);
                await settle();

                const focused = viewport.querySelector<HTMLElement>(`.${CSS_CLASS_FOCUSED}`);
                expect(dropdown.focusedItem?.value).toBe(items[0]);
                expect(dropdown.focusedItem?.index).toBe(expectedStart);
                expect(focused?.textContent).toContain(items[0]);
                expect(focused?.closest('[data-index]').getAttribute('data-index')).toBe(`${expectedStart}`);
                const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
                expect(input.getAttribute('aria-activedescendant')).toBe(focused?.id);
            });
        });

        it('should point aria-activedescendant at a row the arriving page renders', async () => {
            dropdown.open();
            await settle();

            // Lands in a hole: rows 0-19 are all there is, so nothing is named.
            dropdown.navigateItem(50);
            await settle();
            expect(dropdown.activeDescendant).toBeNull();

            // The page arrives without moving anything: rows measure at the estimate, so
            // range, viewport and total size all hold what was already reported.
            host.window.set(host.pageAt(40, 30));
            await settle();

            expect(fixture.nativeElement.querySelector('[data-index="50"]')).toBeTruthy();

            // The query resolves the row, so this is the option itself, not just a name.
            expect(dropdown.focusedItem).toBeTruthy();
            expect(dropdown.focusedItem.value).toBe('Item 50');
            expect(dropdown.activeDescendant).toBe(dropdown.focusedItem.element.nativeElement.id);

            const focused = fixture.nativeElement.querySelector(`.${CSS_CLASS_FOCUSED}`) as HTMLElement;
            expect(focused).toBe(dropdown.focusedItem.element.nativeElement);
            expect(focused.textContent).toContain('Item 50');
        });

        it('should keep navigating with the keyboard once the page has arrived', async () => {
            dropdown.open();
            await settle();

            dropdown.navigateItem(50);
            await settle();
            host.window.set(host.pageAt(40, 30));
            await settle();

            expect(dropdown.focusedItem.value).toBe('Item 50');

            const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
            input.focus();
            await settle();

            expect(document.activeElement).toBe(input);

            // The row after it is loaded too, so the next keystroke moves onto a real item.
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
            await settle();

            expect(dropdown.focusedItem.value).toBe('Item 51');
            const focused = fixture.nativeElement.querySelector(`.${CSS_CLASS_FOCUSED}`) as HTMLElement;
            expect(focused.textContent).toContain('Item 51');
            expect(dropdown.activeDescendant).toBe(focused.id);
            expect(input.getAttribute('aria-activedescendant')).toBe(focused.id);
        });

        it('should follow a replaced projected virtual scroll', async () => {
            dropdown.open();
            await settle();

            // The projection is swapped for a second instance; the first one is gone.
            const first = host.scroll;

            // Lifecycle only: the watcher is rebuilt with the adapter. This does not show
            // that the rebuilt one is what refreshes any later page.
            const previousWatcher = (dropdown as any)._renderedItems;
            expect(previousWatcher).toBeTruthy();
            const destroySpy = vi.spyOn(previousWatcher, 'destroy');

            host.useSecond.set(true);
            await fixture.whenStable();
            host.window.set(host.pageAt(0));
            await settle();

            expect(host.scroll).not.toBe(first);
            expect(destroySpy).toHaveBeenCalledTimes(1);
            expect((dropdown as any)._renderedItems).toBeTruthy();
            expect((dropdown as any)._renderedItems).not.toBe(previousWatcher);

            dropdown.navigateItem(50);
            await settle();
            expect(dropdown.activeDescendant).toBeNull();

            host.window.set(host.pageAt(40, 30));
            await settle();

            expect(dropdown.focusedItem?.value).toBe('Item 50');
            expect(dropdown.activeDescendant).toBe(dropdown.focusedItem.element.nativeElement.id);
        });

        it('should name the option itself when the template wraps it', async () => {
            // The option can sit inside a container with an id of its own.
            host.wrapped.set(true);
            await settle();

            dropdown.open();
            await settle();

            dropdown.navigateItem(50);
            await settle();
            expect(dropdown.activeDescendant).toBeNull();

            host.window.set(host.pageAt(40, 30));
            await settle();

            const option = fixture.nativeElement
                .querySelector('[data-index="50"] igx-drop-down-item') as HTMLElement;
            expect(option).toBeTruthy();
            expect(dropdown.activeDescendant).toBe(option.id);

            // The row the listbox names is the row the focus is drawn on.
            const focused = fixture.nativeElement.querySelector(`.${CSS_CLASS_FOCUSED}`) as HTMLElement;
            expect(focused).toBe(option);

            const input = fixture.nativeElement.querySelector('input') as HTMLElement;
            expect(input.getAttribute('aria-activedescendant')).toBe(option.id);
        });

        it('should stop naming an option once the collection is empty', async () => {
            dropdown.open();
            await settle();

            dropdown.navigateItem(0);
            await settle();
            expect(dropdown.activeDescendant).toBeTruthy();

            // Everything goes away underneath a drop-down that still holds a focused row.
            host.window.set({ items: [], startIndex: 0, totalCount: 0 });
            await settle();

            expect(fixture.nativeElement.querySelector('igx-drop-down-item')).toBeNull();
            expect(dropdown.activeDescendant).toBeNull();

            const input = fixture.nativeElement.querySelector('input') as HTMLElement;
            expect(input.getAttribute('aria-activedescendant')).toBeFalsy();
        });
    });

    describe('Zoneless virtualization tests', () => {
        let scroll: IgxForOfDirective<any>;
        beforeEach(async () => {
            TestBed.resetTestingModule();
            await TestBed.configureTestingModule({
                imports: [
                    NoopAnimationsModule,
                    VirtualizedDropDownComponent
                ],
                providers: [provideZonelessChangeDetection()]
            }).compileComponents();
            fixture = TestBed.createComponent(VirtualizedDropDownComponent);
            fixture.detectChanges();
            dropdown = fixture.componentInstance.dropdown;
            scroll = fixture.componentInstance.virtualScroll;
        });
        it('should not throw when scrolling after selecting an item', async () => {
            const preSelected = { value: fixture.componentInstance.items[0], index: 0 } as IgxDropDownItemBaseDirective;
            dropdown.selectItem(preSelected);

            dropdown.toggle();
            await nextFrame();
            fixture.detectChanges();

            scroll.getScroll().scrollTop = scroll.getScroll().scrollHeight;
            await nextFrame();

            expect(() => fixture.detectChanges()).not.toThrow();
        });

        it('should update aria-activedescendant to the id of the focused item in virtualized dropdown when navigating', async () => {
            const preSelected = { value: fixture.componentInstance.items[0], index: 0 } as IgxDropDownItemBaseDirective;
            dropdown.selectItem(preSelected);
            dropdown.toggle();
            await nextFrame();
            fixture.detectChanges();

            const targetElement = fixture.debugElement.query(By.directive(IgxButtonDirective)).nativeElement;
            let focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`)).nativeElement;

            expect(focusedItem).toBeTruthy();
            let focusedItemId = focusedItem.getAttribute('id');
            expect(focusedItemId).toBeTruthy();
            expect(targetElement.getAttribute('aria-activedescendant')).toBe(focusedItemId);

            dropdown.navigateNext();
            await nextFrame();
            fixture.detectChanges();

            focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`)).nativeElement;
            focusedItemId = focusedItem.getAttribute('id');
            expect(targetElement.getAttribute('aria-activedescendant')).toBe(focusedItemId);

            dropdown.navigateFirst();
            await nextFrame();
            fixture.detectChanges();
            focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`)).nativeElement;
            focusedItemId = focusedItem.getAttribute('id');
            expect(targetElement.getAttribute('aria-activedescendant')).toBe(focusedItemId);
        });

        it('should update aria-activedescendant to the id of the focused item in virtualized dropdown when navigating with scrolling', async () => {
            const preSelected = { value: fixture.componentInstance.items[0], index: 0 } as IgxDropDownItemBaseDirective;
            dropdown.selectItem(preSelected);
            dropdown.toggle();
            await nextFrame();
            fixture.detectChanges();

            const targetElement = fixture.debugElement.query(By.directive(IgxButtonDirective)).nativeElement;
            let focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`)).nativeElement;

            expect(focusedItem).toBeTruthy();
            let focusedItemId = focusedItem.getAttribute('id');
            expect(focusedItemId).toBeTruthy();
            expect(targetElement.getAttribute('aria-activedescendant')).toBe(focusedItemId);

            dropdown.navigateLast();
            await nextFrame();
            fixture.detectChanges();

            focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`)).nativeElement;
            focusedItemId = focusedItem.getAttribute('id');
            expect(targetElement.getAttribute('aria-activedescendant')).toBe(focusedItemId);

            dropdown.navigateFirst();
            await nextFrame();
            fixture.detectChanges();
            focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`)).nativeElement;
            focusedItemId = focusedItem.getAttribute('id');
            expect(targetElement.getAttribute('aria-activedescendant')).toBe(focusedItemId);
        });
    });
    describe('Rendering', () => {
        describe('Accessibility', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        IgxDropDownTestComponent,
                    ]
                }).compileComponents();
            });
            beforeEach(() => {
                fixture = TestBed.createComponent(IgxDropDownTestComponent);
                fixture.detectChanges();
                dropdown = fixture.componentInstance.dropdown;
            });
            it('should set the aria-label property correctly', () => {
                // Initially aria-label should be null
                dropdown.toggle();
                fixture.detectChanges();
                let items = document.querySelectorAll(`.${CSS_CLASS_ITEM}`);
                items.forEach(item => {
                    expect(item.getAttribute('aria-label')).toBeNull();
                });

                // Set value and check if aria-label reflects it
                dropdown.toggle();
                fixture.detectChanges();
                dropdown.items.forEach((item, index) => item.value = `value ${index}`);
                dropdown.toggle();
                fixture.detectChanges();
                items = document.querySelectorAll(`.${CSS_CLASS_ITEM}`);
                items.forEach((item, index) => {
                    expect(item.getAttribute('aria-label')).toBe(`value ${index}`);
                });

                // Phase 3: Set explicit ariaLabel and verify it overrides value
                dropdown.toggle();
                fixture.detectChanges();
                dropdown.items.forEach((item, index) => item.ariaLabel = `label ${index}`);
                dropdown.toggle();
                fixture.detectChanges();
                items = document.querySelectorAll(`.${CSS_CLASS_ITEM}`);
                items.forEach((item, index) => {
                    expect(item.getAttribute('aria-label')).toBe(`label ${index}`);
                });
            });
            it('should update aria-activedescendant to the id of the focused item', async () => {
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();

                const dropdownElement = fixture.debugElement.query(By.css('igx-drop-down')).nativeElement;
                let focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`)).nativeElement;

                expect(focusedItem).toBeTruthy();
                let focusedItemId = focusedItem.getAttribute('id');
                expect(focusedItemId).toBeTruthy();
                expect(dropdownElement.getAttribute('aria-activedescendant')).toBe(focusedItemId);

                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();
                dropdown.toggle();
                await fixture.whenStable();
                fixture.detectChanges();

                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', fixture.debugElement.query(By.css('igx-drop-down')));
                await fixture.whenStable();
                fixture.detectChanges();

                focusedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_FOCUSED}`)).nativeElement;
                focusedItemId = focusedItem.getAttribute('id');

                expect(dropdownElement.getAttribute('aria-activedescendant')).toBe(focusedItemId);
            });
        });
        describe('Grouped items', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        GroupDropDownComponent
                    ]
                }).compileComponents();
            });
            beforeEach(() => {
                fixture = TestBed.createComponent(GroupDropDownComponent);
                fixture.detectChanges();
                dropdown = fixture.componentInstance.dropDown;
            });
            it('should properly render item groups aria attributes', () => {
                const groups = fixture.componentInstance.groups;
                expect(dropdown.collapsed).toBeTruthy();
                dropdown.toggle();
                fixture.detectChanges();
                const groupItems = document.querySelectorAll(`.${CSS_CLASS_GROUP_ITEM}`);
                for (let i = 0; i < groupItems.length; i++) {
                    const elemAttr = groupItems[i].attributes;
                    expect(elemAttr['aria-disabled'].value).toEqual('false');
                    // The label ids come from a global counter, so assert the group references its own label.
                    const labelId = elemAttr['aria-labelledby'].value;
                    expect(labelId).toMatch(/^igx-item-group-label-\d+$/);
                    expect(groupItems[i].querySelector('label')?.id).toEqual(labelId);
                    expect(elemAttr['role'].value).toEqual(`group`);
                }
                groups.first.disabled = true;
                fixture.detectChanges();
                expect(document.querySelectorAll(`.${CSS_CLASS_GROUP_ITEM}`)[0].attributes['aria-disabled'].value).toEqual('true');
            });
            it('should properly display items within dropdown groups', () => {
                const items = fixture.componentInstance.data;
                dropdown.toggle();
                fixture.detectChanges();
                expect(dropdown.collapsed).toBeFalsy();
                const dropdownItems = document.querySelectorAll(`.${CSS_CLASS_INNER_SPAN}`);
                expect(dropdownItems.length).toEqual(9);
                expect(dropdown.items.length).toEqual(9);
                for (let i = 0; i < dropdownItems.length; i++) {
                    const currentIndex = Math.floor(i / 3);
                    expect(dropdownItems[i].innerHTML.trim()).toEqual(items[currentIndex].children[i % 3].name);
                    expect(dropdown.items[i].value).toEqual(items[currentIndex].children[i % 3].value);
                }
            });
            it('should properly disable all items within a disabled group', () => {
                const groups = fixture.componentInstance.groups;
                const items = fixture.componentInstance.items;
                dropdown.toggle();
                fixture.detectChanges();
                groups.first.disabled = true;
                fixture.detectChanges();
                const dropdownItems = document.querySelectorAll(`.${CSS_CLASS_ITEM}`);
                const disabledItems = document.querySelectorAll(`.${CSS_CLASS_DISABLED}`);
                expect(dropdownItems.length).toEqual(9);
                expect(dropdown.items.length).toEqual(9);
                expect(disabledItems.length).toEqual(3);
                const disabledGroup = [...items.toArray()].splice(0, 3);
                for (const group of disabledGroup) {
                    expect(group.disabled).toEqual(true);
                }
            });
        });
        describe('Style and display density', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        IgxDropDownTestComponent
                    ]
                }).compileComponents();
            });
            beforeEach(() => {
                fixture = TestBed.createComponent(IgxDropDownTestComponent);
                fixture.detectChanges();
                dropdown = fixture.componentInstance.dropdown;
            });
            it('should apply selected item class', async () => {
                dropdown.toggle();
                fixture.detectChanges();
                const selectedItem = fixture.debugElement.query(By.css(`.${CSS_CLASS_ITEM}`));
                expect(selectedItem.classes[CSS_CLASS_SELECTED]).toBeFalsy();

                dropdown.setSelectedItem(0);
                fixture.detectChanges();
                expect(selectedItem.classes[CSS_CLASS_SELECTED]).toBeTruthy();

                dropdown.clearSelection();
                fixture.detectChanges();
                expect(selectedItem.classes[CSS_CLASS_SELECTED]).toBeFalsy();
            });
        });
        describe('Input properties', () => {
            const customDDId = 'test-id-list';
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        IgxDropDownTestComponent
                    ]
                }).compileComponents();
            });
            beforeEach(() => {
                fixture = TestBed.createComponent(IgxDropDownTestComponent);
                fixture.detectChanges();
                dropdown = fixture.componentInstance.dropdown;
            });
            it('should return items/headers property correctly', async () => {
                dropdown.toggle();
                fixture.detectChanges();
                expect(dropdown.items.length).toEqual(15);
                expect(dropdown.headers).toEqual([]);

                dropdown.toggle();
                fixture.detectChanges();
                dropdown.items[0].disabled = true;
                dropdown.items[1].isHeader = true;
                dropdown.items[3].disabled = true;
                dropdown.items[4].isHeader = true;
                dropdown.items[7].disabled = true;
                dropdown.items[10].isHeader = true;
                fixture.detectChanges();
                dropdown.toggle();
                fixture.detectChanges();
                expect(dropdown.items.length).toEqual(12);
                expect(dropdown.headers).toBeTruthy();
                expect(dropdown.headers.length).toEqual(3);
            });
            it('should properly set maxHeight option', () => {
                fixture.componentInstance.maxHeight = '100px';
                fixture.detectChanges();
                dropdown.toggle();
                fixture.detectChanges();
                const ddList = fixture.debugElement.query(By.css(`.${CSS_CLASS_SCROLL}`)).nativeElement;
                expect(parseInt(ddList.style.maxHeight, 10)).toEqual(ddList.offsetHeight);
                expect(ddList.style.maxHeight).toBe('100px');
            });
            it('should properly set maxHeight option when maxHeight value is larger than needed)', () => {
                fixture.componentInstance.maxHeight = '700px';
                fixture.detectChanges();
                dropdown.toggle();
                fixture.detectChanges();
                const ddList = fixture.debugElement.query(By.css(`.${CSS_CLASS_SCROLL}`)).nativeElement;
                expect(parseInt(ddList.style.maxHeight, 10)).toBeGreaterThan(ddList.offsetHeight);
                expect(ddList.style.maxHeight).toBe('700px');
            });
            it('should properly set role option', () => {
                const ddList = fixture.debugElement.query(By.css(`.${CSS_CLASS_SCROLL}`)).nativeElement;
                expect(ddList.getAttribute('role')).toBe('listbox');
                dropdown.role = 'menu';
                fixture.detectChanges();
                expect(ddList.getAttribute('role')).toBe('menu');

            });
            it('should set custom id, width/height properties runtime', () => {
                fixture.componentInstance.dropdown.width = '80%';
                fixture.componentInstance.dropdown.height = '400px';

                dropdown.toggle();
                fixture.detectChanges();
                const ddList = fixture.debugElement.query(By.css(`.${CSS_CLASS_LIST}`)).nativeElement;
                const ddListScroll = fixture.debugElement.query(By.css(`.${CSS_CLASS_SCROLL}`)).nativeElement;
                expect(ddListScroll.style.height).toBe('400px');
                expect(ddList.style.width).toBe('80%');
                expect(ddListScroll.id).toEqual(customDDId);
            });
        });
        describe('Anchor element', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        IgxDropDownAnchorTestComponent
                    ]
                }).compileComponents();
            });
            beforeEach(() => {
                fixture = TestBed.createComponent(IgxDropDownAnchorTestComponent);
                fixture.detectChanges();
                dropdown = fixture.componentInstance.dropdown;
            });
            it('should bind to different anchor elements', async () => {
                const tabs = fixture.debugElement.query(By.css(CSS_CLASS_TABS));
                const input = fixture.debugElement.query(By.css('input'));
                const img = fixture.debugElement.query(By.css('img'));
                vi.spyOn(dropdown.opening, 'emit');
                vi.spyOn(dropdown.opened, 'emit');
                vi.spyOn(dropdown.closing, 'emit');
                vi.spyOn(dropdown.closed, 'emit');
                tabs.triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.opening.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.opened.emit).toHaveBeenCalledTimes(1);
                let dropdownItems = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`));
                dropdownItems[2].triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.closing.emit).toHaveBeenCalledTimes(1);
                expect(dropdown.closed.emit).toHaveBeenCalledTimes(1);

                input.triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.opening.emit).toHaveBeenCalledTimes(2);
                expect(dropdown.opened.emit).toHaveBeenCalledTimes(2);
                dropdownItems = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`));
                dropdownItems[1].triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.closing.emit).toHaveBeenCalledTimes(2);
                expect(dropdown.closed.emit).toHaveBeenCalledTimes(2);

                img.triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.opening.emit).toHaveBeenCalledTimes(3);
                expect(dropdown.opened.emit).toHaveBeenCalledTimes(3);
                dropdownItems = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`));
                dropdownItems[0].triggerEventHandler('click', UIInteractions.getMouseEvent('click'));
                await fixture.whenStable();
                fixture.detectChanges();
                expect(dropdown.closing.emit).toHaveBeenCalledTimes(3);
                expect(dropdown.closed.emit).toHaveBeenCalledTimes(3);
            });
            it('#15137 - should bind to custom target if provided', async () => {
                const input = fixture.debugElement.query(By.css('input'));
                dropdown.open({ target: input.nativeElement });
                await fixture.whenStable();
                fixture.detectChanges();

                const dropdownItems = fixture.debugElement.queryAll(By.css(`.${CSS_CLASS_ITEM}`));
                expect(dropdownItems).not.toBeUndefined();

                const inputRect = input.nativeElement.getBoundingClientRect();
                let dropdownRect = dropdownItems[0].nativeElement.getBoundingClientRect();
                expect(dropdownRect.left).toBe(inputRect.left);
                expect(dropdownRect.top).toBe(inputRect.bottom);

                dropdown.close();
                await fixture.whenStable();
                fixture.detectChanges();
                dropdown.open();
                await fixture.whenStable();
                fixture.detectChanges();

                dropdownRect = dropdownItems[0].nativeElement.getBoundingClientRect();
                expect(dropdownRect.left).toBe(0);
                expect(dropdownRect.top).toBe(0);
            });
        });
    });
});

@Component({
    template: `<igx-drop-down>
        @if (show()) {
            @if (useSecond()) {
                <igx-virtual-scroll [data]="other" [estimatedItemSize]="28" [initialViewportSize]="200"
                    style="height: 200px; width: 300px">
                    <ng-template igxVirtualItem let-item let-index="index">
                        <igx-drop-down-item [value]="item" [index]="index">{{item}}</igx-drop-down-item>
                    </ng-template>
                </igx-virtual-scroll>
            } @else {
                <igx-virtual-scroll [data]="items" [estimatedItemSize]="28" [initialViewportSize]="200"
                    style="height: 200px; width: 300px">
                    <ng-template igxVirtualItem let-item let-index="index">
                        <igx-drop-down-item [value]="item" [index]="index">{{item}}</igx-drop-down-item>
                    </ng-template>
                </igx-virtual-scroll>
            }
        }
    </igx-drop-down>`,
    imports: [IgxDropDownComponent, IgxDropDownItemComponent, IgxVirtualItemDirective, IgxVirtualScrollComponent],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DynamicVirtualScrollDropDownComponent {
    @ViewChild(IgxDropDownComponent, { static: true })
    public dropdown: IgxDropDownComponent;

    @ViewChildren(IgxVirtualScrollComponent)
    public scrolls: QueryList<IgxVirtualScrollComponent<number>>;

    @ViewChildren(IgxVirtualScrollComponent, { read: ElementRef })
    public elements: QueryList<ElementRef<HTMLElement>>;

    public show = signal(false);
    public useSecond = signal(false);
    public items = Array.from({ length: 100 }, (_, i) => i);
    public other = Array.from({ length: 200 }, (_, i) => i);
}

@Component({
    template: `<input [igxDropDownItemNavigation]="dropdown" />
    <igx-drop-down>
        @if (useSecond()) {
            <igx-virtual-scroll [dataWindow]="window()" [estimatedItemSize]="28" [initialViewportSize]="200"
                style="height: 200px; width: 300px">
                <ng-template igxVirtualItem let-item let-index="index">
                    <igx-drop-down-item [value]="item" [index]="index" style="height: 28px">{{item}}</igx-drop-down-item>
                </ng-template>
            </igx-virtual-scroll>
        } @else {
            <igx-virtual-scroll [dataWindow]="window()" [estimatedItemSize]="28" [initialViewportSize]="200"
                style="height: 200px; width: 300px">
                <ng-template igxVirtualItem let-item let-index="index">
                    @if (wrapped()) {
                        <div [id]="'decoration-' + index" style="height: 28px">
                            <igx-drop-down-item [value]="item" [index]="index" style="height: 28px">{{item}}</igx-drop-down-item>
                        </div>
                    } @else {
                        <igx-drop-down-item [value]="item" [index]="index" style="height: 28px">{{item}}</igx-drop-down-item>
                    }
                </ng-template>
            </igx-virtual-scroll>
        }
    </igx-drop-down>`,
    imports: [
        IgxDropDownComponent, IgxDropDownItemComponent, IgxDropDownItemNavigationDirective,
        IgxVirtualItemDirective, IgxVirtualScrollComponent
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class WindowedVirtualScrollDropDownComponent {
    @ViewChild(IgxDropDownComponent, { static: true })
    public dropdown: IgxDropDownComponent;

    @ViewChild(IgxVirtualScrollComponent)
    public scroll: IgxVirtualScrollComponent<unknown>;

    /** Whether each option is rendered inside a container of the consumer's own. */
    public wrapped = signal(false);
    /** Swaps in a second `igx-virtual-scroll`, replacing the projected instance. */
    public useSecond = signal(false);
    public window = signal<VirtualDataWindow<unknown>>(this.pageAt(0));

    /** A loaded page the way a remote response carries one, over 100 records. */
    public pageAt(startIndex: number, count = 20): VirtualDataWindow<string> {
        return {
            items: Array.from({ length: count }, (_, i) => `Item ${startIndex + i}`),
            startIndex,
            totalCount: 100,
        };
    }
}

@Component({
    template: `
    <button (click)="toggleDropDown()">Toggle</button>
    <igx-drop-down #dropdown id="test-id" [igxDropDownItemNavigation]="dropdown" [maxHeight]="maxHeight"
        [allowItemsFocus]="true" style="--ig-size: var(--ig-size-medium);">
        @for (item of items; track item.field) {
            <igx-drop-down-item [disabled]="item.disabled" [isHeader]="item.header" [selected]="item.selected">
                {{item.field}}
            </igx-drop-down-item>
        }
    </igx-drop-down>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxDropDownComponent, IgxDropDownItemComponent, IgxDropDownItemNavigationDirective]
})
class IgxDropDownTestComponent {

    @ViewChild(IgxDropDownComponent, { read: IgxDropDownComponent, static: true })
    public dropdown: IgxDropDownComponent;
    public maxHeight: string;

    public items: any[] = [
        { field: 'Item 1' },
        { field: 'Item 2' },
        { field: 'Item 3' },
        { field: 'Item 4' },
        { field: 'Item 5' },
        { field: 'Item 6' },
        { field: 'Item 7' },
        { field: 'Item 8' },
        { field: 'Item 9' },
        { field: 'Item 10' },
        { field: 'Item 11' },
        { field: 'Item 12' },
        { field: 'Item 13' },
        { field: 'Item 14' },
        { field: 'Item 15' }
    ];

    public toggleDropDown() {
        this.dropdown.toggle();
    }
}
@Component({
    template: `
    <button (click)="selectItem5()">Select 5</button>
    <igx-drop-down #dropdown1>
        @for (item of items; track item.field) {
            <igx-drop-down-item>
                {{ item.field }}
            </igx-drop-down-item>
        }
    </igx-drop-down>
    <igx-drop-down #dropdown2>
        @for (item of items; track item.field) {
            <igx-drop-down-item>
                {{ item.field }}
            </igx-drop-down-item>
        }
    </igx-drop-down>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxDropDownComponent, IgxDropDownItemComponent]
})
class DoubleIgxDropDownComponent implements OnInit {

    @ViewChild('dropdown1', { read: IgxDropDownComponent, static: true })
    public dropdown1: IgxDropDownComponent;

    @ViewChild('dropdown2', { read: IgxDropDownComponent, static: true })
    public dropdown2: IgxDropDownComponent;

    public items: any[] = [];

    public selectItem5() {
        this.dropdown1.setSelectedItem(5);
    }

    public ngOnInit() {
        for (let index = 1; index < 100; index++) {
            this.items.push({ field: 'Item ' + index });
        }
    }
}
@Component({
    template: `
    <input (click)="toggleDropDown()" [igxDropDownItemNavigation]="dropdown">
    <!-- Explicit size: the image loads from the network, and without it the line grows (moving the input)
         whenever the image arrives, which races with the drop-down positioning in the tests. -->
    <img src="https://www.google.com/images/branding/googlelogo/1x/googlelogo_color_272x92dp.png" width="272" height="92" (click)="toggleDropDown()">
    <igx-tabs (selectedItemChange)="toggleDropDown()" [tabAlignment]="'justify'">
        <igx-tab-item>
            <igx-tab-header>
                Tab111111111111111111111111
            </igx-tab-header>
            <igx-tab-content>
                <h1>Tab 1 Content</h1>
            </igx-tab-content>
        </igx-tab-item>
        <igx-tab-item [selected]="true">
            <igx-tab-header>
                Tab 2
            </igx-tab-header>
            <igx-tab-content>
                <h1>Tab 2 Content</h1>
            </igx-tab-content>
        </igx-tab-item>
        <igx-tab-item>
            <igx-tab-header>
                Tab 3
            </igx-tab-header>
            <igx-tab-content>
                <h1>Tab 3 Content</h1>
            </igx-tab-content>
        </igx-tab-item>
    </igx-tabs>
    <igx-drop-down #dropdown (selectionChanging)="selectionChanging($event)"
        (opening)="onToggleOpening()" (opened)="onToggleOpened()"
        (closing)="onToggleClosing()" (closed)="onToggleClosed()" [width]="'400px'" [height]="'400px'">
        @for (item of items; track item.field) {
            <igx-drop-down-item>
                {{ item.field }}
            </igx-drop-down-item>
        }
    </igx-drop-down>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxDropDownComponent, IgxDropDownItemComponent, IgxDropDownItemNavigationDirective, IgxTabsComponent, IgxTabItemComponent, IgxTabHeaderComponent, IgxTabContentComponent]
})
class IgxDropDownAnchorTestComponent {
    @ViewChild(IgxTabsComponent, { static: true })
    public tabs: IgxTabsComponent;
    @ViewChild(IgxDropDownComponent, { read: IgxDropDownComponent, static: true })
    public dropdown: IgxDropDownComponent;

    public items: any[] = [
        { field: 'Nav1' },
        { field: 'Nav2' },
        { field: 'Nav3' },
        { field: 'Nav4' }
    ];

    public toggleDropDown() {
        this.dropdown.toggle();
    }

    public selectionChanging(ev) { } // eslint-disable-line

    public onToggleOpening() { }

    public onToggleOpened() { }

    public onToggleClosing() { }

    public onToggleClosed() { }
}
@Component({
    template: ` <input #inputElement [igxDropDownItemNavigation]="dropdownElement" class='test-input' type='text' value='Focus Me!'/>
    <igx-drop-down #dropdownElement [width]="'400px'" [height]="'400px'" [allowItemsFocus]="true">
        @for (item of items; track item.field) {
            <igx-drop-down-item>
                {{ item.field }}
            </igx-drop-down-item>
        }
    </igx-drop-down>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxDropDownComponent, IgxDropDownItemComponent, IgxDropDownItemNavigationDirective]
})
class InputWithDropDownDirectiveComponent {
    @ViewChild(IgxDropDownComponent, { read: IgxDropDownComponent, static: true })
    public dropdown: IgxDropDownComponent;

    @ViewChild(`inputElement`, { static: true })
    public inputElement: ElementRef;

    public items: any[] = [
        { field: 'Nav1' },
        { field: 'Nav2' },
        { field: 'Nav3' },
        { field: 'Nav4' }
    ];
}
@Component({
    template: `
    <igx-drop-down>
        @for (parent of data; track parent.name) {
            <igx-drop-down-item-group [label]="parent.name">
                @for (child of parent.children; track child.value) {
                    <igx-drop-down-item [value]="child.value">
                        {{ child.name }}
                    </igx-drop-down-item>
                }
            </igx-drop-down-item-group>
        }
    </igx-drop-down>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxDropDownComponent, IgxDropDownItemComponent, IgxDropDownGroupComponent]
})
class GroupDropDownComponent {
    @ViewChild(IgxDropDownComponent, { read: IgxDropDownComponent, static: true })
    public dropDown: IgxDropDownComponent;
    @ViewChildren(IgxDropDownGroupComponent, { read: IgxDropDownGroupComponent })
    public groups: QueryList<IgxDropDownGroupComponent>;
    @ViewChildren(IgxDropDownItemComponent, { read: IgxDropDownItemComponent })
    public items: QueryList<IgxDropDownItemComponent>;
    public data = [];
    constructor() {
        for (let i = 0; i < 3; i++) {
            this.data.push({
                name: `Parent ${i + 1}`,
                children: []
            });
            for (let j = 0; j < 3; j++) {
                this.data[i].children.push({
                    name: `Child ${j + 1} of Parent ${i + 1}`,
                    value: `custom-${i + '_' + j}`
                });
            }
        }
    }
}
@Component({
    template: `
        <button igxButton #toggleButton [igxToggleAction]="dropdown" [igxDropDownItemNavigation]="dropdown">Toggle Virtual</button>
        <igx-drop-down #dropdown [allowItemsFocus]="true">
            <div class="wrapping-div">
                <igx-drop-down-item
                *igxFor="let item of items; index as index;
                scrollOrientation: 'vertical'; containerSize: itemsMaxHeight; itemSize: itemHeight;"
                [value]="item" role="option"
                [disabled]="index > 53 && index < 57"
                [index]="index">
                    {{ item.name }}
                </igx-drop-down-item>
            </div>
        </igx-drop-down>
    `,
    styles: [`
    .wrapping-div {
        --item-size: 40px;
        overflow: hidden;
        height: calc(var(--item-size) * 10);
    }

    igx-drop-down-item {
        --size: var(--item-size);
    }
    `],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxDropDownComponent, IgxDropDownItemComponent, IgxForOfDirective, IgxButtonDirective, IgxDropDownItemNavigationDirective, IgxToggleActionDirective]
})
class VirtualizedDropDownComponent {
    @ViewChild('toggleButton', { read: ElementRef, static: true })
    public toggleButton: ElementRef;
    @ViewChild(IgxDropDownComponent, { static: true })
    public dropdown: IgxDropDownComponent;
    @ViewChild(IgxForOfDirective, { read: IgxForOfDirective, static: true })
    public virtualScroll: IgxForOfDirective<any>;
    @ViewChildren(IgxDropDownItemComponent)
    public dropdownItems: QueryList<IgxDropDownItemComponent>;
    public items = [];
    public itemsMaxHeight = 400;
    public itemHeight = 40;
    constructor() {
        this.items = Array.apply(null, { length: 2000 }).map((_e, i) => ({
            name: `Item ${i + 1}`,
            id: i
        }));
    }
}
