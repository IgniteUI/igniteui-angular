import {
    Directive,
    ElementRef,
    HostListener,
    Input,
    NgZone,
    OnInit,
    Renderer2,
    booleanAttribute,
    inject
} from '@angular/core';
import { IgxStylesRegistrar, PlatformUtil } from 'igniteui-angular/core';
import { IgxRippleStylesComponent } from './ripple-styles.component';
import { RIPPLE_CSS } from './ripple.styles';

const STYLES_ID = Symbol('igx-ripple');

@Directive({
    selector: '[igxRipple]',
    standalone: true
})
export class IgxRippleDirective implements OnInit {
    protected elementRef = inject(ElementRef);
    protected renderer = inject(Renderer2);
    private zone = inject(NgZone);
    private _styles = inject(IgxStylesRegistrar);
    private _platform = inject(PlatformUtil);

    /**
     * Sets/gets the ripple target.
     * ```html
     * <div  #rippleContainer class="div-1" igxRipple [igxRippleTarget] = "'.div-1'"></div>
     * ```
     * ```typescript
     * @ViewChild('rippleContainer', {read: IgxRippleDirective})
     * public ripple: IgxRippleDirective;
     * let rippleTarget = this.ripple.rippleTarget;
     * ```
     * Can set the ripple to activate on a child element inside the parent where igxRipple is defined.
     * ```html
     * <div #rippleContainer [igxRippleTarget]="'#child"'>
     *   <button type="button" igxButton id="child">Click</button>
     * </div>
     * ```
     *
     * @memberof IgxRippleDirective
     */
    @Input('igxRippleTarget')
    public rippleTarget = '';
    /**
     * Sets/gets the ripple color.
     * ```html
     * <button type="button" #rippleContainer igxButton [igxRipple]="'red'"></button>
     * ```
     * ```typescript
     * @ViewChild('rippleContainer', {read: IgxRippleDirective})
     * public ripple: IgxRippleDirective;
     * let rippleColor = this.ripple.rippleColor;
     * ```
     *
     * @memberof IgxRippleDirective
     */
    @Input('igxRipple')
    public rippleColor!: string;
    /**
     * Sets/gets the ripple duration(in milliseconds).
     * Default value is `600`.
     * ```html
     * <button type="button" #rippleContainer igxButton igxRipple [igxRippleDuration]="800"></button>
     * ```
     * ```typescript
     * @ViewChild('rippleContainer', {read: IgxRippleDirective})
     * public ripple: IgxRippleDirective;
     * let rippleDuration = this.ripple.rippleDuration;
     * ```
     *
     * @memberof IgxRippleDirective
     */
    @Input('igxRippleDuration')
    public rippleDuration = 600;
    /**
     * Enables/disables the ripple to be centered.
     * ```html
     * <button type="button" #rippleContainer igxButton igxRipple [igxRippleCentered]="true"></button>
     * ```
     *
     * @memberof IgxRippleDirective
     */
    @Input({ alias: 'igxRippleCentered', transform: booleanAttribute })
    public set centered(value: boolean) {
        this._centered = value || this.centered;
    }
    /**
     * Sets/gets whether the ripple is disabled.
     * Default value is `false`.
     * ```html
     * <button type="button" #rippleContainer igxRipple [igxRippleDisabled]="true"></button>
     * ```
     * ```typescript
     * @ViewChild('rippleContainer', {read: IgxRippleDirective})
     * public ripple: IgxRippleDirective;
     * let isRippleDisabled = this.ripple.rippleDisabled;
     * ```
     *
     * @memberof IgxRippleDirective
     */
    @Input({ alias: 'igxRippleDisabled', transform: booleanAttribute })
    public rippleDisabled = false;

    protected get nativeElement(): HTMLElement {
        return this.elementRef.nativeElement;
    }

    private rippleElementClass = 'igx-ripple__inner';
    private rippleHostClass = 'igx-ripple';
    private _centered = false;
    private animationQueue: Animation[] = [];

    constructor() {
        this._styles.retain(IgxRippleStylesComponent);
    }

    /** @hidden */
    public ngOnInit(): void {
        // A shadow root doesn't get the styles of the document.
        if (this._platform.isBrowser && this.nativeElement.getRootNode() instanceof ShadowRoot) {
            this._styles.register(STYLES_ID, RIPPLE_CSS, this.nativeElement);
        }
    }

    /**
     * @hidden
     */
    @HostListener('mousedown', ['$event'])
    public onMouseDown(event: MouseEvent) {
        this.zone.runOutsideAngular(() => this._ripple(event));
    }

    private setStyles(rippleElement: HTMLElement, styleParams: any) {
        this.renderer.addClass(rippleElement, this.rippleElementClass);
        // Set position absolute inline to ensure layout stability even when ripple CSS is excluded
        this.renderer.setStyle(rippleElement, 'position', 'absolute');
        this.renderer.setStyle(rippleElement, 'width', `${styleParams.radius}px`);
        this.renderer.setStyle(rippleElement, 'height', `${styleParams.radius}px`);
        this.renderer.setStyle(rippleElement, 'top', `${styleParams.top}px`);
        this.renderer.setStyle(rippleElement, 'left', `${styleParams.left}px`);
        if (this.rippleColor) {
            this.renderer.setStyle(rippleElement, 'background', this.rippleColor);
        }
    }

    private _ripple(event: MouseEvent) {
        if (this.rippleDisabled) {
            return;
        }

        const target = (this.rippleTarget ? this.nativeElement.querySelector(this.rippleTarget) || this.nativeElement : this.nativeElement);

        const rectBounds = target.getBoundingClientRect();
        const radius = Math.max(rectBounds.width, rectBounds.height);
        let left = Math.round(event.clientX - rectBounds.left - radius / 2);
        let top = Math.round(event.clientY - rectBounds.top - radius / 2);

        if (this._centered) {
            left = top = 0;
        }

        const dimensions = {
            radius,
            top,
            left
        };

        const rippleElement = this.renderer.createElement('span');

        this.setStyles(rippleElement, dimensions);
        this.renderer.addClass(target, this.rippleHostClass);
        this.renderer.appendChild(target, rippleElement);

        const animation = rippleElement.animate(
            [
                { opacity: 0.5, transform: 'scale(.3)' },
                { opacity: 0, transform: 'scale(2)' }
            ],
            {
                duration: this.rippleDuration,
                easing: 'ease-out'
            }
        );

        this.animationQueue.push(animation);

        animation.onfinish = () => {
            this.animationQueue.splice(this.animationQueue.indexOf(animation), 1);
            target.removeChild(rippleElement);
            if (this.animationQueue.length < 1) {
                this.renderer.removeClass(target, this.rippleHostClass);
            }
        };
    }
}
