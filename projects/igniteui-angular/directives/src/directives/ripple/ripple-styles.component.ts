import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RIPPLE_CSS } from './ripple.styles';

/**
 * Carries the styles of the igxRipple directive.
 *
 * @hidden @internal
 */
@Component({
    selector: 'igx-ripple-styles',
    template: '',
    styles: [RIPPLE_CSS],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IgxRippleStylesComponent {}
