import { AfterViewInit, Component, ElementRef, HostBinding, inject, Input, NgZone, OnDestroy, ViewChild } from '@angular/core';
import { IgxTabsBase } from '../tabs.base';
import { IgxTabsDirective } from '../tabs.directive';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { IgxIconButtonDirective, IgxRippleDirective } from 'igniteui-angular/directives';
import { IgxIconComponent } from 'igniteui-angular/icon';
import { getResizeObserver, PlatformUtil, isLeftToRight } from 'igniteui-angular/core';

export const IgxTabsAlignment = {
    start: 'start',
    end: 'end',
    center: 'center',
    justify: 'justify'
} as const;

/** @hidden */
const enum TabScrollButtonStyle {
    Enabled = 'enabled',
    Disabled = 'disabled',
    NotDisplayed = 'not_displayed'
}

export type IgxTabsAlignment = (typeof IgxTabsAlignment)[keyof typeof IgxTabsAlignment];

/** @hidden */
let NEXT_TAB_ID = 0;

/** Time in ms without a scroll event, after which the headers are taken to have stopped scrolling. */
const FOCUS_SCROLL_SETTLE_TIME = 100;

/**
 * Tabs component is used to organize or switch between similar data sets.
 *
 * @igxModule IgxTabsModule
 *
 * @igxTheme igx-tabs-theme
 *
 * @igxKeywords tabs
 *
 * @igxGroup Layouts
 *
 * @remarks
 * The Ignite UI for Angular Tabs component places tabs at the top and allows for scrolling when there are multiple tab items on the screen.
 *
 * @example
 * ```html
 * <igx-tabs>
 *     <igx-tab-item>
 *         <igx-tab-header>
 *             <igx-icon igxTabHeaderIcon>folder</igx-icon>
 *             <span igxTabHeaderLabel>Tab 1</span>
 *         </igx-tab-header>
 *         <igx-tab-content>
 *             Content 1
 *         </igx-tab-content>
 *     </igx-tab-item>
 *     ...
 * </igx-tabs>
 * ```
 */
@Component({
    selector: 'igx-tabs',
    templateUrl: 'tabs.component.html',
    providers: [{ provide: IgxTabsBase, useExisting: IgxTabsComponent }],
    imports: [IgxRippleDirective, IgxIconComponent, NgClass, NgTemplateOutlet, IgxIconButtonDirective]
})

export class IgxTabsComponent extends IgxTabsDirective implements AfterViewInit, OnDestroy {
    private ngZone = inject(NgZone);
    private platform = inject(PlatformUtil);


    /**
     * Gets/Sets the tab alignment. Defaults to `start`.
     */
    @Input()
    public get tabAlignment(): string | IgxTabsAlignment {
        return this._tabAlignment;
    }

    public set tabAlignment(value: string | IgxTabsAlignment) {
        this._tabAlignment = value;
        requestAnimationFrame(() => {
            this.updateScrollButtons();
            this.realignSelectedIndicator();
        });
    }

    /**
     * Determines the tab activation.
     * When set to auto, the tab is instantly selected while navigating with the Left/Right Arrows, Home or End keys and the corresponding panel is displayed.
     * When set to manual, the tab is only focused. The selection happens after pressing Space or Enter.
     * Defaults is auto.
     */
    @Input()
    public activation: 'auto' | 'manual' = 'auto';

    /** @hidden */
    @ViewChild('headerContainer', { static: true })
    public headerContainer: ElementRef<HTMLElement>;

    /** @hidden */
    @ViewChild('viewPort', { static: true })
    public viewPort: ElementRef<HTMLElement>;

    /** @hidden */
    @ViewChild('itemsWrapper', { static: true })
    public itemsWrapper: ElementRef<HTMLElement>;

    /** @hidden */
    @ViewChild('itemsContainer', { static: true })
    public itemsContainer: ElementRef<HTMLElement>;

    /** @hidden */
    @ViewChild('selectedIndicator')
    public selectedIndicator: ElementRef<HTMLElement>;

    /** @hidden */
    @ViewChild('scrollPrevButton')
    public scrollPrevButton: ElementRef<HTMLButtonElement>;

    /** @hidden */
    @ViewChild('scrollNextButton')
    public scrollNextButton: ElementRef<HTMLButtonElement>;

    /** @hidden */
    @HostBinding('class.igx-tabs')
    public defaultClass = true;

    /**  @hidden */
    public offset = 0;

    /** @hidden */
    protected override componentName = 'igx-tabs';

    private _tabAlignment: string | IgxTabsAlignment = 'start';
    private _resizeObserver: ResizeObserver;
    private _focusFrame = 0;
    private _focusScrollTimer: ReturnType<typeof setTimeout> | undefined;
    private _focusScrollListener: (() => void) | null = null;
    private _pointerFocus = false;

    /** @hidden @internal */
    public override ngAfterViewInit(): void {
        super.ngAfterViewInit();

        this.ngZone.runOutsideAngular(() => {
            if (this.platform.isBrowser) {
                this._resizeObserver = new (getResizeObserver())(() => {
                    this.updateScrollButtons();
                    this.realignSelectedIndicator();
                });
                this._resizeObserver.observe(this.headerContainer.nativeElement);
                this._resizeObserver.observe(this.viewPort.nativeElement);
            }
        });
    }

    /** @hidden @internal */
    public override ngOnDestroy(): void {
        super.ngOnDestroy();

        this.ngZone.runOutsideAngular(() => {
            this._resizeObserver?.disconnect();
            this.stopFocusScrollRestore();
        });
    }

    /** @hidden */
    public scrollPrev() {
        this.scroll(false);
    }

    /** @hidden */
    public scrollNext() {
        this.scroll(true);
    }

    /** @hidden */
    public realignSelectedIndicator() {
        if (this.selectedIndex >= 0 && this.selectedIndex < this.items.length) {
            const header = this.items.get(this.selectedIndex).headerComponent.nativeElement;
            this.alignSelectedIndicator(header, 0);
        }
    }

    /** @hidden */
    public resolveHeaderScrollClasses() {
        return {
            'igx-tabs__header-scroll--start': this.tabAlignment === 'start',
            'igx-tabs__header-scroll--end': this.tabAlignment === 'end',
            'igx-tabs__header-scroll--center': this.tabAlignment === 'center',
            'igx-tabs__header-scroll--justify': this.tabAlignment === 'justify',
        };
    }

    /** @hidden @internal */
    public onViewPortPointerDown(): void {
        // A press focuses the element under the pointer, and the browser does not scroll to it.
        // Scrolling the headers then would move the element away from the pointer before the
        // release, so that the click does not happen. The press is over in the next task.
        this._pointerFocus = true;
        this.ngZone.runOutsideAngular(() => setTimeout(() => this._pointerFocus = false));
    }

    /** @hidden @internal */
    public onHeaderFocusIn(event: FocusEvent): void {
        // Focusing a header that is out of view lets the browser scroll the viewport, which leaves
        // the tracked offset behind. Scrolling to the header brings the offset, the scroll position
        // and the scroll buttons back in line with the header the browser scrolled into view.
        const path = event.composedPath();
        const header = this.items
            .map(item => item.headerComponent.nativeElement)
            .find(element => path.includes(element));
        if (!header || this._pointerFocus) {
            return;
        }

        // A header wider than the viewport is scrolled to its start, which can hide a control
        // in it, so for a focused control of such a header the control is scrolled into view.
        const target = path[0];
        const viewPortWidth = this.viewPort.nativeElement.offsetWidth;
        if (target instanceof Element && target !== header && header.offsetWidth > viewPortWidth) {
            this.scrollToDescendant(target);
        } else {
            this.scrollToRange(this.getElementOffset(header), header.offsetWidth);
        }

        this.restoreOffsetAfterFocusScroll();
    }

    /** @hidden */
    protected override scrollTabHeaderIntoView() {
        if (this.selectedIndex >= 0) {
            const tabItems = this.items.toArray();
            const tabHeaderNativeElement = tabItems[this.selectedIndex].headerComponent.nativeElement;

            // Scroll left if there is need
            if (this.getElementOffset(tabHeaderNativeElement) < this.offset) {
                this.scrollElement(tabHeaderNativeElement, false);
            }

            // Scroll right if there is need
            const viewPortOffsetWidth = this.viewPort.nativeElement.offsetWidth;
            const delta = (this.getElementOffset(tabHeaderNativeElement) + tabHeaderNativeElement.offsetWidth) - (viewPortOffsetWidth + this.offset);

            // Fix for IE 11, a difference is accumulated from the widths calculations
            if (delta > 1) {
                this.scrollElement(tabHeaderNativeElement, true);
            }

            this.alignSelectedIndicator(tabHeaderNativeElement);
        } else {
            this.hideSelectedIndicator();
        }
    }

    /** @hidden */
    protected getNextTabId() {
        return NEXT_TAB_ID++;
    }

    /** @hidden */
    protected override onItemChanges() {
        super.onItemChanges();

        Promise.resolve().then(() => {
            this.updateScrollButtons();
        });
    }

    private alignSelectedIndicator(element: HTMLElement, duration = 0.3): void {
        if (this.selectedIndicator) {
            this.selectedIndicator.nativeElement.style.visibility = 'visible';
            this.selectedIndicator.nativeElement.style.transitionDuration = duration > 0 ? `${duration}s` : 'initial';
            this.selectedIndicator.nativeElement.style.width = `${element.offsetWidth}px`;
            this.selectedIndicator.nativeElement.style.transform = `translate(${element.offsetLeft}px)`;
        }
    }

    private hideSelectedIndicator(): void {
        if (this.selectedIndicator) {
            this.selectedIndicator.nativeElement.style.visibility = 'hidden';
        }
    }

    private scroll(scrollNext: boolean): void {
        const headers = this.items.map(item => item.headerComponent.nativeElement);

        // Scrolling back goes to the last header that starts before the offset, also when the offset
        // is past the start of the last header, as after a control at the end of a wide header is focused
        const header = scrollNext
            ? headers.find(element => element.offsetWidth + this.getElementOffset(element) > this.viewPort.nativeElement.offsetWidth + this.offset)
            : headers.filter(element => this.getElementOffset(element) < this.offset).pop();

        if (header) {
            this.scrollElement(header, scrollNext);
        }
    }

    private scrollElement(element: any, scrollNext: boolean): void {
        const viewPortWidth = this.viewPort.nativeElement.offsetWidth;

        this.offset = (scrollNext) ? element.offsetWidth + this.getElementOffset(element) - viewPortWidth : this.getElementOffset(element);
        this.viewPort.nativeElement.scrollLeft = this.getOffset(this.offset);
        this.updateScrollButtons();
    }

    /**
     * Safari scrolls a focused element to the center or to an edge after focusin, in place of the
     * scroll of the headers, also when the offset does not change. With smooth scrolling, that scroll
     * can start after the next frame and last for several frames. Scrolling to the offset again in
     * the next frame, and again once the headers stop scrolling, brings the headers there.
     */
    private restoreOffsetAfterFocusScroll(): void {
        this.ngZone.runOutsideAngular(() => {
            this.stopFocusScrollRestore();

            this._focusFrame = requestAnimationFrame(() => {
                this._focusFrame = 0;
                this.viewPort.nativeElement.scrollLeft = this.getOffset(this.offset);
            });

            const viewPort = this.viewPort.nativeElement;
            const restoreWhenStopped = () => {
                clearTimeout(this._focusScrollTimer);
                this._focusScrollTimer = setTimeout(() => {
                    this.stopFocusScrollRestore();
                    viewPort.scrollLeft = this.getOffset(this.offset);
                }, FOCUS_SCROLL_SETTLE_TIME);
            };
            viewPort.addEventListener('scroll', restoreWhenStopped, { passive: true });
            this._focusScrollListener = () => viewPort.removeEventListener('scroll', restoreWhenStopped);
            // Started without a scroll event too, so that it ends when the headers do not scroll
            restoreWhenStopped();
        });
    }

    private stopFocusScrollRestore(): void {
        if (this._focusFrame) {
            cancelAnimationFrame(this._focusFrame);
        }
        this._focusFrame = 0;
        clearTimeout(this._focusScrollTimer);
        this._focusScrollTimer = undefined;
        this._focusScrollListener?.();
        this._focusScrollListener = null;
    }

    /** Scrolls the headers just enough to bring an element inside a header into view. */
    private scrollToDescendant(element: Element): void {
        // Measured against the headers wrapper like the headers are, so that the scroll position does not matter
        const rect = element.getBoundingClientRect();
        const wrapperElement = this.itemsWrapper.nativeElement;
        const wrapper = wrapperElement.getBoundingClientRect();
        // The rects include a transform of an ancestor, such as a scale, and the offsets and the scroll position do not
        const scale = wrapper.width / wrapperElement.offsetWidth || 1;
        const start = (isLeftToRight(this._element.nativeElement) ? rect.left - wrapper.left : wrapper.right - rect.right) / scale;
        const end = start + rect.width / scale;

        this.scrollToRange(Math.floor(start), Math.ceil(end) - Math.floor(start));
    }

    /**
     * Scrolls the headers just enough to bring the range that starts at `start` into view,
     * or to its start when the range is wider than the viewport.
     */
    private scrollToRange(start: number, width: number): void {
        const viewPortWidth = this.viewPort.nativeElement.offsetWidth;

        if (start < this.offset || width > viewPortWidth) {
            this.offset = start;
        } else if (start + width - (viewPortWidth + this.offset) > 1) {
            this.offset = start + width - viewPortWidth;
        } else {
            return;
        }

        this.viewPort.nativeElement.scrollLeft = this.getOffset(this.offset);
        this.updateScrollButtons();
    }

    private updateScrollButtons() {
        const itemsContainerWidth = this.getTabItemsContainerWidth();

        const scrollPrevButtonStyle = this.resolveLeftScrollButtonStyle(itemsContainerWidth);
        this.setScrollButtonStyle(this.scrollPrevButton.nativeElement, scrollPrevButtonStyle);

        const scrollNextButtonStyle = this.resolveRightScrollButtonStyle(itemsContainerWidth);
        this.setScrollButtonStyle(this.scrollNextButton.nativeElement, scrollNextButtonStyle);
    }

    private setScrollButtonStyle(button: HTMLButtonElement, buttonStyle: TabScrollButtonStyle) {
        if (buttonStyle === TabScrollButtonStyle.Enabled) {
            button.disabled = false;
            button.style.display = '';
        } else if (buttonStyle === TabScrollButtonStyle.Disabled) {
            button.disabled = true;
            button.style.display = '';
        } else if (buttonStyle === TabScrollButtonStyle.NotDisplayed) {
            button.style.display = 'none';
        }
    }
    private resolveLeftScrollButtonStyle(itemsContainerWidth: number): TabScrollButtonStyle {
        const headerContainerWidth = this.headerContainer.nativeElement.offsetWidth;
        const offset = this.offset;

        if (offset === 0) {
            // Fix for IE 11, a difference is accumulated from the widths calculations.
            if (itemsContainerWidth - headerContainerWidth <= 1) {
                return TabScrollButtonStyle.NotDisplayed;
            }
            return TabScrollButtonStyle.Disabled;
        } else {
            return TabScrollButtonStyle.Enabled;
        }
    }

    private resolveRightScrollButtonStyle(itemsContainerWidth: number): TabScrollButtonStyle {
        const viewPortWidth = this.viewPort.nativeElement.offsetWidth;
        const headerContainerWidth = this.headerContainer.nativeElement.offsetWidth;
        const offset = this.offset;
        const total = offset + viewPortWidth;

        // Fix for IE 11, a difference is accumulated from the widths calculations.
        if (itemsContainerWidth - headerContainerWidth <= 1 && offset === 0) {
            return TabScrollButtonStyle.NotDisplayed;
        }

        if (itemsContainerWidth > total) {
            return TabScrollButtonStyle.Enabled;
        } else {
            return TabScrollButtonStyle.Disabled;
        }
    }

    private getTabItemsContainerWidth() {
        // We use this hacky way to get the width of the itemsContainer,
        // because there is inconsistency in IE we cannot use offsetWidth or scrollOffset.
        const itemsContainerChildrenCount = this.itemsContainer.nativeElement.children.length;
        let itemsContainerWidth = 0;

        if (itemsContainerChildrenCount > 1) {
            const lastTab = this.itemsContainer.nativeElement.children[itemsContainerChildrenCount - 1] as HTMLElement;
            itemsContainerWidth = this.getElementOffset(lastTab) + lastTab.offsetWidth;
        }

        return itemsContainerWidth;
    }

    private getOffset(offset: number): number {
        return isLeftToRight(this._element.nativeElement) ? offset : -offset;
    }

    private getElementOffset(element: HTMLElement): number {
        const rtl = !isLeftToRight(this._element.nativeElement);
        return rtl ? this.itemsWrapper.nativeElement.offsetWidth - element.offsetLeft - element.offsetWidth : element.offsetLeft;
    }
}
