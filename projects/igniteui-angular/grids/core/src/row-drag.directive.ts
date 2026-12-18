import { Directive, Input, OnDestroy, TemplateRef, inject } from '@angular/core';
import { fromEvent, Subscription } from 'rxjs';
import { IgxDragDirective } from 'igniteui-angular/directives';
import { IRowDragStartEventArgs, IRowDragEndEventArgs } from './common/events';
import { IgxGridEmptyTemplateContext, IgxGridRowDragGhostContext, RowType } from './common/grid.interface';


const ghostBackgroundClass = 'igx-grid__tr--ghost';
const gridCellClass = 'igx-grid__td';
const rowSelectedClass = 'igx-grid__tr--selected';
const cellSelectedClass = 'igx-grid__td--selected';
const cellActiveClass = 'igx-grid__td--active';

/**
 * @hidden
 */
@Directive({
    selector: '[igxRowDrag]',
    standalone: true
})
export class IgxRowDragDirective extends IgxDragDirective implements OnDestroy {

    @Input('igxRowDrag')
    public override set data(value: any) {
        this._data = value;
    }

    public override get data(): any {
        if (this._dragRecord !== null) {
            // During the row drag the row can show another record, e.g. after sorting, so resolve the dragged one.
            if (this._dragRowIndexChanged) {
                // E.g. a rowDragEnd handler changed the data, and the drop event follows before the deferred check.
                this.findDragRecord();
            }
            return this._data.grid.createRow(this._dragRowIndex, this._dragRecord);
        }
        return this._data.grid.createRow(this._data.index, this._data.data);
    }

    private subscription$!: Subscription;
    private _rowDragStarted = false;
    /** The dragged record, kept from the start of the row drag until it ends. */
    private _dragRecord: any = null;
    private _dragKey: any;
    /** The row index of the dragged record, or -1 when it is not in the grid. */
    private _dragRowIndex = -1;
    /** Whether the grid data changed since the row index of the dragged record was found. */
    private _dragRowIndexChanged = false;
    /** Whether the dragged row is in the pinned area, and not the copy of a pinned row in the unpinned area. */
    private _dragInPinnedArea = false;
    /** Whether the row drag ends when the ghost finishes animating back after the release. */
    private _endOnReturn = false;

    /** @hidden @internal Row dragging handles Escape itself, so it can emit rowDragEnd and reset the grid state. */
    public override cancelOnEscape = false;

    private get row(): RowType {
        return this._data;
    }

    /**
     * @hidden @internal
     * Cancels the row drag when the dragged row is destroyed during it, e.g. when the grid is destroyed, renders fewer rows
     * or row dragging is disabled, so the ghost and the grid row dragging state do not stay behind.
     */
    public override ngOnDestroy() {
        if (this._clicked) {
            // Angular can destroy the row while it checks the views, so cancel once the check completes.
            Promise.resolve().then(() => this.cancelRemovedRowDrag());
        } else if (this.animInProgress && this.ghostElement && !this._endOnReturn) {
            // A cancelled drag animates the ghost back, but the row is gone and the base destroy removes
            // the ghost's transitionend listener, so nothing would remove the ghost.
            this._removeOnDestroy = true;
        }
        this._unsubscribe();
        super.ngOnDestroy();
    }

    public override onPointerDown(event: PointerEvent) {
        event.preventDefault();
        this._rowDragStarted = false;
        this._dragRecord = null;
        this._endOnReturn = false;
        this._removeOnDestroy = false;
        super.onPointerDown(event);
    }

    public override onPointerMove(event: PointerEvent) {
        super.onPointerMove(event);
        if (!this._clicked) {
            // The drag ended or was cancelled, e.g. in a ghostCreate or dragMove handler.
            return;
        }
        if (this._dragStarted && !this._rowDragStarted) {
            this._rowDragStarted = true;
            this._dragRecord = this.row.data;
            this._dragKey = this.row.key;
            this._dragRowIndex = this.row.index;
            this._dragInPinnedArea = !!this.row.pinned && !this.row.disabled;
            const dragRow: RowType = this.data;
            const args: IRowDragStartEventArgs = {
                dragDirective: this,
                dragData: dragRow,
                dragElement: this.row.nativeElement!,
                cancel: false,
                owner: this.row.grid
            };

            this.row.grid.rowDragStart.emit(args);
            if (!this._clicked) {
                // The drag was cancelled in the rowDragStart handler, which already ended the row dragging.
                return;
            }
            if (args.cancel) {
                this._dragRecord = null;
                this.ghostElement.parentNode.removeChild(this.ghostElement);
                this.ghostElement = null;
                this._dragStarted = false;
                this._clicked = false;
                this._pointerDownId = null;
                this._pointerCaptureTarget = null;
                // The pointer release skips the cleanup now, so remove the Escape listener added when the drag started
                // and enable again the transitions of the element, which were disabled when the drag started.
                this.unsubscribeFromEscape();
                this.restoreBaseTransitionDuration();
                return;
            }
            this.row.grid.dragRowID = this.row.key;
            this.row.grid.rowDragging = true;
            this.row.grid.cdr.detectChanges();

            this.subscription$ = fromEvent<KeyboardEvent>(this.row.grid.document.defaultView!, 'keydown').subscribe((ev: KeyboardEvent) => {
                if (ev.key === this.platformUtil.KEYMAP.ESCAPE) {
                    this._lastDropArea = false as any;
                    this.onPointerUp(event);
                }
            });
            // The row view can show another record or be cached instead of destroyed when the data changes,
            // so check the grid data for the dragged record.
            this.subscription$.add(this.row.grid.verticalScrollContainer.dataChanged.subscribe(() => this.onGridDataChanged()));
            // A rowDragStart handler may already have changed the data.
            this.onGridDataChanged();
        }
    }

    public override onPointerUp(event: PointerEvent) {

        if (!this._clicked) {
            return;
        }

        const args: IRowDragEndEventArgs = {
            dragDirective: this,
            dragData: this.data,
            dragElement: this.row.nativeElement!,
            animation: false,
            owner: this.row.grid
        };
        this.zone.run(() => {
            this.row.grid.rowDragEnd.emit(args);
        });

        const dropArea = this._lastDropArea;
        super.onPointerUp(event);
        if (!dropArea && this.ghostElement) {
            this._endOnReturn = true;
            this.ghostElement.addEventListener('transitionend', this.transitionEndEvent, false);
        } else {
            this.endDragging();
        }
    }

    /**
     * @hidden
     * Ends the row dragging without dropping, as releasing outside a drop area does.
     */
    protected override cancelDragInternal(originalEvent: KeyboardEvent | null): boolean {
        const rowDragStarted = this._rowDragStarted;
        const cancelled = super.cancelDragInternal(originalEvent);
        if (cancelled && rowDragStarted) {
            const args: IRowDragEndEventArgs = {
                dragDirective: this,
                dragData: this.data,
                dragElement: this.row.nativeElement!,
                animation: false,
                owner: this.row.grid
            };
            this.zone.run(() => {
                this.row.grid.rowDragEnd.emit(args);
            });
            // The base cancel already removed the ghost, or a dragEnd handler animates it back and its transitionend removes it.
            this.resetRowDragging();
        }
        return cancelled;
    }

    protected override createGhost(pageX: number, pageY: number) {
        this.row.grid.gridAPI.crudService.endEdit(false);
        this.row.grid.cdr.detectChanges();
        this.ghostContext = {
            $implicit: this.row.data,
            data: this.row.data,
            grid: this.row.grid
        };
        super.createGhost(pageX, pageY, this.row.nativeElement);
        if (!this.ghostElement) {
            // The ghost creation or the drag was cancelled.
            return;
        }

        // check if there is an expander icon and create the ghost at the corresponding position
        if (this.isHierarchicalGrid) {
            const row = this.row as any;
            if (row.expander) {
                const expanderWidth = row.expander.nativeElement.getBoundingClientRect().width;
                this._ghostHostX += expanderWidth;
            }
        }

        const ghost = this.ghostElement;

        const gridRect = this.row.grid.nativeElement.getBoundingClientRect();
        const rowRect = this.row.nativeElement!.getBoundingClientRect();
        ghost.style.overflow = 'hidden';
        ghost.style.width = gridRect.width + 'px';
        ghost.style.height = rowRect.height + 'px';

        ghost.classList.add(ghostBackgroundClass);
        ghost.classList.remove(rowSelectedClass);

        const ghostCells = ghost.getElementsByClassName(gridCellClass);
        for (const cell of ghostCells) {
            cell.classList.remove(cellSelectedClass);
            cell.classList.remove(cellActiveClass);
        }
    }

    private _unsubscribe() {
        if (this.subscription$ && !this.subscription$.closed) {
            this.subscription$.unsubscribe();
        }
    }

    /**
     * Updates the row index of the dragged record when the grid data changes, and cancels the row drag
     * when the record is no longer in the grid, e.g. it is removed, filtered out or on another page.
     */
    private onGridDataChanged() {
        if (this._dragRecord === null) {
            return;
        }
        this._dragRowIndexChanged = true;
        if (!this._clicked) {
            return;
        }
        // Emitted while Angular checks the views, before e.g. the pinned records are updated,
        // so check and cancel once the check completes.
        Promise.resolve().then(() => {
            if (!this._clicked || this._dragRecord === null) {
                return;
            }
            // With remote virtualization the grid holds only the loaded chunk, so scrolling replaces the data
            // and a record out of it is not removed.
            if (!this.findDragRecord() && !this.row.grid.verticalScrollContainer.isRemote) {
                this.cancelRemovedRowDrag();
            }
        });
    }

    /**
     * Finds the dragged record in the grid data view and updates the dragged record and its row index.
     *
     * @returns Whether the dragged record is in the grid.
     */
    private findDragRecord(): boolean {
        const grid = this.row.grid;
        const primaryKey = grid.primaryKey;
        const key = this._dragKey;
        // Without a primary key, or without a primary key value, the record is matched by reference.
        const byReference = !primaryKey || key === undefined || key === null;
        this._dragRowIndexChanged = false;
        let index = -1;
        let record: any;
        grid.dataView.some((rec: any, i: number) => {
            const data = this.getRecordData(rec);
            if (!data || (byReference ? data !== this._dragRecord : data[primaryKey] !== key)) {
                return false;
            }
            // A pinned record is also in the unpinned area, so look for the row in the same area as the dragged one.
            const sameArea = grid.isRecordPinnedByViewIndex(i) === this._dragInPinnedArea;
            if (index < 0 || sameArea) {
                index = i;
                record = data;
            }
            return sameArea;
        });
        if (index < 0) {
            this._dragRowIndex = -1;
            return false;
        }
        this._dragRecord = record;
        // With remote virtualization the row index counts the records before the loaded chunk.
        this._dragRowIndex = index + (grid.verticalScrollContainer.isRemote ? grid.virtualizationState.startIndex ?? 0 : 0);
        return true;
    }

    /** Returns the record of a data view entry, which can be a wrapper of the record, or null for a group, summary or detail row. */
    private getRecordData(rec: any): any {
        const grid = this.row.grid;
        if (!rec || grid.isGroupByRecord(rec) || grid.isSummaryRow(rec) || grid.isDetailRecord(rec) || grid.isChildGridRecord?.(rec)) {
            // E.g. a group row keeps the grouped value in its value property, which can match a primary key named value.
            return null;
        }
        let data = rec;
        // Pinned rows in the unpinned area, merged and added rows reference their record.
        if (grid.isGhostRecord(data) || grid.isRecordMerged(data) || (data.addRow && data.recordRef)) {
            data = data.recordRef;
        }
        if (data && grid.isTreeRow?.(data)) {
            data = data.data;
        }
        return data;
    }

    private cancelRemovedRowDrag() {
        if (this._clicked && this._dragRecord !== null) {
            // The data may have changed since the last check, so rowDragEnd resolves the current index.
            this.findDragRecord();
        }
        // When the drag already ended, e.g. a rowDragEnd handler removed the row, the ghost animates back and its transitionend ends the row drag.
        if (this.cancelDragInternal(null) && this.ghostElement) {
            // A dragEnd handler animates the ghost back, but the dragged row is gone.
            this.clearGhost();
        }
    }

    private endDragging() {
        this.onTransitionEnd(null);
        this.resetRowDragging();
    }

    private resetRowDragging() {
        this._dragRecord = null;
        this._dragRowIndex = -1;
        this._dragRowIndexChanged = false;
        this.row.grid.dragRowID = null;
        this.row.grid.rowDragging = false;
        this.row.grid.cdr.detectChanges();
        this._unsubscribe();
    }

    private transitionEndEvent = (event: TransitionEvent) => {
        if (!this.isPositionTransitionEnd(event)) {
            // E.g. a color transition of a chip in a cloned cell, which must not end the return animation early.
            return;
        }
        if (this.ghostElement) {
            this.ghostElement.removeEventListener('transitionend', this.transitionEndEvent, false);
        }
        this._endOnReturn = false;
        this.endDragging();
    };

    private get isHierarchicalGrid() {
        return this.row.grid.type === 'hierarchical';
    }
}

/**
 * @hidden
 */
@Directive({
    selector: '[igxDragIndicatorIcon]',
    standalone: true
})

export class IgxDragIndicatorIconDirective {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    public static ngTemplateContextGuard(_directive: IgxDragIndicatorIconDirective, context: unknown): context is IgxGridEmptyTemplateContext {
        return true;
    }
}

/**
 * @hidden
 */
@Directive({
    selector: '[igxRowDragGhost]',
    standalone: true
})
export class IgxRowDragGhostDirective {
    public templateRef = inject<TemplateRef<IgxGridRowDragGhostContext>>(TemplateRef);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    public static ngTemplateContextGuard(_directive: IgxRowDragGhostDirective, context: unknown): context is IgxGridRowDragGhostContext {
        return true;
    }
}


