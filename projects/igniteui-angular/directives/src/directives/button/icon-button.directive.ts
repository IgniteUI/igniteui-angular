import { Directive, Input, OnInit, inject, signal } from '@angular/core';
import { IgxStylesRegistrar } from 'igniteui-angular/core';
import { IgxBaseButtonType, IgxButtonBaseDirective } from './button-base';
import { ICON_BUTTON_CSS } from './icon-button.styles';

const STYLES_ID = Symbol('igx-icon-button');

/**
 * Determines the Icon Button type.
 */
export type IgxIconButtonType = typeof IgxBaseButtonType[keyof typeof IgxBaseButtonType];

/**
 * The icon button provides a way to use an icon as a fully functional button.
 *
 * @example
 * ```html
 * <button type="button" igxIconButton="outlined">
 *      <igx-icon>home</igx-icon>
 * </button>
 * ```
 */
@Directive({
    selector: '[igxIconButton]',
    standalone: true,
    host: {
        'class': 'igx-icon-button',
        '[class.igx-icon-button--flat]': '_type() === "flat"',
        '[class.igx-icon-button--contained]': '_type() === "contained"',
        '[class.igx-icon-button--outlined]': '_type() === "outlined"',
        '[class.igx-icon-button--ready]': '_hasRendered()',
    }
})
export class IgxIconButtonDirective extends IgxButtonBaseDirective implements OnInit {
    protected readonly _type = signal<IgxIconButtonType>(IgxBaseButtonType.Contained);
    private readonly _styles = inject(IgxStylesRegistrar);

    /** @hidden */
    public ngOnInit(): void {
        this._styles.register(STYLES_ID, ICON_BUTTON_CSS, this.nativeElement);
    }

    /**
     * Sets the type of the icon button.
     *
     * @example
     * ```html
     * <button type="button" igxIconButton="flat"></button>
     * ```
     */
    @Input({ alias: 'igxIconButton', transform: (value: IgxIconButtonType | '' | null | undefined) => value || IgxBaseButtonType.Contained })
    public set type(type: IgxIconButtonType) {
        this._type.set(type);
    }
}
