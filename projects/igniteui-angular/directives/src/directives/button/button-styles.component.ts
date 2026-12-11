import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { BUTTON_CSS } from './button.styles';

/**
 * Carries the styles of the igxButton directive.
 *
 * @hidden @internal
 */
@Component({
    selector: 'igx-button-styles',
    template: '',
    styles: [BUTTON_CSS],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IgxButtonStylesComponent {}
