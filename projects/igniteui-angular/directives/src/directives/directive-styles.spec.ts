import { ChangeDetectionStrategy, Component, TemplateRef, Type, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { IgxStylesRegistrar } from 'igniteui-angular/core';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { IgxButtonDirective } from './button/button.directive';
import { IgxButtonStylesComponent } from './button/button-styles.component';
import { IgxIconButtonDirective } from './button/icon-button.directive';
import { IgxIconButtonStylesComponent } from './button/icon-button-styles.component';
import { IgxRippleDirective } from './ripple/ripple.directive';
import { IgxRippleStylesComponent } from './ripple/ripple-styles.component';
import { IgxTextHighlightDirective } from './text-highlight/text-highlight.directive';
import { IgxTextHighlightStylesComponent } from './text-highlight/text-highlight-styles.component';
import { IgxTooltipDirective } from './tooltip/tooltip.directive';
import { IgxTooltipStylesComponent } from './tooltip/tooltip-styles.component';
import { IgxLabelDirective } from '../../../input-group/src/input-group/directives-label/label.directive';
import { IgxIconComponent } from '../../../icon/src/icon/icon.component';
import { IgxLabelStylesComponent } from '../../../input-group/src/input-group/directives-label/label-styles.component';

const CARRIERS: [Type<unknown>, string][] = [
    [IgxButtonStylesComponent, '.igx-button'],
    [IgxIconButtonStylesComponent, '.igx-icon-button'],
    [IgxRippleStylesComponent, '.igx-ripple__inner'],
    [IgxTextHighlightStylesComponent, '.igx-highlight'],
    [IgxTooltipStylesComponent, '.igx-tooltip'],
    [IgxLabelStylesComponent, '[igxLabel]']
];

// Angular replaces the custom property namespace placeholder when it adds the styles.
const inDocument = (css: string) =>
    Array.from(document.head.querySelectorAll('style')).some(style => style.textContent === css.replace(/%NS%/g, ''));

@Component({
    template: `
        <ng-template #directives>
            <button type="button" igxButton="flat">Button</button>
            <button type="button" igxIconButton="flat">i</button>
            <div igxRipple class="igx-ripple">Ripple</div>
            <p igxTextHighlight><span class="igx-highlight" style="--resting-background: rgb(255, 0, 0)">Match</span></p>
            <div igxTooltip>Tooltip</div>
            <label igxLabel>Label</label>
        </ng-template>
    `,
    imports: [IgxButtonDirective, IgxIconButtonDirective, IgxRippleDirective, IgxTextHighlightDirective, IgxTooltipDirective, IgxLabelDirective],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class DirectivesComponent {
    public readonly directives = viewChild.required<TemplateRef<unknown>>('directives');
}

@Component({
    template: `
        <button type="button" igxButton="flat" style="--icon-color: rgb(0, 128, 0)"><igx-icon>home</igx-icon></button>
        <div class="igx-tooltip"><igx-icon>info</igx-icon></div>
    `,
    imports: [IgxButtonDirective, IgxIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class NestedIconsComponent { }

describe('Directive styles', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    });

    it('should add the stylesheet of every style carrier to the document', () => {
        TestBed.inject(IgxStylesRegistrar).retain(...CARRIERS.map(([carrier]) => carrier));

        // Components with the same metadata get the same ID and share one renderer, which adds the styles of only one of them.
        const ids = CARRIERS.map(([carrier]) => (carrier as any).ɵcmp.id);
        expect(new Set(ids).size).toBe(CARRIERS.length);

        for (const [carrier, selector] of CARRIERS) {
            const styles: string[] = (carrier as any).ɵcmp.styles;
            expect(styles.some(style => style.includes(selector)), `${carrier.name} styles`).toBe(true);
            expect(styles.every(style => inDocument(style)), carrier.name).toBe(true);
        }
    });

    // The directives are in a layer before the components, so the styles they give a nested component are in its styles.
    it('should style the icons in the directives', () => {
        const fixture = TestBed.createComponent(NestedIconsComponent);
        fixture.detectChanges();
        const [buttonIcon, tooltipIcon] = Array.from(fixture.nativeElement.querySelectorAll('igx-icon')) as HTMLElement[];

        expect(getComputedStyle(buttonIcon).color).toBe('rgb(0, 128, 0)');
        expect(getComputedStyle(tooltipIcon).getPropertyValue('--component-size').trim()).toBe('1');
    });

    describe('in a shadow root', () => {
        let shadowHost: HTMLElement;
        let root: ShadowRoot;

        beforeEach(() => {
            shadowHost = document.createElement('div');
            document.body.appendChild(shadowHost);
            root = shadowHost.attachShadow({ mode: 'open' });
        });

        afterEach(() => shadowHost.remove());

        // Angular adds the component styles to the shadow root of a ShadowDom component and of a root component.
        // A view that is moved into another shadow root, as a portal does, gets them from the directives.
        it('should apply the structural styles of the directives in a view moved into the shadow root', () => {
            const fixture = TestBed.createComponent(DirectivesComponent);
            fixture.detectChanges();
            const view = fixture.componentInstance.directives().createEmbeddedView({});
            view.rootNodes.forEach(node => root.appendChild(node));
            view.detectChanges();

            const style = (selector: string) => getComputedStyle(root.querySelector(selector)!);

            expect(style('[igxButton]').minWidth).toBe('88px');
            expect(style('[igxIconButton]').cursor).toBe('pointer');
            expect(style('[igxRipple]').overflow).toBe('hidden');
            expect(style('.igx-highlight').backgroundColor).toBe('rgb(255, 0, 0)');
            expect(style('[igxTooltip]').display).toBe('none');
            expect(style('[igxLabel]').position).toBe('relative');

            view.destroy();
        });
    });
});
