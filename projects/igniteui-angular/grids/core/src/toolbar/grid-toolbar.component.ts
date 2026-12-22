import {
    Component,
    ContentChild,
    ElementRef,
    HostBinding,
    Input,
    OnDestroy,
    booleanAttribute,
    inject,
    signal,
    ChangeDetectionStrategy,
    ViewEncapsulation,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { pinLeft, unpinLeft } from '@igniteui/material-icons-extended';
import { IgxGridToolbarActionsComponent } from './common';
import { GridServiceType, GridType, IGX_GRID_SERVICE_BASE } from '../common/grid.interface';
import { IgxToolbarToken } from './token';
import { IgxGridToolbarAdvancedFilteringComponent } from './grid-toolbar-advanced-filtering.component';
import { NgTemplateOutlet } from '@angular/common';
import { IgxLinearProgressBarComponent } from 'igniteui-angular/progressbar';
import { IgxIconService } from 'igniteui-angular/icon';

/* blazorElement */
/* mustUseNGParentAnchor */
/* wcElementTag: igc-grid-toolbar */
/* blazorIndirectRender */
/* singleInstanceIdentifier */
/* contentParent: Grid */
/* contentParent: TreeGrid */
/* contentParent: RowIsland */
/* contentParent: HierarchicalGrid */
/* jsonAPIManageItemInMarkup */
/**
 * Provides a context-aware container component for UI operations for the grid components.
 *
 * @igxModule IgxGridToolbarModule
 * @igxParent IgxGridComponent, IgxHierarchicalGridComponent, IgxTreeGridComponent, IgxPivotGridComponent,
 *
 */
@Component({
    selector: 'igx-grid-toolbar',
    templateUrl: './grid-toolbar.component.html',
    styleUrl: 'grid-toolbar.component.css',
    encapsulation: ViewEncapsulation.None,
    providers: [{ provide: IgxToolbarToken, useExisting: IgxGridToolbarComponent }],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridToolbarActionsComponent, IgxGridToolbarAdvancedFilteringComponent, NgTemplateOutlet, IgxLinearProgressBarComponent]
})
export class IgxGridToolbarComponent implements OnDestroy {
    private api = inject<GridServiceType>(IGX_GRID_SERVICE_BASE);
    private iconService = inject(IgxIconService);
    private element = inject<ElementRef<HTMLElement>>(ElementRef);


    /**
     * When enabled, shows the indeterminate progress bar.
     *
     * @remarks
     * By default this will be toggled, when the default exporter component is present
     * and an exporting is in progress.
     */
    @Input({ transform: booleanAttribute })
    public get showProgress(): boolean {
        return this._showProgress();
    }

    public set showProgress(value: boolean) {
        this._showProgress.set(value);
    }

    /**
     * Gets/sets the grid component for the toolbar component.
     *
     * @deprecated since version 17.1.0. No longer required to be set for the Hierarchical Grid child grid template
     *
     * @remarks
     * Usually you should not set this property in the context of the default grid/tree grid.
     * The only grids that demands this to be set are the hierarchical child grids. For additional
     * information check the toolbar topic.
     */
    @Input()
    public get grid() {
        if (this._grid) {
            return this._grid;
        }
        return this.api.grid;
    }

    public set grid(value: GridType) {
        this._grid = value;
    }

    /** Returns the native DOM element of the toolbar component */
    public get nativeElement() {
        return this.element.nativeElement;
    }

    /**
     * @hidden
     * @internal
     */
    @ContentChild(IgxGridToolbarActionsComponent)
    public hasActions!: IgxGridToolbarActionsComponent;

    /**
     * @hidden
     * @internal
     */
    @HostBinding('class.igx-grid-toolbar')
    public defaultStyle = true;

    /**
     * @hidden
     * @internal
     */
    @HostBinding('attr.role')
    public role = 'presentation';

    protected _grid!: GridType;
    protected sub!: Subscription;
    private readonly _showProgress = signal(false);

    constructor() {
        this.iconService.addSvgIconFromText(pinLeft.name, pinLeft.value, 'imx-icons', true);
        this.iconService.addSvgIconFromText(unpinLeft.name, unpinLeft.value, 'imx-icons', true);
    }

    /** @hidden @internal */
    public ngOnDestroy() {
        this.sub?.unsubscribe();
    }
}
