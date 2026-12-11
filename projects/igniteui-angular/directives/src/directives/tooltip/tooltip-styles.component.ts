import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { TOOLTIP_CSS } from './tooltip.styles';

/**
 * Carries the styles of the igxTooltip directive.
 *
 * @hidden @internal
 */
@Component({
    selector: 'igx-tooltip-styles',
    template: '',
    styles: [TOOLTIP_CSS],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IgxTooltipStylesComponent {}
