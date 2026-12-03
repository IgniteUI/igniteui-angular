import { NgTemplateOutlet } from '@angular/common';
import {
    Component,
    ContentChild,
    ContentChildren,
    ElementRef,
    EventEmitter,
    forwardRef,
    HostBinding,
    HostListener,
    Input,
    Output,
    QueryList,
    TemplateRef,
    ViewChild,
    Directive,
    booleanAttribute,
    inject,
    DestroyRef,
    ChangeDetectionStrategy,
    ViewEncapsulation,
    afterEveryRender,
    afterRenderEffect,
    computed,
    signal
} from '@angular/core';

import { IgxListItemComponent } from './list-item.component';
import { IgxListGrid, returnsToRow } from './list-grid';
import {
    IgxListBaseDirective,
    IgxDataLoadingTemplateDirective,
    IgxEmptyListTemplateDirective,
    IgxListPanState,
    IgxListItemLeftPanningTemplateDirective,
    IgxListItemRightPanningTemplateDirective,
    IgxListItemNavigationState,
    IgxListNavigationContext,
    IGX_LIST_NAVIGATION,
    claimAttribute,
    LIST_ITEM_TITLE,
    claimId,
    eventNode,
    ownLines,
    ownsAttribute,
    syncAttribute
} from './list.common';
import {
    IBaseEventArgs,
    IgxKeyBindingsService,
    IgxRovingFocusService,
    IgxSingleTabStopService,
    IgxTypeAhead,
    canTakeFocus,
    getActiveElement
} from 'igniteui-angular/core';
import { IListResourceStrings, ListResourceStringsEN } from 'igniteui-angular/core';
import { getCurrentResourceStrings, onResourceChangeHandle } from 'igniteui-angular/core';
import { IgxNoTypographyDirective } from 'igniteui-angular/directives';

let NEXT_ID = 0;

/**
 * Interface for the panStateChange igxList event arguments
 */
export interface IPanStateChangeEventArgs extends IBaseEventArgs {
    oldState: IgxListPanState;
    newState: IgxListPanState;
    item: IgxListItemComponent;
}

/**
 * Interface for the listItemClick igxList event arguments
 */
export interface IListItemClickEventArgs extends IBaseEventArgs {
    item: IgxListItemComponent;
    event: Event;
    direction: IgxListPanState;
}

/**
 * Interface for the listItemPanning igxList event arguments
 */
export interface IListItemPanningEventArgs extends IBaseEventArgs {
    item: IgxListItemComponent;
    direction: IgxListPanState;
    keepItem: boolean;
}

/**
 * igxListThumbnail is container for the List media
 * Use it to wrap anything you want to be used as a thumbnail.
 */
@Directive({
    selector: '[igxListThumbnail]',
    standalone: true
})
export class IgxListThumbnailDirective { }

/**
 * igxListAction is container for the List action
 * Use it to wrap anything you want to be used as a list action: icon, checkbox...
 */
@Directive({
    selector: '[igxListAction]',
    standalone: true
})
export class IgxListActionDirective { }

/**
 * igxListLine is container for the List text content
 * Use it to wrap anything you want to be used as a plane text.
 */
@Directive({
    selector: '[igxListLine]',
    standalone: true
})
export class IgxListLineDirective { }

/**
 * igxListLineTitle is a directive that add class to the target element
 * Use it to make anything to look like list Title.
 */
@Directive({
    selector: '[igxListLineTitle]',
    standalone: true,
    hostDirectives: [IgxNoTypographyDirective]
})
export class IgxListLineTitleDirective {
    @HostBinding('class.igx-list-item__title')
    @HostBinding('class.igx-list__item-line-title')
    public cssClass = 'igx-list__item-line-title';
}

/**
 * igxListLineSubTitle is a directive that add class to the target element
 * Use it to make anything to look like list Subtitle.
 */
@Directive({
    selector: '[igxListLineSubTitle]',
    standalone: true,
    hostDirectives: [IgxNoTypographyDirective]
})
export class IgxListLineSubTitleDirective {
    @HostBinding('class.igx-list-item__subtitle')
    @HostBinding('class.igx-list__item-line-subtitle')
    public cssClass = 'igx-list__item-line-subtitle';
}

/**
 * The keyboard navigation and the ARIA pattern of a list.
 *
 * @example
 * ```html
 * <igx-list navigation="grid" aria-label="Tasks"></igx-list>
 * ```
 */
export const IgxListNavigation = {
    /** A static list, with list and list item semantics. */
    None: 'none',
    /** The ARIA listbox pattern. */
    Listbox: 'listbox',
    /** The ARIA layout grid pattern, one cell per row. */
    Grid: 'grid'
} as const;

/**
 * The keyboard navigation and the ARIA pattern of a list: `none`, `listbox` or `grid`.
 *
 * @example
 * ```typescript
 * public navigation: IgxListNavigation = 'listbox';
 * ```
 */
export type IgxListNavigation = typeof IgxListNavigation[keyof typeof IgxListNavigation];

/** The roles of a list and of its items for each navigation; `null` keeps the static list roles. */
const NAVIGATION_ROLES: Record<IgxListNavigation, { list: string; item: string } | null> = {
    none: null,
    listbox: { list: 'listbox', item: 'option' },
    grid: { list: 'grid', item: 'row' }
};

/**
 * Displays a collection of data items in a templatable list format
 *
 * @igxModule IgxListModule
 *
 * @igxTheme igx-list-theme
 *
 * @igxKeywords list, data
 *
 * @igxGroup Grids & Lists
 *
 * @remarks
 * The Ignite UI List displays rows of items and supports one or more header items as well as search and filtering
 * of list items. Each list item is completely templatable and will support any valid HTML or Angular component.
 *
 * @example
 * ```html
 * <igx-list>
 *   <igx-list-item isHeader="true">Contacts</igx-list-item>
 *   <igx-list-item *ngFor="let contact of contacts">
 *     <span class="name">{{ contact.name }}</span>
 *     <span class="phone">{{ contact.phone }}</span>
 *   </igx-list-item>
 * </igx-list>
 * ```
 */
@Component({
    selector: 'igx-list',
    templateUrl: 'list.component.html',
    styleUrl: 'list.component.css',
    providers: [
        { provide: IgxListBaseDirective, useExisting: IgxListComponent },
        { provide: IGX_LIST_NAVIGATION, useFactory: () => NAVIGATION_CONTEXTS.get(inject(IgxListComponent)) },
        IgxKeyBindingsService,
        IgxRovingFocusService,
        IgxSingleTabStopService,
        IgxListGrid
    ],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [NgTemplateOutlet]
})
export class IgxListComponent extends IgxListBaseDirective {
    public element = inject(ElementRef);
    private destroyRef = inject(DestroyRef);

    /**
     * Returns a collection of all items and headers in the list.
     *
     * @example
     * ```typescript
     * let listChildren: QueryList = this.list.children;
     * ```
     */
    @ContentChildren(forwardRef(() => IgxListItemComponent), { descendants: true })
    public override children!: QueryList<IgxListItemComponent>;

    /**
     * Sets/gets the empty list template.
     *
     * @remarks
     * This template is used by list in case there are no list items
     * defined and `isLoading` is set to `false`.
     *
     * @example
     * ```html
     * <igx-list>
     *   <ng-template igxEmptyList>
     *     <p class="empty">No contacts! :(</p>
     *   </ng-template>
     * </igx-list>
     * ```
     * ```typescript
     * let emptyTemplate = this.list.emptyListTemplate;
     * ```
     */
    @ContentChild(IgxEmptyListTemplateDirective, { read: IgxEmptyListTemplateDirective })
    public emptyListTemplate!: IgxEmptyListTemplateDirective;

    /**
     * Sets/gets the list loading template.
     *
     * @remarks
     * This template is used by list in case there are no list items defined and `isLoading` is set to `true`.
     *
     * @example
     * ```html
     * <igx-list>
     *   <ng-template igxDataLoading>
     *     <p>Patience, we are currently loading your data...</p>
     *   </ng-template>
     * </igx-list>
     * ```
     * ```typescript
     * let loadingTemplate = this.list.dataLoadingTemplate;
     * ```
     */
    @ContentChild(IgxDataLoadingTemplateDirective, { read: IgxDataLoadingTemplateDirective })
    public dataLoadingTemplate!: IgxDataLoadingTemplateDirective;

    /**
     * Sets/gets the template for left panning a list item.
     *
     * @remarks
     * Default value is `null`.
     *
     * @example
     * ```html
     * <igx-list [allowLeftPanning]="true">
     *   <ng-template igxListItemLeftPanning>
     *     <igx-icon>delete</igx-icon>Delete
     *   </ng-template>
     * </igx-list>
     * ```
     * ```typescript
     * let itemLeftPanTmpl = this.list.listItemLeftPanningTemplate;
     * ```
     */
    @ContentChild(IgxListItemLeftPanningTemplateDirective, { read: IgxListItemLeftPanningTemplateDirective })
    public override listItemLeftPanningTemplate!: IgxListItemLeftPanningTemplateDirective;

    /**
     * Sets/gets the template for right panning a list item.
     *
     * @remarks
     * Default value is `null`.
     *
     * @example
     * ```html
     * <igx-list [allowRightPanning] = "true">
     *   <ng-template igxListItemRightPanning>
     *     <igx-icon>call</igx-icon>Dial
     *   </ng-template>
     * </igx-list>
     * ```
     * ```typescript
     * let itemRightPanTmpl = this.list.listItemRightPanningTemplate;
     * ```
     */
    @ContentChild(IgxListItemRightPanningTemplateDirective, { read: IgxListItemRightPanningTemplateDirective })
    public override listItemRightPanningTemplate!: IgxListItemRightPanningTemplateDirective;

    /**
     * Provides a threshold after which the item's panning will be completed automatically.
     *
     * @remarks
     * By default this property is set to 0.5 which is 50% of the list item's width.
     *
     * @example
     * ```html
     * <igx-list [panEndTriggeringThreshold]="0.8"></igx-list>
     * ```
     */
    @Input()
    public override panEndTriggeringThreshold = 0.5;

    /**
     * Sets/gets the `id` of the list.
     *
     * @remarks
     * If not set, the `id` of the first list component will be `"igx-list-0"`.
     *
     * @example
     * ```html
     * <igx-list id="my-first-list"></igx-list>
     * ```
     * ```typescript
     * let listId = this.list.id;
     * ```
     */
    @HostBinding('attr.id')
    @Input()
    public id = `igx-list-${NEXT_ID++}`;

    /**
     * Sets/gets whether the left panning of an item is allowed.
     *
     * @remarks
     * Default value is `false`.
     *
     * @example
     * ```html
     * <igx-list [allowLeftPanning]="true"></igx-list>
     * ```
     * ```typescript
     * let isLeftPanningAllowed = this.list.allowLeftPanning;
     * ```
     */
    @Input({ transform: booleanAttribute })
    public override allowLeftPanning = false;

    /**
     * Sets/gets whether the right panning of an item is allowed.
     *
     * @remarks
     * Default value is `false`.
     *
     * @example
     * ```html
     * <igx-list [allowRightPanning]="true"></igx-list>
     * ```
     * ```typescript
     * let isRightPanningAllowed = this.list.allowRightPanning;
     * ```
     */
    @Input({ transform: booleanAttribute })
    public override allowRightPanning = false;

    /**
     * Sets/gets whether the list is currently loading data.
     *
     * @remarks
     * Set it to display the dataLoadingTemplate while data is being retrieved.
     * Default value is `false`.
     *
     * @example
     * ```html
     *  <igx-list [isLoading]="true"></igx-list>
     * ```
     * ```typescript
     * let isLoading = this.list.isLoading;
     * ```
     */
    @Input({ transform: booleanAttribute })
    public get isLoading(): boolean {
        return this._isLoading();
    }

    public set isLoading(value: boolean) {
        this._isLoading.set(value);
    }

    private readonly _isLoading = signal(false);

    /**
     * Sets/gets the keyboard navigation and the ARIA pattern of the list.
     *
     * @remarks
     * Defaults to `none`, a static list. `listbox` makes it an ARIA listbox, and `grid` an ARIA grid with one
     * cell per row, both with keyboard navigation.
     *
     * @example
     * ```html
     * <igx-list navigation="listbox" aria-label="Employees">
     *     <igx-list-item [selected]="true">Kate</igx-list-item>
     * </igx-list>
     * ```
     */
    @Input()
    public get navigation(): IgxListNavigation {
        return this._navigation();
    }

    public set navigation(value: IgxListNavigation) {
        this._navigation.set(value ?? IgxListNavigation.None);
    }

    private readonly _navigation = signal<IgxListNavigation>(IgxListNavigation.None);

    /**
     * Event emitted when a left pan gesture is executed on a list item.
     *
     * @remarks
     * Provides a reference to an object of type `IListItemPanningEventArgs` as an event argument.
     *
     * @example
     * ```html
     * <igx-list [allowLeftPanning]="true" (leftPan)="leftPan($event)"></igx-list>
     * ```
     */
    @Output()
    public override leftPan = new EventEmitter<IListItemPanningEventArgs>();

    /**
     * Event emitted when a right pan gesture is executed on a list item.
     *
     * @remarks
     * Provides a reference to an object of type `IListItemPanningEventArgs` as an event argument.
     *
     * @example
     * ```html
     * <igx-list [allowRightPanning]="true" (rightPan)="rightPan($event)"></igx-list>
     * ```
     */
    @Output()
    public override rightPan = new EventEmitter<IListItemPanningEventArgs>();

    /**
     * Event emitted when a pan gesture is started.
     *
     * @remarks
     * Provides a reference to an object of type `IListItemPanningEventArgs` as an event argument.
     *
     * @example
     * ```html
     * <igx-list (startPan)="startPan($event)"></igx-list>
     * ```
     */
    @Output()
    public override startPan = new EventEmitter<IListItemPanningEventArgs>();

    /**
     * Event emitted when a pan gesture is completed or canceled.
     *
     * @remarks
     * Provides a reference to an object of type `IListItemPanningEventArgs` as an event argument.
     *
     * @example
     * ```html
     * <igx-list (endPan)="endPan($event)"></igx-list>
     * ```
     */
    @Output()
    public override endPan = new EventEmitter<IListItemPanningEventArgs>();

    /**
     * Event emitted when a pan item is returned to its original position.
     *
     * @remarks
     * Provides a reference to an object of type list as an event argument.
     *
     * @example
     * ```html
     * <igx-list (resetPan)="resetPan($event)"></igx-list>
     * ```
     */
    @Output()
    public override resetPan = new EventEmitter<IgxListComponent>();

    /**
     *
     * Event emitted when a pan gesture is executed on a list item.
     *
     * @remarks
     * Provides references to the list item and list pan state as event arguments.
     *
     * @example
     * ```html
     * <igx-list (panStateChange)="panStateChange($event)"></igx-list>
     * ```
     */
    @Output()
    public override panStateChange = new EventEmitter<IPanStateChangeEventArgs>();

    /**
     * Event emitted when a list item is clicked.
     *
     * @remarks
     * Provides references to the list item and `Event` as event arguments.
     *
     * @example
     * ```html
     * <igx-list (itemClicked)="onItemClicked($event)"></igx-list>
     * ```
     */
    @Output()
    public override itemClicked = new EventEmitter<IListItemClickEventArgs>();

    /**
     * @hidden
     * @internal
     */
    @ViewChild('defaultEmptyList', { read: TemplateRef, static: true })
    protected defaultEmptyListTemplate!: TemplateRef<any>;

    /**
     * @hidden
     * @internal
     */
    @ViewChild('defaultDataLoading', { read: TemplateRef, static: true })
    protected defaultDataLoadingTemplate!: TemplateRef<any>;

    private _resourceStrings: IListResourceStrings = null!;
    private _customResourceStrings: IListResourceStrings = null!;
    private _defaultResourceStrings = getCurrentResourceStrings(ListResourceStringsEN);

    /**
     * Sets the resource strings.
     * By default it uses EN resources.
     */
    @Input()
    public set resourceStrings(value: IListResourceStrings) {
        this._resourceStrings = value;
        this._customResourceStrings = Object.assign({}, this._defaultResourceStrings, this._resourceStrings);
    }

    /**
     * Returns the resource strings.
     */
    public get resourceStrings(): IListResourceStrings {
        return this._resourceStrings ? this._customResourceStrings : this._defaultResourceStrings;
    }

    constructor() {
        super();
        LISTS.set(this._host, this);
        NAVIGATION_CONTEXTS.set(this, this.createNavigationContext());
        this.listenTypeAhead();
        this.configureNavigation();
        afterEveryRender({
            // Before the writes, so the focus recovery sees the new tab stop.
            earlyRead: () => this.checkTabStopRenders(),
            read: () => this.checkItemOrder(),
            mixedReadWrite: () => this.restoreRowFocus()
        });
        afterRenderEffect({
            write: () => this.syncHostAttributes(),
            // After the items' write phase, so the tab stop is focusable.
            mixedReadWrite: (focusTarget) => focusTarget()?.element.focus()
        });
        // Owned by the list, so a removal while the list is destroyed does nothing.
        afterRenderEffect({ mixedReadWrite: () => this.restoreFocus() });
        onResourceChangeHandle(this.destroyRef, () => {
            this._defaultResourceStrings = getCurrentResourceStrings(ListResourceStringsEN, false);
            this._customResourceStrings = this._resourceStrings ? Object.assign({}, this._defaultResourceStrings, this._resourceStrings) : null!;
        }, this);
    }

    /**
     * @hidden
     * @internal
     */
    protected get sortedChildren(): IgxListItemComponent[] {
        if (this.children !== undefined) {
            return this.children.toArray()
                .sort((a: IgxListItemComponent, b: IgxListItemComponent) => a.index - b.index);
        }
        return null!;
    }

    /** The host element of the list. */
    private get _host(): HTMLElement {
        return this.element.nativeElement;
    }

    /** The grid mode: the row controls, Right/Left, Escape/F2 and the Tab key. */
    private readonly _grid = inject(IgxListGrid);

    private readonly _typeAhead = new IgxTypeAhead<IgxListItemComponent>({ text: searchText, cycleRepeatedLetter: true });

    /** Whether navigation attributes are applied on the host, so they are removed when the navigation is none. */
    private _hasNavigationAttributes = false;

    /**
     * @hidden
     * @internal
     * Whether the list has options that are not hidden. Without them, the empty or loading message of a listbox is an option.
     */
    protected get hasOptions(): boolean {
        return this._options().length > 0;
    }

    /** The items registered through DI, without those of nested lists. */
    private readonly _registeredItems = signal<readonly IgxListItemComponent[]>([]);

    /** Whether the host has `aria-multiselectable`, read after each render, as the app may bind it. */
    private readonly _multiselectable = signal(false);

    /** Bumped when items move without registering. */
    private readonly _orderVersion = signal(0);

    /** The items of this list, in displayed order. */
    private readonly _ownItems = computed(() => {
        this._orderVersion();
        return [...this._registeredItems()].sort(byDocumentPosition);
    });

    /** The visible items that are not headers. */
    private readonly _options = computed(() => this._ownItems().filter(item => !item.isHeader && !item.hidden));

    /** The options hidden without `hidden`, such as with CSS. */
    private readonly _unrendered = signal<ReadonlySet<IgxListItemComponent>>(new Set(), { equal: sameItems });

    /** The option focused last, else the selected one, else the first one. Without one, the list is the tab stop. */
    private readonly _tabStop = computed(() => this.tabStopAmong(this._options(), this._unrendered()));

    /** The header above each item. */
    private readonly _headers = computed(() => {
        const headers = new Map<IgxListItemComponent, IgxListItemComponent | null>();
        let header: IgxListItemComponent | null = null;
        for (const item of this._ownItems()) {
            if (item.isHeader) {
                header = item;
            } else {
                headers.set(item, header);
            }
        }
        return headers;
    });

    /** The navigation that the items read, which keeps the navigation members out of the public API. */
    private createNavigationContext(): IgxListNavigationContext {
        return {
            isGrid: () => this.isGrid,
            isNavigable: () => this.isNavigable,
            itemRole: () => this.itemRole,
            registerItem: (item) => this.registerItem(item),
            unregisterItem: (item) => this.unregisterItem(item),
            navigationStateOf: (item) => this.navigationStateOf(item)
        };
    }

    /** The navigation attributes of an item, which the item writes on its own host. */
    private navigationStateOf(item: IgxListItemComponent): IgxListItemNavigationState | null {
        if (!this.isNavigable) {
            return null;
        }
        if (item.isHeader) {
            return { tabStop: false, selected: null, describedBy: null };
        }
        // A grid that is not multiselectable marks only its selected rows.
        const exposesUnselected = !this.isGrid || this._multiselectable();
        return {
            tabStop: this._tabStop() === item,
            selected: item.selected || exposesUnselected ? item.selected : null,
            describedBy: this.headerIdOf(item)
        };
    }

    /** The `id` of the header above `item`, generated when the header has none. */
    private headerIdOf(item: IgxListItemComponent): string | null {
        const header = this._headers().get(item);
        return header ? claimId(header.element, 'igx-list-header') : null;
    }

    /** Adds an item, which finds its list through DI. */
    private registerItem(item: IgxListItemComponent): void {
        this._registeredItems.update(items => [...items, item]);
    }

    /** Removes an item when it is destroyed. */
    private unregisterItem(item: IgxListItemComponent): void {
        const index = this._options().indexOf(item);
        this._registeredItems.update(items => items.filter(registered => registered !== item));
        if (this.isNavigable && item === this._focused && index !== -1) {
            this._focused = null;
            this._removedFocusIndex.set(index);
        }
    }

    // Focus tracking, as in `igc-list`: the item focused last keeps the tab stop, and a removal
    // of the focused item, or of a focused control, moves the focus to a neighbor or to the row.

    /** The option that was focused last, which keeps the tab stop. */
    private readonly _lastFocused = signal<IgxListItemComponent | null>(null);

    /** The option that has the focus or holds it in a control, so its removal moves the focus to a neighbor. */
    private _focused: IgxListItemComponent | null = null;

    /** The focused control of a row, outside of nested lists, so its removal moves the focus to the row. */
    private _focusedControl: Element | null = null;

    /** Whether a control of the empty message holds the focus, so arriving options take it. */
    private _focusInMessage = false;

    /** The index of a removed option that held the focus, until the focus moves to a neighbor. */
    private readonly _removedFocusIndex = signal<number | null>(null);

    /**
     * @hidden
     * @internal
     * Keeps the tab stop on the option that was focused last.
     */
    @HostListener('focusin')
    protected onFocusIn() {
        // A focus on the way out of the list keeps the tab stop.
        if (this._grid.leaving) {
            return;
        }
        // Read the focus, not the target: a handler may have moved it on, such as the redirect to the tab stop.
        const host = this._host;
        const target = getActiveElement(host);
        if (!target || !host.contains(target)) {
            return;
        }
        const item = this.optionOf(target);
        this._focused = item ?? null;
        this._focusedControl = item && target !== item.element && !this.inNestedList(target, item.element) ? target : null;
        this._focusInMessage = !item && target !== host;
        if (item) {
            this._lastFocused.set(item);
        }
    }

    /**
     * @hidden
     * @internal
     * Forgets the focused item when the focus leaves the list.
     *
     * @param event The focusout event of the list.
     */
    @HostListener('focusout', ['$event'])
    protected onFocusOut(event: FocusEvent) {
        const next = event.relatedTarget as Node | null;
        if (next && this._host.contains(next)) {
            return;
        }
        if (next) {
            this._focused = null;
            this._focusedControl = null;
            this._focusInMessage = false;
            return;
        }
        // The focus went to no element: a removal, which detaches the element and is handled in this task,
        // or a blur, which keeps it. Not a microtask: Zone.js runs those right after this listener.
        const item = this._focused;
        const blurred = eventNode(event);
        setTimeout(() => {
            if (this._focused === item) {
                this._focused = null;
            }
            if (blurred instanceof HTMLElement && blurred.isConnected && this._focusedControl === blurred) {
                this._focusedControl = null;
                // A control that can no longer take the focus, such as a disabled one, gives it to its row.
                if (item && !canTakeFocus(blurred) && this._options().includes(item) && this.focusIsLost()) {
                    item.element.focus();
                }
            }
            if (!this._host.contains(getActiveElement(this._host))) {
                this._focusInMessage = false;
            }
        });
    }

    /** Whether no element has the focus, as after the removal of the focused one. */
    private focusIsLost(): boolean {
        const active = getActiveElement(this._host);
        return !active || active === this._host.ownerDocument.body;
    }

    /**
     * Focuses the option that took the place of a removed or hidden one, else the next one that renders, else the
     * previous one, else the list.
     */
    private restoreFocus() {
        const options = this._options();
        const removed = this._removedFocusIndex();
        const hidden = this.isNavigable && this._focused && !options.includes(this._focused) ? this._focused : null;
        const index = hidden ? options.filter(option => byDocumentPosition(option, hidden) < 0).length : removed;
        if (index === null) {
            return;
        }
        this._removedFocusIndex.set(null);
        this._focused = null;
        this._focusedControl = null;
        // The app may have moved the focus already. A hidden option keeps it until the browser blurs it.
        if (!this.focusIsLost() && !hidden?.element.contains(getActiveElement(this._host))) {
            return;
        }
        const next = options.slice(index).find(isRendered) ?? options.slice(0, index).findLast(isRendered);
        (next?.element ?? this._host).focus();
    }

    /** Moves the focus to the row when its focused control is removed, and the row stays. */
    private restoreRowFocus() {
        const control = this._focusedControl;
        if (!control || control.isConnected) {
            return;
        }
        this._focusedControl = null;
        const item = this._focused;
        if (item && this._options().includes(item) && this.focusIsLost()) {
            item.element.focus();
        }
    }

    /** The options that render, which the keys and the type-ahead move to. */
    private renderedOptions(): IgxListItemComponent[] {
        return this._options().filter(isRendered);
    }

    /** The own option that is `node` or holds it. The options of nested lists belong to those. */
    private optionOf(node: Node): IgxListItemComponent | undefined {
        return this._options().find(item => item.element.contains(node));
    }

    /** The row of `node`: its option, or the host of an empty grid list, whose message is its row. */
    private rowOf(node: Node): HTMLElement | undefined {
        const host = this._host;
        return this.optionOf(node)?.element ?? (this.isGrid && !this.hasOptions && host.contains(node) ? host : undefined);
    }

    /** The option that a key event was dispatched on, not on its content. */
    private eventOption(event: KeyboardEvent): IgxListItemComponent | undefined {
        const target = eventNode(event);
        const option = target && this.optionOf(target);
        return option?.element === target ? option : undefined;
    }

    /** Moves the focus to the next option that starts with the typed letters. */
    private listenTypeAhead() {
        const host = this._host;
        const onKeydown = (event: KeyboardEvent) => {
            const option = this.isNavigable && !event.defaultPrevented ? this.eventOption(event) : undefined;
            if (!option || !this._typeAhead.accepts(event)) {
                return;
            }
            event.preventDefault();
            const match = this._typeAhead.search(event.key, this.renderedOptions(), option);
            if (match && match !== option) {
                match.element.focus();
            }
        };
        host.addEventListener('keydown', onKeydown);
        this.destroyRef.onDestroy(() => host.removeEventListener('keydown', onKeydown));
    }

    /** Whether `element` is inside a nested list with navigation, which keeps the focus in its own rows. */
    private inNestedList(element: Element, row: HTMLElement): boolean {
        for (let node = element.parentElement; node && node !== row; node = node.parentElement) {
            if (LISTS.get(node)?.isNavigable) {
                return true;
            }
        }
        return false;
    }

    /** Focuses a row, or a control at `entry`. A nested list focuses its own tab stop, as its controls stay tabbable. */
    private focusControl(control: HTMLElement, entry: HTMLElement) {
        const nested = control !== this._host ? LISTS.get(control) : undefined;
        if (nested?.isNavigable) {
            nested.focusTabStop();
        } else {
            entry.focus();
        }
    }

    /** Focuses the tab stop item, else the empty list itself. */
    private focusTabStop() {
        (this._tabStop()?.element ?? this._host).focus();
    }

    /** Whether the list leaves a key to the page or to a control inside a row. */
    private skipKey(event: KeyboardEvent): boolean {
        const target = eventNode(event);
        const row = this.isNavigable && target ? this.rowOf(target) : undefined;
        if (!row) {
            return true;
        }
        // Escape and F2 on a row belong to the page, and a Space that extends a search is a letter, not a click.
        if (target === row) {
            return returnsToRow(event) || this._typeAhead.accepts(event);
        }
        return this.isListbox || this._grid.leavesToControl(event, row);
    }

    /** Binds the keys of a listbox or grid: arrows, Home/End, Enter/Space as a click, and in a grid its controls. */
    private configureNavigation() {
        const keyBindings = inject(IgxKeyBindingsService);

        inject<IgxRovingFocusService<HTMLElement>>(IgxRovingFocusService).configure({
            keyBindings: {
                skip: (_, event) => this.skipKey(event),
                skipHandled: true,
                // Held arrows keep moving.
                bindingDefaults: { repeat: true }
            },
            items: () => this.renderedOptions().map(item => item.element),
            focusItem: (element) => element.focus(),
            horizontal: false,
            vertical: true,
            wrap: false
        });

        keyBindings.setActivateHandler((event) => this.eventOption(event)?.element.click(), { repeat: false });

        this._grid.configure({
            active: () => this.isGrid,
            rowOf: (node) => this.rowOf(node),
            focus: (control, entry) => this.focusControl(control, entry),
            tabStop: () => this._tabStop()?.element ?? this._host
        });
    }

    private tabStopAmong(options: readonly IgxListItemComponent[], skipped: ReadonlySet<IgxListItemComponent>) {
        const candidates = options.filter(item => !skipped.has(item));
        const active = this._lastFocused();
        if (active && candidates.includes(active)) {
            return active;
        }
        return candidates.find(item => item.selected) ?? candidates[0] ?? null;
    }

    /** Skips a tab stop that does not render, which Tab could not reach. */
    private checkTabStopRenders() {
        if (!this.isNavigable) {
            return;
        }
        const options = this._options();
        const skipped = new Set([...this._unrendered()].filter(item => options.includes(item) && !isRendered(item)));
        let stop = this.tabStopAmong(options, skipped);
        while (stop && !isRendered(stop)) {
            skipped.add(stop);
            stop = this.tabStopAmong(options, skipped);
        }
        this._unrendered.set(skipped);
    }

    /** Detects moved items, which do not register again, and a change of `aria-multiselectable`. */
    private checkItemOrder() {
        if (!this.isNavigable) {
            return;
        }
        this._multiselectable.set(this._host.hasAttribute('aria-multiselectable'));
        const ordered = [...this._registeredItems()].sort(byDocumentPosition);
        const current = this._ownItems();
        if (ordered.some((item, index) => item !== current[index])) {
            this._orderVersion.update(version => version + 1);
        }
    }

    /**
     * Syncs the navigation attributes of the list host. An empty listbox or grid is the tab stop.
     *
     * @returns The tab stop to focus, when options arrive while the list has the focus.
     */
    private syncHostAttributes(): IgxListItemComponent | null {
        const navigable = this.isNavigable;
        if (!navigable && !this._hasNavigationAttributes) {
            return null;
        }
        this._hasNavigationAttributes = navigable;
        const element = this._host;
        syncAttribute(element, 'aria-busy', navigable && this._isLoading() ? 'true' : null);
        const tabStop = this._tabStop();
        // The empty list is the tab stop, unless the app set its own `tabindex`.
        const focused = ownsAttribute(element, 'tabindex')
            && (getActiveElement(element) === element || (this._focusInMessage && this.focusIsLost()));
        claimAttribute(element, 'tabindex', navigable && !tabStop ? '0' : null);
        element.classList.toggle('igx-list--focusable', ownsAttribute(element, 'tabindex'));
        return navigable && tabStop && focused ? tabStop : null;
    }

    private _role = 'list';

    /**
     * Gets/Sets the `role` attribute value.
     *
     * @remarks
     * Defaults to `list`. It is `listbox` or `grid` when the `navigation` of the list is `listbox` or `grid`.
     *
     * @example
     * ```typescript
     * let listRole =  this.list.role;
     * ```
     */
    @HostBinding('attr.role')
    @Input()
    public get role() {
        return NAVIGATION_ROLES[this._navigation()]?.list ?? this._role;
    }

    public set role(val: string) {
        this._role = val;
    }

    /** @hidden @internal Whether the list is a listbox. */
    protected get isListbox(): boolean {
        return this._navigation() === IgxListNavigation.Listbox;
    }

    /** @hidden @internal Whether the list is a grid, with one cell per row. */
    protected get isGrid(): boolean {
        return this._navigation() === IgxListNavigation.Grid;
    }

    /** @hidden @internal Whether the list is a listbox or a grid. */
    protected get isNavigable(): boolean {
        return this.isListbox || this.isGrid;
    }

    /** @hidden @internal The role of the items that are not headers, or `null` without navigation. */
    protected get itemRole(): string | null {
        return NAVIGATION_ROLES[this._navigation()]?.item ?? null;
    }


    /**
     * @hidden
     * @internal
     *
     */
    @HostBinding('class.igx-list')
    public cssClass = 'igx-list';

    /**
     * Gets a boolean indicating if the list is empty.
     *
     * @remarks
     * Headers and hidden items do not count, so a list that filters with `hidden` shows its empty message.
     *
     * @example
     * ```typescript
     * let isEmpty =  this.list.isListEmpty;
     * ```
     */
    @HostBinding('class.igx-list--empty')
    public get isListEmpty(): boolean {
        return !this.hasOptions;
    }

    /**
     * Gets the list `items` excluding the header ones.
     *
     * @example
     * ```typescript
     * let listItems: IgxListItemComponent[] = this.list.items;
     * ```
     */
    public get items(): IgxListItemComponent[] {
        const items: IgxListItemComponent[] = [];
        if (this.children !== undefined) {
            for (const child of this.sortedChildren) {
                if (!child.isHeader) {
                    items.push(child);
                }
            }
        }
        return items;
    }

    /**
     * Gets the header list `items`.
     *
     * @example
     * ```typescript
     * let listHeaders: IgxListItemComponent[] =  this.list.headers;
     * ```
     */
    public get headers(): IgxListItemComponent[] {
        const headers: IgxListItemComponent[] = [];
        if (this.children !== undefined) {
            for (const child of this.children.toArray()) {
                if (child.isHeader) {
                    headers.push(child);
                }
            }
        }
        return headers;
    }

    /**
     * Gets the `context` object of the template binding.
     *
     * @remarks
     * Gets the `context` object which represents the `template context` binding into the `list container`
     * by providing the `$implicit` declaration which is the list itself.
     *
     * @example
     * ```typescript
     * let listComponent =  this.list.context;
     * ```
     */
    public get context(): any {
        return {
            $implicit: this
        };
    }

    /**
     * Gets a `TemplateRef` to the currently used template.
     *
     * @example
     * ```typescript
     * let listTemplate = this.list.template;
     * ```
     */
    public get template(): TemplateRef<any> {
        if (this.isLoading) {
            return this.dataLoadingTemplate ? this.dataLoadingTemplate.template : this.defaultDataLoadingTemplate;
        } else {
            return this.emptyListTemplate ? this.emptyListTemplate.template : this.defaultEmptyListTemplate;
        }
    }
}

/** The title of an option, else its text, which the type-ahead matches. */
function searchText(item: IgxListItemComponent): string {
    const [title] = ownLines(item.element, LIST_ITEM_TITLE);
    return (title ?? item.element).textContent?.trim() ?? '';
}

/** The lists by their host, so a list can find the nested lists in its rows. */
const LISTS = new WeakMap<Element, IgxListComponent>();

/** The navigation context of each list, which the list provides to its items. */
const NAVIGATION_CONTEXTS = new WeakMap<IgxListComponent, IgxListNavigationContext>();

/** Whether an item renders, unlike one inside an element with `display: none`. */
function isRendered(item: IgxListItemComponent): boolean {
    return item.element.checkVisibility?.() ?? true;
}

/** Whether two sets hold the same items. */
function sameItems<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): boolean {
    return a.size === b.size && [...a].every(item => b.has(item));
}

/** Orders two items by their position in the document. */
function byDocumentPosition(a: IgxListItemComponent, b: IgxListItemComponent): number {
    return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

/**
 * @hidden
 */

