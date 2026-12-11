import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { ICON_BUTTON_CSS } from './icon-button.styles';

/**
 * Carries the styles of the igxIconButton directive.
 *
 * @hidden @internal
 */
@Component({
    selector: 'igx-icon-button-styles',
    template: '',
    styles: [ICON_BUTTON_CSS],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IgxIconButtonStylesComponent {}
