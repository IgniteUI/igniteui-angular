import {
    AfterContentInit,
    AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    ContentChildren,
    createComponent,
    CUSTOM_ELEMENTS_SCHEMA,
    DoCheck,
    ElementRef,
    EnvironmentInjector,
    HostBinding,
    Input,
    OnDestroy,
    OnInit,
    QueryList,
    reflectComponentType,
    SimpleChanges,
    TemplateRef,
    ViewChild,
    ViewChildren,
    ViewContainerRef,
    inject,
    ViewEncapsulation,
} from '@angular/core';
import { NgClass, NgTemplateOutlet, NgStyle } from '@angular/common';

import { IgxHierarchicalGridAPIService } from './hierarchical-grid-api.service';
import { IgxRowIslandComponent } from './row-island.component';
import { IgxFilteringService, IgxGridNavigationService, IgxGridValidationService } from 'igniteui-angular/grids/core';
import { IgxColumnComponent, } from 'igniteui-angular/grids/core';
import { IgxHierarchicalGridNavigationService } from './hierarchical-grid-navigation.service';
import { IgxGridSummaryService } from 'igniteui-angular/grids/core';
import { IgxHierarchicalGridBaseDirective } from './hierarchical-grid-base.directive';
import { Subscription } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { CellType, GridType, IGX_GRID_BASE, IGX_GRID_SERVICE_BASE, RowType } from 'igniteui-angular/grids/core';
import { IgxRowIslandAPIService } from './row-island-api.service';
import { IgxGridCRUDService } from 'igniteui-angular/grids/core';
import { IgxHierarchicalGridRow } from 'igniteui-angular/grids/core';
import { IgxGridCell } from 'igniteui-angular/grids/core';
import type { IgxPaginatorComponent } from 'igniteui-angular/paginator';
import { IgxColumnResizingService } from 'igniteui-angular/grids/core';
import { IgxGridExcelStyleFilteringComponent } from 'igniteui-angular/grids/core';
import { IgxGridHierarchicalPipe, IgxGridHierarchicalPagingPipe } from './hierarchical-grid.pipes';
import { IgxSummaryDataPipe } from 'igniteui-angular/grids/core';
import { IgxGridTransactionPipe, IgxHasVisibleColumnsPipe, IgxGridRowPinningPipe, IgxGridAddRowPipe, IgxGridRowClassesPipe, IgxGridRowStylesPipe, IgxStringReplacePipe } from 'igniteui-angular/grids/core';
import { IgxGridColumnResizerComponent } from 'igniteui-angular/grids/core';
import { IgxRowEditTabStopDirective } from 'igniteui-angular/grids/core';
import { IgxSummaryRowComponent } from 'igniteui-angular/grids/core';
import { IgxHierarchicalRowComponent } from './hierarchical-row.component';
import { IgxColumnMovingDropDirective } from 'igniteui-angular/grids/core';
import { IgxGridDragSelectDirective } from 'igniteui-angular/grids/core';
import { IgxGridBodyDirective } from 'igniteui-angular/grids/core';
import { IgxGridHeaderRowComponent } from 'igniteui-angular/grids/core';
import { IgxGridSelectionService } from 'igniteui-angular/grids/core';
import { IForOfState, IgxButtonDirective, IgxForOfScrollSyncService, IgxForOfSyncService, IgxGridForOfDirective, IgxRippleDirective, IgxScrollInertiaDirective, IgxTemplateOutletDirective, IgxToggleDirective, IViewChangeEventArgs } from 'igniteui-angular/directives';
import { IgxCircularProgressBarComponent } from 'igniteui-angular/progressbar';
import { IgxSnackbarComponent } from 'igniteui-angular/snackbar';
import { IgxIconComponent } from 'igniteui-angular/icon';
import { EntityType, FieldType, IFilteringExpressionsTree, IgxOverlayOutletDirective, flatten, IGridResourceStrings } from 'igniteui-angular/core';
import { IgxPaginatorToken } from 'igniteui-angular/paginator';
import { IgxGridCellMergePipe, IgxGridComponent, IgxGridFilteringPipe, IgxGridSortingPipe, IgxGridUnmergeActivePipe } from 'igniteui-angular/grids/grid';
import { IgxLifecyclePlaceholderElement, registerLifecyclePlaceholderElement } from './lifecycle-placeholder-element';

let NEXT_ID = 0;

/**
 * @hidden @internal
 */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'igx-child-grid-row',
    templateUrl: './child-grid-row.component.html',
    encapsulation: ViewEncapsulation.None,
    imports: [NgClass]
})
export class IgxChildGridRowComponent implements AfterViewInit, OnInit, OnDestroy {
    /* blazorSuppress */
    public readonly gridAPI = inject<IgxHierarchicalGridAPIService>(IGX_GRID_SERVICE_BASE);
    /* blazorSuppress */
    public element = inject<ElementRef<HTMLElement>>(ElementRef);
    /* blazorSuppress */
    public cdr = inject(ChangeDetectorRef);

    private envInjector = inject(EnvironmentInjector);

    @Input()
    public layout!: IgxRowIslandComponent;

    /**
     * @hidden
     */
    public get parentHasScroll() {
        return !this.parentGrid.verticalScrollContainer.dc.instance.notVirtual;
    }


    /**
     * @hidden
     */
    @Input()
    public parentGridID!: string;

    /**
     *  The data passed to the row component.
     *
     * ```typescript
     * // get the row data for the first selected row
     * let selectedRowData = this.grid.selectedRows[0].data;
     * ```
     */
    @Input()
    public get data(): any {
        return this._data || [];
    }

    public set data(value: any) {
        this._data = value;
        if (this.hGrid && !this.hGrid.dataSetByUser) {
            this.hGrid.setDataInternal(this._data.childGridsData[this.layout.key]);
        }
    }

    /**
     * The index of the row.
     *
     * ```typescript
     * // get the index of the second selected row
     * let selectedRowIndex = this.grid.selectedRows[1].index;
     * ```
     */
    @Input()
    public index!: number;

    /* blazorSuppress */
    @ViewChild('container', { read: ViewContainerRef, static: true })
    public container!: ViewContainerRef;

    /**
     * @hidden
     */
    public hGrid!: IgxHierarchicalGridComponent;

    /* blazorSuppress */
    /**
     * Get a reference to the grid that contains the selected row.
     *
     * ```typescript
     * handleRowSelection(event) {
     *  // the grid on which the rowSelected event was triggered
     *  const grid = event.row.grid;
     * }
     * ```
     *
     * ```html
     *  <igx-grid
     *    [data]="data"
     *    (rowSelected)="handleRowSelection($event)">
     *  </igx-grid>
     * ```
     */
    // TODO: Refactor
    public get parentGrid(): IgxHierarchicalGridComponent {
        return this.gridAPI.grid as IgxHierarchicalGridComponent;
    }

    @HostBinding('attr.aria-level')
    public get level() {
        return this.layout.level;
    }

    /**
     * The native DOM element representing the row. Could be null in certain environments.
     *
     * ```typescript
     * // get the nativeElement of the second selected row
     * let selectedRowNativeElement = this.grid.selectedRows[1].nativeElement;
     * ```
     */
    public get nativeElement() {
        return this.element.nativeElement;
    }

    /**
     * Returns whether the row is expanded.
     * ```typescript
     * const RowExpanded = this.grid1.rowList.first.expanded;
     * ```
     */
    public expanded = false;

    private _data: any;
    /** @hidden @internal */
    protected _layoutChangeSubscription?: Subscription;

    /**
     * @hidden
     */
    public ngOnInit() {
        // Create the child grid detached and only insert it into the container once it is fully set up.
        // Inserting it attaches its elements to the DOM, which may synchronously run arbitrary code
        // (e.g. custom element reactions) that can re-enter change detection and reach this row's
        // ngAfterViewInit, so `hGrid` must already be assigned and configured at that point.
        const ref = createComponent(IgxHierarchicalGridComponent, {
            environmentInjector: this.envInjector,
            elementInjector: this.container.injector
        });
        this.hGrid = ref.instance;
        this.hGrid.setDataInternal(this.data.childGridsData[this.layout.key]);
        (this.hGrid.nativeElement as any)["__componentRef"] = ref;
        this._layoutChangeSubscription = this.layout.layoutChange.subscribe((ch) => {
            this._handleLayoutChanges(ch);
        });
        const changes = this.layout.initialChanges;
        changes.forEach(change => {
            this._handleLayoutChanges(change);
        });
        this.hGrid.parent = this.parentGrid;
        this.hGrid.parentIsland = this.layout;
        this.hGrid.childRow = this;
        // handler logic that re-emits hgrid events on the row island
        this.setupEventEmitters();
        this.container.insert(ref.hostView);
        this.layout.gridCreated.emit({
            owner: this.layout,
            parentID: this.data.rowID,
            grid: this.hGrid,
            parentRowData: this.data.parentRowData,
        });
    }

    /**
     * @hidden
     */
    public ngAfterViewInit() {
        this.hGrid.childLayoutList = this.layout.children;
        const layouts = this.hGrid.childLayoutList.toArray();
        layouts.forEach((l) => this.hGrid.gridAPI.registerChildRowIsland(l));
        this.parentGrid.gridAPI.registerChildGrid(this.data.rowID, this.layout.key, this.hGrid);
        this.layout.rowIslandAPI.registerChildGrid(this.data.rowID, this.hGrid);

        this.layout.gridInitialized.emit({
            owner: this.layout,
            parentID: this.data.rowID,
            grid: this.hGrid,
            parentRowData: this.data.parentRowData,
        });

        this.hGrid.cdr.detectChanges();
    }

    /**
     * @hidden
     */
    public ngOnDestroy() {
        this._layoutChangeSubscription?.unsubscribe();
        if (this.hGrid) {
            // The child grid of a removed record is destroyed while the root grid lives on.
            this.parentGrid.gridAPI.unsetChildGrid(this.data.rowID, this.layout.key, this.hGrid);
            this.layout.rowIslandAPI.unsetChildGrid(this.data.rowID, this.hGrid);
        }
    }

    protected setupEventEmitters() {
        const destructor = takeUntil(this.hGrid.destroy$);

        const mirror = reflectComponentType(IgxGridComponent);
        // exclude outputs related to two-way binding functionality
        const inputNames = mirror!.inputs.map(input => input.propName);
        const outputs = mirror!.outputs.filter(o => {
            const matchingInputPropName = o.propName.slice(0, o.propName.indexOf('Change'));
            return inputNames.indexOf(matchingInputPropName) === -1;
        });

        // TODO: Skip the `rendered` output. Rendered should be called once per grid.
        outputs.filter(o => o.propName !== 'rendered').forEach(output => {
            if ((this.hGrid as any)[output.propName]) {
                (this.hGrid as any)[output.propName].pipe(destructor).subscribe((args: any) => {
                    if (!args) {
                        args = {};
                    }
                    args.owner = this.hGrid;
                    (this.layout as any)[output.propName].emit(args);
                });
            }
        });
    }


    protected _handleLayoutChanges(changes: SimpleChanges) {
        for (const change in changes) {
            if (changes.hasOwnProperty(change)) {
                (this.hGrid as any)[change] = changes[change].currentValue;
            }
        }
    }
}

/* wcAlternateName: HierarchicalGridBase */
/* blazorIndirectRender
   blazorComponent
   omitModule
   wcSkipComponentSuffix */
/**
 * Hierarchical grid
 *
 * @igxModule IgxHierarchicalGridModule
 *
 */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'igx-hierarchical-grid',
    templateUrl: 'hierarchical-grid.component.html',
    encapsulation: ViewEncapsulation.None,
    providers: [
        IgxGridCRUDService,
        IgxGridValidationService,
        IgxGridSelectionService,
        { provide: IGX_GRID_SERVICE_BASE, useClass: IgxHierarchicalGridAPIService },
        { provide: IGX_GRID_BASE, useExisting: IgxHierarchicalGridComponent },
        IgxGridSummaryService,
        IgxFilteringService,
        IgxGridNavigationService,
        IgxHierarchicalGridNavigationService,
        IgxColumnResizingService,
        IgxForOfSyncService,
        IgxForOfScrollSyncService,
        IgxRowIslandAPIService
    ],
    imports: [
        NgClass,
        NgTemplateOutlet,
        NgStyle,
        IgxGridHeaderRowComponent,
        IgxGridBodyDirective,
        IgxGridDragSelectDirective,
        IgxColumnMovingDropDirective,
        IgxGridForOfDirective,
        IgxTemplateOutletDirective,
        IgxHierarchicalRowComponent,
        IgxOverlayOutletDirective,
        IgxToggleDirective,
        IgxCircularProgressBarComponent,
        IgxSnackbarComponent,
        IgxSummaryRowComponent,
        IgxButtonDirective,
        IgxRippleDirective,
        IgxIconComponent,
        IgxRowEditTabStopDirective,
        IgxGridColumnResizerComponent,
        IgxChildGridRowComponent,
        IgxGridSortingPipe,
        IgxGridFilteringPipe,
        IgxGridTransactionPipe,
        IgxHasVisibleColumnsPipe,
        IgxGridRowPinningPipe,
        IgxGridAddRowPipe,
        IgxGridRowClassesPipe,
        IgxGridRowStylesPipe,
        IgxSummaryDataPipe,
        IgxGridHierarchicalPipe,
        IgxGridHierarchicalPagingPipe,
        IgxStringReplacePipe,
        IgxGridCellMergePipe,
        IgxScrollInertiaDirective,
        IgxGridUnmergeActivePipe
    ],
    schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class IgxHierarchicalGridComponent extends IgxHierarchicalGridBaseDirective
    implements GridType, AfterViewInit, AfterContentInit, OnInit, OnDestroy, DoCheck {

    /**
     * @hidden @internal
     */
    @HostBinding('attr.role')
    public role = 'grid';

    /**
     * @hidden
     */
    @ContentChildren(IgxRowIslandComponent, { read: IgxRowIslandComponent, descendants: false })
    public childLayoutList!: QueryList<IgxRowIslandComponent>;

    /**
     * @hidden
     */
    @ContentChildren(IgxRowIslandComponent, { read: IgxRowIslandComponent, descendants: true })
    public allLayoutList!: QueryList<IgxRowIslandComponent>;

    /** @hidden @internal */
    @ContentChildren(IgxPaginatorToken, { descendants: true })
    public paginatorList!: QueryList<IgxPaginatorComponent>;

    /** @hidden @internal */
    @ViewChild('toolbarOutlet', { read: ViewContainerRef })
    public toolbarOutlet!: ViewContainerRef;

    /** @hidden @internal */
    @ViewChild('paginatorOutlet', { read: ViewContainerRef })
    public paginatorOutlet!: ViewContainerRef;
    /**
     * @hidden
     */
    @ViewChildren(IgxTemplateOutletDirective, { read: IgxTemplateOutletDirective })
    public templateOutlets!: QueryList<any>;

    /**
     * @hidden
     */
    @ViewChildren(IgxChildGridRowComponent)
    public hierarchicalRows!: QueryList<IgxChildGridRowComponent>;

    @ViewChild('hierarchical_record_template', { read: TemplateRef, static: true })
    protected hierarchicalRecordTemplate!: TemplateRef<any>;

    @ViewChild('child_record_template', { read: TemplateRef, static: true })
    protected childTemplate!: TemplateRef<any>;

    @ViewChild('lifecyclePlaceholder', { read: ElementRef, static: true })
    protected lifecyclePlaceholder?: ElementRef<IgxLifecyclePlaceholderElement>;

    // @ViewChild('headerHierarchyExpander', { read: ElementRef, static: true })
    protected get headerHierarchyExpander() {
        return this.theadRow?.headerHierarchyExpander;
    }

    /**
     * @hidden
     */
    public childLayoutKeys: any[] = [];

    /** @hidden @internal */
    public dataSetByUser = false;

    /**
     * @hidden
     */
    public highlightedRowID = null;

    /**
     * @hidden
     */
    public updateOnRender = false;

    /**
     * @hidden
     */
    public parent: IgxHierarchicalGridComponent = null!;

    /**
     * @hidden @internal
     */
    public childRow!: IgxChildGridRowComponent;

    /** @hidden @internal */
    public override get actionStrip() {
        return this.parentIsland ? this.parentIsland.actionStrip : super.actionStrip;
    }

    /** @hidden @internal */
    /* blazorCSSuppress */
    public override get advancedFilteringExpressionsTree(): IFilteringExpressionsTree {
        return super.advancedFilteringExpressionsTree;
    }
    /** @hidden @internal */
    public override set advancedFilteringExpressionsTree(value: IFilteringExpressionsTree) {
        if (!this._hGridSchema) {
            this._hGridSchema = this.generateSchema();
        }
        super.advancedFilteringExpressionsTree = value;
    }

    private _data: any;
    private _schemaSetByUser = false;
    private h_id = `igx-hierarchical-grid-${NEXT_ID++}`;
    private childGridTemplates = new Map<any, IViewChangeEventArgs & { creator: IgxTemplateOutletDirective }>();

    /**
     * Gets/Sets the value of the `id` attribute.
     *
     * @remarks
     * If not provided it will be automatically generated.
     * @example
     * ```html
     * <igx-hierarchical-grid [id]="'igx-hgrid-1'" [data]="Data" [autoGenerate]="true"></igx-hierarchical-grid>
     * ```
     */
    @HostBinding('attr.id')
    @Input()
    public get id(): string {
        return this.h_id;
    }
    public set id(value: string) {
        this.h_id = value;
    }

    /* treatAsRef */
    /**
     * Gets/Sets the array of data that populates the component.
     * ```html
     * <igx-hierarchical-grid [data]="Data" [autoGenerate]="true"></igx-hierarchical-grid>
     * ```
     *
     * @memberof IgxHierarchicalGridComponent
     */
    @Input()
    public set data(value: any[] | null) {
        this.setDataInternal(value);
        this.dataSetByUser = true;
        this.checkPrimaryKeyField();
    }

    /**
     * Returns an array of data set to the hierarchical grid.
     * ```typescript
     * let filteredData = this.grid.filteredData;
     * ```
     *
     * @memberof IgxHierarchicalGridComponent
     */
    public get data(): any[] | null {
        return this._data;
    }

    /** @hidden @internal */
    public override get paginator() {
        // Child grid paginators are rendered in the grid footer from the row island template.
        // Match them by DOM containment rather than layout, as child grids scrolled out of view are detached from the DOM.
        const footer = this.footer?.nativeElement as HTMLElement | undefined;
        return (!this.parentIsland && this.paginationComponents?.first) || this.rootGrid.paginatorList?.find((pg) =>
            !!footer?.contains(pg.nativeElement));
    }

    /** @hidden @internal */
    public override get excelStyleFilteringComponent(): IgxGridExcelStyleFilteringComponent {
        return this.parentIsland ?
            this.parentIsland.excelStyleFilteringComponents.first :
            super.excelStyleFilteringComponent;
    }

    /**
     * Gets/Sets the total number of records in the data source.
     *
     * @remarks
     * This property is required for remote grid virtualization to function when it is bound to remote data.
     * @example
     * ```typescript
     * const itemCount = this.grid1.totalItemCount;
     * this.grid1.totalItemCount = 55;
     * ```
     */
    @Input()
    public set totalItemCount(count) {
        this.verticalScrollContainer.totalItemCount = count;
    }

    public get totalItemCount() {
        return this.verticalScrollContainer.totalItemCount;
    }

    /**
     * Sets if all immediate children of the hierarchical grid should be expanded/collapsed.
     * Default value is false.
     * ```html
     * <igx-hierarchical-grid [id]="'igx-grid-1'" [data]="Data" [autoGenerate]="true" [expandChildren]="true"></igx-hierarchical-grid>
     * ```
     *
     * @memberof IgxHierarchicalGridComponent
     */
    @Input({ transform: booleanAttribute })
    public set expandChildren(value: boolean) {
        this._defaultExpandState = value;
        this.expansionStates = new Map<any, boolean>();
    }

    /**
     * Gets if all immediate children of the hierarchical grid previously have been set to be expanded/collapsed.
     * If previously set and some rows have been manually expanded/collapsed it will still return the last set value.
     * ```typescript
     * const expanded = this.grid.expandChildren;
     * ```
     *
     * @memberof IgxHierarchicalGridComponent
     */
    public get expandChildren(): boolean {
        return this._defaultExpandState;
    }

    /* blazorSuppress */
    /**
     * Gets/Sets the schema for the hierarchical grid.
     * This schema defines the structure and properties of the data displayed in the grid.
     * @Input()
     * @param {EntityType[]} entities - An array of EntityType objects representing the grid's schema.
     * @remarks
     * When not set, the schema is generated from the filterable columns of the grid and from the row islands.
     * The fields of auto-generated row islands are resolved from the child data and are updated when
     * the child grids generate their columns, e.g. when the child data is loaded on demand.
     * @example
     * ```typescript
     * const schema = this.grid.schema;
     * this.grid.schema = [{ name: 'Products', fields: [...], childEntities: [...] }];
     * ```
     * @deprecated in version 22.3.0. Define the columns and the row islands of the grid instead,
     * the schema is generated from them.
     */
    @Input()
    public set schema(entities: EntityType[]) {
        this._hGridSchema = entities;
        this._schemaSetByUser = !!entities;
    }

    /* blazorSuppress */
    public get schema() {
        if (!this._hGridSchema) {
            this._hGridSchema = this.generateSchema();
        }

        return this._hGridSchema;
    }

    /* blazorSuppress */
    /**
     * Gets/Sets the resource strings.
     *
     * @remarks
     * By default it uses EN resources.
     */
    @Input()
    public override set resourceStrings(value: IGridResourceStrings) {
        super.resourceStrings = value;
        if (!this.parent) {
            this.gridAPI.getChildGrids(true).forEach((grid) => {
                grid.resourceStrings = value;
            });
        }
    }

    /* blazorSuppress */
    public override get resourceStrings(): IGridResourceStrings {
        return super.resourceStrings;
    }

    /**
     * Gets the unique identifier of the parent row. It may be a `string` or `number` if `primaryKey` of the
     * parent grid is set or an object reference of the parent record otherwise.
     * ```typescript
     * const foreignKey = this.grid.foreignKey;
     * ```
     *
     * @memberof IgxHierarchicalGridComponent
     */
    public get foreignKey() {
        if (!this.parent) {
            return null;
        }
        return this.parent.gridAPI.getParentRowId(this);
    }

    /**
     * @hidden
     */
    public get hasExpandableChildren() {
        return !!this.childLayoutKeys.length;
    }

    /**
     * @hidden
     */
    public get resolveRowEditContainer() {
        if (this.parentIsland && this.parentIsland.rowEditCustom) {
            return this.parentIsland.rowEditContainer;
        }
        return this.rowEditContainer;
    }

    /**
     * @hidden
     */
    public get resolveRowEditActions() {
        return this.parentIsland ? this.parentIsland.rowEditActionsTemplate : this.rowEditActionsTemplate;
    }

    /**
     * @hidden
     */
    public get resolveRowEditText() {
        return this.parentIsland ? this.parentIsland.rowEditTextTemplate : this.rowEditTextTemplate;
    }

    /** @hidden */
    public override hideActionStrip() {
        if (!this.parent) {
            // hide child layout actions strips when
            // moving outside root grid.
            super.hideActionStrip();
            this.allLayoutList.forEach(ri => {
                ri.actionStrip?.hide();
            });
        }
    }

    /**
     * @hidden
     */
    public override ngOnInit() {
        if (this.platform.isBrowser) {
            registerLifecyclePlaceholderElement();
            this.attachLifecyclePlaceholderCallbacks();
        }
        // this.expansionStatesChange.pipe(takeUntil(this.destroy$)).subscribe((value: Map<any, boolean>) => {
        //     const res = Array.from(value.entries()).filter(({1: v}) => v === true).map(([k]) => k);
        // });
        this.batchEditing = !!this.rootGrid.batchEditing;
        if (this.rootGrid !== this) {
            this.rootGrid.batchEditingChange!.pipe(takeUntil(this.destroy$)).subscribe((val: boolean) => {
                this.batchEditing = val;
            });
        }
        super.ngOnInit();
    }

    // Invoked when the grid gets connected back to the DOM.
    // Used to determine when to reopen a previously closed row editing overlay.
    protected onLifecyclePlaceholderConnected(): void {
        if (this.rowEditable && this.crudService.rowInEditMode && this.rowEditingOverlay &&
            this.rowEditingOverlay.collapsed) {
            // Row is in edit mode, but overlay is closed - reopen.
            this.openRowOverlay(this.crudService.rowInEditMode.key);
            this.cdr.markForCheck();
        }
    }

    // Invoked when the grid gets disconnected from the DOM, for example as a result of virtualization or caching.
    // Used to determine when to close the row editing overlay.
    protected onLifecyclePlaceholderDisconnected(): void {
        if (this.rowEditable && this.crudService.rowInEditMode && this.rowEditingOverlay) {
            // disconnected from DOM (possibly cached) & row was in edit mode - close overlay.
            this.closeRowEditingOverlay();
            this.cdr.markForCheck();
        }
    }

    /**
     * Connects the lifecycle placeholder to the grid through direct callbacks rather than template
     * event bindings. The placeholder gets connected while the grid view is inserted in the DOM, which
     * happens during change detection (e.g. when a child grid is created by its child row). A zone.js
     * wrapped event listener invoked at that point runs as a new outermost zone task, which drains the
     * microtask queue and synchronously ticks the application, re-entering change detection.
     */
    private attachLifecyclePlaceholderCallbacks(): void {
        const placeholder = this.lifecyclePlaceholder?.nativeElement;
        if (!placeholder) {
            return;
        }
        placeholder.onConnected = () => this.onLifecyclePlaceholderConnected();
        placeholder.onDisconnected = () => this.onLifecyclePlaceholderDisconnected();
    }

    /**
     * @hidden
     */
    public override ngAfterViewInit() {
        super.ngAfterViewInit();
        this.verticalScrollContainer.beforeViewDestroyed.pipe(takeUntil(this.destroy$)).subscribe((view) => {
            const rowData = view.context.$implicit;
            if (this.isChildGridRecord(rowData)) {
                const cachedData = this.childGridTemplates.get(rowData.rowID);
                if (cachedData) {
                    const tmlpOutlet = cachedData.owner;
                    tmlpOutlet['_viewContainerRef'].detach(0);
                }
            }
        });

        if (this.parent) {
            this.childLayoutKeys = this.parentIsland.children.map((item) => item.key);
            this._resourceStrings = this.rootGrid._resourceStrings;
        }

        this.headSelectorsTemplates = this.parentIsland ?
            this.parentIsland.headSelectorsTemplates :
            this.headSelectorsTemplates;

        this.rowSelectorsTemplates = this.parentIsland ?
            this.parentIsland.rowSelectorsTemplates :
            this.rowSelectorsTemplates;
        this.dragIndicatorIconTemplate = this.parentIsland ?
            this.parentIsland.dragIndicatorIconTemplate :
            this.dragIndicatorIconTemplate;
        this.rowExpandedIndicatorTemplate = this.rootGrid.rowExpandedIndicatorTemplate;
        this.rowCollapsedIndicatorTemplate = this.rootGrid.rowCollapsedIndicatorTemplate;
        this.headerCollapsedIndicatorTemplate = this.rootGrid.headerCollapsedIndicatorTemplate;
        this.headerExpandedIndicatorTemplate = this.rootGrid.headerExpandedIndicatorTemplate;
        this.excelStyleHeaderIconTemplate = this.rootGrid.excelStyleHeaderIconTemplate;
        this.sortAscendingHeaderIconTemplate = this.rootGrid.sortAscendingHeaderIconTemplate;
        this.sortDescendingHeaderIconTemplate = this.rootGrid.sortDescendingHeaderIconTemplate;
        this.sortHeaderIconTemplate = this.rootGrid.sortHeaderIconTemplate;
        this.hasChildrenKey = this.parentIsland ?
            this.parentIsland.hasChildrenKey || this.rootGrid.hasChildrenKey :
            this.rootGrid.hasChildrenKey;
        this.showExpandAll = this.parentIsland ?
            this.parentIsland.showExpandAll : this.rootGrid.showExpandAll!;
    }

    /**
     * @hidden
     */
    public override ngAfterContentInit() {
        this.updateColumnList(false);
        this.childLayoutKeys = this.parent ?
            this.parentIsland.children.map((item) => item.key) :
            this.childLayoutKeys = this.childLayoutList.map((item) => item.key);
        this.childLayoutList.notifyOnChanges();
        this.childLayoutList.changes.pipe(takeUntil(this.destroy$)).subscribe(() =>
            this.onRowIslandChange()
        );
        super.ngAfterContentInit();
    }

    /**
     * Returns the `RowType` by index.
     *
     * @example
     * ```typescript
     * const myRow = this.grid1.getRowByIndex(1);
     * ```
     * @param index
     */
    public getRowByIndex(index: number): RowType {
        if (index < 0 || index >= this.dataView.length) {
            return undefined!;
        }
        return this.createRow(index);
    }

    /**
     * Returns the `RowType` by key.
     *
     * @example
     * ```typescript
     * const myRow = this.grid1.getRowByKey(1);
     * ```
     * @param key
     */
    public getRowByKey(key: any): RowType {
        const data = this.dataView;
        const rec = this.primaryKey ?
            data.find(record => record[this.primaryKey] === key) :
            data.find(record => record === key);
        const index = data.indexOf(rec);
        if (index < 0 || index > data.length) {
            return undefined!;
        }

        return new IgxHierarchicalGridRow(this, index, rec);
    }

    /**
     * @hidden @internal
     */
    public allRows(): RowType[] {
        return this.dataView.map((_rec, index) => this.createRow(index));
    }

    /**
     * Returns the collection of hierarchical grid rows for current page.
     *
     * @hidden @internal
     */
    public dataRows(): RowType[] {
        return this.allRows().filter(row => row instanceof IgxHierarchicalGridRow);
    }

    /**
     * Returns an array of the selected grid cells.
     *
     * @example
     * ```typescript
     * const selectedCells = this.grid.selectedCells;
     * ```
     */
    public get selectedCells(): CellType[] {
        return this.dataRows().map((row) => row.cells!.filter((cell) => cell.selected))
            .reduce((a, b) => a.concat(b), []);
    }

    /**
     *
     * Returns an array of the current cell selection in the form of `[{ column.field: cell.value }, ...]`.
     *
     * @remarks
     * If `formatters` is enabled, the cell value will be formatted by its respective column formatter (if any).
     * If `headers` is enabled, it will use the column header (if any) instead of the column field.
     */
    public override getSelectedData(formatters = false, headers = false): any[] {
        const source: any[] = [];

        const process = (record: any) => {
            if (this.isChildGridRecord(record)) {
                source.push(null);
                return;
            }
            source.push(this.isGhostRecord(record) || this.isRecordMerged(record) ? record.recordRef : record);
        };

        this.dataView.forEach(process);
        return this.extractDataFromSelection(source, formatters, headers);
    }

    /**
     * Returns a `CellType` object that matches the conditions.
     *
     * @example
     * ```typescript
     * const myCell = this.grid1.getCellByColumn(2, "UnitPrice");
     * ```
     * @param rowIndex
     * @param columnField
     */
    public getCellByColumn(rowIndex: number, columnField: string): CellType {
        const row = this.getRowByIndex(rowIndex);
        const column = this.columns.find((col) => col.field === columnField);
        if (row && row instanceof IgxHierarchicalGridRow && column) {
            return new IgxGridCell(this, rowIndex, column);
        }
        return undefined!;
    }

    /**
     * Returns a `CellType` object that matches the conditions.
     *
     * @remarks
     * Requires that the primaryKey property is set.
     * @example
     * ```typescript
     * grid.getCellByKey(1, 'index');
     * ```
     * @param rowSelector match any rowID
     * @param columnField
     */
    public getCellByKey(rowSelector: any, columnField: string): CellType {
        const row = this.getRowByKey(rowSelector);
        const column = this.columns.find((col) => col.field === columnField);
        if (row && column) {
            return new IgxGridCell(this, row.index, column);
        }
        return undefined!;
    }

    public override pinRow(rowID: any, index?: number): boolean {
        const row = this.getRowByKey(rowID);
        return super.pinRow(rowID, index, row);
    }

    /** @hidden @internal */
    public setDataInternal(value: any) {
        const oldData = this._data;
        this._data = value || [];
        this.summaryService.clearSummaryCache();
        if (!this._init) {
            this.validation.updateAll(this._data);
        }
        if (this.autoGenerate && this._data.length > 0 && this.shouldRecreateColumns(oldData, this._data) && this.gridAPI.grid) {
            this.setupColumns();
            this.reflow();
        }
        this.cdr.markForCheck();
        if (this.parent && (this.height === null || this.height.indexOf('%') !== -1)) {
            // If the height will change based on how much data there is, recalculate sizes in igxForOf.
            this.notifyChanges(true);
        }
    }

    public override unpinRow(rowID: any): boolean {
        const row = this.getRowByKey(rowID);
        return super.unpinRow(rowID, row);
    }

    /**
     * @hidden @internal
     */
    public dataLoading(event: IForOfState) {
        this.dataPreLoad.emit(event);
    }

    /** @hidden */
    public override featureColumnsWidth() {
        return super.featureColumnsWidth(this.headerHierarchyExpander);
    }

    /**
     * @hidden
     */
    public onRowIslandChange() {
        if (this.parent) {
            this.childLayoutKeys = this.parentIsland.children.filter(item => !(item as any)._destroyed).map((item) => item.key);
        } else {
            this.childLayoutKeys = this.childLayoutList.filter(item => !(item as any)._destroyed).map((item) => item.key);
        }
        if (!(this.cdr as any).destroyed) {
            this.cdr.detectChanges();
        }
    }

    /** @hidden @internal **/
    public override ngOnDestroy() {
        if (!this.parent) {
            this.gridAPI.getChildGrids(true).forEach((grid) => {
                if (!grid.childRow.cdr.destroyed) {
                    grid.childRow.cdr.destroy();
                }
            });
        }
        if (this.parent && this.selectionService.activeElement) {
            // in case selection is in destroyed child grid, selection should be cleared.
            this._clearSeletionHighlights();
        }
        const placeholder = this.lifecyclePlaceholder?.nativeElement;
        if (placeholder) {
            placeholder.onConnected = undefined;
            placeholder.onDisconnected = undefined;
        }
        this.destroyChildGridViews();
        super.ngOnDestroy();
    }

    /**
     * @hidden @internal
     */
    protected override get recordViews() {
        return this.childGridTemplates;
    }

    /**
     * Destroys the cached child grid views. A child grid is destroyed while the root grid lives on when
     * its record leaves the data. The views it cached for rows whose outlets are gone live only in this
     * cache, and the root grid can no longer reach their child grids, so nothing else would destroy them.
     */
    private destroyChildGridViews(): void {
        for (const { view } of this.childGridTemplates.values()) {
            if (!view.destroyed) {
                view.destroy();
            }
        }

        this.childGridTemplates.clear();
    }

    /**
     * @hidden
     */
    public isRowHighlighted(rowData: any) {
        return this.highlightedRowID === rowData.rowID;
    }

    /**
     * @hidden
     */
    public isHierarchicalRecord(record: any): boolean {
        if (this.isGhostRecord(record)) {
            record = record.recordRef;
        }
        return this.childLayoutList.length !== 0 && record[this.childLayoutList.first.key];
    }

    /**
     * @hidden
     */
    public override isChildGridRecord(record: any): boolean {
        // Can be null when there is defined layout but no child data was found
        return record?.childGridsData !== undefined;
    }

    /**
     * @hidden
     */
    public trackChanges(_index: number, rec: any) {
        if (rec.childGridsData !== undefined) {
            // if is child rec
            return rec.rowID;
        }
        return rec;
    }

    /**
     * @hidden
     */
    public getContext(rowData: any, rowIndex: number, pinned: boolean): any {
        if (this.isChildGridRecord(rowData)) {
            const cachedData = this.childGridTemplates.get(rowData.rowID);
            if (cachedData) {
                const view = cachedData.view;
                const tmlpOutlet = cachedData.owner;
                return {
                    $implicit: rowData,
                    moveView: view,
                    owner: tmlpOutlet,
                    index: this.dataView.indexOf(rowData)
                };
            } else {
                // child rows contain unique grids, hence should have unique templates
                return {
                    $implicit: rowData,
                    templateID: {
                        type: 'childRow',
                        id: rowData.rowID
                    },
                    index: this.dataView.indexOf(rowData)
                };
            }
        } else {
            return {
                $implicit: this.isGhostRecord(rowData) || this.isRecordMerged(rowData) ? rowData.recordRef : rowData,
                templateID: {
                    type: 'dataRow',
                    id: null
                },
                index: this.getDataViewIndex(rowIndex, pinned),
                disabled: this.isGhostRecord(rowData),
                metaData: this.isRecordMerged(rowData) ? rowData : null
            };
        }
    }

    /**
     * @hidden
     */
    public get rootGrid(): GridType {
        let currGrid = this as IgxHierarchicalGridComponent;
        while (currGrid.parent) {
            currGrid = currGrid.parent;
        }
        return currGrid;
    }

    /**
     * @hidden
     */
    public get iconTemplate() {
        const expanded = this.hasExpandedRecords() && this.hasExpandableChildren;
        if (!expanded && this.showExpandAll) {
            return this.headerCollapsedIndicatorTemplate || this.defaultCollapsedTemplate;
        } else {
            return this.headerExpandedIndicatorTemplate || this.defaultExpandedTemplate;
        }
    }

    /**
     * @hidden
     * @internal
     */
    public override getDragGhostCustomTemplate(): TemplateRef<any> {
        if (this.parentIsland) {
            return this.parentIsland.getDragGhostCustomTemplate();
        }
        return super.getDragGhostCustomTemplate();
    }

    /**
     * @hidden
     * Gets the visible content height that includes header + tbody + footer.
     * For hierarchical child grid it may be scrolled and not fully visible.
     */
    public override getVisibleContentHeight() {
        let height = super.getVisibleContentHeight();
        if (this.parent) {
            const rootHeight = this.rootGrid.getVisibleContentHeight();
            const topDiff = this.nativeElement.getBoundingClientRect().top - this.rootGrid.nativeElement.getBoundingClientRect().top;
            height = rootHeight - topDiff > height ? height : rootHeight - topDiff;
        }
        return height;
    }

    /**
     * @hidden
     */
    public toggleAll() {
        const expanded = this.hasExpandedRecords() && this.hasExpandableChildren;
        if (!expanded && this.showExpandAll) {
            this.expandAll();
        } else {
            this.collapseAll();
        }
    }


    /**
     * @hidden
     * @internal
     */
    public hasExpandedRecords() {
        if (this.expandChildren) {
            return true;
        }
        let hasExpandedEntry = false;
        this.expansionStates.forEach(value => {
            if (value) {
                hasExpandedEntry = value;
            }
        });
        return hasExpandedEntry;
    }

    public override getDefaultExpandState(record: any): boolean {
        if (this.hasChildrenKey && !record[this.hasChildrenKey]) {
            return false;
        }
        return this.expandChildren;

    }

    /**
     * @hidden
     */
    public isExpanded(record: any): boolean {
        return this.gridAPI.get_row_expansion_state(record);
    }

    /**
     * @hidden
     */
    public viewCreatedHandler(args: IViewChangeEventArgs) {
        if (this.isChildGridRecord(args.context.$implicit)) {
            const key = args.context.$implicit.rowID;
            this.childGridTemplates.set(key, { ...args, creator: args.owner });
        }
    }

    /**
     * @hidden
     */
    public viewMovedHandler(args: IViewChangeEventArgs) {
        if (this.isChildGridRecord(args.context.$implicit)) {
            // view was moved, update owner in cache
            const key = args.context.$implicit.rowID;
            const cachedData = this.childGridTemplates.get(key);
            cachedData!.owner = args.owner;

            this.childLayoutList.forEach((layout) => {
                const relatedGrid = this.gridAPI.getChildGridByID(layout.key, args.context.$implicit.rowID);
                if (relatedGrid && relatedGrid.updateOnRender) {
                    // Detect changes if `expandChildren` has changed when the grid wasn't visible. This is for performance reasons.
                    relatedGrid.notifyChanges(true);
                    relatedGrid.updateOnRender = false;
                }
            });
        }
    }

    /** @hidden @internal **/
    public onContainerScroll() {
        this.hideOverlays();
    }

    /**
     * @hidden
     */
    public createRow(index: number, data?: any): RowType {
        let row!: RowType;
        const dataIndex = this._getDataViewIndex(index);
        const rec: any = data ?? this.dataView[dataIndex];

        if (!row && rec && !rec.childGridsData) {
            row = new IgxHierarchicalGridRow(this as any, index, rec);
        }

        return row;
    }

    /** @hidden @internal */
    public getChildGrids(inDeph?: boolean) {
        return this.gridAPI.getChildGrids(inDeph);
    }

    protected override generateDataFields(data: any[]): string[] {
        return super.generateDataFields(data).filter((field) => {
            const layoutsList = this.parentIsland ? this.parentIsland.children : this.childLayoutList;
            const keys = layoutsList.map((item) => item.key);
            return keys.indexOf(field) === -1;
        });
    }

    /**
     * @hidden
     */
    protected override initColumns(collection: IgxColumnComponent[], cb: (args: any) => void = null!) {
        if (collection.some((col) => col.columnLayout)) {
            // invalid configuration - hierarchical grid should not allow column layouts
            // remove column layouts
            collection = collection.filter((col) => !col.columnLayout && !col.columnLayoutChild);
        }
        super.initColumns(collection, cb);
    }

    protected override setupColumns() {
        if (this.parentIsland && this.parentIsland.childColumns.length > 0 && !this.autoGenerate) {
            this.createColumnsList(this.parentIsland.childColumns.toArray());
        } else {
            super.setupColumns();
            if (this.autoGenerate && this.columns.length > 0) {
                this.updateGeneratedSchemaFields();
            }
        }
    }

    protected override getColumnList() {
        const childLayouts = this.parent ? this.childLayoutList : this.allLayoutList;
        const nestedColumns = childLayouts.map((layout) => layout.columnList.toArray());
        const colsArray = ([] as IgxColumnComponent[]).concat.apply([], nestedColumns);
        if (colsArray.length > 0) {
            const topCols = this.columnList.filter((item) => colsArray.indexOf(item) === -1);
            return topCols;
        } else {
            return this.columnList.toArray()
        }
    }

    protected override onColumnsChanged() {
        Promise.resolve().then(() => {
            this.updateColumnList();
            if (!this.parent) {
                this.updateGeneratedSchemaFields();
            }
        });
    }

    protected override _shouldAutoSize(renderedHeight: number): boolean {
        if (this.isPercentHeight && this.parent) {
            return true;
        }
        return super._shouldAutoSize(renderedHeight);
    }

    private updateColumnList(recalcColSizes = true) {
        const childLayouts = this.parent ? this.childLayoutList : this.allLayoutList;
        const nestedColumns = childLayouts.map((layout) => layout.columnList.toArray());
        const colsArray = ([] as IgxColumnComponent[]).concat.apply([], nestedColumns);
        const colLength = this.columns.length;
        const topCols = this.columnList.filter((item) => colsArray.indexOf(item) === -1);
        if (topCols.length > 0) {
            this.initColumns(topCols, (col: IgxColumnComponent) => this.columnInit.emit(col));
            if (recalcColSizes && this.columns.length !== colLength) {
                this.calculateGridSizes(false);
                this.cdr.markForCheck();
            } else if (recalcColSizes) {
                this.notifyChanges(true);
            }
        }
    }

    private _clearSeletionHighlights() {
        [this.rootGrid, ...this.rootGrid.getChildGrids!(true)].forEach(grid => {
            grid.selectionService.clear();
            grid.selectionService.activeElement = null;
            grid.nativeElement.classList.remove('igx-grid__tr--highlighted');
            grid.highlightedRowID = null;
            grid.cdr.markForCheck();
        });
    }

    private generateSchema() {
        const filterableFields = this.getFilterableFields(this.columns);
        let entities!: EntityType[];

        if(filterableFields.length !== 0) {
            entities = [
                {
                    name: null!,
                    fields: filterableFields
                }
            ];

            entities[0].childEntities = this.childLayoutList.reduce((acc, rowIsland) => {
                const childFirstRowData = this.data?.length! > 0 && this.data![0][rowIsland.key]?.length > 0 ?
                    this.data![0][rowIsland.key][0] : null;
                return acc.concat(this.generateChildEntity(rowIsland, childFirstRowData));
            }
                , [] as any);
        }

        return entities;
    }

    private getFilterableFields(columns: IgxColumnComponent[]): FieldType[] {
        return this.toFieldTypes(columns.filter((column) => !column.columnGroup && column.filterable));
    }

    private toFieldTypes(columns: IgxColumnComponent[]): FieldType[] {
        return columns.map(f => ({
            field: f.field,
            dataType: f.dataType,
            header: f.header,
            editorOptions: f.editorOptions,
            filters: f.filters,
            pipeArgs: f.pipeArgs,
            defaultTimeFormat: f.defaultTimeFormat,
            defaultDateTimeFormat: f.defaultDateTimeFormat
        })) as FieldType[];
    }

    /**
     * Updates the fields of the generated schema entity that corresponds to this grid with its current columns,
     * so that columns auto-generated after the schema was created (e.g. for child data loaded on demand)
     * become available in the advanced filtering dialog. A schema set by the user is not modified.
     */
    private updateGeneratedSchemaFields() {
        const root = this.rootGrid as IgxHierarchicalGridComponent;
        const entity = root.getGeneratedSchemaEntity(this.parentIsland);
        if (entity) {
            entity.fields = this.parentIsland ?
                this.mergeChildGridFields(entity.fields ?? []) : this.getFilterableFields(this.columns);
        }
        const firstRecord = this.data?.[0];
        if (entity && this.parentIsland && firstRecord) {
            // nested row islands that have no fields yet (e.g. their parent data is loaded on demand)
            // are resolved from the first record of this grid, as they are when the schema is generated
            root.fillEmptySchemaFields(entity, root.generateChildEntity(this.parentIsland, firstRecord));
        }
    }

    /** Sets the fields of the entities that have none from the matching entities of another entity tree. */
    private fillEmptySchemaFields(target: EntityType, source: EntityType) {
        if (!target.fields?.length) {
            target.fields = source.fields;
        }
        source.childEntities?.forEach(sourceChild => {
            const targetChild = target.childEntities?.find(e => e.name === sourceChild.name);
            if (targetChild) {
                this.fillEmptySchemaFields(targetChild, sourceChild);
            }
        });
    }

    /**
     * Resolves the fields of an auto-generated row island from the columns of one of its child grids.
     * Columns that are not filterable are kept, so that expression trees that already use them can still be recreated.
     */
    private getChildGridFields(columns: IgxColumnComponent[]): FieldType[] {
        return this.toFieldTypes(columns.filter((column) => !column.columnGroup && column.field));
    }

    /**
     * Whether the data type of a field of this grid is the default one, resolved from an empty value in its first record.
     * Such a type says nothing about the actual values of the field in the other records and child grids.
     */
    private hasUnresolvedDataType(field: FieldType): boolean {
        const value = this.data?.[0]?.[field.field];
        return (value === null || value === undefined) && field.dataType === this.resolveDataTypes(value);
    }

    /**
     * Merges the fields of the columns of this child grid into the fields of its row island entity.
     * All child grids of a row island share one entity, so the fields that this grid has no columns for are kept,
     * as is the data type of a field that this grid cannot resolve from its own data.
     */
    private mergeChildGridFields(entityFields: FieldType[]): FieldType[] {
        const gridFields = this.getChildGridFields(this.columns);
        const merged = entityFields.map(entityField => {
            const gridField = gridFields.find(f => f.field === entityField.field);
            if (!gridField) {
                return entityField;
            }
            // the filtering operand and the formatting of the column are the ones for its data type, so only the header is taken
            return this.hasUnresolvedDataType(gridField) ? { ...entityField, header: gridField.header } : gridField;
        });
        return merged.concat(gridFields.filter(gridField => !entityFields.some(f => f.field === gridField.field)));
    }

    /**
     * Updates the fields of the generated schema entity that corresponds to a row island with declared columns,
     * so that columns added, removed or changed after the schema was created are reflected
     * in the advanced filtering dialog. A schema set by the user is not modified.
     *
     * @hidden @internal
     */
    public updateRowIslandSchemaFields(rowIsland: IgxRowIslandComponent) {
        const entity = !rowIsland.autoGenerate && this.getGeneratedSchemaEntity(rowIsland);
        if (entity) {
            entity.fields = this.getRowIslandFields(rowIsland);
        }
    }

    /**
     * Returns the generated schema entity of a row island, or the root entity when no row island is passed.
     * Returns nothing when the schema is set by the user or is not generated yet.
     */
    private getGeneratedSchemaEntity(rowIsland?: IgxRowIslandComponent | null): EntityType | undefined {
        if (this._schemaSetByUser || !this._hGridSchema?.length) {
            return undefined;
        }

        const path: string[] = [];
        let island = rowIsland;
        while (island) {
            path.unshift(island.key);
            island = island.parentIsland;
        }

        let entity: EntityType | undefined = this._hGridSchema[0];
        for (const key of path) {
            entity = entity?.childEntities?.find(e => e.name === key);
        }

        return entity;
    }

    /**
     * Resolves the fields of a row island with declared columns, including the ones in column groups.
     * Columns that are not filterable are kept, so that expression trees that already use them can still be recreated.
     */
    private getRowIslandFields(rowIsland: IgxRowIslandComponent): FieldType[] {
        return this.toFieldTypes(flatten(rowIsland.childColumns.toArray()).filter(col => col.field));
    }

    private generateChildEntity(rowIsland: IgxRowIslandComponent, firstRowData: any): EntityType {
        const entityName = rowIsland.key;
        let fields: any[] = [];
        let childEntities;
        // a child grid that is already created has its columns auto-generated from the actual child data,
        // with the header, data type and formatting options set in columnInit
        const childGrid = rowIsland.autoGenerate ?
            rowIsland.rowIslandAPI.getChildGrids().find(grid => grid.columns.length > 0) as IgxHierarchicalGridComponent : undefined;
        const childGridFields = childGrid ? this.getChildGridFields(childGrid.columns) : [];
        if (!rowIsland.autoGenerate) {
            fields = this.getRowIslandFields(rowIsland);
        } else if (firstRowData) {
            const rowIslandFields = Object.keys(firstRowData).map(key => {
                if (firstRowData[key] instanceof Array) {
                    return null;
                }

                const dataType = this.resolveDataTypes(firstRowData[key]);
                const childGridField = childGridFields.find(f => f.field === key);
                if (!childGridField) {
                    return { field: key, dataType };
                }
                // the child grid may belong to another record and have an empty value for the field
                return childGrid?.hasUnresolvedDataType(childGridField) ?
                    { field: key, dataType, header: childGridField.header } : childGridField;
            });
            fields = rowIslandFields.filter(f => f !== null) as FieldType[];
        } else {
            fields = childGridFields;
        }

        // the child entities are generated from the row islands even if there is no child data yet (e.g. load on demand)
        const rowIslandChildEntities = rowIsland.childLayoutList.reduce((acc, childRowIsland) => {
            const childFirstRowData = firstRowData?.[childRowIsland.key]?.length > 0 ?
                firstRowData[childRowIsland.key][0] : null;
            return acc.concat(this.generateChildEntity(childRowIsland, childFirstRowData));
        }, [] as EntityType[]);

        if (rowIslandChildEntities.length > 0) {
            childEntities = rowIslandChildEntities;
        }

        return {
            name: entityName,
            fields: fields,
            childEntities: childEntities
        }
    }
}
