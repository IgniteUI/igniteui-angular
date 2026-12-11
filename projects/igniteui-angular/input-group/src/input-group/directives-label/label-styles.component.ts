import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { LABEL_CSS } from './label.styles';

/**
 * Carries the styles of the igxLabel directive.
 *
 * @hidden @internal
 */
@Component({
    selector: 'igx-label-styles',
    template: '',
    styles: [LABEL_CSS],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IgxLabelStylesComponent {}
