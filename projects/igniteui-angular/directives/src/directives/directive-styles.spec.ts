import { ChangeDetectionStrategy, Component, TemplateRef, ViewEncapsulation, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { IgxButtonDirective } from './button/button.directive';
import { IgxIconButtonDirective } from './button/icon-button.directive';
import { IgxRippleDirective } from './ripple/ripple.directive';
import { IgxTextHighlightDirective } from './text-highlight/text-highlight.directive';
import { IgxTooltipDirective } from './tooltip/tooltip.directive';
import { IgxLabelDirective } from '../../../input-group/src/input-group/directives-label/label.directive';
import { IgxIconComponent } from '../../../icon/src/icon/icon.component';

const SELECTORS = ['.igx-button--fab', '.igx-icon-button--outlined', '.igx-ripple__inner', '.igx-highlight', '.igx-tooltip', '[igxlabel]'];

const sheetsWith = (sheets: readonly CSSStyleSheet[], selector: string) =>
    sheets.filter(sheet => Array.from(sheet.cssRules).some(rule => rule.cssText.toLowerCase().includes(selector))).length;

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

@Component({
    template: `
        <a href="#" igxButton="contained">Link</a>
        <a href="#" igxIconButton="flat"><igx-icon>home</igx-icon></a>
    `,
    styles: [`a { outline: 2px solid rgb(255, 0, 0); padding: 30px; }`],
    encapsulation: ViewEncapsulation.None,
    imports: [IgxButtonDirective, IgxIconButtonDirective, IgxIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush
})
class LinkButtonsComponent { }

describe('Directive styles', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [NoopAnimationsModule] });
    });

    it('should add the stylesheet of each directive to the document once', () => {
        for (let i = 0; i < 2; i++) {
            const fixture = TestBed.createComponent(DirectivesComponent);
            fixture.detectChanges();
            const view = fixture.componentInstance.directives().createEmbeddedView({});
            view.rootNodes.forEach(node => fixture.nativeElement.appendChild(node));
            view.detectChanges();
            view.destroy();
        }

        for (const selector of SELECTORS) {
            expect(sheetsWith(document.adoptedStyleSheets, selector), selector).toBe(1);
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

    it('should undo the outline and padding an app gives its links', () => {
        const fixture = TestBed.createComponent(LinkButtonsComponent);
        fixture.detectChanges();
        const [button, iconButton] = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLElement[];

        expect(getComputedStyle(button).outlineStyle).toBe('none');
        expect(getComputedStyle(iconButton).paddingInlineStart).toBe('0px');
        expect(getComputedStyle(iconButton).paddingBlockStart).toBe('0px');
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
