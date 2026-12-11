import { Directive, ElementRef, HostBinding, Input, OnInit, inject } from '@angular/core';
import { IgxStylesRegistrar, PlatformUtil } from 'igniteui-angular/core';
import { IgxLabelStylesComponent } from './label-styles.component';
import { LABEL_CSS } from './label.styles';

const STYLES_ID = Symbol('igx-label');

let NEXT_ID = 0;

@Directive({
    selector: '[igxLabel]',
    standalone: true
})
export class IgxLabelDirective implements OnInit {
    private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _styles = inject(IgxStylesRegistrar);
    private readonly _platform = inject(PlatformUtil);

    @HostBinding('class.igx-input-group__label')
    public defaultClass = true;

    /**
     * @hidden
     */
    @HostBinding('attr.id')
    @Input()
    public id = `igx-label-${NEXT_ID++}`;

    constructor() {
        this._styles.retain(IgxLabelStylesComponent);
    }

    /** @hidden */
    public ngOnInit(): void {
        // A shadow root doesn't get the styles of the document.
        if (this._platform.isBrowser && this._element.nativeElement.getRootNode() instanceof ShadowRoot) {
            this._styles.register(STYLES_ID, LABEL_CSS, this._element.nativeElement);
        }
    }
}
