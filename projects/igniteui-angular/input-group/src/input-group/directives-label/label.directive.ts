import { Directive, ElementRef, HostBinding, Input, OnInit, inject } from '@angular/core';
import { IgxStylesRegistrar } from 'igniteui-angular/core';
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

    @HostBinding('class.igx-input-group__label')
    public defaultClass = true;

    /**
     * @hidden
     */
    @HostBinding('attr.id')
    @Input()
    public id = `igx-label-${NEXT_ID++}`;

    /** @hidden */
    public ngOnInit(): void {
        this._styles.register(STYLES_ID, LABEL_CSS, this._element.nativeElement);
    }
}
