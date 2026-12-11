import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { IgxButtonDirective, type IgxButtonType } from './button.directive';

import { IgxRippleDirective } from '../ripple/ripple.directive';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { describe, it, expect, beforeEach, vi } from 'vitest';

const hasStyle = (selector: string) =>
    document.adoptedStyleSheets.some(sheet => Array.from(sheet.cssRules).some(rule => rule.cssText.includes(selector)));

describe('IgxButton', () => {

    const CSS_CLASSES = {
        flat: 'igx-button--flat',
        contained: 'igx-button--contained',
        outlined: 'igx-button--outlined',
        fab: 'igx-button--fab',
        disabled: 'igx-button--disabled',
        ready: 'igx-button--ready',
        focused: 'igx-button--focused'
    } as const;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                InitButtonComponent,
                ButtonWithAttribsComponent,
                ButtonWithRoleComponent,
                ButtonWithFocusVisibleComponent
            ]
        }).compileComponents();
    });

    describe('Initialization', () => {
        let fixture: ComponentFixture<InitButtonComponent>;
        let buttonDirective: IgxButtonDirective;
        let buttonElement: HTMLElement;


        beforeEach(() => {
            fixture = TestBed.createComponent(InitButtonComponent);
            vi.spyOn(fixture.componentInstance.button().buttonSelected, 'emit');
            fixture.detectChanges();

            buttonDirective = fixture.componentInstance.button();
            buttonElement = fixture.debugElement.query(By.css('span')).nativeElement as HTMLElement;
        });

        it('should initialize the button', () => {
            const icon = fixture.debugElement.query(By.css('i')).nativeElement as HTMLElement;

            expect(hasClass(buttonElement, CSS_CLASSES.flat)).toBe(true);
            expect(hasClass(icon, 'material-icons')).toBe(true);
        });


        it('should set the correct CSS classes on the element using the "type" input', () => {
            fixture.detectChanges(); // applies the post-render `--ready` class
            expect(buttonElement.classList).lengthOf(3);
            expect(hasClass(buttonElement, CSS_CLASSES.flat)).toBe(true);

            for (const type of ['contained', 'outlined', 'fab', 'flat'] as const) {
                fixture.componentRef.setInput('type', type);
                fixture.detectChanges();

                expect(buttonElement.classList).lengthOf(3);
                expect(hasClass(buttonElement, CSS_CLASSES[type])).toBe(true);
            }
        });

        it('should emit the buttonSelected event only on user interaction, not on initialization', () => {
            expect(buttonDirective.buttonSelected.emit).not.toHaveBeenCalled();

            for (const times of [1, 2]) {
                buttonElement.click();
                fixture.detectChanges();
                expect(buttonDirective.buttonSelected.emit).toHaveBeenCalledTimes(times);
            }
        });
    });

    describe('Button with properties', () => {
        let fixture: ComponentFixture<ButtonWithAttribsComponent>;
        let buttonElement: HTMLElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(ButtonWithAttribsComponent);
            fixture.detectChanges();

            buttonElement = fixture.debugElement.query(By.css('span')).nativeElement as HTMLElement;
        });

        it('should initialize the button with the correct CSS classes based on the "type" and "disabled" properties', () => {
            expect(hasClass(buttonElement, CSS_CLASSES.contained)).toBe(true);
            expect(hasClass(buttonElement, CSS_CLASSES.disabled)).toBe(true);

            fixture.componentRef.setInput('disabled', false);
            fixture.detectChanges();

            expect(hasClass(buttonElement, CSS_CLASSES.disabled)).toBe(false);
        });
    });

    describe('focusVisible', () => {
        let fixture: ComponentFixture<ButtonWithFocusVisibleComponent>;
        let buttonElement: HTMLElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(ButtonWithFocusVisibleComponent);
            fixture.detectChanges();
            buttonElement = fixture.debugElement.query(By.css('button')).nativeElement as HTMLElement;
        });

        it('should show the focused state while focusVisible is set', () => {
            expect(hasClass(buttonElement, CSS_CLASSES.focused)).toBe(false);

            fixture.componentRef.setInput('focusVisible', true);
            fixture.detectChanges();
            expect(fixture.componentInstance.button().focusVisible).toBe(true);
            expect(hasClass(buttonElement, CSS_CLASSES.focused)).toBe(true);

            fixture.componentRef.setInput('focusVisible', false);
            fixture.detectChanges();
            expect(hasClass(buttonElement, CSS_CLASSES.focused)).toBe(false);
        });

        it('should keep the focused state of its own keyboard focus while focusVisible is not set', () => {
            buttonElement.focus();
            buttonElement.dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab', bubbles: true }));
            fixture.detectChanges();
            expect(fixture.componentInstance.button().focusVisible).toBe(false);
            expect(hasClass(buttonElement, CSS_CLASSES.focused)).toBe(true);

            buttonElement.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
            fixture.detectChanges();
            expect(hasClass(buttonElement, CSS_CLASSES.focused)).toBe(false);
        });

        it('should keep the focused state on pointerdown while focusVisible is set', () => {
            fixture.componentRef.setInput('focusVisible', true);
            fixture.detectChanges();

            buttonElement.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
            fixture.detectChanges();
            expect(hasClass(buttonElement, CSS_CLASSES.focused)).toBe(true);
        });
    });

    it('Should enable transitions only after the first render', () => {
        const fixture = TestBed.createComponent(InitButtonComponent);

        // First pass renders the resting styles without transitions.
        fixture.detectChanges();
        const classList = fixture.componentInstance.button().nativeElement.classList;
        expect(classList).not.toContain(CSS_CLASSES.ready);

        // The post-render hook flips the signal; the next pass applies the class.
        fixture.detectChanges();
        expect(classList).toContain(CSS_CLASSES.ready);
    });

    it('Should keep its styles in the document after the last button is destroyed', () => {
        const fixture = TestBed.createComponent(InitButtonComponent);
        fixture.detectChanges();
        fixture.destroy();

        expect(hasStyle('.igx-button--fab')).toBe(true);
    });

    it('Should let the template override the role attribute', () => {
        const fixture = TestBed.createComponent(ButtonWithRoleComponent);
        fixture.detectChanges();

        const button = fixture.debugElement.query(By.css('span')).nativeElement as HTMLElement;
        expect(button.getAttribute('role')).toBe('menuitem');
    });

    describe('aria-label', () => {
        it('should keep a static aria-label', () => {
            const fixture = TestBed.createComponent(ButtonWithAriaLabelComponent);
            fixture.detectChanges();
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('span').getAttribute('aria-label')).toBe('Save');
        });

        it('should keep a bound aria-label', () => {
            const fixture = TestBed.createComponent(ButtonWithBoundAriaLabelComponent);
            fixture.detectChanges();
            const button = fixture.nativeElement.querySelector('span') as HTMLElement;

            expect(button.getAttribute('aria-label')).toBe('Save');

            fixture.componentRef.setInput('ariaLabel', 'Close');
            fixture.detectChanges();

            expect(button.getAttribute('aria-label')).toBe('Close');
        });

        it('should not add an aria-label when neither aria-label nor igxLabel is set', () => {
            const fixture = TestBed.createComponent(ButtonWithAttribsComponent);
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('span').hasAttribute('aria-label')).toBe(false);
        });

        it('should set aria-label from igxLabel', () => {
            const fixture = TestBed.createComponent(ButtonWithIgxLabelComponent);
            fixture.detectChanges();
            const button = fixture.nativeElement.querySelector('span') as HTMLElement;

            expect(button.getAttribute('aria-label')).toBe('Close');

            fixture.componentRef.setInput('label', 'Dismiss');
            fixture.detectChanges();

            expect(button.getAttribute('aria-label')).toBe('Dismiss');
        });

        it('should remove the aria-label it set when igxLabel is cleared', () => {
            const fixture = TestBed.createComponent(ButtonWithIgxLabelComponent);
            fixture.detectChanges();
            const button = fixture.nativeElement.querySelector('span') as HTMLElement;

            fixture.componentRef.setInput('label', null);
            fixture.detectChanges();

            expect(button.hasAttribute('aria-label')).toBe(false);
        });

        it('should replace a static aria-label while igxLabel is set', () => {
            const fixture = TestBed.createComponent(ButtonWithAriaLabelAndIgxLabelComponent);
            fixture.detectChanges();

            expect(fixture.nativeElement.querySelector('span').getAttribute('aria-label')).toBe('Close');
        });

        it('should keep an aria-label that changed after igxLabel set it', () => {
            const fixture = TestBed.createComponent(ButtonWithBoundAriaLabelAndIgxLabelComponent);
            fixture.detectChanges();
            const button = fixture.nativeElement.querySelector('span') as HTMLElement;

            fixture.componentRef.setInput('ariaLabel', 'Dismiss');
            fixture.detectChanges();
            fixture.componentRef.setInput('label', null);
            fixture.detectChanges();

            expect(button.getAttribute('aria-label')).toBe('Dismiss');
        });

        it('should remove a server-rendered aria-label when igxLabel is cleared', () => {
            // After hydration the element already has the aria-label igxLabel wrote on the server.
            const fixture = TestBed.createComponent(ServerRenderedIgxLabelComponent);
            fixture.detectChanges();
            const button = fixture.nativeElement.querySelector('span') as HTMLElement;

            fixture.componentRef.setInput('label', null);
            fixture.detectChanges();

            expect(button.hasAttribute('aria-label')).toBe(false);
        });
    });
});

@Component({
    template: `
        <span [igxButton]="type()" igxRipple="white">
            <i class="material-icons">add</i>
        </span>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxButtonDirective, IgxRippleDirective]
})
class InitButtonComponent {
    public button = viewChild.required(IgxButtonDirective);
    public type = input<IgxButtonType>('flat');
}

@Component({
    template: `<span igxButton="contained" [disabled]="disabled()">Test</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxButtonDirective]
})
class ButtonWithAttribsComponent {
    public disabled = input(true);
}

function hasClass(element: HTMLElement, className: string): boolean {
    return element.classList.contains(className);
}

@Component({
    template: `<span igxButton role="menuitem">Test</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxButtonDirective]
})
class ButtonWithRoleComponent {
}

@Component({
    template: `<button type="button" igxButton="flat" [focusVisible]="focusVisible()">Test</button>`,
    imports: [IgxButtonDirective]
})
class ButtonWithFocusVisibleComponent {
    public button = viewChild.required(IgxButtonDirective);
    public focusVisible = input(false);
}

@Component({
    template: `<span igxButton aria-label="Save">Test</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxButtonDirective]
})
class ButtonWithAriaLabelComponent {
}

@Component({
    template: `<span igxButton [attr.aria-label]="ariaLabel()">Test</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxButtonDirective]
})
class ButtonWithBoundAriaLabelComponent {
    public ariaLabel = input('Save');
}

@Component({
    template: `<span igxButton [igxLabel]="label()">Test</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxButtonDirective]
})
class ButtonWithIgxLabelComponent {
    public label = input<string | null>('Close');
}

@Component({
    template: `<span igxButton aria-label="Save" [igxLabel]="label()">Test</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxButtonDirective]
})
class ButtonWithAriaLabelAndIgxLabelComponent {
    public label = input<string | null>('Close');
}

@Component({
    template: `<span igxButton [attr.aria-label]="ariaLabel()" [igxLabel]="label()">Test</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxButtonDirective]
})
class ButtonWithBoundAriaLabelAndIgxLabelComponent {
    public ariaLabel = input('Save');
    public label = input<string | null>('Close');
}

@Component({
    template: `<span igxButton aria-label="Close" [igxLabel]="label()">Test</span>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxButtonDirective]
})
class ServerRenderedIgxLabelComponent {
    public label = input<string | null>('Close');
}
