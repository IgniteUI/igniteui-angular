import { AnimationReferenceMetadata } from '@angular/animations';
import { ComponentRef, Directive, ElementRef, inject, Injector, NgZone } from '@angular/core';
import { CancelableBrowserEventArgs, CancelableEventArgs, cloneValue, IBaseEventArgs } from '../../core/utils';
import { AnimationPlayer } from '../animation/animation';
import type { OverlayEngine } from './anchoring/native-engine';
import { IPositionStrategy } from './position/IPositionStrategy';
import { IScrollStrategy } from './scroll';

/**
 * @hidden @internal
 */
const getIntersectionObserver = () => globalThis.window?.IntersectionObserver;

/* blazorCSSuppress */
/**
 * Mark an element as an igxOverlay outlet container.
 * Directive instance is exported as `overlay-outlet` to be assigned to templates variables:
 * ```html
 * <div igxOverlayOutlet #outlet="overlay-outlet"></div>
 * ```
 */
@Directive({
    exportAs: 'overlay-outlet',
    selector: '[igxOverlayOutlet]',
    standalone: true
})
export class IgxOverlayOutletDirective {
    /* blazorSuppress */
    public element = inject<ElementRef<HTMLElement>>(ElementRef);

    /** @hidden */
    public get nativeElement() {
        return this.element.nativeElement;
    }
}

/* blazorAlternateName: GridHorizontalAlignment */
export enum HorizontalAlignment {
    Left = -1,
    Center = -0.5,
    Right = 0
}

/* blazorAlternateName: GridVerticalAlignment */
export enum VerticalAlignment {
    Top = -1,
    Middle = -0.5,
    Bottom = 0
}

/**
 * Defines the possible values of the overlays' position strategy.
 */
export enum RelativePositionStrategy {
    Connected = 'connected',
    Auto = 'auto',
    Elastic = 'elastic'
}

/**
 * Defines the possible positions for the relative overlay settings presets.
 */
export enum RelativePosition {
    Above = 'above',
    Below = 'below',
    Before = 'before',
    After = 'after',
    Default = 'default'
}

/**
 * Defines the possible positions for the absolute overlay settings presets.
 */
export enum AbsolutePosition {
    Bottom = 'bottom',
    Top = 'top',
    Center = 'center'
}

/**
 * Determines whether to add or set the offset values.
 */
export enum OffsetMode {
    Add,
    Set
}

// TODO: make this interface
export class Point {
    constructor(public x: number, public y: number) { }
}

/** @hidden */
export interface OutOfViewPort {
    /** Out of view port at Top or Left */
    back: number;
    /** Out of view port at Bottom or Right */
    forward: number;
}

export interface PositionSettings {
    /* mustCoerceToInt */
    /** Direction in which the component should show */
    horizontalDirection?: HorizontalAlignment;
    /* mustCoerceToInt */
    /** Direction in which the component should show */
    verticalDirection?: VerticalAlignment;
    /* mustCoerceToInt */
    /** Target's starting point */
    horizontalStartPoint?: HorizontalAlignment;
    /* mustCoerceToInt */
    /** Target's starting point */
    verticalStartPoint?: VerticalAlignment;
    /* blazorSuppress */
    /** Animation applied while overlay opens */
    openAnimation?: AnimationReferenceMetadata;
    /* blazorSuppress */
    /** Animation applied while overlay closes */
    closeAnimation?: AnimationReferenceMetadata;
    /** The size up to which element may shrink when shown in elastic position strategy */
    minSize?: Size;
    /** The offset of the element from the target in pixels */
    offset?: number;
}

export interface OverlaySettings {
    /* blazorCSSuppress */
    /** Attaching target for the component to show */
    target?: Point | HTMLElement;
    /* blazorCSSuppress */
    /** Position strategy to use with these settings */
    positionStrategy?: IPositionStrategy;
    /* blazorCSSuppress */
    /** Scroll strategy to use with these settings */
    scrollStrategy?: IScrollStrategy;
    /** Set if the overlay should be in modal mode */
    modal?: boolean;
    /** Set if the overlay should close on outside click */
    closeOnOutsideClick?: boolean;
    /** Set if the overlay should close when `Esc` key is pressed */
    closeOnEscape?: boolean;
    /* blazorSuppress */
    /**
     * Set the outlet container to attach the overlay to
     *
     * @deprecated in version 21.2.0. Overlays now use the HTML Popover API and no longer move to the document
     * body by default, so using outlet is also no longer needed - just define the overlay in the intended
     * DOM tree position instead.
     */
    outlet?: IgxOverlayOutletDirective | ElementRef;
    /**
     * @hidden @internal
     * Elements to be excluded for closeOnOutsideClick.
     * Clicking on the elements in this collection will not close the overlay when closeOnOutsideClick = true.
     */
    excludeFromOutsideClick?: HTMLElement[];
}

export interface OverlayEventArgs extends IBaseEventArgs {
    /** Id of the overlay generated with `attach()` method */
    id: string;
    /** Available when `Type<T>` is provided to the `attach()` method and allows access to the created Component instance */
    componentRef?: ComponentRef<any>;
    /** Will provide the elementRef of the markup that will be displayed in the overlay */
    elementRef?: ElementRef<any>;
    /** Will provide the overlay settings which will be used when the component is attached */
    settings?: OverlaySettings;
    /** Will provide the original keyboard event if closed from ESC or click */
    event?: Event;
}

export interface OverlayCancelableEventArgs extends OverlayEventArgs, CancelableEventArgs {
}

export interface OverlayClosingEventArgs extends OverlayEventArgs, CancelableBrowserEventArgs {
}

export interface OverlayAnimationEventArgs extends IBaseEventArgs {
    /** Id of the overlay generated with `attach()` method */
    id: string;
    /** Animation player that will play the animation */
    animationPlayer: AnimationPlayer;
    /** Type of animation to be played. It should be either 'open' or 'close' */
    animationType: 'open' | 'close';
}

export interface Size {
    /** Gets or sets the horizontal component of Size */
    width: number;

    /** Gets or sets the vertical component of Size */
    height: number;
}

/** @hidden */
export interface OverlayInfo {
    id?: string;
    visible?: boolean;
    detached?: boolean;
    elementRef?: ElementRef;
    componentRef?: ComponentRef<any>;
    settings?: OverlaySettings;
    initialSize?: Size;
    hook?: HTMLElement;
    openAnimationPlayer?: AnimationPlayer;
    // calling animation.destroy in detach fires animation.done. This should not happen
    // this is why we should trace if animation ever started
    openAnimationDetaching?: boolean;
    closeAnimationPlayer?: AnimationPlayer;
    // calling animation.destroy in detach fires animation.done. This should not happen
    // this is why we should trace if animation ever started
    closeAnimationDetaching?: boolean;
    ngZone: NgZone;
    transformX?: number;
    transformY?: number;
    event?: Event;
    wrapperElement?: HTMLElement;
    modalClassesFrame?: number;
    size?: string;
    /** Engine chosen by the last show(). Undefined before the first show(). */
    engine?: OverlayEngine;
    /** Generated anchor name, created on the first native show() and kept until detach(). */
    anchorName?: string;
    /** The element that currently carries `anchorName` (target or container div). */
    anchorElement?: HTMLElement;
    /** The container div created for ContainerPositionStrategy, if any. */
    containerElement?: HTMLElement;
    /**
     * Axes on which the browser flipped a native Auto overlay, measured on show and on hide. The animations
     * are the strategy's current ones, reversed on these axes. `undefined` means "use the strategy settings".
     */
    flippedAxes?: { horizontal: boolean; vertical: boolean };
    /** Animations the current players were built from. */
    builtOpenAnimation?: AnimationReferenceMetadata | null;
    builtCloseAnimation?: AnimationReferenceMetadata | null;
}

/** @hidden */
export interface ConnectedFit {
    contentElementRect?: Partial<DOMRect>;
    targetRect?: Partial<DOMRect>;
    viewPortRect?: Partial<DOMRect>;
    fitHorizontal?: OutOfViewPort;
    fitVertical?: OutOfViewPort;
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
    horizontalOffset?: number;
    verticalOffset?: number;
}

export interface OverlayCreateSettings extends OverlaySettings {
    /**
     * An `Injector` instance to add in the created component ref's injectors tree.
     */
    injector?: Injector
}

/** @hidden @internal */
export class Util {
    /**
     * Calculates the rectangle of target for provided overlay settings. Defaults to 0,0,0,0,0,0 rectangle
     * if no target is provided
     *
     * @param settings Overlay settings for which to calculate target rectangle
     */
    public static getTargetRect(target?: Point | HTMLElement): Partial<DOMRect> {
        let targetRect: Partial<DOMRect> = {
            bottom: 0,
            height: 0,
            left: 0,
            right: 0,
            top: 0,
            width: 0
        };
        if (target instanceof HTMLElement) {
            targetRect = (target as HTMLElement).getBoundingClientRect();
        } else if (target instanceof Point) {
            const targetPoint = target as Point;
            targetRect = {
                bottom: targetPoint.y,
                height: 0,
                left: targetPoint.x,
                right: targetPoint.x,
                top: targetPoint.y,
                width: 0
            };
        }
        return targetRect;
    }

    public static getViewportRect(document: Document): Partial<DOMRect> {
        const width = document.documentElement.clientWidth;
        const height = document.documentElement.clientHeight;
        const scrollPosition = Util.getViewportScrollPosition(document);

        return {
            top: scrollPosition.y,
            left: scrollPosition.x,
            right: scrollPosition.x + width,
            bottom: scrollPosition.y + height,
            width,
            height,
        };
    }

    public static getViewportScrollPosition(document: Document): Point {
        const documentElement = document.documentElement;
        const documentRect = documentElement.getBoundingClientRect();

        const horizontalScrollPosition =
            -documentRect.left || document.body.scrollLeft || window.scrollX || documentElement.scrollLeft || 0;
        const verticalScrollPosition = -documentRect.top || document.body.scrollTop || window.scrollY || documentElement.scrollTop || 0;

        return new Point(horizontalScrollPosition, verticalScrollPosition);
    }

    public static cloneInstance(object: any) {
        const clonedObj = Object.assign(Object.create(Object.getPrototypeOf(object)), object);
        clonedObj.settings = cloneValue(clonedObj.settings);
        return clonedObj;
    }

    /**
     * Gets horizontal offset by position settings `offset`.
     */
    public static getHorizontalOffset(settings: PositionSettings): number {
        if (settings.offset == null) {
            return 0;
        }

        if (
            settings.horizontalDirection === HorizontalAlignment.Left &&
            settings.horizontalStartPoint === HorizontalAlignment.Left
        ) {
            return -settings.offset;
        } else if (
            settings.horizontalDirection === HorizontalAlignment.Right &&
            settings.horizontalStartPoint === HorizontalAlignment.Right
        ) {
            return settings.offset;
        }

        return 0;
    }

    /**
     * Gets vertical offset by position settings `offset`.
     */
    public static getVerticalOffset(settings: PositionSettings): number {
        if (settings.offset == null) {
            return 0;
        }

        if (
            settings.verticalDirection === VerticalAlignment.Top &&
            settings.verticalStartPoint === VerticalAlignment.Top
        ) {
            return -settings.offset;
        } else if (
            settings.verticalDirection === VerticalAlignment.Bottom &&
            settings.verticalStartPoint === VerticalAlignment.Bottom
        ) {
            return settings.offset;
        }

        return 0;
    }
    /**
     * Sets up IntersectionObserver for a target element and provides position update callbacks
     * @param element The element to observe
     * @param doc The document context
     * @param onPositionUpdate Callback function to reposition the overlay
     */
    public static setupIntersectionObserver(
        element: HTMLElement | null,
        doc: Document | null,
        onPositionUpdate: () => void
    ): IntersectionObserver | null {
        const intersectionObserver = getIntersectionObserver();
        if (!intersectionObserver) {
            return null;
        }
        if (!element || !doc) {
            return null;
        }
        const rect = element.getBoundingClientRect();
        const viewPortRect = Util.getViewportRect(doc);
        const rootMargin = {
            top: -Math.abs(rect.top),
            right: -Math.abs(viewPortRect.width! - rect.right),
            bottom: -Math.abs(viewPortRect.height! - rect.bottom),
            left: -Math.abs(rect.left),
        };
        const options = {
            rootMargin: `${rootMargin.top}px ${rootMargin.right}px ${rootMargin.bottom}px ${rootMargin.left}px`,
            threshold: Array.from({ length: 1001 }, (_, i) => i / 1000), // Thresholds from 0 to 1 with step of 0.001
            root: doc
        };
        const io = new intersectionObserver((_e) => {
            onPositionUpdate();
        }, options);
        io.observe(element);
        return io;
    }
}
