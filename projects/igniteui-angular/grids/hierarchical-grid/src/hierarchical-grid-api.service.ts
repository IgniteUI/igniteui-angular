import { IgxRowIslandComponent } from './row-island.component';
import { Subject } from 'rxjs';
import { Injectable } from '@angular/core';
import { GridBaseAPIService, GridType } from 'igniteui-angular/grids/core';
import { IPathSegment } from 'igniteui-angular/core';

@Injectable()
export class IgxHierarchicalGridAPIService extends GridBaseAPIService<GridType> {
    protected childRowIslands: Map<string, IgxRowIslandComponent> = new Map<string, IgxRowIslandComponent>();
    protected childGrids: Map<string, Map<any, GridType>> =
        new Map<string, Map<any, GridType>>();

    public registerChildRowIsland(rowIsland: IgxRowIslandComponent) {
        this.childRowIslands.set(rowIsland.key, rowIsland);
        this.destroyMap.set(rowIsland.key, new Subject<boolean>());
    }

    public unsetChildRowIsland(rowIsland: IgxRowIslandComponent) {
        this.childGrids.delete(rowIsland.key);
        this.childRowIslands.delete(rowIsland.key);
        this.destroyMap.delete(rowIsland.key);
    }

    public getChildRowIsland(key: string) {
        return this.childRowIslands.get(key);
    }

    public getChildGrid(path: Array<IPathSegment>): GridType | undefined {
        const currPath = path;
        let grid;
        const pathElem = currPath.shift();
        const childrenForLayout = this.childGrids.get(pathElem!.rowIslandKey);
        if (childrenForLayout) {
            const childGrid = childrenForLayout.get(pathElem!.rowKey);
            if (currPath.length === 0) {
                grid = childGrid;
            } else {
                grid = childGrid!.gridAPI.getChildGrid!(currPath);
            }
        }
        return grid;
    }

    public getChildGrids(inDepth?: boolean) {
        let allChildren: GridType [] = [];
        this.childGrids.forEach((layoutMap) => {
            layoutMap.forEach((grid) => {
                allChildren.push(grid);
                if (inDepth) {
                    const children = grid.gridAPI.getChildGrids!(inDepth);
                    allChildren = allChildren.concat(children);
                }
            });
        });

        return allChildren;
    }

    public getParentRowId(childGrid: GridType) {
        let rowID;
        this.childGrids.forEach((layoutMap) => {
            layoutMap.forEach((grid, key) => {
                if (grid === childGrid) {
                    rowID = key;
                    return;
                }
            });
        });
        return rowID;
    }

    public registerChildGrid(parentRowID: any, rowIslandKey: string, grid: GridType) {
        let childrenForLayout = this.childGrids.get(rowIslandKey);
        if (!childrenForLayout) {
            this.childGrids.set(rowIslandKey, new Map<any, GridType>());
            childrenForLayout = this.childGrids.get(rowIslandKey);
        }
        childrenForLayout!.set(parentRowID, grid);
    }

    /**
     * Removes a child grid from the registry, for example when the record it belongs to left the data.
     * The entry is removed only while it holds this child grid.
     *
     * @hidden @internal
     * @param parentRowID The ID of the row the child grid belongs to.
     * @param rowIslandKey The key of the row island the child grid belongs to.
     * @param grid The child grid to remove.
     * @example
     * ```typescript
     * parentGrid.gridAPI.unsetChildGrid(parentRowID, rowIsland.key, childGrid);
     * ```
     */
    public unsetChildGrid(parentRowID: any, rowIslandKey: string, grid: GridType) {
        const childrenForLayout = this.childGrids.get(rowIslandKey);
        if (childrenForLayout?.get(parentRowID) === grid) {
            childrenForLayout.delete(parentRowID);
        }
    }

    public getChildGridsForRowIsland(rowIslandKey: string): GridType[] {
        const childrenForLayout = this.childGrids.get(rowIslandKey);
        const children: GridType[] = [];
        if (childrenForLayout) {
            childrenForLayout.forEach((child) => {
                children.push(child);
            });
        }
        return children;
    }

    public getChildGridByID(rowIslandKey: string, rowID: any) {
        const childrenForLayout = this.childGrids.get(rowIslandKey);
        return childrenForLayout!.get(rowID);
    }

    public override get_row_expansion_state(record: any): boolean {
        let inState;
        if (record.childGridsData !== undefined) {
            const ri = record.key;
            const states = this.grid.expansionStates;
            const expanded = states.get(ri);
            if (expanded !== undefined) {
                return expanded;
            } else {
                return this.grid.getDefaultExpandState(record);
            }
        } else {
            inState = !!super.get_row_expansion_state(record);
        }
        return inState && this.grid.childLayoutList?.length !== 0;
    }

    public override allow_expansion_state_change(rowID: any, expanded: boolean): boolean {
        const rec = this.get_rec_by_id(rowID);
        const grid = (this.grid as any);
        if (grid.hasChildrenKey && !rec[grid.hasChildrenKey]) {
            return false;
        }
        return !!rec && this.grid.expansionStates.get(rowID) !== expanded;
    }

    public override get_rec_by_id(rowID: any): any {
        const data = this.get_all_data(false);
        const index = this.get_row_index_in_data(rowID, data);
        return data[index];
    }
}
