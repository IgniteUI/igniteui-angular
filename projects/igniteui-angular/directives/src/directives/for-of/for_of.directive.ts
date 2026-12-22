import { NgForOfContext } from '@angular/common';
import { ChangeDetectorRef, ComponentRef, Directive, EmbeddedViewRef, EventEmitter, Input, IterableChanges, IterableDiffer, IterableDiffers, NgZone, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, TemplateRef, TrackByFunction, ViewContainerRef, booleanAttribute, DOCUMENT, inject, EnvironmentInjector, AfterViewInit, IterableChangeRecord } from '@angular/core';

import { DisplayContainerComponent } from './display.container';
import { HVirtualHelperComponent } from './horizontal.virtual.helper.component';
import { VirtualHelperComponent } from './virtual.helper.component';

import { IgxForOfSyncService, IgxForOfScrollSyncService } from './for_of.sync.service';
import { Subject } from 'rxjs';
import { takeUntil, filter, throttleTime } from 'rxjs/operators';
import { getResizeObserver, runAfterRenderOnce, ScrollingClassController } from 'igniteui-angular/core';
import { IBaseEventArgs, PlatformUtil } from 'igniteui-angular/core';
import { VirtualHelperBaseDirective } from './base.helper.component';

const MAX_PERF_SCROLL_DIFF = 4;

/**
 * Engine max element size per document, keyed by probe edge and DPR (e.g. 'top@1').
 * It changes only with zoom, yet each probe forces a full document layout,
 * so igxFor instances (one per grid row) share one probe instead of each running it.
 */
const maxBrowserSizes = new WeakMap<Document, Map<string, number>>();

/**
 *  @publicApi
 */
export class IgxForOfContext<T, U extends T[] = T[]> {
    constructor(
        public $implicit: T,
        public igxForOf: U,
        public index: number,
        public count: number
    ) { }

    /**
     * A function that returns whether the element is the first or not
     */
    public get first(): boolean {
        return this.index === 0;
    }

    /**
     * A function that returns whether the element is the last or not
     */
    public get last(): boolean {
        return this.index === this.count - 1;
    }

    /**
     * A function that returns whether the element is even or not
     */
    public get even(): boolean {
        return this.index % 2 === 0;
    }

    /**
     * A function that returns whether the element is odd or not
     */
    public get odd(): boolean {
        return !this.even;
    }

}

/** @hidden @internal */
export abstract class IgxForOfToken<T, U extends T[] = T[]> {
    public abstract igxForOf: U & T[] | null;
    public abstract state: IForOfState;
    public abstract totalItemCount: number;
    public abstract scrollPosition: number;

    public abstract chunkLoad: EventEmitter<IForOfState>;
    public abstract chunkPreload: EventEmitter<IForOfState>;
    public abstract chunkSizeChange: EventEmitter<number>;

    public abstract scrollTo(index: number): void;
    public abstract getScrollForIndex(index: number, bottom?: boolean): number;
    public abstract getScroll(): HTMLElement | undefined;

    // TODO: Re-evaluate use for this internally, better expose through separate API
    public abstract igxForItemSize: any;
    public abstract igxForContainerSize: any;
    /** @hidden */
    public abstract dc: ComponentRef<any>
}

@Directive({
    selector: '[igxFor][igxForOf]',
    providers: [
        IgxForOfScrollSyncService,
        { provide: IgxForOfToken, useExisting: IgxForOfDirective }
    ],
    standalone: true
})
export class IgxForOfDirective<T, U extends T[] = T[]> extends IgxForOfToken<T,U> implements OnInit, AfterViewInit, OnChanges, OnDestroy {
    private _viewContainer = inject(ViewContainerRef);
    protected _template = inject<TemplateRef<NgForOfContext<T>>>(TemplateRef);
    protected _differs = inject(IterableDiffers);
    protected _injector = inject(EnvironmentInjector);
    public cdr = inject(ChangeDetectorRef);
    protected _zone = inject(NgZone);
    protected syncScrollService = inject(IgxForOfScrollSyncService);
    protected platformUtil = inject(PlatformUtil);
    protected document = inject(DOCUMENT);
    /** Keeps the scrolling class on the display container while the items scroll. */
    private _scrollingClass = new ScrollingClassController(this._zone, 'igx-display-container--scrolling');
    private _igxForOf: U & T[] | null = null;
    protected _embeddedViewSizesCache = new WeakMap<EmbeddedViewRef<any>, number>();

    /**
     * Sets the data to be rendered.
     * ```html
     * <ng-template igxFor let-item [igxForOf]="data" [igxForScrollOrientation]="'horizontal'"></ng-template>
     * ```
     */
    @Input()
    public get igxForOf(): U & T[] | null {
        return this._igxForOf;
    }

    public set igxForOf(value: U & T[] | null) {
        this._igxForOf = value;
        if(this._differ) {
            this.resolveDataDiff();
        }
    }

    /**
     * Sets the property name from which to read the size in the data object.
     */
    @Input()
    public igxForSizePropName: any;

    /**
     * Specifies the scroll orientation.
     * Scroll orientation can be "vertical" or "horizontal".
     * ```html
     * <ng-template igxFor let-item [igxForOf]="data" [igxForScrollOrientation]="'horizontal'"></ng-template>
     * ```
     */
    @Input()
    public igxForScrollOrientation = 'vertical';

    /**
     * Optionally pass the parent `igxFor` instance to create a virtual template scrolling both horizontally and vertically.
     * ```html
     * <ng-template #scrollContainer igxFor let-rowData [igxForOf]="data"
     *       [igxForScrollOrientation]="'vertical'"
     *       [igxForContainerSize]="'500px'"
     *       [igxForItemSize]="'50px'"
     *       let-rowIndex="index">
     *       <div [style.display]="'flex'" [style.height]="'50px'">
     *           <ng-template #childContainer igxFor let-item [igxForOf]="data"
     *               [igxForScrollOrientation]="'horizontal'"
     *               [igxForScrollContainer]="parentVirtDir"
     *               [igxForContainerSize]="'500px'">
     *                   <div [style.min-width]="'50px'">{{rowIndex}} : {{item.text}}</div>
     *           </ng-template>
     *       </div>
     * </ng-template>
     * ```
     */
    @Input()
    public igxForScrollContainer: any;

    /**
     * Sets the px-affixed size of the container along the axis of scrolling.
     * For "horizontal" orientation this value is the width of the container and for "vertical" is the height.
     * ```html
     * <ng-template igxFor let-item [igxForOf]="data" [igxForContainerSize]="'500px'"
     *      [igxForScrollOrientation]="'horizontal'">
     * </ng-template>
     * ```
     */
    @Input()
    public igxForContainerSize: any;

    /**
     * @hidden
     * @internal
     * Initial chunk size if no container size is passed. If container size is passed then the igxForOf calculates its chunk size
     */
    @Input()
    public igxForInitialChunkSize: any;

    /**
     * Sets the px-affixed size of the item along the axis of scrolling.
     * For "horizontal" orientation this value is the width of the column and for "vertical" is the height or the row.
     * ```html
     * <ng-template igxFor let-item [igxForOf]="data" [igxForScrollOrientation]="'horizontal'" [igxForItemSize]="'50px'"></ng-template>
     * ```
     */
    @Input()
    public igxForItemSize: any;

    /**
     * An event that is emitted after a new chunk has been loaded.
     * ```html
     * <ng-template igxFor [igxForOf]="data" [igxForScrollOrientation]="'horizontal'" (chunkLoad)="loadChunk($event)"></ng-template>
     * ```
     * ```typescript
     * loadChunk(e){
     * alert("chunk loaded!");
     * }
     * ```
     */
    @Output()
    public chunkLoad = new EventEmitter<IForOfState>();

    /**
     * @hidden @internal
     * An event that is emitted when scrollbar visibility has changed.
     */
    @Output()
    public scrollbarVisibilityChanged = new EventEmitter<any>();

    /**
     * @hidden @internal
     * An event that is emitted when chunk size is changing. Emits new value.
     */
    @Output()
    public chunkSizeChange = new EventEmitter<number>();

    /**
     * An event that is emitted after the rendered content size of the igxForOf has been changed.
     */
    @Output()
    public contentSizeChange = new EventEmitter<any>();

    /**
     * An event that is emitted after data has been changed.
     * ```html
     * <ng-template igxFor [igxForOf]="data" [igxForScrollOrientation]="'horizontal'" (dataChanged)="dataChanged($event)"></ng-template>
     * ```
     * ```typescript
     * dataChanged(e){
     * alert("data changed!");
     * }
     * ```
     */
    @Output()
    public dataChanged = new EventEmitter<IForOfDataChangeEventArgs>();

    @Output()
    public beforeViewDestroyed = new EventEmitter<EmbeddedViewRef<any>>();

    /**
     * An event that is emitted on chunk loading to emit the current state information - startIndex, endIndex, totalCount.
     * Can be used for implementing remote load on demand for the igxFor data.
     * ```html
     * <ng-template igxFor [igxForOf]="data" [igxForScrollOrientation]="'horizontal'" (chunkPreload)="chunkPreload($event)"></ng-template>
     * ```
     * ```typescript
     * chunkPreload(e){
     * alert("chunk is loading!");
     * }
     * ```
     */
    @Output()
    public chunkPreload = new EventEmitter<IForOfState>();

    /**
     * @hidden
     */
    public dc!: ComponentRef<DisplayContainerComponent>;

    /**
     * The current state of the directive. It contains `startIndex` and `chunkSize`.
     * state.startIndex - The index of the item at which the current visible chunk begins.
     * state.chunkSize - The number of items the current visible chunk holds.
     * These options can be used when implementing remote virtualization as they provide the necessary state information.
     * ```typescript
     * const gridState = this.parentVirtDir.state;
     * ```
     */
    public state: IForOfState = {
        startIndex: 0,
        chunkSize: 0
    };

    protected func!: (evt: any) => void;
    protected _sizesCache: number[] = [];
    protected scrollComponent!: VirtualHelperBaseDirective;
    protected _differ: IterableDiffer<T> | null = null;
    protected _trackByFn!: TrackByFunction<T>;
    protected individualSizeCache: number[] = [];
    /**
     * @hidden
     */
    /** Internal track for scroll top that is being virtualized */
    public _virtScrollPosition = 0;
    /** If the next onScroll event is triggered due to internal setting of scrollTop */
    protected _bScrollInternal = false;
    // End properties related to virtual height handling
    protected _embeddedViews: Array<EmbeddedViewRef<any>> = [];
    protected contentResizeNotify = new Subject<void>();
    protected contentObserver!: ResizeObserver;
    protected viewObserver!: ResizeObserver;
    protected viewResizeNotify = new Subject<ResizeObserverEntry[]>();
    /** Size that is being virtualized. */
    protected _virtSize = 0;
    /**
     * @hidden
     */
    protected destroy$ = new Subject<any>();

    private _totalItemCount: number = null!;
    protected _adjustToIndex: number | null = null;
    // Start properties related to virtual size handling due to browser limitation
    /** Maximum size for an element of the browser. */
    private _maxSize!: number;
    /**
     * Ratio for height that's being virtualizaed and the one visible
     * If _virtHeightRatio = 1, the visible height and the virtualized are the same, also _maxSize > _virtHeight.
     */
    private _virtRatio = 1;

    /**
     * The total count of the virtual data items, when using remote service.
     * Similar to the property totalItemCount, but this will allow setting the data count into the template.
     * ```html
     * <ng-template igxFor let-item [igxForOf]="data | async" [igxForTotalItemCount]="count | async"
     *  [igxForContainerSize]="'500px'" [igxForItemSize]="'50px'"></ng-template>
     * ```
     */
    @Input()
    public get igxForTotalItemCount(): number {
        return this.totalItemCount;
    }
    public set igxForTotalItemCount(value: number) {
        this.totalItemCount = value;
    }

    /**
     * The total count of the virtual data items, when using remote service.
     * ```typescript
     * this.parentVirtDir.totalItemCount = data.Count;
     * ```
     */
    public get totalItemCount() {
        return this._totalItemCount;
    }

    public set totalItemCount(val) {
        if (this._totalItemCount !== val) {
            this._totalItemCount = val;
            // update sizes in case total count changes.
            const newSize = this.initSizesCache(this.igxForOf!);
            const sizeDiff = this.scrollComponent.size - newSize;
            this.scrollComponent.size = newSize;
            const lastChunkExceeded = this.state.startIndex! + this.state.chunkSize! > val;
            if (lastChunkExceeded) {
                this.state.startIndex = val - this.state.chunkSize!;
            }
            this._adjustScrollPositionAfterSizeChange(sizeDiff);
        }
    }

    public get displayContainer(): HTMLElement | undefined {
        return this.dc?.instance?._viewContainer?.element?.nativeElement;
    }

    public get virtualHelper() {
        return this.scrollComponent.nativeElement;
    }

    /**
     * @hidden
     */
    public get isRemote(): boolean {
        return this.totalItemCount !== null;
    }

    /**
     *
     * Gets/Sets the scroll position.
     * ```typescript
     * const position = directive.scrollPosition;
     * directive.scrollPosition = value;
     * ```
     */
    public get scrollPosition(): number {
        return this.scrollComponent.scrollAmount;
    }
    public set scrollPosition(val: number) {
        if (val === this.scrollComponent.scrollAmount) {
            // Nothing scrolls, so no scroll event follows to take the flag of a scroll that the directive started.
            this._bScrollInternal = false;
            return;
        }
        if (this.igxForScrollOrientation === 'horizontal' && this.scrollComponent) {
            this.scrollComponent.nativeElement.scrollLeft = this.isRTL ? -val : val;
        } else if (this.scrollComponent) {
            this.scrollComponent.nativeElement.scrollTop = val;
        }
    }

    /**
     * @hidden
     */
    protected get isRTL() {
        if (!this.platformUtil.isBrowser) {
            return false;
        }
        const dir = window.getComputedStyle(this.dc.instance._viewContainer.element.nativeElement).getPropertyValue('direction');
        return dir === 'rtl';
    }

    protected get sizesCache(): number[] {
        return this._sizesCache;
    }
    protected set sizesCache(value: number[]) {
        this._sizesCache = value;
    }

    /**
     * The live scroll position. `scrollAmount` is updated by the scroll handler, so after a programmatic scroll it keeps
     * the previous position until the scroll event arrives. A detached scrollbar has lost its position, so keep it then.
     * Reading `scrollTop` needs an up-to-date layout: read it before changing the DOM, to not force an extra layout.
     */
    private get _liveScrollPosition() {
        const scroll = this.getScroll();
        return this.igxForScrollOrientation === 'vertical' && scroll?.isConnected ?
            scroll.scrollTop : this.scrollComponent.scrollAmount;
    }

    private _isScrolledToBottom(scrollPosition: number) {
        if (!this.getScroll()) {
            return true;
        }
        const scrollHeight = this.scrollComponent.size;
        // Use === and not >= because `scrollTop + container size` can't be bigger than `scrollHeight`, unless something isn't updated.
        // Also use Math.round because Chrome has some inconsistencies and `scrollTop + container` can be float when zooming the page.
        return Math.round(scrollPosition + this.igxForContainerSize) === scrollHeight;
    }

    private get _isAtBottomIndex() {
        return this.igxForOf && this.state.startIndex! + this.state.chunkSize! > this.igxForOf.length;
    }

    public verticalScrollHandler(event: any) {
        this.onScroll(event);
    }

    public isScrollable() {
        return this.scrollComponent.size > parseFloat(this.igxForContainerSize);
    }

    protected get embeddedViewNodes() {
        const result = new Array(this._embeddedViews.length);
        for (let i = 0; i < this._embeddedViews.length; i++) {
            const view = this._embeddedViews[i];
            for (const node of view.rootNodes) {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    result[i] = node;
                    break;
                } else {
                    const nextElem = node.nextElementSibling;
                    if (nextElem) {
                        result[i] = nextElem;
                    }
                }
            }
        }
        return result;
    }

    /**
     * @hidden
     */
    public ngOnInit(): void {
        const vc = this.igxForScrollContainer ? this.igxForScrollContainer._viewContainer : this._viewContainer;
        this.igxForSizePropName = this.igxForSizePropName || 'width';
        this.dc = this._viewContainer.createComponent(DisplayContainerComponent, { index: 0 });
        this.dc.instance.scrollDirection = this.igxForScrollOrientation;
        if (this.igxForOf && this.igxForOf.length) {
            this.scrollComponent = this.syncScrollService.getScrollMaster(this.igxForScrollOrientation)!;
            this.state.chunkSize = this._calculateChunkSize();
            this.dc.instance.notVirtual = !(this.igxForContainerSize && this.state.chunkSize < this.igxForOf.length);
            if (this.scrollComponent && !this.scrollComponent.destroyed) {
                this.state.startIndex = Math.min(this.getIndexAt(this.scrollPosition, this.sizesCache),
                    this.igxForOf.length - this.state.chunkSize);
            }
            for (let i = this.state.startIndex!; i < this.state.startIndex! + this.state.chunkSize! &&
                this.igxForOf[i] !== undefined; i++) {
                const input = this.igxForOf[i];
                const embeddedView = this.dc.instance._vcr.createEmbeddedView(
                    this._template,
                    new IgxForOfContext<T, U>(input, this.igxForOf, this.getContextIndex(input), this.igxForOf.length) as any
                );
                this._embeddedViews.push(embeddedView);
            }
        }
        this._maxSize = this._calcMaxBrowserSize();
        if (this.igxForScrollOrientation === 'vertical') {
            this.dc.instance._viewContainer.element.nativeElement.style.transform = `translateY(0px)`;
            this.scrollComponent = this.syncScrollService.getScrollMaster(this.igxForScrollOrientation)!;
            if (!this.scrollComponent || this.scrollComponent.destroyed) {
                this.scrollComponent = vc.createComponent(VirtualHelperComponent).instance;
            }

            this.scrollComponent.size = this.igxForOf ? this._calcSize() : 0;
            this.syncScrollService.setScrollMaster(this.igxForScrollOrientation, this.scrollComponent);
            this._zone.runOutsideAngular(() => {
                this.verticalScrollHandler = this.verticalScrollHandler.bind(this);
                this.scrollComponent.nativeElement.addEventListener('scroll', this.verticalScrollHandler);
                this.dc.instance.scrollContainer = this.scrollComponent.nativeElement;
            });
            const destructor = takeUntil<any>(this.destroy$);
            this.contentResizeNotify.pipe(
                filter(() => this.igxForContainerSize && this.igxForOf && this.igxForOf.length > 0),
                throttleTime(40, undefined, { leading: false, trailing: true }),
                destructor
            ).subscribe(() => this._zone.runTask(() => this.updateSizes()));
        }

        if (this.igxForScrollOrientation === 'horizontal') {
            this.func = (evt) => this.onHScroll(evt);
            this.scrollComponent = this.syncScrollService.getScrollMaster(this.igxForScrollOrientation)!;
            if (!this.scrollComponent) {
                this.scrollComponent = vc.createComponent(HVirtualHelperComponent).instance;
                this.scrollComponent.size = this.igxForOf ? this._calcSize() : 0;
                this.syncScrollService.setScrollMaster(this.igxForScrollOrientation, this.scrollComponent);
                this._zone.runOutsideAngular(() => {
                    this.scrollComponent.nativeElement.addEventListener('scroll', this.func);
                    this.dc.instance.scrollContainer = this.scrollComponent.nativeElement;
                });
            } else {
                this._zone.runOutsideAngular(() => {
                    this.scrollComponent.nativeElement.addEventListener('scroll', this.func);
                    this.dc.instance.scrollContainer = this.scrollComponent.nativeElement;
                });
            }
            this._updateScrollOffset();
        }
        this._differ = this._differs.find(this.igxForOf || []).create(this.igxForTrackBy);
        this.resolveDataDiff();
    }

    public ngAfterViewInit(): void {
        if (this.igxForScrollOrientation === 'vertical') {
            this._zone.runOutsideAngular(() => {
                if (this.platformUtil.isBrowser) {
                    this.contentObserver = new (getResizeObserver())(() => this.contentResizeNotify.next());
                    this.contentObserver.observe(this.dc.instance._viewContainer.element.nativeElement);
                }
            });
        }
    }

    /**
     * @hidden
     * Resolves the element a view is tracked by.
     *
     * The view's root nodes are not always elements: when the template's root is
     * a control flow block they are comment anchors, and the rendered element
     * follows the first of them. Both lookups can come up empty - the view may
     * hold no element at all, or be torn down before its content is rendered -
     * in which case there is nothing to observe and null is returned.
     */
    protected getViewObservedNode(view: EmbeddedViewRef<any> | null | undefined): Element | null {
        const rootNodes = view?.rootNodes ?? [];
        const elementNode = rootNodes.find(node=> node?.nodeType === Node.ELEMENT_NODE);
        const candidate = elementNode ?? rootNodes[0]?.nextElementSibling;
        return candidate?.nodeType === Node.ELEMENT_NODE ? candidate : null;
    }

    protected subscribeToViewObserver(target: Element | null) {
        if (!target) {
            return;
        }

        if (this.igxForScrollOrientation === 'vertical' && this.viewObserver) {
            this._zone.runOutsideAngular(() => {
                if (this.platformUtil.isBrowser) {
                    this.viewObserver.observe(target);
                }
            });
        }
    }

    /**
     * @hidden
     */
    public ngOnDestroy() {
        this.removeScrollEventListeners();
        this._scrollingClass.clear();
        this.destroy$.next(true);
        this.destroy$.complete();
        if (this.contentObserver) {
            this.contentObserver.disconnect();
        }

        if (this.viewObserver) {
            this.viewObserver.disconnect();
        }
    }

    /**
     * @hidden @internal
     * Asserts the correct type of the context for the template that `igxForOf` will render.
     *
     * The presence of this method is a signal to the Ivy template type-check compiler that the
     * ForOf structural directive renders its template with a specific context type.
     */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    public static ngTemplateContextGuard<T, U extends T[]>(_dir: IgxForOfDirective<T, U>, ctx: any):
        ctx is IgxForOfContext<T, U> {
        return true;
    }

    /**
     * @hidden
     */
    public ngOnChanges(changes: SimpleChanges): void {
        const forOf = 'igxForOf';
        if (forOf in changes) {
            const value = changes[forOf].currentValue;
            if (!this._differ && value) {
                try {
                    this._differ = this._differs.find(value).create(this.igxForTrackBy);
                } catch (_e) {
                    throw new Error(
                        `Cannot find a differ supporting object "${value}" of type "${getTypeNameForDebugging(value)}".
                     NgFor only supports binding to Iterables such as Arrays.`);
                }
            }
        }
        const defaultItemSize = 'igxForItemSize';
        if (defaultItemSize in changes && !changes[defaultItemSize].firstChange && this.igxForOf) {
            // handle default item size changed.
            this.initSizesCache(this.igxForOf);
            this._applyChanges();
        }
        const containerSize = 'igxForContainerSize';
        if (containerSize in changes && !changes[containerSize].firstChange && this.igxForOf) {
            const prevSize = parseFloat(changes[containerSize].previousValue);
            const newSize = parseFloat(changes[containerSize].currentValue);
            this._recalcOnContainerChange({prevSize, newSize});
        }
    }

    /**
     * @hidden
     */
    public resolveDataDiff(): void {
        if (this._differ) {
            const changes = this._differ.diff(this.igxForOf);
            if (changes) {
                //  re-init cache.
                if (!this.igxForOf) {
                    this.igxForOf = [] as unknown as U;
                }
                this._updateSizeCache();
                this._zone.run(() => {
                    this._applyChanges();
                    this.cdr.markForCheck();
                    this._updateScrollOffset();
                    const args: IForOfDataChangeEventArgs = {
                        containerSize: this.igxForContainerSize,
                        state: this.state
                    };
                    this.dataChanged.emit(args);
                });
            }
        }
    }


    /**
     * Shifts the scroll thumb position.
     * ```typescript
     * this.parentVirtDir.addScroll(5);
     * ```
     *
     * @param addTop negative value to scroll up and positive to scroll down;
     */
    public addScrollTop(add: number): boolean {
        return this.addScroll(add);
    }

    /**
     * Shifts the scroll thumb position.
     * ```typescript
     * this.parentVirtDir.addScroll(5);
     * ```
     *
     * @param add negative value to scroll previous and positive to scroll next;
     */
    public addScroll(add: number): boolean {
        if (add === 0) {
            return false;
        }
        const originalVirtScrollTop = this._virtScrollPosition;
        const containerSize = parseFloat(this.igxForContainerSize);
        const maxVirtScrollTop = this._virtSize - containerSize;

        this._bScrollInternal = true;
        this._virtScrollPosition += add;
        this._virtScrollPosition = this._virtScrollPosition > 0 ?
            (this._virtScrollPosition < maxVirtScrollTop ? this._virtScrollPosition : maxVirtScrollTop) :
            0;

        this.scrollPosition += add / this._virtRatio;
        if (Math.abs(add / this._virtRatio) < 1) {
            // Actual scroll delta that was added is smaller than 1 and onScroll handler doesn't trigger when scrolling < 1px
            const scrollOffset = this.fixedUpdateAllElements(this._virtScrollPosition);
            // scrollOffset = scrollOffset !== parseInt(this.igxForItemSize, 10) ? scrollOffset : 0;
            runAfterRenderOnce(this._injector, () => {
                this.dc.instance._viewContainer.element.nativeElement.style.transform = `translateY(${-scrollOffset}px)`;
            }, 'write');
        }

        const maxRealScrollTop = this.scrollComponent.nativeElement.scrollHeight - containerSize;
        if ((this._virtScrollPosition > 0 && this.scrollPosition === 0) ||
            (this._virtScrollPosition < maxVirtScrollTop && this.scrollPosition === maxRealScrollTop)) {
            // Actual scroll position is at the top or bottom, but virtual one is not at the top or bottom (there's more to scroll)
            // Recalculate actual scroll position based on the virtual scroll.
            this.scrollPosition = this._virtScrollPosition / this._virtRatio;
        } else if (this._virtScrollPosition === 0 && this.scrollPosition > 0) {
            // Actual scroll position is not at the top, but virtual scroll is. Just update the actual scroll
            this.scrollPosition = 0;
        } else if (this._virtScrollPosition === maxVirtScrollTop && this.scrollPosition < maxRealScrollTop) {
            // Actual scroll position is not at the bottom, but virtual scroll is. Just update the acual scroll
            this.scrollPosition = maxRealScrollTop;
        }
        return this._virtScrollPosition !== originalVirtScrollTop;
    }

    /**
     * Scrolls to the specified index.
     * ```typescript
     * this.parentVirtDir.scrollTo(5);
     * ```
     *
     * @param index
     */
    public scrollTo(index: number) {
        if (index < 0 || index > (this.isRemote ? this.totalItemCount : this.igxForOf!.length) - 1) {
            return;
        }
        const containerSize = parseFloat(this.igxForContainerSize);
        const isPrevItem = index < this.state.startIndex! || this.scrollPosition > this.sizesCache[index];
        let nextScroll = isPrevItem ? this.sizesCache[index] : this.sizesCache[index + 1] - containerSize;
        if (nextScroll < 0) {
            return;
        }
        const maxVirtScrollTop = this._virtSize - containerSize;
        if (nextScroll > maxVirtScrollTop) {
            nextScroll = maxVirtScrollTop;
        }
        this._bScrollInternal = true;
        this._virtScrollPosition = nextScroll;
        this.scrollPosition = this._virtScrollPosition / this._virtRatio;
        this._adjustToIndex = !isPrevItem ? index : null;
    }

    /**
     * Scrolls by one item into the appropriate next direction.
     * For "horizontal" orientation that will be the right column and for "vertical" that is the lower row.
     * ```typescript
     * this.parentVirtDir.scrollNext();
     * ```
     */
    public scrollNext() {
        const scr = Math.abs(Math.ceil(this.scrollPosition));
        const endIndex = this.getIndexAt(scr + parseFloat(this.igxForContainerSize), this.sizesCache);
        this.scrollTo(endIndex);
    }

    /**
     * Scrolls by one item into the appropriate previous direction.
     * For "horizontal" orientation that will be the left column and for "vertical" that is the upper row.
     * ```typescript
     * this.parentVirtDir.scrollPrev();
     * ```
     */
    public scrollPrev() {
        this.scrollTo(this.state.startIndex! - 1);
    }

    /**
     * Scrolls by one page into the appropriate next direction.
     * For "horizontal" orientation that will be one view to the right and for "vertical" that is one view to the bottom.
     * ```typescript
     * this.parentVirtDir.scrollNextPage();
     * ```
     */
    public scrollNextPage() {
        this.addScroll(parseFloat(this.igxForContainerSize));
    }

    /**
     * Scrolls by one page into the appropriate previous direction.
     * For "horizontal" orientation that will be one view to the left and for "vertical" that is one view to the top.
     * ```typescript
     * this.parentVirtDir.scrollPrevPage();
     * ```
     */
    public scrollPrevPage() {
        const containerSize = (parseFloat(this.igxForContainerSize));
        this.addScroll(-containerSize);
    }

    /**
     * @hidden
     */
    public getColumnScrollLeft(colIndex: number) {
        return this.sizesCache[colIndex];
    }

    /**
     * Returns the total number of items that are fully visible.
     * ```typescript
     * this.parentVirtDir.getItemCountInView();
     * ```
     */
    public getItemCountInView() {
        let startIndex = this.getIndexAt(this.scrollPosition, this.sizesCache);
        if (this.scrollPosition - this.sizesCache[startIndex] > 0) {
            // fisrt item is not fully in view
            startIndex++;
        }
        const endIndex = this.getIndexAt(this.scrollPosition + parseFloat(this.igxForContainerSize), this.sizesCache);
        return endIndex - startIndex;
    }

    /**
     * Returns a reference to the scrollbar DOM element.
     * This is either a vertical or horizontal scrollbar depending on the specified igxForScrollOrientation.
     * ```typescript
     * dir.getScroll();
     * ```
     */
    public getScroll() {
        return this.scrollComponent?.nativeElement;
    }
    /**
     * Returns the size of the element at the specified index.
     * ```typescript
     * this.parentVirtDir.getSizeAt(1);
     * ```
     */
    public getSizeAt(index: number) {
        return this.sizesCache[index + 1] - this.sizesCache[index];
    }

    /**
     * @hidden
     * Function that is called to get the native scrollbar size that the browsers renders.
     */
    public getScrollNativeSize() {
        return this.scrollComponent ? this.scrollComponent.scrollNativeSize : 0;
    }

    /**
     * Returns the scroll offset of the element at the specified index.
     * ```typescript
     * this.parentVirtDir.getScrollForIndex(1);
     * ```
     */
    public getScrollForIndex(index: number, bottom?: boolean) {
        const containerSize = parseFloat(this.igxForContainerSize);
        const scroll = bottom ? Math.max(0, this.sizesCache[index + 1] - containerSize) : this.sizesCache[index];
        return scroll;
    }

    /**
     * Returns the index of the element at the specified offset.
     * ```typescript
     * this.parentVirtDir.getIndexAtScroll(100);
     * ```
     */
    public getIndexAtScroll(scrollOffset: number) {
        return this.getIndexAt(scrollOffset, this.sizesCache);
    }
    /**
     * Returns whether the target index is outside the view.
     * ```typescript
     * this.parentVirtDir.isIndexOutsideView(10);
     * ```
     */
    public isIndexOutsideView(index: number) {
        const targetNode = index >= this.state.startIndex! && index <= this.state.startIndex! + this.state.chunkSize! ?
            this.embeddedViewNodes[index - this.state.startIndex!] : null;
        const rowHeight = this.getSizeAt(index);
        const containerSize = parseFloat(this.igxForContainerSize);
        const containerOffset = -(this.scrollPosition - this.sizesCache[this.state.startIndex!]);
        const endTopOffset = targetNode ? targetNode.offsetTop + rowHeight + containerOffset : containerSize + rowHeight;
        return !targetNode || targetNode.offsetTop < Math.abs(containerOffset)
            || containerSize && endTopOffset - containerSize > 5;
    }

    protected getNodeSize(rNode: Element, _index: number): number {
        const dimension = this.igxForScrollOrientation === 'horizontal' ?
        this.igxForSizePropName : 'height';
        const nodeSize = dimension === 'height' ?
            rNode.clientHeight + this.getBorder(rNode, dimension) + this.getMargin(rNode, dimension):
            rNode.clientWidth + this.getBorder(rNode, dimension) + this.getMargin(rNode, dimension);
        return nodeSize;
    }


    /**
     * @hidden
     * Function that recalculates and updates cache sizes.
     */
    public recalcUpdateSizes(prevState?: IForOfState) {
        if (prevState && prevState.startIndex === this.state.startIndex && prevState.chunkSize === this.state.chunkSize) {
            // nothing changed
            return;
        }

        const diffs = [];
        let totalDiff = 0;
        const nodes = this.embeddedViewNodes;
        for (let index = 0; index < this._embeddedViews.length; index++) {
            const targetIndex = this.state.startIndex! + index;
            const nodeSize = this.getNodeSize(nodes[index], index);
            const oldVal = this.individualSizeCache[targetIndex];
            const currDiff = nodeSize - oldVal;
            diffs.push(currDiff);
            totalDiff += currDiff;
            this.individualSizeCache[targetIndex] = nodeSize;
            this.sizesCache[targetIndex + 1] = (this.sizesCache[targetIndex] || 0) + nodeSize;
        }
        // update cache
        if (Math.abs(totalDiff) > 0) {
            for (let j = this.state.startIndex! + this.state.chunkSize! + 1; j < this.sizesCache.length; j++) {
                this.sizesCache[j] = (this.sizesCache[j] || 0) + totalDiff;
            }

            // update scrBar heights/widths
            const reducer = (acc: number, val: number) => acc + val;

            // Read before the scrollbar size changes: the items were just measured, so the layout is up to date.
            const scrollPosition = this._liveScrollPosition;
            this._virtSize += totalDiff;
            if (this._virtSize > this._maxSize) {
                this._virtRatio = this._virtSize / this._maxSize;
            }
            this.scrollComponent.size = Math.min(this.scrollComponent.size + totalDiff, this._maxSize);

            if (!this.scrollComponent.destroyed) {
                this.scrollComponent.cdr.detectChanges();
            }
            const scrToBottom = this._isScrolledToBottom(scrollPosition) && !this.dc.instance.notVirtual &&
                (this._adjustToIndex === null ||
                    this._adjustToIndex === (this.isRemote ? this.totalItemCount : this.igxForOf!.length) - 1);
            if (scrToBottom && !this._isAtBottomIndex) {
                const containerSize = parseFloat(this.igxForContainerSize);
                const maxVirtScrollTop = this._virtSize - containerSize;
                this._bScrollInternal = true;
                this._virtScrollPosition = maxVirtScrollTop;
                this.scrollPosition = maxVirtScrollTop / this._virtRatio;
                // The item that scrollTo() scrolled to is in view at the bottom, so there is nothing left to adjust.
                this._adjustToIndex = null;
                return;
            }
            if (this._adjustToIndex !== null) {
                // in case scrolled to specific index where after scroll heights are changed
                // need to adjust the offsets so that item is last in view.
                const updatesToIndex = this._adjustToIndex - this.state.startIndex! + 1;
                const sumDiffs = diffs.slice(0, updatesToIndex).reduce(reducer, 0);
                if (sumDiffs !== 0) {
                    this.addScroll(sumDiffs);
                }
                this._adjustToIndex = null;
            }
        }
    }

    /**
     * @hidden
     * Reset scroll position.
     * Needed in case scrollbar is hidden/detached but we still need to reset it.
     */
    public resetScrollPosition() {
        this.scrollPosition = 0;
        this.scrollComponent.scrollAmount = 0;
    }

    /**
     * @hidden
     */
    protected removeScrollEventListeners() {
        if (this.igxForScrollOrientation === 'horizontal') {
            this._zone.runOutsideAngular(() => this.scrollComponent?.nativeElement?.removeEventListener('scroll', this.func));
        } else {
            this._zone.runOutsideAngular(() =>
                this.scrollComponent?.nativeElement?.removeEventListener('scroll', this.verticalScrollHandler)
            );
        }
    }

    /**
     * @hidden
     * Function that is called when scrolling vertically
     */
    protected onScroll(_event: any) {
        /* in certain situations this may be called when no scrollbar is visible */
        if (!parseFloat(this.scrollComponent.nativeElement.style.height)) {
            return;
        }
        // Read the scroll element, not the event target: the grid handles the event after a throttle, when the
        // browser has cleared the target of an event in a shadow tree.
        this.scrollComponent.scrollAmount = this.scrollComponent.nativeElement.scrollTop;
        if (!this._bScrollInternal) {
            // A scroll that the directive did not start supersedes the item that scrollTo() scrolled to.
            this._adjustToIndex = null;
            this._calcVirtualScrollPosition(this.scrollComponent.scrollAmount);
        } else {
            this._bScrollInternal = false;
        }
        this.markScrolling();
        const prevStartIndex = this.state.startIndex;
        const scrollOffset = this.fixedUpdateAllElements(this._virtScrollPosition);

        runAfterRenderOnce(this._injector, () => {
            this.dc.instance._viewContainer.element.nativeElement.style.transform = `translateY(${-scrollOffset}px)`;
        }, 'write');
        runAfterRenderOnce(this._injector, () => this.recalcUpdateSizes());

        this.dc.changeDetectorRef.detectChanges();
        if (prevStartIndex !== this.state.startIndex) {
            this.chunkLoad.emit(this.state);
        }
    }


    /**
     * @hidden
     * @internal
     */
    public updateScroll(): void {
        if (this.igxForScrollOrientation === "horizontal") {
            const scrollAmount = this.scrollComponent.nativeElement["scrollLeft"];
            this.scrollComponent.scrollAmount = scrollAmount;
            this._updateScrollOffset();
        }
    }

    protected updateSizes() {
        if (!this.scrollComponent.nativeElement.isConnected) return;
        const scrollable = this.isScrollable();
        this.recalcUpdateSizes();
        this._applyChanges();
        this._updateScrollOffset();
        if (scrollable !== this.isScrollable()) {
            this.scrollbarVisibilityChanged.emit();
        } else {
            this.contentSizeChange.emit();
        }
    }

    protected updateViewSizes(entries:ResizeObserverEntry[] ) {
        for (const entry of entries) {
            const index = parseInt(entry.target.getAttribute('data-index')!, 10);
            const height = entry.contentRect.height;
            const embView = this._embeddedViews[index - this.state.startIndex!];
            if (embView) {
                this._embeddedViewSizesCache.set(embView, height);
            }
        }
        this.recalcUpdateSizes();
    }

    /**
     * @hidden
     */
    protected fixedUpdateAllElements(inScrollTop: number): number {
        const count = this.isRemote ? this.totalItemCount : this.igxForOf!.length;
        let newStart = this.getIndexAt(inScrollTop, this.sizesCache);

        if (newStart + this.state.chunkSize! > count) {
            newStart = count - this.state.chunkSize!;
        }

        const prevStart = this.state.startIndex!;
        const diff = newStart - this.state.startIndex!;
        this.state.startIndex = newStart;

        if (diff) {
            this.chunkPreload.emit(this.state);
            if (!this.isRemote) {

                // recalculate and apply page size.
                if (diff && Math.abs(diff) <= MAX_PERF_SCROLL_DIFF) {
                    if (diff > 0) {
                        this.moveApplyScrollNext(prevStart);
                    } else {
                        this.moveApplyScrollPrev(prevStart);
                    }
                } else {
                    this.fixedApplyScroll();
                }
            }
        }

        return inScrollTop - this.sizesCache[this.state.startIndex];
    }

    /**
     * @hidden
     * The function applies an optimized state change for scrolling down/right employing context change with view rearrangement
     */
    protected moveApplyScrollNext(prevIndex: number): void {
        const start = prevIndex + this.state.chunkSize!;
        const end = start + this.state.startIndex! - prevIndex;
        const container = this.dc.instance._vcr as ViewContainerRef;

        for (let i = start; i < end && this.igxForOf![i] !== undefined; i++) {
            const embView = this._embeddedViews.shift();
            if (embView && !embView.destroyed) {
                this.scrollFocus(embView.rootNodes.find(node => node.nodeType === Node.ELEMENT_NODE)
                    || embView.rootNodes[0].nextElementSibling);
                const view = container.detach(0)!;
                this.updateTemplateContext(embView.context, i);

                // Because in Elements the whole parent div (containing data-index) gets removed (possibly due to being disconnected). In Angular it just gets moved.
                // This ensures to update it with the new context and remove it first from DOM because of detach action before inserting it manually.
                view.detectChanges();

                container.insert(view);
                this._embeddedViews.push(embView);
            }
        }
    }

    /**
     * @hidden
     * The function applies an optimized state change for scrolling up/left employing context change with view rearrangement
     */
    protected moveApplyScrollPrev(prevIndex: number): void {
        const container = this.dc.instance._vcr as ViewContainerRef;
        for (let i = prevIndex - 1; i >= this.state.startIndex! && this.igxForOf![i] !== undefined; i--) {
            const embView = this._embeddedViews.pop();
            if (embView && !embView.destroyed) {
                this.scrollFocus(embView.rootNodes.find(node => node.nodeType === Node.ELEMENT_NODE)
                    || embView.rootNodes[0].nextElementSibling);
                // embView and view both refer to the same collections
                const view = container.detach(container.length - 1)!;
                this.updateTemplateContext(embView.context, i);
                view.detectChanges();

                container.insert(view, 0);
                this._embeddedViews.unshift(embView);
            }
        }
    }

    /**
     * @hidden
     */
    protected getContextIndex(input: T) {
        return this.isRemote ? this.state.startIndex! + this.igxForOf!.indexOf(input) : this.igxForOf!.indexOf(input);
    }

    /**
     * @hidden
     * Function which updates the passed context of an embedded view with the provided index
     * from the view container.
     * Often, called while handling a scroll event.
     */
    protected updateTemplateContext(context: any, index = 0): void {
        context.$implicit = this.igxForOf![index];
        context.index = this.getContextIndex(this.igxForOf![index]);
        context.count = this.igxForOf!.length;
    }

    /**
     * @hidden
     * The function applies an optimized state change through context change for each view
     */
    protected fixedApplyScroll(): void {
        let j = 0;
        const endIndex = this.state.startIndex! + this.state.chunkSize!;
        for (let i = this.state.startIndex!; i < endIndex && this.igxForOf![i] !== undefined; i++) {
            const embView = this._embeddedViews[j++];
            this.updateTemplateContext(embView.context, i);
        }
    }

    /**
     * @hidden
     * @internal
     *
     * Clears focus inside the virtualized container on small scroll swaps.
     */
    protected scrollFocus(node?: HTMLElement): void {
        if (!node) {
            return;
        }
        const document = node.getRootNode() as Document | ShadowRoot;
        const activeElement = document.activeElement as HTMLElement;

        // Remove focus in case the the active element is inside the view container.
        // Otherwise we hit an exception while doing the 'small' scrolls swapping.
        // For more information:
        //
        // https://developer.mozilla.org/en-US/docs/Web/API/Node/removeChild
        // https://bugs.chromium.org/p/chromium/issues/detail?id=432392
        if (node && node.contains(activeElement)) {
            activeElement.blur();
        }
    }

    /**
     * @hidden @internal
     * Keeps the scrolling class on the display container while the items scroll, so that the components
     * in the views reused for other records (e.g. a chip or a checkbox) do not animate from their previous state.
     */
    protected markScrolling() {
        if (this.platformUtil.isBrowser) {
            this._scrollingClass.scrolled(this.dc?.instance._viewContainer.element.nativeElement);
        }
    }

    /**
     * @hidden
     * Function that is called when scrolling horizontally
     */
    protected onHScroll(_event: any) {
        /* in certain situations this may be called when no scrollbar is visible */
        const firstScrollChild = this.scrollComponent.nativeElement.children.item(0) as HTMLElement;
        if (!parseFloat(firstScrollChild.style.width)) {
            return;
        }
        // Read the scroll element, not the event target, which the browser clears after the dispatch in a shadow tree.
        this.scrollComponent.scrollAmount = this.scrollComponent.nativeElement.scrollLeft;
        if (!this._bScrollInternal) {
            // A scroll that the directive did not start supersedes the item that scrollTo() scrolled to.
            this._adjustToIndex = null;
            this._calcVirtualScrollPosition(this.scrollComponent.scrollAmount);
        } else {
            this._bScrollInternal = false;
        }
        this.markScrolling();
        const prevStartIndex = this.state.startIndex;
        const scrLeft = this.scrollComponent.scrollAmount;
        // Updating horizontal chunks
        const scrollOffset = this.fixedUpdateAllElements(Math.abs(this._virtScrollPosition));
        if (scrLeft < 0) {
            // RTL
            this.dc.instance._viewContainer.element.nativeElement.style.left = scrollOffset + 'px';
        } else {
            this.dc.instance._viewContainer.element.nativeElement.style.left = -scrollOffset + 'px';
        }
        runAfterRenderOnce(this._injector, () => this.recalcUpdateSizes());

        this.dc.changeDetectorRef.detectChanges();
        if (prevStartIndex !== this.state.startIndex) {
            this.chunkLoad.emit(this.state);
        }
    }

    /**
     * Gets the function used to track changes in the items collection.
     * By default the object references are compared. However this can be optimized if you have unique identifier
     * value that can be used for the comparison instead of the object ref or if you have some other property values
     * in the item object that should be tracked for changes.
     * This option is similar to ngForTrackBy.
     * ```typescript
     * const trackFunc = this.parentVirtDir.igxForTrackBy;
     * ```
     */
    @Input()
    public get igxForTrackBy(): TrackByFunction<T> {
        return this._trackByFn;
    }

    /**
     * Sets the function used to track changes in the items collection.
     * This function can be set in scenarios where you want to optimize or
     * customize the tracking of changes for the items in the collection.
     * The igxForTrackBy function takes the index and the current item as arguments and needs to return the unique identifier for this item.
     * ```typescript
     * this.parentVirtDir.igxForTrackBy = (index, item) => {
     *      return item.id + item.width;
     * };
     * ```
     */
    public set igxForTrackBy(fn: TrackByFunction<T>) {
        this._trackByFn = fn;
    }

    /**
     * @hidden
     */
    protected _applyChanges() {
        const prevChunkSize = this.state.chunkSize;
        this.applyChunkSizeChange();
        this._recalcScrollBarSize();
        if (this.igxForOf && this.igxForOf.length && this.dc) {
            const embeddedViewCopy: Array<EmbeddedViewRef<any>> = Object.assign([], this._embeddedViews);
            let startIndex = this.state.startIndex!;
            let endIndex = this.state.chunkSize! + this.state.startIndex!;
            if (this.isRemote) {
                startIndex = 0;
                endIndex = this.igxForOf.length;
            }
            for (let i = startIndex; i < endIndex && this.igxForOf[i] !== undefined; i++) {
                const embView = embeddedViewCopy.shift();
                this.updateTemplateContext(embView!.context, i);
            }
            if (prevChunkSize !== this.state.chunkSize) {
                this.chunkLoad.emit(this.state);
            }
        }
    }

    /**
     * @hidden
     */
    protected _calcMaxBrowserSize(): number {
        if (!this.platformUtil.isBrowser) {
            return 0;
        }
        const dir = this.igxForScrollOrientation === 'horizontal' ? 'left' : 'top';

        // Reuse this document's probe; zoom changes the value in CSS px, hence the DPR.
        const sizes = maxBrowserSizes.get(this.document) ?? new Map<string, number>();
        const key = `${dir}@${this.document.defaultView?.devicePixelRatio}`;
        const cached = sizes.get(key);

        if (cached) {
            return cached;
        }

        const div = this.document.createElement('div');
        const style = div.style;
        style.position = 'absolute';
        style[dir] = '9999999999999999px';
        this.document.body.appendChild(div);
        const size = Math.abs(div.getBoundingClientRect()[dir]);
        this.document.body.removeChild(div);

        // 0 means no layout yet (e.g. hidden body); probe again next time.
        if (size) {
            sizes.set(key, size);
            maxBrowserSizes.set(this.document, sizes);
        }
        return size;
    }

    /**
     * @hidden
     * Recalculates the chunkSize based on current startIndex and returns the new size.
     * This should be called after this.state.startIndex is updated, not before.
     */
    protected _calculateChunkSize(): number {
        let chunkSize = 0;
        if (this.igxForContainerSize !== null && this.igxForContainerSize !== undefined) {
            if (!this.sizesCache || this.sizesCache.length === 0) {
                this.initSizesCache(this.igxForOf!);
            }
            chunkSize = this._calcMaxChunkSize();
            if (this.igxForOf && chunkSize > this.igxForOf.length) {
                chunkSize = this.igxForOf.length;
            }
        } else {
            if (this.igxForOf) {
                chunkSize = Math.min(this.igxForInitialChunkSize || this.igxForOf.length, this.igxForOf.length);
            }
        }
        return chunkSize;
    }

    /**
     * @hidden
     */
    protected getElement(viewref: any, nodeName: string) {
        const elem = viewref.element.nativeElement.parentNode.getElementsByTagName(nodeName);
        return elem.length > 0 ? elem[0] : null;
    }

    /**
     * @hidden
     */
    protected initSizesCache(items: U): number {
        let totalSize = 0;
        let size = 0;
        const dimension = this.igxForSizePropName || 'height';
        let i = 0;
        const count = this.isRemote ? this.totalItemCount : items.length;
        this.sizesCache = new Array(count + 1);
        this.sizesCache[0] = 0;
        this.individualSizeCache = new Array(count);
        for (i; i < count; i++) {
            size = this._getItemSize(items[i], dimension);
            this.individualSizeCache[i] = size;
            totalSize += size;
            this.sizesCache[i + 1] = totalSize;
        }
        return totalSize;
    }

    protected _updateSizeCache() {
        if (this.igxForScrollOrientation === 'horizontal') {
            this.initSizesCache(this.igxForOf!);
            return;
        }
        const oldHeight = this.individualSizeCache.length > 0 ? this.individualSizeCache.reduce((acc, val) => acc + val) : 0;
        const newHeight = this.initSizesCache(this.igxForOf!);

        const diff = oldHeight - newHeight;
        this._adjustScrollPositionAfterSizeChange(diff);
    }

    /**
     * @hidden
     */
    protected _calcMaxChunkSize(): number {
        let i = 0;
        let length = 0;
        let maxLength = 0;
        const arr: any[] = [];
        let sum = 0;
        const availableSize = parseFloat(this.igxForContainerSize);
        if (!availableSize) {
            return 0;
        }
        const dimension = this.igxForScrollOrientation === 'horizontal' ?
            this.igxForSizePropName : 'height';
        const reducer = (accumulator: number, currentItem: any) => accumulator + this._getItemSize(currentItem, dimension);
        for (i; i < this.igxForOf!.length; i++) {
            let item: T | { value: T, height: number } = this.igxForOf![i];
            if (dimension === 'height') {
                item = { value: this.igxForOf![i], height: this.individualSizeCache[i] };
            }
            const size = dimension === 'height' ?
                this.individualSizeCache[i] :
                this._getItemSize(item, dimension);
            sum = arr.reduce(reducer, size);
            if (sum < availableSize) {
                arr.push(item);
                length = arr.length;
                if (i === this.igxForOf!.length - 1) {
                    // reached end without exceeding
                    // include prev items until size is filled or first item is reached.
                    let curItem = dimension === 'height' ? arr[0].value : arr[0];
                    let prevIndex = this.igxForOf!.indexOf(curItem) - 1;
                    while (prevIndex >= 0 && sum <= availableSize) {
                        curItem = dimension === 'height' ? arr[0].value : arr[0];
                        prevIndex = this.igxForOf!.indexOf(curItem) - 1;
                        const prevItem = this.igxForOf![prevIndex];
                        const prevSize = dimension === 'height' ?
                            this.individualSizeCache[prevIndex] :
                            parseFloat((prevItem as any)[dimension]);
                        sum = arr.reduce(reducer, prevSize);
                        arr.unshift(prevItem);
                        length = arr.length;
                    }
                }
            } else {
                arr.push(item);
                length = arr.length + 1;
                arr.shift();
            }
            if (length > maxLength) {
                maxLength = length;
            }
        }
        return maxLength;
    }

    /**
     * @hidden
     */
    protected getIndexAt(left: number, set: number[]) {
        let start = 0;
        let end = set.length - 1;
        if (left === 0) {
            return 0;
        }
        while (start <= end) {
            const midIdx = Math.floor((start + end) / 2);
            const midLeft = set[midIdx];
            const cmp = left - midLeft;
            if (cmp > 0) {
                start = midIdx + 1;
            } else if (cmp < 0) {
                end = midIdx - 1;
            } else {
                return midIdx;
            }
        }
        return end;
    }

    protected _recalcScrollBarSize(containerSizeInfo: { prevSize: number; newSize: number } | null = null) {
        const count = this.isRemote ? this.totalItemCount : (this.igxForOf ? this.igxForOf.length : 0);
        this.dc.instance.notVirtual = !(this.igxForContainerSize && this.dc && this.state.chunkSize! < count);
        const scrollable = containerSizeInfo ? this.scrollComponent.size > containerSizeInfo.prevSize : this.isScrollable();
        if (this.igxForScrollOrientation === 'horizontal') {
            const totalWidth = parseFloat(this.igxForContainerSize) > 0 ? this._calcSize() : 0;
            if (totalWidth <= parseFloat(this.igxForContainerSize)) {
                this.resetScrollPosition();
            }
            this.scrollComponent.nativeElement.style.width = this.igxForContainerSize + 'px';
            this.scrollComponent.size = totalWidth;
        }
        if (this.igxForScrollOrientation === 'vertical') {
            const totalHeight = this._calcSize();
            if (totalHeight <= parseFloat(this.igxForContainerSize)) {
                this.resetScrollPosition();
            }
            this.scrollComponent.nativeElement.style.height = parseFloat(this.igxForContainerSize) + 'px';
            this.scrollComponent.size = totalHeight;
        }
        if (scrollable !== this.isScrollable()) {
            // scrollbar visibility has changed
            this.scrollbarVisibilityChanged.emit();
        }
    }

    protected _calcSize(): number {
        let size;
        if (this.individualSizeCache && this.individualSizeCache.length > 0) {
            size = this.individualSizeCache.reduce((acc, val) => acc + val, 0);
        } else {
            size = this.initSizesCache(this.igxForOf!);
        }
        this._virtSize = size;
        if (size > this._maxSize) {
            this._virtRatio = size / this._maxSize;
            size = this._maxSize;
        }
        return size;
    }

    protected _recalcOnContainerChange(containerSizeInfo: { prevSize: number; newSize: number } | null = null) {
        const prevChunkSize = this.state.chunkSize;
        const prevStartIndex = this.state.startIndex!;
        this.applyChunkSizeChange();
        this._recalcScrollBarSize(containerSizeInfo);
        if (prevStartIndex !== this.state.startIndex) {
            // items were prepended to fill the grown container, so sync the display container offset
            // to keep the scroll position's content in view
            this._updateScrollOffset();
        }
        if (prevChunkSize !== this.state.chunkSize) {
            this.chunkLoad.emit(this.state);
        }
    }

    /**
     * @hidden
     * Removes an element from the embedded views and updates chunkSize.
     */
    protected removeLastElem() {
        const oldElem = this._embeddedViews.pop()!;
        this.beforeViewDestroyed.emit(oldElem);
        // The observed node is not necessarily a root node of the view: when the
        // template's root is a control flow block the root nodes are comment
        // anchors, and the rendered element follows the first of them. Either
        // lookup can come up empty - the view may hold no element at all, or be
        // torn down before its content is rendered - and ResizeObserver throws
        // on anything that is not an Element.
        const observedNode = this.getViewObservedNode(oldElem);
        if (observedNode) {
            this.viewObserver?.unobserve(observedNode);
        }
        // also detach from ViewContainerRef to make absolutely sure this is removed from the view container.
        this.dc.instance._vcr.detach(this.dc.instance._vcr.length - 1);
        oldElem.destroy();
        this._embeddedViewSizesCache.delete(oldElem);

        this.state.chunkSize!--;
    }

    /**
     * @hidden
     * If there exists an element that we can create embedded view for creates it, appends it and updates chunkSize
     */
    protected addLastElem() {
        if (this.insertChunkElem()) {
            this._zone.run(() => this.cdr.markForCheck());
        }
    }

    /**
     * Creates an embedded view for the item after the current chunk and updates chunkSize.
     * When the chunk already reaches the end of the data, the view is created for the item before it
     * and prepended instead, so that the rendered items stay in order.
     */
    protected insertChunkElem(): EmbeddedViewRef<any> | null {
        if (!this.isRemote && !this.igxForOf) {
            return null;
        }

        let elemIndex = this.state.startIndex! + this.state.chunkSize!;
        let prepend = false;
        if (elemIndex >= this.igxForOf!.length) {
            if (!this.isRemote && this.state.startIndex! > 0) {
                elemIndex = --this.state.startIndex!;
                prepend = true;
            } else {
                elemIndex = this.igxForOf!.length - this.state.chunkSize!;
            }
        }
        const input = this.igxForOf![elemIndex];
        const embeddedView = this.dc.instance._vcr.createEmbeddedView(
            this._template,
            this.createTemplateContext(input) as any,
            { index: prepend ? 0 : undefined }
        );

        if (prepend) {
            this._embeddedViews.unshift(embeddedView);
        } else {
            this._embeddedViews.push(embeddedView);
        }
        this.state.chunkSize!++;
        return embeddedView;
    }

    /**
     * @hidden
     * Creates the template context for an item rendered by insertChunkElem().
     */
    protected createTemplateContext(input: T): IgxForOfContext<T, U> {
        return new IgxForOfContext<T, U>(input, this.igxForOf!, this.getContextIndex(input), this.igxForOf!.length);
    }

    /**
     * Recalculates chunkSize and adds/removes elements if need due to the change.
     * this.state.chunkSize is updated in @addLastElem() or @removeLastElem()
     */
    protected applyChunkSizeChange() {
        const chunkSize = this.isRemote ? (this.igxForOf ? this.igxForOf.length : 0) : this._calculateChunkSize();
        if (chunkSize !== this.state.chunkSize) {
            this.chunkSizeChange.emit(chunkSize);
        }
        if (chunkSize > this.state.chunkSize!) {
            const diff = chunkSize - this.state.chunkSize!;
            for (let i = 0; i < diff; i++) {
                this.addLastElem();
            }
        } else if (chunkSize < this.state.chunkSize!) {
            const diff = this.state.chunkSize! - chunkSize;
            for (let i = 0; i < diff; i++) {
                this.removeLastElem();
            }
        }
    }

    protected _calcVirtualScrollPosition(scrollPosition: number) {
        const containerSize = parseFloat(this.igxForContainerSize);
        const maxRealScrollPosition = this.scrollComponent.size - containerSize;
        const realPercentScrolled = maxRealScrollPosition !== 0 ? scrollPosition / maxRealScrollPosition : 0;
        const maxVirtScroll = this._virtSize - containerSize;
        this._virtScrollPosition = realPercentScrolled * maxVirtScroll;
    }

    protected _getItemSize(item: any, dimension: string): number {
        const dim = item ? item[dimension] : null;
        return typeof dim === 'number' ? dim : parseFloat(this.igxForItemSize) || 0;
    }

    protected _updateScrollOffset() {
        let scrollOffset = 0;
        const currentScroll = Math.abs(this.scrollPosition);
        if (this._virtRatio !== 1) {
            this._calcVirtualScrollPosition(currentScroll);
            scrollOffset = this.fixedUpdateAllElements(this._virtScrollPosition);
        } else {
            const scroll = this.scrollComponent.nativeElement;
            scrollOffset = scroll && this.scrollComponent.size ?
            currentScroll - this.sizesCache[this.state.startIndex!] : 0;
        }
        const dir = this.igxForScrollOrientation === 'horizontal' ? 'left' : 'transform';
        this.dc.instance._viewContainer.element.nativeElement.style[dir] = this.igxForScrollOrientation === 'horizontal' ?
         (this.isRTL ? scrollOffset : -scrollOffset) + 'px' :
         `translateY(${-scrollOffset}px)`;
    }

    protected _adjustScrollPositionAfterSizeChange(sizeDiff: number) {
        // if data has been changed while container is scrolled
        // should update scroll top/left according to change so that same startIndex is in view
        if (Math.abs(sizeDiff) > 0 && this.scrollPosition > 0) {
            const offset = this.igxForScrollOrientation === 'horizontal' ?
                parseFloat(this.dc.instance._viewContainer.element.nativeElement.style.left) :
                Number(this.dc.instance._viewContainer.element.nativeElement.style.transform?.match(/translateY\((-?\d+\.?\d*)px\)/)?.[1]);
            const newSize = this.sizesCache[this.state.startIndex!] - offset;
            this.scrollPosition = newSize;
            if (this.scrollPosition !== newSize) {
                this.scrollComponent.scrollAmount = newSize;
            }
        }
    }

    protected getMargin(node: Element, dimension: string): number {
        const styles = window.getComputedStyle(node);
        if (dimension === 'height') {
            return parseFloat(styles['marginTop']) +
                parseFloat(styles['marginBottom']) || 0;
        }
        return parseFloat(styles['marginLeft']) +
            parseFloat(styles['marginRight']) || 0;
    }

    protected getBorder(node: Element, dimension: string): number {
        const styles = window.getComputedStyle(node);
        if (dimension === 'height') {
            return (parseFloat(styles['borderTopWidth']) || 0) +
                (parseFloat(styles['borderBottomWidth']) || 0);
        }
        return (parseFloat(styles['borderLeftWidth']) || 0) +
            (parseFloat(styles['borderRightWidth']) || 0);
    }
}

export const getTypeNameForDebugging = (type: any): string => type.name || typeof type;

export interface IForOfState extends IBaseEventArgs {
    startIndex?: number;
    chunkSize?: number;
}

/**
 * @deprecated in 19.2.7. Use `IForOfDataChangeEventArgs` instead.
 */
export interface IForOfDataChangingEventArgs extends IBaseEventArgs {
    containerSize: number;
    state: IForOfState;
}

export interface IForOfDataChangeEventArgs extends IForOfDataChangingEventArgs {}

export class IgxGridForOfContext<T, U extends T[] = T[]> extends IgxForOfContext<T, U> {
    constructor(
        $implicit: T,
        public igxGridForOf: U,
        index: number,
        count: number
    ) {
        super($implicit, igxGridForOf, index, count);
    }
}

@Directive({
    selector: '[igxGridFor][igxGridForOf]',
    standalone: true
})
export class IgxGridForOfDirective<T, U extends T[] = T[]> extends IgxForOfDirective<T, U> implements OnInit, OnChanges {
    protected syncService = inject(IgxForOfSyncService);

    @Input()
    public set igxGridForOf(value: U & T[] | null) {
        this.igxForOf = value;
    }

    public get igxGridForOf() {
        return this.igxForOf;
    }

    @Input({ transform: booleanAttribute })
    public igxGridForOfUniqueSizeCache = false;

    @Input({ transform: booleanAttribute })
    public igxGridForOfVariableSizes = true;

    /**
     * @hidden
     * @internal
     */
    public override get sizesCache(): number[] {
        if (this.igxForScrollOrientation === 'horizontal') {
            if (this.igxGridForOfUniqueSizeCache || this.syncService.isMaster(this)) {
                return this._sizesCache;
            }
            return this.syncService.sizesCache(this.igxForScrollOrientation);
        } else {
            return this._sizesCache;
        }
    }
    /**
     * @hidden
     * @internal
     */
    public override set sizesCache(value: number[]) {
        this._sizesCache = value;
    }

    protected get itemsDimension() {
        return this.igxForSizePropName || 'height';
    }

    public override recalcUpdateSizes(prevState?: IForOfState) {
        if (this.igxGridForOfVariableSizes && this.igxForScrollOrientation === 'vertical') {
            super.recalcUpdateSizes(prevState);
        }
    }

    /**
     * @hidden @internal
     * An event that is emitted after data has been changed but before the view is refreshed
     */
    @Output()
    public dataChanging = new EventEmitter<IForOfDataChangeEventArgs>();

    /**
     * @hidden @internal
     * Asserts the correct type of the context for the template that Grid ForOf will render.
     *
     * The presence of this method is a signal to the Ivy template type-check compiler that the
     * Grid ForOf structural directive renders its template with a specific context type.
     */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    public static override ngTemplateContextGuard<T, U extends T[]>(_dir: IgxGridForOfDirective<T, U>, ctx: any):
        ctx is IgxGridForOfContext<T, U> {
        return true;
    }

    public override ngOnInit() {
        if (!this.igxGridForOfUniqueSizeCache) {
            this.syncService.setMaster(this);
        }
        super.ngOnInit();
        this.removeScrollEventListeners();
        const destructor = takeUntil<any>(this.destroy$);
        const resizeObserver = getResizeObserver();
        if (resizeObserver) {
            this.viewObserver = new resizeObserver((entries: ResizeObserverEntry[]) => this.viewResizeNotify.next(entries));
        }
        this.viewResizeNotify.pipe(
            filter(() => this.igxForContainerSize && this.igxForOf && this.igxForOf.length > 0),
            destructor
        ).subscribe((entries: ResizeObserverEntry[]) => this._zone.runTask(() => this.updateViewSizes(entries)));
    }

    public override ngOnChanges(changes: SimpleChanges) {
        const forOf = 'igxGridForOf';
        if (!this.igxGridForOfUniqueSizeCache) {
            this.syncService.setMaster(this);
        }
        if (forOf in changes) {
            const value = changes[forOf].currentValue;
            if (!this._differ && value) {
                try {
                    this._differ = this._differs.find(value).create(this.igxForTrackBy);
                } catch (_e) {
                    throw new Error(
                        `Cannot find a differ supporting object "${value}" of type "${getTypeNameForDebugging(value)}".
                     NgFor only supports binding to Iterables such as Arrays.`);
                }
            }
            if (this.igxForScrollOrientation === 'horizontal' && !this.igxGridForOfUniqueSizeCache) {
                // in case collection has changes, reset sync service
                this.syncService.setMaster(this);
            }
        }
        const defaultItemSize = 'igxForItemSize';
        if (defaultItemSize in changes && !changes[defaultItemSize].firstChange &&
            this.igxForScrollOrientation === 'vertical' && this.igxForOf) {
            // handle default item size changed.
            this.initSizesCache(this.igxForOf);
        }
        const containerSize = 'igxForContainerSize';
        if (containerSize in changes && !changes[containerSize].firstChange && this.igxForOf) {
            const prevSize = parseFloat(changes[containerSize].previousValue);
            const newSize = parseFloat(changes[containerSize].currentValue);
            this._recalcOnContainerChange({prevSize, newSize});
        }
    }

    /**
     * @hidden
     * @internal
     */
    public assumeMaster(): void {
        this._sizesCache = this.syncService.sizesCache(this.igxForScrollOrientation);
        this.syncService.setMaster(this, true);
    }

    public override resolveDataDiff() {
        if (this._differ) {
            const changes = this._differ.diff(this.igxForOf);
            if (changes) {
                const args: IForOfDataChangingEventArgs = {
                    containerSize: this.igxForContainerSize,
                    state: this.state
                };
                this.dataChanging.emit(args);
                //  re-init cache.
                if (!this.igxForOf) {
                    this.igxForOf = [] as unknown as U;
                }
                /* we need to reset the master dir if all rows are removed
                (e.g. because of filtering); if all columns are hidden, rows are
                still rendered empty, so we should not reset master */
                if (!this.igxForOf.length &&
                    this.igxForScrollOrientation === 'vertical' &&
                    !this.igxGridForOfUniqueSizeCache) {
                    this.syncService.resetMaster();
                }
                if (!this.igxGridForOfUniqueSizeCache) {
                    this.syncService.setMaster(this);
                }
                this.igxForContainerSize = args.containerSize;
                const sizeDiff = this._updateSizeCache(changes);
                this._applyChanges();
                if (sizeDiff) {
                    this._adjustScrollPositionAfterSizeChange(sizeDiff);
                }
                this._updateScrollOffset();
                this.dataChanged.emit(args);
            }
        }
    }

    public override onScroll(_event: any) {
        // Read the scroll element, not the event target: the grid handles the event after a throttle, when the
        // browser has cleared the target of an event in a shadow tree.
        this.scrollComponent.scrollAmount = this.scrollComponent.nativeElement.scrollTop;
        if (!this.scrollComponent.size) {
            return;
        }
        if (!this._bScrollInternal) {
            // A scroll that the directive did not start supersedes the item that scrollTo() scrolled to.
            this._adjustToIndex = null;
            this._calcVirtualScrollPosition(this.scrollComponent.scrollAmount);
        } else {
            this._bScrollInternal = false;
        }
        this.markScrolling();
        const prevState = Object.assign({}, this.state);
        const scrollOffset = this.fixedUpdateAllElements(this._virtScrollPosition);
        runAfterRenderOnce(this._injector, () => {
            this.dc.instance._viewContainer.element.nativeElement.style.transform = `translateY(${-scrollOffset}px)`;
        }, 'write');
        runAfterRenderOnce(this._injector, () => this.recalcUpdateSizes(prevState));

        this.cdr.markForCheck();
    }

    public override onHScroll(scrollAmount: number) {
        /* in certain situations this may be called when no scrollbar is visible */
        const firstScrollChild = this.scrollComponent.nativeElement.children.item(0) as HTMLElement;
        if (!this.scrollComponent || !parseFloat(firstScrollChild.style.width)) {
            return;
        }
        this.scrollComponent.scrollAmount = scrollAmount;
        this.markScrolling();
        // Updating horizontal chunks
        const scrollOffset = this.fixedUpdateAllElements(Math.abs(scrollAmount));
        if (scrollAmount < 0) {
            // RTL
            this.dc.instance._viewContainer.element.nativeElement.style.left = scrollOffset + 'px';
        } else {
            // LTR
            this.dc.instance._viewContainer.element.nativeElement.style.left = -scrollOffset + 'px';
        }
    }

    protected getItemSize(item: any) {
        let size = 0;
        const dimension = this.igxForSizePropName || 'height';
        if (this.igxForScrollOrientation === 'vertical') {
            size = this._getItemSize(item, dimension);
            if (item && item.summaries) {
                size = item.max;
            } else if (item && item.groups && item.height) {
                size = item.height;
            }
        } else {
            size = parseFloat(item[dimension]) || 0;
        }
        return size;
    }

    protected override initSizesCache(items: U): number {
        if (!this.igxGridForOfUniqueSizeCache && !this.syncService.isMaster(this) && this.igxForScrollOrientation === 'horizontal') {
            const masterSizesCache = this.syncService.sizesCache(this.igxForScrollOrientation);
            return masterSizesCache[masterSizesCache.length - 1];
        }
        let totalSize = 0;
        let size = 0;
        let i = 0;
        const count = this.isRemote ? this.totalItemCount : items.length;
        this.sizesCache = new Array(count + 1);
        this.sizesCache[0] = 0;
        this.individualSizeCache = new Array(count);
        for (i; i < count; i++) {
            size = this.getItemSize(items[i]);
            this.individualSizeCache[i] = size;
            totalSize += size;
            this.sizesCache[ i + 1] = totalSize;
        }
        return totalSize;
    }

    protected override getNodeSize(rNode: Element, index?: number): number {
        if (this.igxForScrollOrientation === 'vertical') {
            const view = this._embeddedViews[index!];
            return this._embeddedViewSizesCache.get(view) || parseFloat(this.igxForItemSize);
        } else {
            return super.getNodeSize(rNode, index!);
        }
    }

    protected override _updateSizeCache(changes: IterableChanges<T> | null = null) {
        const oldSize = this.individualSizeCache.length > 0 ? this.individualSizeCache.reduce((acc, val) => acc + val) : 0;
        let newSize = oldSize;
        if (changes && !this.isRemote) {
            newSize = this.handleCacheChanges(changes);
        } else {
            return;
        }

        const diff = oldSize - newSize;
        return diff;
    }

    protected handleCacheChanges(changes: IterableChanges<T>) {
        const identityChanges: Array<IterableChangeRecord<T>> = [];
        const newHeightCache: number[] = [];
        const newSizesCache: number[] = [];
        newSizesCache.push(0);
        let newHeight = 0;

        // When there are more than one removed items the changes are not reliable so those with identity change should be default size.
        let numRemovedItems = 0;
        changes.forEachRemovedItem(() => numRemovedItems++);

        // Get the identity changes to determine later if those that have changed their indexes should be assigned default item size.
        changes.forEachIdentityChange((item) => {
            if (item.currentIndex !== item.previousIndex) {
                // Filter out ones that have not changed their index.
                identityChanges[item.currentIndex!] = item;
            }
        });

        // Processing each item that is passed to the igxForOf so far seem to be most reliable. We parse the updated list of items.
        changes.forEachItem((item) => {
            if (item.previousIndex !== null &&
                (numRemovedItems < 2 || !identityChanges.length || identityChanges[item.currentIndex!])
                && this.igxForScrollOrientation !== "horizontal" && this.individualSizeCache.length > 0) {
                // Reuse cache on those who have previousIndex.
                // When there are more than one removed items currently the changes are not readable so ones with identity change
                // should be racalculated.
                newHeightCache[item.currentIndex!] = this.individualSizeCache[item.previousIndex];
            } else {
                // Assign default item size.
                newHeightCache[item.currentIndex!] = this.getItemSize(item.item);
            }
            newSizesCache[item.currentIndex! + 1] = newSizesCache[item.currentIndex!] + newHeightCache[item.currentIndex!];
            newHeight += newHeightCache[item.currentIndex!];
        });
        this.individualSizeCache = newHeightCache;
        this.sizesCache = newSizesCache;
        return newHeight;
    }

    protected override addLastElem() {
        const embeddedView = this.insertChunkElem();
        if (embeddedView) {
            this.subscribeToViewObserver(this.getViewObservedNode(embeddedView));
        }
    }

    protected override createTemplateContext(input: T): IgxGridForOfContext<T, U> {
        return new IgxGridForOfContext<T, U>(input, this.igxForOf!, this.getContextIndex(input), this.igxForOf!.length);
    }

    protected _updateViews(prevChunkSize: number | undefined) {
        if (this.igxForOf && this.igxForOf.length && this.dc) {
            const embeddedViewCopy: Array<EmbeddedViewRef<any>> = Object.assign([], this._embeddedViews);
            let startIndex;
            let endIndex;
            if (this.isRemote) {
                startIndex = 0;
                endIndex = this.igxForOf.length;
            } else {
                startIndex = this.getIndexAt(this.scrollPosition, this.sizesCache);
                if (startIndex + this.state.chunkSize! > this.igxForOf.length) {
                    startIndex = this.igxForOf.length - this.state.chunkSize!;
                }
                this.state.startIndex = startIndex;
                endIndex = this.state.chunkSize! + this.state.startIndex;
            }

            for (let i = startIndex; i < endIndex && this.igxForOf[i] !== undefined; i++) {
                const embView = embeddedViewCopy.shift();
                this.updateTemplateContext(embView!.context, i);
            }
            if (prevChunkSize !== this.state.chunkSize) {
                this.chunkLoad.emit(this.state);
            }
        }
    }
    protected override _applyChanges() {
        const prevChunkSize = this.state.chunkSize;
        this.applyChunkSizeChange();
        this._recalcScrollBarSize();
        this._updateViews(prevChunkSize);
    }

    /**
     * @hidden
     */
    protected override _calcMaxChunkSize(): number {
        if (this.igxForScrollOrientation === 'horizontal') {
            if (this.igxGridForOfUniqueSizeCache || this.syncService.isMaster(this)) {
                return super._calcMaxChunkSize();
            }
            return this.syncService.chunkSize(this.igxForScrollOrientation);
        } else {
            return super._calcMaxChunkSize();
        }

    }
}
