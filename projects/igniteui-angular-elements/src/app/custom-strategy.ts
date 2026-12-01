import { ComponentRef, createComponent, DestroyRef, EventEmitter, Injector, QueryList, Type, ViewContainerRef, reflectComponentType, ɵNotificationSource as NotificationSource, } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgElement, NgElementStrategyEvent } from '@angular/elements';
import { fromEvent, Observable } from 'rxjs';
import { map, takeUntil } from 'rxjs/operators';
import { ComponentConfig, ContentQueryMeta } from './component-config';

import { ComponentNgElementStrategy, ComponentNgElementStrategyFactory, extractProjectableNodes } from './ng-element-strategy';
import { TemplateWrapperComponent } from './wrapper/wrapper.component';

export const ComponentRefKey = Symbol('ComponentRef');
const SCHEDULE_DELAY = 10;

/** @hidden @internal */
export abstract class IgcNgElement extends NgElement {
    public override readonly ngElementStrategy!: IgxCustomNgElementStrategy;
}

/**
 * Custom Ignite UI for Angular Elements strategy
 */
class IgxCustomNgElementStrategy extends ComponentNgElementStrategy {

    // public override componentRef: ComponentRef<any>|null = null;

    protected element!: IgcNgElement;
    /** The parent _component_'s element (a.k.a the semantic parent, rather than the DOM one after projection) */
    protected parentElement?: WeakRef<IgcNgElement>;
    /** Native Angular parent (if any) the Element is created under, usually as template of dynamic component (e.g. HGrid row island paginator) */
    protected angularParent!: ComponentRef<any>;
    /** Cached child instances per query prop. Used for dynamic components's child templates that normally persist in Angular runtime */
    protected cachedChildComponents: Map<string, ComponentRef<any>[]> = new Map();
    private setComponentRef!: (value: ComponentRef<any>) => void;
    /** The maximum depth at which event arguments are processed and angular components wrapped with Proxies, that handle template set */
    private maxEventProxyDepth = 3;
    /**
     * Additional property values set before content queries resolve, which may depend on
     * content children (e.g. column group `selected`). Retried once content queries resolve.
     */
    private pendingContentValues = new Map<string, any>();
    /** Component values per input right after they were last set through the element */
    private appliedInputValues = new Map<string, any>();
    /** Whether the initial content queries of the component have resolved */
    private queriesResolved = false;
    /** Whether the initial content queries of the component and of all its query children have resolved */
    private contentResolved = false;
    /** Child elements connected under this component that haven't scheduled their content query updates yet */
    private initializingChildren = new Set<IgxCustomNgElementStrategy>();

    /**
     * Resolvable component reference.
     * The parent instance can/will still be creating when children connect
     * or will move them around in the DOM and still trigger connect out-of-order.
     * This can be awaited by the children so they can resolve their parent ref
     * after they've been moved and the parent is done initializing.
     */
    public [ComponentRefKey] = new Promise<ComponentRef<any>>((resolve, _) => this.setComponentRef = resolve);

    private _templateWrapperRef!: ComponentRef<TemplateWrapperComponent>;
    protected get templateWrapper(): TemplateWrapperComponent {
        if (!this._templateWrapperRef) {
            const componentRef = (this as any).componentRef as ComponentRef<any>;
            const viewRef = componentRef.injector.get(ViewContainerRef);
            this._templateWrapperRef = viewRef.createComponent(TemplateWrapperComponent);
        }
        return this._templateWrapperRef.instance;
    }

    private _configSelectors!: string;
    public get configSelectors(): string {
        if (!this._configSelectors) {
            this._configSelectors = this.config.map(x => x.selector).join(',');
        }
        return this._configSelectors;
    }

    constructor(
        private _component: Type<any>,
        private _injector: Injector,
        private _inputMap: Map<string, string>,
        private config: ComponentConfig[],
    ) {
        super(_component, _injector, _inputMap);
    }

    /**
     * @hidden @internal
     * Expose a mechanism to manually schedule change detection for the component.
     */
    public notifyChanges() {
        (this as any).cdScheduler.notify(NotificationSource.CustomElement);
    }

    protected override async initializeComponent(element: HTMLElement) {
        if (!element.isConnected) {
            // D.P. 2022-09-20 do not initialize on connectedCallback that is not actually connected
            // connectedCallback may be called once your element is no longer connected
            // https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_custom_elements#using_the_lifecycle_callbacks
            return;
        }
        this.element = element as IgcNgElement;
        this.queriesResolved = false;
        this.contentResolved = false;
        this.pendingContentValues.clear();
        this.appliedInputValues.clear();

        // set componentRef to non-null to prevent DOM moves from re-initializing
        // TODO: Fail handling or cancellation needed?
        (this as any).componentRef = {};
        const ngContentSelectors = [...reflectComponentType(this._component)!.ngContentSelectors];
        const contentChildrenTags = Array.from(element.children)
            .filter(x => ngContentSelectors.some(sel => x.matches(sel)))
            .map(x => x.tagName.toLocaleLowerCase());

        // const toBeOrphanedChildren = Array.from(element.children).filter(x => !ngContentSelectors.some(sel => x.matches(sel)));
        // for (const iterator of toBeOrphanedChildren) {
        //     // TODO: special registration OR config for custom
        // }
        let parentInjector!: Injector;
        let parentAnchor!: ViewContainerRef;
        let parentStrategy: IgxCustomNgElementStrategy | undefined;
        const parents: WeakRef<IgcNgElement>[] = [];
        const componentConfig = this.config?.find(x => x.component === this._component);

        const configParents = componentConfig?.parents
            .map(parentType => this.config.find(x => x.component === parentType))
            .filter(x => x!.selector);

        if (configParents?.length) {
            let node = element as IgcNgElement;
            while (node?.parentElement) {
                node = node.parentElement.closest<IgcNgElement>(configParents.flatMap(x => [
                    x!.selector,
                    reflectComponentType(x!.component)!.selector
                ]).join(','))!;
                if (node) {
                    parents.push(new WeakRef(node));
                }
            }
            // select closest of all possible config parents
            const parent = parents[0]?.deref();

            // Collected parents may include direct Angular HGrids, so only wait for configured parent elements:
            const configParent = configParents.find(x => x!.selector === parent?.tagName.toLocaleLowerCase());
            if (configParent && !customElements.get(configParent.selector)) {
                await customElements.whenDefined(configParent.selector);
            }

            // ngElementStrategy getter is protected and also has initialization logic, though that should be safe at this point
            if (parent?.ngElementStrategy) {
                // register synchronously, so the parent doesn't resolve its content before this child is in its queries
                parentStrategy = parent.ngElementStrategy;
                parentStrategy.addInitializingChild(this);
                this.angularParent = parent.ngElementStrategy.angularParent;
                this.parentElement = new WeakRef(parent);
                const parentComponentRef = await parent?.ngElementStrategy[ComponentRefKey];
                parentInjector = parentComponentRef?.injector;
                // Use anchor to attach to the parent's view tree instead of a standalone root.
                parentAnchor = parentInjector.get(ViewContainerRef);
            } else if ((parent as any)?.__componentRef) {
                this.angularParent = (parent as any).__componentRef;
                parentInjector = this.angularParent.injector;
            }
        }

        // need to be able to reset the injector (as protected) to the parent's to call super normally
        (this as any).injector = parentInjector || this._injector;
        // super.initializeComponent(element);

        /**
         * Modified copy of super.initializeComponent:
         */
        const childInjector = Injector.create({ providers: [], parent: (this as any).injector });
        const projectableNodes = extractProjectableNodes(
            element,
            ngContentSelectors,
        );
        (this as any).componentRef = createComponent(this._component, {
            environmentInjector: (this as any).injector,
            elementInjector: childInjector,
            hostElement: element,
            projectableNodes,
        });
        this.setComponentRef((this as any).componentRef);

        //we need a name ref on the WC element to be copied down for the purposes of blazor.
        //alternatively we need to be able to hop back out to the WC element on demand.
        if (element) {
            if ((this as any).componentRef.instance) {
                (this as any).componentRef.instance.___wcElement = element;
            }
        }

        this.initializeInputs();
        this.initializeOutputs((this as any).componentRef);

        // TODO(D.P.): Temporary maintain pre-check for ngAfterViewInit handling on _init flag w/ ngDoCheck interaction of row island
        (this as any).componentRef.changeDetectorRef.detectChanges();

        // check if there are any content children associated with a content query collection.
        // if no, then just emit the event, otherwise we wait for the collection to be updated in updateQuery.
        const contentChildrenTypes = this.config.filter(x => contentChildrenTags.indexOf(x.selector) !== -1).map(x => x.provideAs ?? x.component);
        const contentQueryChildrenCollection = componentConfig!.contentQueries.filter(x => contentChildrenTypes.includes(x.childType));
        if (contentQueryChildrenCollection.length === 0) {
            // no content children, emit event immediately, since there's nothing to be attached.
            this.queriesResolved = true;
            this.resolveContent();
            (this as any).componentRef?.instance?.childrenResolved?.emit();
        }

        if (parentAnchor && parentInjector) {
            // attempt to attach the newly created ViewRef to the parents's instead of the App global
            // const parentViewRef = parentInjector.get<ViewContainerRef>(ViewContainerRef);
            // preserve original position in DOM (in case of projection, e.g. grid pager):
            const domParent = element.parentElement;
            // `insert` moves all root nodes & some components have more than one,
            // so a potential `nextSibling` is always the one after the _last_ root node.
            const nextSibling = (this as any).componentRef.hostView.rootNodes.at(-1).nextSibling;
            parentAnchor.insert((this as any).componentRef.hostView);
            // only the view hierarchy is wanted here, so undo the DOM move `insert` does
            // and restore original DOM position
            domParent!.insertBefore(element, nextSibling);
            (this as any).componentRef.hostView.detectChanges();
        } else if (!parentAnchor) {
            (this as any).appRef.attachView((this as any).componentRef.hostView);
            (this as any).componentRef.hostView.detectChanges();
        }
        /**
        * End modified copy of super.initializeComponent
        */

        // componentRef should also likely be protected:
        const componentRef = (this as any).componentRef as ComponentRef<any>;

        const parentQueries = this.getParentContentQueries(componentConfig!, parents as any, configParents as any);

        for (const { parent, query } of parentQueries) {
            if (query.isQueryList) {
                parent.ngElementStrategy.scheduleQueryUpdate(query.property);
                if (this.angularParent) {
                    // Cache the component in the parent (currently only paginator for HGrid),
                    // so it is kept in the query even when detached from DOM
                    this.addToParentCache(parent, query.property);
                }
            } else {
                const parentRef = await parent.ngElementStrategy[ComponentRefKey];
                parentRef.instance[query.property] = componentRef.instance;
                parentRef.changeDetectorRef.detectChanges();
            }
        }
        parentStrategy?.removeInitializingChild(this);

        if (['igc-grid', 'igc-tree-grid', 'igc-hierarchical-grid'].includes(element.tagName.toLocaleLowerCase())) {
            this.patchGridPopups();
        }

        // instead of duplicating super.disconnect() w/ the scheduled destroy:
        componentRef.onDestroy(() => {
            if (this._templateWrapperRef) {
                this._templateWrapperRef.destroy();
                this._templateWrapperRef = null!;
            }

            // also schedule query updates on all parents:
            this.getParentContentQueries(componentConfig!, parents as any, configParents as any)
                .filter(x => x.parent?.isConnected && x.query.isQueryList)
                .forEach(({ parent, query }) => {
                    parent.ngElementStrategy.scheduleQueryUpdate(query.property);
                    if (this.angularParent) {
                        this.removeFromParentCache(parent, query.property);
                    }
                });
        });
    }

    public override setInputValue(property: string, value: any): void {
        if ((this as any).componentRef === null ||
            !(this as any).componentRef.instance) {
            (this as any).initialInputValues.set(property, value);
            return;
        }
        // a newer value always takes precedence over one pending content resolution
        this.pendingContentValues.delete(property);
        const componentRef = (this as any).componentRef as ComponentRef<any>;
        const componentConfig = this.config?.find(x => x.component === this._component);

        // writable additional properties may have derived getters (e.g. column group `selected`),
        // so a matching value doesn't mean the setter has nothing to update:
        if (this._inputMap.has(property) && value === componentRef.instance[property]) {
            return;
        }
        if (componentRef && componentConfig?.templateProps?.includes(property)) {
            // const oldValue = this.getInputValue(property);
            if (this.templateWrapper.templateFunctions.includes(value)) return;
            const oldRef = componentRef.instance[property];
            const oldValue = oldRef && this.templateWrapper.getTemplateFunction(oldRef);
            if (oldValue === value) {
                return;
            }
            value = this.templateWrapper.addTemplate(value);
            // TODO: discard oldValue

            // check template for any angular-element components
            this.templateWrapper.templateRendered.pipe(takeUntilDestroyed(componentRef.injector.get(DestroyRef))).subscribe((element) => {
                element.querySelectorAll<IgcNgElement>(this.configSelectors)?.forEach((c) => {
                    // tie to angularParent lifecycle for cached scenarios like detailTemplate:
                    c.ngElementStrategy.angularParent = componentRef;
                });
            });
        }
        if (componentRef && componentConfig?.boolProps?.includes(property)) {
            // bool coerce:
            value = value != null && `${value}` !== 'false';
        }
        if (componentRef && componentConfig?.numericProps?.includes(property)) {
            // number coerce:
            if (!isNaN(Number(value) - parseFloat(value))) {
                value = Number(value);
            }
            // TODO: reject value if not? Or fallback value?
        }

        // TODO(D.P.): Check API use and expose needed props to avoid unwrap OR handle component ref props w/ config
        if (componentConfig!.selector === 'igc-pivot-data-selector' && property === 'grid' && value) {
            value = value.ngElementStrategy?.componentRef?.instance || value;
        }
        if (!this._inputMap.has(property)) {
            // writable additional properties aren't inputs and can't be set through `setInput`
            componentRef.instance[property] = value;
            if (!this.contentResolved) {
                // may depend on content children (or their descendants) that aren't resolved yet.
                // A matching getter can't confirm the value reached all of them, so retry once they are:
                this.pendingContentValues.set(property, value);
            }
            componentRef.changeDetectorRef.markForCheck();
            this.notifyChanges();
            return;
        }
        if (this.appliedInputValues.has(property) && !this.isSameInputValue(componentRef.instance[property], this.appliedInputValues.get(property))) {
            // the component changed the value itself (e.g. paging through the UI), so the last value
            // `setInput` remembers is stale and would make it skip the same value set again
            ((componentRef as any).previousInputValues as Map<string, any> | null)?.delete(this._inputMap.get(property)!);
        }
        super.setInputValue(property, value);
        // snapshot arrays, as the component may change its own array in place (e.g. `clearSort`)
        const appliedValue = componentRef.instance[property];
        this.appliedInputValues.set(property, Array.isArray(appliedValue) ? [...appliedValue] : appliedValue);
    }

    /**
     * Compares with `Object.is`, as `ComponentRef.setInput` does.
     * Arrays with the same items also match, as some getters (e.g. `selectedRows`) build a new array on each read
     */
    private isSameInputValue(current: any, applied: any): boolean {
        if (Array.isArray(current) && Array.isArray(applied)) {
            return current.length === applied.length && current.every((item, index) => Object.is(item, applied[index]));
        }
        return Object.is(current, applied);
    }

    /**
     * Set any stored initial values on the component, applying Angular inputs first.
     * Writable additional properties (e.g. column `selected`) may depend on inputs (e.g. `field`),
     * so they are replayed after them regardless of the order they were set before connect.
     */
    protected override initializeInputs(): void {
        const initialInputValues = (this as any).initialInputValues as Map<string, any>;
        const entries = Array.from(initialInputValues);
        initialInputValues.clear();

        for (const [property, value] of entries.filter(([prop]) => this._inputMap.has(prop))) {
            this.setInputValue(property, value);
        }
        for (const [property, value] of entries.filter(([prop]) => !this._inputMap.has(prop))) {
            this.setInputValue(property, value);
        }
    }

    /**
     * Mark content as resolved once the component's own queries and those of all its query children have resolved,
     * retry pending values that depend on them and notify the parent, which may be waiting on this component.
     */
    private resolveContent(): void {
        if (this.contentResolved || !this.queriesResolved || this.schedule.size || this.initializingChildren.size || this.hasUnresolvedQueryChildren()) {
            return;
        }
        this.contentResolved = true;
        this.applyPendingContentValues();
        this.parentElement?.deref()?.ngElementStrategy?.resolveContent();
    }

    /**
     * Track a newly connected child until it schedules its content query updates.
     * Content of this component and its ancestors is no longer resolved until then.
     */
    private addInitializingChild(child: IgxCustomNgElementStrategy): void {
        this.initializingChildren.add(child);
        let strategy: IgxCustomNgElementStrategy | undefined = this;
        while (strategy) {
            strategy.contentResolved = false;
            strategy = strategy.parentElement?.deref()?.ngElementStrategy;
        }
    }

    /** Stop tracking a child that has scheduled its content query updates and retry resolving content */
    private removeInitializingChild(child: IgxCustomNgElementStrategy): void {
        this.initializingChildren.delete(child);
        this.resolveContent();
    }

    /** Whether any of the component's content query children (e.g. a nested column group) haven't resolved their own content yet */
    private hasUnresolvedQueryChildren(): boolean {
        const componentConfig = this.config?.find(x => x.component === this._component);
        return !!componentConfig?.contentQueries.some(query =>
            this.runQueryInDOM(this.element, query).some(child => child.ngElementStrategy?.contentResolved === false)
        );
    }

    /** Retry pending additional property values once content queries have resolved */
    private applyPendingContentValues(): void {
        if (!this.pendingContentValues.size || !(this as any).componentRef?.instance) {
            return;
        }
        const entries = Array.from(this.pendingContentValues);
        this.pendingContentValues.clear();
        for (const [property, value] of entries) {
            this.setInputValue(property, value);
        }
    }

    public override getInputValue(property: string): any {
        let returnValue = super.getInputValue(property);

        const componentConfig = this.config?.find(x => x.component === this._component);
        const componentRef = (this as any).componentRef as ComponentRef<any>;
        if (componentRef && componentConfig?.templateProps?.includes(property)) {
            returnValue = this.templateWrapper.getTemplateFunction(returnValue) || returnValue;
        }

        return returnValue;
    }

    //#region schedule query update
    private schedule = new Map<string, () => void>();

    /**
     * Schedule an update for a content query for the component
     * @param queryName The name of the query property to update
     */
    public scheduleQueryUpdate(queryName: string) {
        if (this.schedule.has(queryName)) {
            this.schedule.get(queryName)!();
        }

        const id = setTimeout(() => this.updateQuery(queryName), SCHEDULE_DELAY);
        this.schedule.set(queryName, () => clearTimeout(id));
    }

    private updateQuery(queryName: string) {
        this.schedule.delete(queryName);
        const componentRef = (this as any).componentRef as ComponentRef<any>;
        if (componentRef) {
            const componentConfig = this.config?.find(x => x.component === this._component);
            const query = componentConfig!.contentQueries.find(x => x.property === queryName);
            const children = this.runQueryInDOM(this.element, query!);
            let childRefs = [];
            for (const child of children) {
                // D.P. Use sync componentRef to avoid having this being stuck waiting while another update is queued
                // While for initialized comps resolved promises will almost certainly yield within the same cycle https://stackoverflow.com/a/64371201 (tested)
                // On the off chance one of many component is stuck initializing(async) and the update runs, don't want it to be stuck waiting for that too
                // Also the newly initialized comp will schedule an update again anyway
                // const childRef = await child.ngElementStrategy[ComponentRefKey];
                const childRef = (child.ngElementStrategy as any).componentRef as ComponentRef<any>;
                if (childRef?.instance) {
                    childRefs.push(childRef.instance);
                }
            }
            if (query!.descendants && this.cachedChildComponents.has(queryName)) {
                childRefs = [...this.cachedChildComponents.get(queryName)!, ...childRefs];
            }
            const list = (this as any).componentRef.instance[query!.property] as QueryList<any>;
            list.reset(childRefs);
            list.notifyOnChanges();
        }
        if (this.schedule.size === 0) {
            // children are attached and collections are updated, retry values that depend on them and emit event.
            this.queriesResolved = true;
            this.resolveContent();
            (this as any).componentRef?.instance?.childrenResolved?.emit();
        }
    }

    private runQueryInDOM(element: HTMLElement, query: ContentQueryMeta): IgcNgElement[] {
        const childConfigs = this.config.filter(x => x.component === query.childType || query.childType === x.provideAs);
        const childSelector = childConfigs
            .map(x => x.selector)
            .filter(x => x)
            .join(',');

        let children = Array.from(element.querySelectorAll<IgcNgElement>(childSelector));

        if (children.length && !query.descendants) {
            // combined parent selectors tad assuming, but for now it just covers column+group in single query so might be fine
            const parents = new Set(childConfigs.map(x => x.parents).flat());
            const parentSelectors = this.config.filter(x => parents.has(x.component)).map(x => x.selector).filter(x => x).join(',');

            children = children.filter(x => x.parentElement!.closest(parentSelectors) === element);
        }
        return children;
    }

    private addToParentCache(parentElement: IgcNgElement, queryName: string) {
        const cachedComponents = parentElement.ngElementStrategy.cachedChildComponents.get(queryName) || [];
        cachedComponents.push((this as any).componentRef.instance);
        parentElement.ngElementStrategy.cachedChildComponents.set(queryName, cachedComponents);
    }

    private removeFromParentCache(parentElement: IgcNgElement, queryName: string) {
        let cachedComponents = parentElement.ngElementStrategy.cachedChildComponents.get(queryName) || [];
        cachedComponents = cachedComponents.filter(x => x !== (this as any).componentRef.instance);
        parentElement.ngElementStrategy.cachedChildComponents.set(queryName, cachedComponents);
    }

    /** Get all matching content questions from all parents */
    private getParentContentQueries(componentConfig: ComponentConfig, parents: WeakRef<IgcNgElement>[], configParents: ComponentConfig[]): { parent: IgcNgElement, query: ContentQueryMeta }[] {
        const queries: { parent: IgcNgElement, query: ContentQueryMeta }[] = [];

        for (let i = 0; i < parents.length; i++) {
            const parent = parents[i]?.deref();

            // find the respective config entry
            const parentConfig = configParents.find(x => x.selector === parent?.tagName.toLocaleLowerCase());
            if (!parentConfig) {
                continue;
            }

            const componentType = this._component;
            // TODO - look into more cases where query expects a certain base class but gets a subclass.
            // Related to https://github.com/IgniteUI/igniteui-angular/pull/12134#discussion_r983147259
            const contentQueries = parentConfig.contentQueries.filter(x => x.childType === componentType || x.childType === componentConfig.provideAs);

            for (const query of contentQueries) {
                if (i > 0 && !query.descendants) {
                    continue;
                }
                queries.push({ parent: parent!, query });
            }
        }

        return queries;
    }
    //#endregion schedule query update


    //#region Grid popups hide on scroll
    /**
     * Close popup igc- components in the Grid on scroll, replicating what the grids do with `hideOverlays`
     * TODO: Integrate in components directly (Elements extended components/mixin)
     * TODO: Optimization opportunity to only hook the event listeners when a related template is passed/active
     */
    private patchGridPopups() {
        const toggles = new Set<HTMLElement & { hide(): void /* IgcToggleComponent */ }>();
        const componentRef = (this as any).componentRef as ComponentRef<any>;

        const scrollSub = fromEvent(this.element, 'gridScroll').pipe(takeUntil(componentRef.instance.destroy$));
        scrollSub.subscribe(() => {
            // this.element.querySelectorAll<IgcComboComponent<any>>('igc-combo,igc-select').forEach(c => c.hide());
            // this.element.dispatchEvent(new CustomEvent('scroll', { bubbles: false }));
            if (toggles.size) {
                toggles.forEach(t => {
                    if (t.isConnected) {
                        t.hide();
                    }
                });
                toggles.clear();
            }
        });

        fromEvent<CustomEvent>(this.element, 'igcOpened').pipe(takeUntil(componentRef.instance.destroy$)).subscribe(e => {
            if (!Object.keys(e.detail).length) {
                // toggle directive-based components emit void details
                // TODO: need better flag
                toggles.add(e.target as any);
            }
        });
    }
    //#endregion

    public override disconnect(): void {
        if (this.angularParent) {
            this.angularParent.onDestroy(() => super.disconnect());
        } else {
            super.disconnect();
        }
    }

    //#region Handle event args that return reference to components, since they return angular ref and not custom elements.
    /** Sets up listeners for the component's outputs so that the events stream emits the events. */
    protected override initializeOutputs(componentRef: ComponentRef<any>): void {
        const eventEmitters: Observable<NgElementStrategyEvent>[] = reflectComponentType(this._component)!.outputs.map(
            ({ propName, templateName }) => {
                const emitter: EventEmitter<any> = componentRef.instance[propName];
                return emitter.pipe(map((value: any) => ({ name: templateName, value: this.patchOutputComponents(propName, value) })));
            },
        );

        (this as any).eventEmitters.next(eventEmitters);
    }

    protected patchOutputComponents(eventName: string, eventArgs: any) {
        // Single out only column events for now. If more events pop up will require a config generation.
        if (eventName !== "columnInit" && eventName !== "columnsAutogenerated") {
            return eventArgs;
        }
        return this.createProxyForComponentValue(eventArgs, 1).value;
    }

    /**
     * Nested search of event args that contain angular components and replace them with proxies.
     * If event args are array of angular component instances should return array of proxies of each of those instances.
     * If event args are object that has a single property being angular component should return same object except the angular component being a proxy of itself.
     */
    protected createProxyForComponentValue(value: any, depth: number): { value: any, hasProxies: boolean } {
        if (depth > this.maxEventProxyDepth) {
            return { value, hasProxies: false };
        }

        let hasProxies = false;
        // TO DO!: Not very reliable as it is a very internal API and could be subject to change. If something comes up, should be changed.
        if (value?.__ngContext__) {
            const componentConfig = this.config.find((info: ComponentConfig) => value.constructor === info.component);
            if (componentConfig?.templateProps) {
                return { value: this.createElementsComponentProxy(value, componentConfig), hasProxies: true };
            }
        } else if (Array.isArray(value)) {
            if (!value[0]) {
                return { value, hasProxies: false };
            } else {
                // For array limit their parsing to first level and check if first item has created proxy inside.
                const firstItem = this.createProxyForComponentValue(value[0], this.maxEventProxyDepth);
                if (firstItem.hasProxies) {
                    const mappedArray = value.slice(1, value.length).map(item => this.createProxyForComponentValue(item, depth + 1).value);
                    mappedArray.unshift(firstItem.value);
                    return { value: mappedArray, hasProxies: true };
                }
            }
        } else if (typeof value === "object" && Object.entries(value).length && !(value instanceof Event)) {
            for (const [key, item] of Object.entries(value)) {
                if (!item) {
                    value[key] = item;
                } else {
                    const parsedItem = this.createProxyForComponentValue(item, depth + 1);
                    value[key] = parsedItem.value;
                    hasProxies = parsedItem.hasProxies || hasProxies;
                }
            }
        }

        return { value, hasProxies };
    }

    /** Create proxy for a component that handles setting template props, making sure it provides correct TemplateRef and not Lit template */
    protected createElementsComponentProxy(component: any, config: ComponentConfig) {
        const parentThis = this;
        return new Proxy(component, {
            set(target: any, prop: string, newValue: any) {
                // For now handle only template props
                if (config.templateProps!.includes(prop)) {
                    const oldRef = target[prop];
                    const oldValue = oldRef && parentThis.templateWrapper.getTemplateFunction(oldRef);
                    if (oldValue === newValue) {
                        newValue = oldRef;
                    } else {
                        newValue = parentThis.templateWrapper.addTemplate(newValue);
                    }
                }
                target[prop] = newValue;

                return true;
            }
        });
    }
    //#endregion
}

/**
 * Custom Ignite UI for Angular Elements strategy factory
 */
export class IgxCustomNgElementStrategyFactory extends ComponentNgElementStrategyFactory {

    /**
     * Create a new custom Ignite UI for Angular Elements strategy factory
     * @param component The component type
     * @param injector The injector for the component
     * @param config Additional component hierarchy configuration
     */
    constructor(component: Type<any>, private config: ComponentConfig[]) {
        super(component);
    }

    public override create(injector: Injector) {
        return new IgxCustomNgElementStrategy(this.component, injector, this.inputMap, this.config);
    }
}
