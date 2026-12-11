import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { TEXT_HIGHLIGHT_CSS } from './text-highlight.styles';

/**
 * Carries the styles of the igxTextHighlight directive.
 *
 * @hidden @internal
 */
@Component({
    selector: 'igx-text-highlight-styles',
    template: '',
    styles: [TEXT_HIGHLIGHT_CSS],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class IgxTextHighlightStylesComponent {}
