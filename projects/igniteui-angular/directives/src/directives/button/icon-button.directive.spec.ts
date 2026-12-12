import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Component, input, viewChild, ChangeDetectionStrategy } from '@angular/core';
import { IgxIconButtonDirective, IgxIconButtonType } from './icon-button.directive';
import { IgxRippleDirective } from '../ripple/ripple.directive';
import { By } from '@angular/platform-browser';
import { IgxIconComponent } from '../../../../icon/src/icon/icon.component';
import { describe, it, expect, beforeEach } from 'vitest';

const hasStyle = (selector: string) =>
    document.adoptedStyleSheets.some(sheet => Array.from(sheet.cssRules).some(rule => rule.cssText.includes(selector)));

describe('IgxIconButton', () => {

    const CSS_CLASSES = {
        flat: 'igx-icon-button--flat',
        contained: 'igx-icon-button--contained',
        outlined: 'igx-icon-button--outlined',
        ready: 'igx-icon-button--ready',
        disabled: 'igx-button--disabled',
        focused: 'igx-button--focused'
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                IconButtonComponent
            ]
        }).compileComponents();
    });

    let fixture: ComponentFixture<IconButtonComponent>;
    let iconButton: IgxIconButtonDirective;
    let element: HTMLElement;

    beforeEach(() => {
        fixture = TestBed.createComponent(IconButtonComponent);
        fixture.detectChanges();

        iconButton = fixture.componentInstance.button();
        element = iconButton.nativeElement;
    });


    it('should properly initialize an icon button', () => {
        expect(element).toBeTruthy();
        expect(fixture.debugElement.query(By.directive(IgxIconComponent))).toBeTruthy();
    });

    it('should properly disabled/enable an icon button', () => {
        expect(hasClass(element, CSS_CLASSES.disabled)).toBe(false);

        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();

        expect(hasClass(element, CSS_CLASSES.disabled)).toBe(true);

        fixture.componentRef.setInput('disabled', false);
        fixture.detectChanges();

        expect(hasClass(element, CSS_CLASSES.disabled)).toBe(false);
    });

    it('should show the focused state while focusVisible is set', () => {
        expect(hasClass(element, CSS_CLASSES.focused)).toBe(false);

        fixture.componentRef.setInput('focusVisible', true);
        fixture.detectChanges();
        expect(hasClass(element, CSS_CLASSES.focused)).toBe(true);

        fixture.componentRef.setInput('focusVisible', false);
        fixture.detectChanges();
        expect(hasClass(element, CSS_CLASSES.focused)).toBe(false);
    });

    it('should properly set the correct CSS class on the element using the type input', () => {
        fixture.detectChanges(); // applies the post-render `--ready` class

        expect(element.classList).lengthOf(3);
        expect(hasClass(element, CSS_CLASSES.contained)).toBe(true);

        for (const type of ['flat', 'outlined', 'contained'] as const) {
            fixture.componentRef.setInput('type', type);
            fixture.detectChanges();

            expect(element.classList).lengthOf(3);
            expect(hasClass(element, CSS_CLASSES[type])).toBe(true);
        }
    });

    it('should keep its styles in the document after the last icon button is destroyed', () => {
        fixture.destroy();

        expect(hasStyle('.igx-icon-button--outlined')).toBe(true);
    });

    it('should enable transitions only after the first render', () => {
        const freshFixture = TestBed.createComponent(IconButtonComponent);
        const classList = (freshFixture.nativeElement as HTMLElement).querySelector('button').classList;

        // First pass renders the resting styles without transitions.
        freshFixture.detectChanges();
        expect(classList).not.toContain(CSS_CLASSES.ready);

        // The post-render hook flips the signal; the next pass applies the class.
        freshFixture.detectChanges();
        expect(classList).toContain(CSS_CLASSES.ready);
    });
});

@Component({
    template: `
        <button [igxIconButton]="type()" [disabled]="disabled()" [focusVisible]="focusVisible()" igxRipple="white">
            <igx-icon>search</igx-icon>
        </button>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxIconButtonDirective, IgxRippleDirective, IgxIconComponent]
})
class IconButtonComponent {
    public button = viewChild.required(IgxIconButtonDirective);
    public type = input<IgxIconButtonType>();
    public disabled = input<boolean>(false);
    public focusVisible = input<boolean>(false);
}

function hasClass(element: HTMLElement, className: string): boolean {
    return element.classList.contains(className);
}
