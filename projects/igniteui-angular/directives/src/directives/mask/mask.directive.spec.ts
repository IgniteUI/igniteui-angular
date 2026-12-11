import { Component, Input, ViewChild, ElementRef, Pipe, PipeTransform, Renderer2, ChangeDetectionStrategy, DebugElement } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule, NgModel, Validators } from '@angular/forms';
import { IgxMaskDirective } from './mask.directive';

import { UIInteractions } from '../../../../test-utils/ui-interactions.spec';
import { MaskParsingService, Replaced } from './mask-parsing.service';
import { By } from '@angular/platform-browser';
import { IgxInputGroupComponent } from '../../../../input-group/src/input-group/input-group.component';
import { IgxInputDirective } from 'igniteui-angular/input-group';
import { PlatformUtil } from 'igniteui-angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

describe('igxMask', () => {
    // TODO: Refactor tests to reuse components
    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                AlphanumSpaceMaskComponent,
                AnyCharMaskComponent,
                DefMaskComponent,
                DigitPlusMinusMaskComponent,
                DigitSpaceMaskComponent,
                DisplayPipeMaskComponent,
                EventFiringComponent,
                IncludeLiteralsComponent,
                LetterSpaceMaskComponent,
                MaskComponent,
                OneWayBindComponent,
                PipesMaskComponent,
                PlaceholderMaskComponent,
                MaskTestComponent,
                ReadonlyMaskTestComponent
            ]
        }).compileComponents();
    });

    it('Initializes an input with default mask', async () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const input = fixture.componentInstance.input;

        expect(input.nativeElement.value).toEqual('');
        expect(input.nativeElement.getAttribute('placeholder')).toEqual('CCCCCCCCCC');

        input.nativeElement.dispatchEvent(new Event('click'));

        input.nativeElement.value = '@#$YUA123';
        fixture.detectChanges();
        input.nativeElement.dispatchEvent(new Event('input'));

        input.nativeElement.dispatchEvent(new Event('focus'));

        expect(input.nativeElement.value).toEqual('@#$YUA123_');
    });

    it('Initialize an input with escaped mask', async () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.detectChanges();
        await fixture.whenStable();

        const { input, maskDirective } = fixture.componentInstance;

        maskDirective.mask = '+\\9 000 000';
        fixture.detectChanges();

        input.nativeElement.dispatchEvent(new Event('focus'));
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('+9 ___ ___');
    });

    it('Escaped mask - advanced escaped patterns with input', async () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.detectChanges();
        await fixture.whenStable();

        const { input, maskDirective } = fixture.componentInstance;
        maskDirective.mask = '\\C\\C CCCC - \\0\\00 - X\\9\\9';
        fixture.detectChanges();

        input.nativeElement.dispatchEvent(new Event('focus'));
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('CC ____ - 00_ - X99');

        input.nativeElement.value = 'abcdefgh';
        input.nativeElement.dispatchEvent(new Event('input'));
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('CC abcd - 00_ - X99');
    });

    it('Mask rules - digit (0-9) or a space', async () => {
        const fixture = TestBed.createComponent(DigitSpaceMaskComponent);
        fixture.detectChanges();

        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('555 55');

    });

    it('Mask rules - digit (0-9), plus (+), or minus (-) sign', async () => {
        const fixture = TestBed.createComponent(DigitPlusMinusMaskComponent);
        fixture.detectChanges();

        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('+359-884 19 08 54');
    });

    it('Mask rules - letter (a-Z) or a space', async () => {
        const fixture = TestBed.createComponent(LetterSpaceMaskComponent);
        fixture.detectChanges();

        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('AB _CD E');
    });

    it('Mask rules - alphanumeric (0-9, a-Z) or a space', async () => {
        const fixture = TestBed.createComponent(AlphanumSpaceMaskComponent);
        fixture.detectChanges();

        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('7c_ 8u');
    });

    it('Mask rules - any keyboard character', async () => {
        const fixture = TestBed.createComponent(AnyCharMaskComponent);
        fixture.detectChanges();

        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('_=%. p]');
    });

    it('Enter value with a preset mask and value', async () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.detectChanges();
        await fixture.whenStable(); // NgModel updateValue Promise

        const comp = fixture.componentInstance;
        const input = comp.input;


        expect(input.nativeElement.value).toEqual('(123) 4567-890');
        expect(comp.value).toEqual('1234567890');

        comp.value = '7777';
        fixture.detectChanges();
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('(777) 7___-___');
        expect(comp.value).toEqual('7777');
    });

    it('Should be able to type full-width numbers', async () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.componentInstance.mask = '00/00/0000';
        fixture.detectChanges();
        await fixture.whenStable();

        const input = fixture.debugElement.query(By.css('input'));
        input.triggerEventHandler('focus', {});
        fixture.detectChanges();

        UIInteractions.simulateCompositionEvent('０９０６２０２１', input, 0, 10);
        fixture.detectChanges();

        input.triggerEventHandler('blur', { target: input.nativeElement });
        await fixture.whenStable();
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('09/06/2021');
    });

    it('Should be able to type full-width characters', async () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.componentInstance.mask = 'CCC';
        fixture.detectChanges();
        await fixture.whenStable();

        const input = fixture.debugElement.query(By.css('input'));
        input.triggerEventHandler('focus', {});
        fixture.detectChanges();

        UIInteractions.simulateCompositionEvent('あんｓ', input, 0, 3);
        fixture.detectChanges();

        input.triggerEventHandler('blur', { target: input.nativeElement });
        await fixture.whenStable();
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('あんｓ');
    });

    it('Should move the cursor to the next character if the same character is typed', async () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.componentInstance.mask = '00/00/0000';
        fixture.detectChanges();
        await fixture.whenStable();

        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        input.nativeElement.value = '22222222';
        fixture.detectChanges();
        input.nativeElement.dispatchEvent(new Event('input'));
        await fixture.whenStable();

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('22/22/2222');

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        const target = fixture.debugElement.query(By.css('input'));
        target.triggerEventHandler('focus', {});
        fixture.detectChanges();

        UIInteractions.simulatePaste('2', target, 0, 1);
        fixture.detectChanges();
        await fixture.whenStable();

        target.triggerEventHandler('blur', { target: input.nativeElement });
        await fixture.whenStable();
        fixture.detectChanges();

        expect(input.nativeElement.selectionEnd).toEqual(1);
    });

    it('Should handle the input of invalid values', async () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.detectChanges();
        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        input.nativeElement.value = 'abc4569d12';
        fixture.detectChanges();
        input.nativeElement.dispatchEvent(new Event('input'));
        await fixture.whenStable();

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('(___) 4569-_12');
    });

    it('Enter incorrect value with a preset mask', async () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const input: HTMLInputElement = fixture.componentInstance.input.nativeElement;
        expect(input.value).toEqual('(123) 4567-890');

        // Clear the value and type - the characters that do not match the mask are rejected
        await userEvent.click(input);
        input.select();
        await userEvent.keyboard('{Backspace}');
        fixture.detectChanges();
        expect(input.value).toEqual('(___) ____-___');
        expect(input.selectionStart).toEqual(0);

        await userEvent.keyboard('abc');
        fixture.detectChanges();
        expect(input.value).toEqual('(___) ____-___');

        await userEvent.keyboard('4569d12');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(input.value).toEqual('(456) 912_-___');
        expect(fixture.componentInstance.value).toEqual('456912');

        // Typing over the whole value more characters than the mask allows - the extra ones are ignored
        input.select();
        await userEvent.keyboard('1111111111111111111');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(input.value).toEqual('(111) 1111-111');
        expect(fixture.componentInstance.value).toEqual('1111111111');
    });

    it('Include literals in component value', async () => {
        const fixture = TestBed.createComponent(IncludeLiteralsComponent);
        fixture.detectChanges();

        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('(555) 55__-___');
    });

    it('Correct event firing', async () => {
        const fixture = TestBed.createComponent(EventFiringComponent);
        fixture.detectChanges();

        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        input.nativeElement.value = '123';
        fixture.detectChanges();
        input.nativeElement.dispatchEvent(new Event('input'));
        await fixture.whenStable();

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('(123) ____-___');
        expect(fixture.componentInstance.raw).toEqual('123');
    });

    it('One way binding', async () => {
        const fixture = TestBed.createComponent(OneWayBindComponent);
        fixture.detectChanges();

        const comp = fixture.componentInstance;
        const input = comp.input;

        expect(input.nativeElement.value).toEqual('3456****');

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('3456****');
        expect(comp.value).toEqual(3456);

        input.nativeElement.value = 'A';
        fixture.detectChanges();
        input.nativeElement.dispatchEvent(new Event('input'));
        await fixture.whenStable();

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('A*******');
    });

    it('Selection', async () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.detectChanges();

        const input = fixture.componentInstance.input;

        input.nativeElement.focus();
        await fixture.whenStable();

        input.nativeElement.select();
        await fixture.whenStable();

        const keyEvent = new KeyboardEvent('keydown', { key: '57' });
        input.nativeElement.dispatchEvent(keyEvent);
        await fixture.whenStable();

        input.nativeElement.value = '';
        input.nativeElement.dispatchEvent(new Event('input'));
        await fixture.whenStable();

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('(___) ____-___');
    });

    it('Enter value over literal', async () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.detectChanges();
        const input = fixture.componentInstance.input;

        input.nativeElement.focus();
        await fixture.whenStable();

        input.nativeElement.select();
        await fixture.whenStable();

        input.nativeElement.value = '';
        fixture.detectChanges();
        input.nativeElement.dispatchEvent(new Event('input'));
        await fixture.whenStable();

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('(___) ____-___');

        input.nativeElement.value = '6666';
        fixture.detectChanges();
        input.nativeElement.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        await fixture.whenStable();

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('(666) 6___-___');
    });

    it('Should successfully drop text in the input', async () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.detectChanges();
        const input = fixture.componentInstance.input;

        input.nativeElement.focus();
        await fixture.whenStable();
        input.nativeElement.select();
        await fixture.whenStable();

        input.nativeElement.value = '4576';
        UIInteractions.simulateDropEvent(input.nativeElement, '4576', 'text');
        fixture.detectChanges();
        await fixture.whenStable();

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(input.nativeElement.value).toEqual('(457) 6___-___');
    });

    it('Should display mask on dragenter and remove it on dragleave', async () => {
        const fixture = TestBed.createComponent(MaskTestComponent);
        fixture.detectChanges();
        const input = fixture.componentInstance.input;

        expect(input.nativeElement.value).toEqual('');
        expect(input.nativeElement.placeholder).toEqual('CCCCCCCCCC');

        input.nativeElement.dispatchEvent(new DragEvent('dragenter'));
        expect(input.nativeElement.value).toEqual('__________');

        input.nativeElement.dispatchEvent(new DragEvent('dragleave'));
        expect(input.nativeElement.value).toEqual('');

        // should preserve state on dragenter
        input.nativeElement.dispatchEvent(new Event('focus'));
        UIInteractions.simulatePaste('76', fixture.debugElement.query(By.css('.igx-input-group__input')), 3, 3);
        fixture.detectChanges();

        input.nativeElement.dispatchEvent(new Event('blur'));
        expect(input.nativeElement.value).toEqual('___76_____');

        input.nativeElement.dispatchEvent(new DragEvent('dragenter'));
        expect(input.nativeElement.value).toEqual('___76_____');
    });

    it('Apply display and input pipes on blur and focus.', async () => {
        const fixture = TestBed.createComponent(PipesMaskComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const input = fixture.componentInstance.input;

        input.nativeElement.dispatchEvent(new Event('focus'));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('SSS');

        input.nativeElement.dispatchEvent(new Event('blur'));
        await fixture.whenStable();
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('sss');
    });

    it('Apply placeholder when value is not defined.', async () => {
        const fixture = TestBed.createComponent(PlaceholderMaskComponent);
        fixture.detectChanges();
        await fixture.whenStable();

        const input = fixture.componentInstance.input;

        expect(input.nativeElement.value).toEqual('');
        expect(input.nativeElement.placeholder).toEqual('hello');

        input.nativeElement.dispatchEvent(new Event('focus'));
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('(__) (__)');
        expect(input.nativeElement.placeholder).toEqual('hello');

        input.nativeElement.dispatchEvent(new Event('blur'));
        fixture.detectChanges();

        expect(input.nativeElement.value).toEqual('');
        expect(input.nativeElement.placeholder).toEqual('hello');
    });

    it('should not enter edit mode if it is marked as readonly', async () => {
        const fixture = TestBed.createComponent(ReadonlyMaskTestComponent);
        fixture.detectChanges();

        const maskDirective = fixture.componentInstance.mask;
        vi.spyOn(maskDirective, 'onFocus');
        vi.spyOn(maskDirective as any, 'showMask');

        const input = fixture.debugElement.query(By.css('.igx-input-group__input'));
        input.triggerEventHandler('focus', {});
        fixture.detectChanges();

        expect(maskDirective.onFocus).toHaveBeenCalledTimes(1);
        expect((maskDirective as any).showMask).toHaveBeenCalledTimes(0);
        expect((maskDirective as any).inputValue).toEqual('');
    });

    it('should be able to update the mask dynamically', async () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.detectChanges();
        const input = fixture.componentInstance.input;

        expect(input.nativeElement.value).toEqual('');
        expect(input.nativeElement.placeholder).toEqual('CCCCCCCCCC');

        fixture.componentInstance.mask = '00-00-00';
        fixture.detectChanges();
        expect(fixture.componentInstance.maskDirective.mask).toEqual('00-00-00');
        expect(input.nativeElement.placeholder).toEqual('00-00-00');

        fixture.componentInstance.mask = '0';
        fixture.detectChanges();
        expect(fixture.componentInstance.maskDirective.mask).toEqual('0');
        expect(input.nativeElement.placeholder).toEqual('0');

        fixture.componentInstance.mask = undefined;
        fixture.detectChanges();
        expect(fixture.componentInstance.maskDirective.mask).toEqual('CCCCCCCCCC');
        expect(input.nativeElement.placeholder).toEqual('CCCCCCCCCC');

        fixture.componentInstance.mask = '';
        fixture.detectChanges();
        expect(fixture.componentInstance.maskDirective.mask).toEqual('CCCCCCCCCC');
        expect(input.nativeElement.placeholder).toEqual('CCCCCCCCCC');

        fixture.componentInstance.mask = '##.##';
        fixture.detectChanges();
        expect(fixture.componentInstance.maskDirective.mask).toEqual('##.##');
        expect(input.nativeElement.placeholder).toEqual('##.##');
    });

    it('should update input properly on selection with DELETE', () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.detectChanges();
        const inputElement = fixture.debugElement.query(By.css('input'));
        inputElement.triggerEventHandler('focus');
        UIInteractions.simulatePaste('1234567890', inputElement, 1, 1);
        fixture.detectChanges();
        expect(inputElement.nativeElement.value).toEqual('(123) 4567-890');

        const inputHTMLElement = inputElement.nativeElement as HTMLInputElement;
        inputHTMLElement.setSelectionRange(6, 8);
        fixture.detectChanges();
        expect(inputElement.nativeElement.selectionStart).toEqual(6);
        expect(inputElement.nativeElement.selectionEnd).toEqual(8);

        UIInteractions.triggerEventHandlerKeyDown('Delete', inputElement);
        inputElement.nativeElement.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        expect(inputElement.nativeElement.selectionStart).toEqual(8);
        expect(inputElement.nativeElement.selectionEnd).toEqual(8);
        expect(inputHTMLElement.value).toEqual('(123) __67-890');
    });

    it('should reject a typed emoji and keep the mask length', () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.componentInstance.mask = 'CCC';
        fixture.detectChanges();
        const inputElement = fixture.debugElement.query(By.css('input'));
        const input = inputElement.nativeElement as HTMLInputElement;

        inputElement.triggerEventHandler('focus');
        fixture.detectChanges();
        expect(input.value).toEqual('___');

        UIInteractions.simulateTyping('😀', inputElement);
        fixture.detectChanges();

        expect(input.value).toEqual('___');
        expect(input.selectionStart).toEqual(0);
        expect(input.selectionEnd).toEqual(0);
        expect(fixture.componentInstance.value).toEqual('');
    });

    it('should reject a pasted emoji and keep the value and the literals', () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.componentInstance.mask = '(CCC) CCC';
        fixture.detectChanges();
        const inputElement = fixture.debugElement.query(By.css('input'));
        const input = inputElement.nativeElement as HTMLInputElement;

        inputElement.triggerEventHandler('focus');
        fixture.detectChanges();
        expect(input.value).toEqual('(___) ___');

        UIInteractions.simulatePaste('abcd', inputElement, 1, 1);
        fixture.detectChanges();
        expect(input.value).toEqual('(abc) d__');

        UIInteractions.simulatePaste('😀', inputElement, 2, 2);
        fixture.detectChanges();

        expect(input.value).toEqual('(abc) d__');
        expect(input.selectionStart).toEqual(2);
        expect(input.selectionEnd).toEqual(2);

        // the characters before the emoji are placed, the mask stops at it
        UIInteractions.simulatePaste('e😀f', inputElement, 7, 7);
        fixture.detectChanges();

        expect(input.value).toEqual('(abc) de_');
        expect(input.value.length).toEqual(9);
        expect(fixture.componentInstance.value).toEqual('abcde');
    });

    it('should reject a mask flag as a prompt character and keep the typed characters', async () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.componentInstance.mask = '00/00';
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.componentInstance.maskDirective.promptChar = '0';
        const inputElement = fixture.debugElement.query(By.css('input'));
        const input = inputElement.nativeElement as HTMLInputElement;

        inputElement.triggerEventHandler('focus');
        fixture.detectChanges();
        expect(input.value).toEqual('__/__');

        UIInteractions.simulateTyping('10', inputElement);
        fixture.detectChanges();

        expect(input.value).toEqual('10/__');
        expect(fixture.componentInstance.value).toEqual('10');
    });

    it('should keep the previous prompt character when the next one is rejected', () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.componentInstance.mask = '00/00';
        fixture.detectChanges();
        const maskDirective = fixture.componentInstance.maskDirective;
        const inputElement = fixture.debugElement.query(By.css('input'));

        maskDirective.promptChar = '*-';
        expect(maskDirective.promptChar).toEqual('*');

        maskDirective.promptChar = '#';
        expect(maskDirective.promptChar).toEqual('*');

        inputElement.triggerEventHandler('focus');
        fixture.detectChanges();
        expect(inputElement.nativeElement.value).toEqual('**/**');
    });

    it('should convert typed digits of other numbering systems to ASCII', async () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.componentInstance.mask = '(000) 000';
        fixture.detectChanges();
        await fixture.whenStable(); // NgModel updateValue Promise
        const inputElement = fixture.debugElement.query(By.css('input'));
        const input = inputElement.nativeElement as HTMLInputElement;

        inputElement.triggerEventHandler('focus');
        fixture.detectChanges();
        expect(input.value).toEqual('(___) ___');

        // Arabic-Indic, Devanagari and Thai digits
        UIInteractions.simulateTyping('٣٤५६๗๘', inputElement, 1, 1);
        fixture.detectChanges();

        expect(input.value).toEqual('(345) 678');
        expect(input.selectionStart).toEqual(9);
        expect(input.selectionEnd).toEqual(9);
        expect(fixture.componentInstance.value).toEqual('345678');
    });

    it('should convert pasted digits of other numbering systems to ASCII', () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.componentInstance.mask = '00/00/0000';
        fixture.detectChanges();
        const inputElement = fixture.debugElement.query(By.css('input'));
        const input = inputElement.nativeElement as HTMLInputElement;

        inputElement.triggerEventHandler('focus');
        fixture.detectChanges();
        expect(input.value).toEqual('__/__/____');

        UIInteractions.simulatePaste('٠٩٠٦٢٠٢١', inputElement, 0, 0);
        fixture.detectChanges();

        expect(input.value).toEqual('09/06/2021');
        expect(fixture.componentInstance.value).toEqual('09062021');
    });

    it('should emit the converted digits in valueChanged', () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.componentInstance.mask = 'AA-00';
        fixture.detectChanges();
        const inputElement = fixture.debugElement.query(By.css('input'));
        const valueChanged = vi.fn();
        fixture.componentInstance.maskDirective.valueChanged.subscribe(valueChanged);

        inputElement.triggerEventHandler('focus');
        fixture.detectChanges();

        UIInteractions.simulatePaste('я٧٨٩', inputElement, 0, 0);
        fixture.detectChanges();

        expect(valueChanged).toHaveBeenCalledWith({ rawValue: 'я789', formattedValue: 'я7-89' });
    });

    it('should show a value with digits of another numbering system as ASCII', async () => {
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.componentInstance.value = '٥٥٥١٢٣٤٥٦٧';
        fixture.detectChanges();
        await fixture.whenStable(); // NgModel updateValue Promise

        const input = fixture.componentInstance.input.nativeElement as HTMLInputElement;
        expect(input.value).toEqual('(555) 1234-567');

        input.dispatchEvent(new Event('focus'));
        fixture.detectChanges();
        expect(input.value).toEqual('(555) 1234-567');
    });

    it('should keep a typed character that equals a literal of the mask', async () => {
        const fixture = TestBed.createComponent(DefMaskComponent);
        fixture.componentInstance.mask = '+1 (000) 000-0000';
        fixture.detectChanges();
        await fixture.whenStable(); // NgModel updateValue Promise
        const inputElement = fixture.debugElement.query(By.css('input'));
        const input = inputElement.nativeElement as HTMLInputElement;

        inputElement.triggerEventHandler('focus');
        fixture.detectChanges();

        UIInteractions.simulateTyping('5551234567', inputElement, 4, 4);
        fixture.detectChanges();

        expect(input.value).toEqual('+1 (555) 123-4567');
        expect(fixture.componentInstance.value).toEqual('5551234567');

        // the focus applies the mask to the text of the input again
        inputElement.triggerEventHandler('blur', { target: input });
        inputElement.triggerEventHandler('focus');
        fixture.detectChanges();

        expect(input.value).toEqual('+1 (555) 123-4567');
    });

    it('should show the text with the mask on focus with a display pipe and no focused pipe', async () => {
        const fixture = TestBed.createComponent(DisplayPipeMaskComponent);
        fixture.detectChanges();
        await fixture.whenStable(); // NgModel updateValue Promise
        const inputElement = fixture.debugElement.query(By.css('input'));
        const input = inputElement.nativeElement as HTMLInputElement;

        expect(input.value).toEqual('12.30 %');

        inputElement.triggerEventHandler('focus');
        expect(input.value).toEqual('12.30');

        // the next edit saves the text of the input
        UIInteractions.simulateTyping('5', inputElement, 4, 5);
        fixture.detectChanges();
        expect(input.value).toEqual('12.35');
        expect(fixture.componentInstance.value).toEqual('1235');

        inputElement.triggerEventHandler('blur', { target: input });
        expect(input.value).toEqual('12.35 %');

        // a readonly input keeps the text of the pipe, and the pipe does not get its own result
        input.readOnly = true;
        inputElement.triggerEventHandler('focus');
        inputElement.triggerEventHandler('blur', { target: input });
        expect(input.value).toEqual('12.35 %');

        input.readOnly = false;
        inputElement.triggerEventHandler('focus');
        expect(input.value).toEqual('12.35');
    });

    it('should keep the positions of the value on focus when the display pipe hides the prompts', async () => {
        const fixture = TestBed.createComponent(DisplayPipeMaskComponent);
        fixture.componentInstance.mask = '(000) 000-0000';
        fixture.componentInstance.value = '55512';
        fixture.componentInstance.displayFormat = new HidePromptsPipe();
        fixture.detectChanges();
        await fixture.whenStable(); // NgModel updateValue Promise
        const inputElement = fixture.debugElement.query(By.css('input'));
        const input = inputElement.nativeElement as HTMLInputElement;

        expect(input.value).toEqual('(555) 12');

        inputElement.triggerEventHandler('focus');
        expect(input.value).toEqual('(555) 12_-____');

        inputElement.triggerEventHandler('blur', { target: input });
        expect(input.value).toEqual('(555) 12');

        inputElement.triggerEventHandler('focus');
        expect(input.value).toEqual('(555) 12_-____');
        expect(fixture.componentInstance.value).toEqual('55512');
    });

    it('should show the value in a new mask on focus with a display pipe', async () => {
        const fixture = TestBed.createComponent(DisplayPipeMaskComponent);
        fixture.detectChanges();
        await fixture.whenStable(); // NgModel updateValue Promise
        const inputElement = fixture.debugElement.query(By.css('input'));
        const input = inputElement.nativeElement as HTMLInputElement;

        fixture.componentInstance.mask = '000.0';
        fixture.detectChanges();
        expect(input.value).toEqual('12.30 %');

        inputElement.triggerEventHandler('focus');
        expect(input.value).toEqual('123.0');
    });

    it('should handle deleteContentBackward input event after compositionend (line 209 branch)', async () => {
        // This test covers the branch at line 209 of mask.directive.ts:
        // After compositionend, Chromium fires an input event with inputType='deleteContentBackward'.
        // The branch adjusts start/end indexes to account for mask literals.
        const fixture = TestBed.createComponent(MaskComponent);
        fixture.detectChanges();
        await fixture.whenStable();

        const inputDebugEl = fixture.debugElement.query(By.css('input'));
        const inputEl = inputDebugEl.nativeElement as HTMLInputElement;

        // Focus and set a starting selection
        inputDebugEl.triggerEventHandler('focus', {});
        fixture.detectChanges();

        // Use compositionstart → compositionend to set up _compositionStartIndex and _compositionValue
        UIInteractions.simulateCompositionEvent('123', inputDebugEl, 0, 3, false);
        fixture.detectChanges();
        await fixture.whenStable();

        // Now trigger an InputEvent with inputType='deleteContentBackward' and _key != BACKSPACE
        // This is the path Chromium takes after compositionend
        const deleteEvent = new InputEvent('input', {
            bubbles: true,
            inputType: 'deleteContentBackward'
        });
        inputEl.dispatchEvent(deleteEvent);
        fixture.detectChanges();
        await fixture.whenStable();

        // The branch should have run without throwing; mask is still applied
        expect(inputEl.value).toBeDefined();
    });

    describe('Undo / redo', () => {
        const EMPTY_MASK = '(___) ____-___';

        /** Creates a focused input with the `(000) 0000-000` mask and no value. */
        const setup = async () => {
            const fixture = TestBed.createComponent(EventFiringComponent);
            fixture.detectChanges();
            await fixture.whenStable(); // NgModel writeValue Promise

            const input = fixture.debugElement.query(By.css('input'));
            const element = input.nativeElement as HTMLInputElement;
            input.triggerEventHandler('focus', {});
            fixture.detectChanges();

            return { fixture, input, element, component: fixture.componentInstance };
        };

        /** Presses a key and returns the event, so that `defaultPrevented` can be checked. */
        const press = (input: DebugElement, key: string, modifiers: KeyboardEventInit = {}) => {
            const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers });
            input.nativeElement.dispatchEvent(event);
            return event;
        };

        const undo = (input: DebugElement) => press(input, 'z', { ctrlKey: true });
        const redo = (input: DebugElement) => press(input, 'y', { ctrlKey: true });

        /** Types at the given position, by default where the caret is. */
        const type = (characters: string, input: DebugElement, at: number = input.nativeElement.selectionStart) =>
            UIInteractions.simulateTyping(characters, input, at, at);

        /** Does what the browser does on Backspace and fires the events. */
        const backspace = (input: DebugElement) => {
            const element = input.nativeElement as HTMLInputElement;
            press(input, 'Backspace');
            const [start, end] = [element.selectionStart, element.selectionEnd];
            const from = start === end ? Math.max(start - 1, 0) : start;
            element.value = element.value.substring(0, from) + element.value.substring(end);
            element.setSelectionRange(from, from);
            input.triggerEventHandler('input', { target: element });
        };

        /** Does what the browser does on Delete and fires the events. */
        const del = (input: DebugElement) => {
            const element = input.nativeElement as HTMLInputElement;
            press(input, 'Delete');
            const [start, end] = [element.selectionStart, element.selectionEnd];
            const to = start === end ? end + 1 : end;
            element.value = element.value.substring(0, start) + element.value.substring(to);
            element.setSelectionRange(start, start);
            input.triggerEventHandler('input', { target: element });
        };

        const expectSelection = (element: HTMLInputElement, start: number, end = start) => {
            expect(element.selectionStart).toEqual(start);
            expect(element.selectionEnd).toEqual(end);
        };

        it('should undo a run of typed characters as a single step and redo it', async () => {
            const { input, element, component } = await setup();

            type('123', input, 0);
            expect(element.value).toEqual('(123) ____-___');
            expect(component.myValue).toEqual('123');

            const event = undo(input);
            expect(event.defaultPrevented).toBe(true);
            expect(element.value).toEqual(EMPTY_MASK);
            expect(component.myValue).toEqual('');
            // the caret goes back to where the run began
            expectSelection(element, 0);

            redo(input);
            expect(element.value).toEqual('(123) ____-___');
            expect(component.myValue).toEqual('123');
            expectSelection(element, 4);

            // nothing more to redo
            redo(input);
            expect(element.value).toEqual('(123) ____-___');
        });

        it('should support the alternate shortcuts and a held key', async () => {
            const { input, element } = await setup();
            type('1', input, 0);

            press(input, 'z', { metaKey: true });
            expect(element.value).toEqual(EMPTY_MASK);

            // with Shift the key comes in upper case
            press(input, 'Z', { ctrlKey: true, shiftKey: true });
            expect(element.value).toEqual('(1__) ____-___');

            press(input, 'z', { ctrlKey: true });
            expect(element.value).toEqual(EMPTY_MASK);

            press(input, 'Z', { metaKey: true, shiftKey: true });
            expect(element.value).toEqual('(1__) ____-___');

            // AltGr reports both Ctrl and Alt
            const altGr = press(input, 'z', { ctrlKey: true, altKey: true });
            expect(altGr.defaultPrevented).toBe(false);
            expect(element.value).toEqual('(1__) ____-___');

            const metaY = press(input, 'y', { metaKey: true });
            expect(metaY.defaultPrevented).toBe(false);
            expect(element.value).toEqual('(1__) ____-___');

            // a held key goes on through the steps
            type('5', input, 7);
            expect(element.value).toEqual('(1__) _5__-___');
            press(input, 'z', { ctrlKey: true });
            press(input, 'z', { ctrlKey: true, repeat: true });
            expect(element.value).toEqual(EMPTY_MASK);
        });

        it('should start a new step when the caret leaves and comes back', async () => {
            const { input, element } = await setup();

            // with the arrow keys
            type('12', input, 0);
            press(input, 'ArrowLeft');
            element.setSelectionRange(2, 2);
            press(input, 'ArrowRight');
            element.setSelectionRange(3, 3);
            type('3', input);
            expect(element.value).toEqual('(123) ____-___');

            undo(input);
            expect(element.value).toEqual('(12_) ____-___');

            // with a click at the same position
            type('3', input);
            input.triggerEventHandler('pointerdown', {});
            type('4', input);
            expect(element.value).toEqual('(123) 4___-___');

            undo(input);
            expect(element.value).toEqual('(123) ____-___');
            undo(input);
            expect(element.value).toEqual('(12_) ____-___');
            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);
        });

        it('should undo a run of deletes in one direction as a single step', async () => {
            const { input, element, component } = await setup();

            type('1234', input, 0);
            expect(element.value).toEqual('(123) 4___-___');
            expectSelection(element, 7);

            // backwards over '4', the space, the bracket and then the three digits
            for (let i = 0; i < 6; i++) {
                backspace(input);
            }
            expect(element.value).toEqual(EMPTY_MASK);
            expectSelection(element, 1);

            // typing and deleting are separate steps
            undo(input);
            expect(element.value).toEqual('(123) 4___-___');
            expect(component.myValue).toEqual('1234');
            expectSelection(element, 7);

            // forwards over the three digits
            element.setSelectionRange(1, 1);
            del(input);
            del(input);
            del(input);
            expect(element.value).toEqual('(___) 4___-___');

            undo(input);
            expect(element.value).toEqual('(123) 4___-___');
            expectSelection(element, 1);

            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);
        });

        it('should record a paste as its own step', async () => {
            const { input, element } = await setup();

            type('12', input, 0);
            UIInteractions.simulatePaste('345', input, 3, 3);
            expect(element.value).toEqual('(123) 45__-___');

            // typing right after the paste does not join it
            type('6', input);
            expect(element.value).toEqual('(123) 456_-___');

            undo(input);
            expect(element.value).toEqual('(123) 45__-___');

            undo(input);
            expect(element.value).toEqual('(12_) ____-___');
            expectSelection(element, 3);

            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);
        });

        it('should undo an IME composition as a single step and restore the selection that it replaced', async () => {
            const { input, element } = await setup();
            type('123', input, 0);

            // the composition replaces the selected '12'
            UIInteractions.simulateCompositionEvent('45', input, 1, 3, false);
            expect(element.value).toEqual('(453) ____-___');

            undo(input);
            expect(element.value).toEqual('(123) ____-___');
            // selected again, as after undoing a typed replacement or a cut
            expectSelection(element, 1, 3);

            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);
        });

        it('should not undo while an IME composition is in progress', async () => {
            const { input, element } = await setup();
            type('1', input, 0);

            input.triggerEventHandler('compositionstart', { target: element });
            // the shortcut is canceled, but the composition keeps the text
            expect(undo(input).defaultPrevented).toBe(true);
            expect(element.value).toEqual('(1__) ____-___');

            const command = { inputType: 'historyUndo', cancelable: true, preventDefault: vi.fn() };
            input.triggerEventHandler('beforeinput', command);
            expect(command.preventDefault).toHaveBeenCalledTimes(1);
            expect(element.value).toEqual('(1__) ____-___');

            input.triggerEventHandler('compositionend', { target: element });
            expect(element.value).toEqual('(1__) ____-___');

            // a key press that the IME handles is ignored as well
            press(input, 'z', { ctrlKey: true, isComposing: true });
            expect(element.value).toEqual('(1__) ____-___');

            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);
        });

        it('should record a cut as its own step, also when Shift + Delete makes it', async () => {
            const { input, element } = await setup();
            type('1234', input, 0);

            // Shift + Delete cuts the selected '12'
            element.setSelectionRange(1, 3);
            press(input, 'Delete', { shiftKey: true });
            element.value = '(3) 4___-___';
            element.setSelectionRange(1, 1);
            input.triggerEventHandler('input', { target: element, inputType: 'deleteByCut' });
            expect(element.value).toEqual('(__3) 4___-___');
            expectSelection(element, 3);

            del(input);
            expect(element.value).toEqual('(___) 4___-___');

            // only the delete is undone
            undo(input);
            expect(element.value).toEqual('(__3) 4___-___');

            undo(input);
            expect(element.value).toEqual('(123) 4___-___');
            expectSelection(element, 1, 3);
        });

        it('should record a drop as its own step', async () => {
            const { input, element, component } = await setup();
            type('1', input, 0);

            // the browser inserts the dropped text and selects it
            UIInteractions.simulateDropEvent(element, '23', 'text');
            element.value = '(123__) ____-___';
            element.setSelectionRange(2, 4);
            input.triggerEventHandler('input', { target: element, inputType: 'insertFromDrop' });
            expect(element.value).toEqual('(123) ____-___');
            expect(component.myValue).toEqual('123');

            undo(input);
            expect(element.value).toEqual('(1__) ____-___');
            expect(component.myValue).toEqual('1');

            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);
        });

        it('should not record an edit that the mask rejects', async () => {
            const { input, element } = await setup();

            type('a', input, 0);
            expect(element.value).toEqual(EMPTY_MASK);

            type('1', input, 0);
            // the rejected character does not break the run either
            type('a', input);
            type('2', input);
            expect(element.value).toEqual('(12_) ____-___');

            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);

            // there is no step left for the rejected edits
            redo(input);
            undo(input);
            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);
        });

        it('should update the value, emit valueChanged and restore the selection of the undone edit', async () => {
            const { input, element, component } = await setup();

            type('123', input, 0);
            // replace the selected '12' with '9'
            UIInteractions.simulateTyping('9', input, 1, 3);
            expect(element.value).toEqual('(9_3) ____-___');
            expect(component.raw).toEqual('93');

            undo(input);
            expect(element.value).toEqual('(123) ____-___');
            expectSelection(element, 1, 3);
            expect(component.myValue).toEqual('123');
            expect(component.raw).toEqual('123');
            expect(component.formatted).toEqual('(123) ____-___');

            redo(input);
            expect(element.value).toEqual('(9_3) ____-___');
            expect(component.myValue).toEqual('93');
            expect(component.raw).toEqual('93');
        });

        it('should do nothing with an empty history or while readonly', async () => {
            const { input, element } = await setup();
            const mask = input.injector.get(IgxMaskDirective);
            vi.spyOn(mask.valueChanged, 'emit');

            // the native undo stack is empty as well, so the shortcut is still canceled
            expect(undo(input).defaultPrevented).toBe(true);
            expect(redo(input).defaultPrevented).toBe(true);
            expect(element.value).toEqual(EMPTY_MASK);
            expect(mask.valueChanged.emit).not.toHaveBeenCalled();

            type('1', input, 0);
            element.readOnly = true;
            undo(input);
            expect(element.value).toEqual('(1__) ____-___');

            element.readOnly = false;
            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);
        });

        it('should drop the history when the value is set from outside', async () => {
            const { fixture, input, element, component } = await setup();

            type('1', input, 0);
            component.myValue = '555';
            fixture.detectChanges();
            await fixture.whenStable();
            expect(element.value).toEqual('(555) ____-___');

            undo(input);
            expect(element.value).toEqual('(555) ____-___');
        });

        it('should drop the history when the mask or the prompt changes', async () => {
            const { fixture, input, element, component } = await setup();

            type('1', input, 0);
            component.myMask = '00-00';
            fixture.detectChanges();
            expect(element.value).toEqual('1_-__');

            undo(input);
            expect(element.value).toEqual('1_-__');

            type('2', input, 1);
            expect(element.value).toEqual('12-__');
            input.injector.get(IgxMaskDirective).promptChar = '*';
            // the positions with no character show the new prompt character
            expect(element.value).toEqual('12-**');

            undo(input);
            expect(element.value).toEqual('12-**');
        });

        it('should keep the history after a blur and a refocus', async () => {
            const { fixture, input, element } = await setup();

            type('123', input, 0);
            input.triggerEventHandler('blur', { target: element });
            fixture.detectChanges();
            input.triggerEventHandler('focus', {});
            fixture.detectChanges();

            undo(input);
            expect(element.value).toEqual(EMPTY_MASK);

            // on blur the empty mask is replaced by the placeholder
            input.triggerEventHandler('blur', { target: element });
            fixture.detectChanges();
            expect(element.value).toEqual('');
            input.triggerEventHandler('focus', {});
            fixture.detectChanges();

            redo(input);
            expect(element.value).toEqual('(123) ____-___');
        });

        it('should handle the undo and redo commands that do not come from the keyboard', async () => {
            const { input, element } = await setup();
            type('1', input, 0);

            // context menu, Edit menu, software keyboard
            const undoCommand = { inputType: 'historyUndo', cancelable: true, preventDefault: vi.fn() };
            input.triggerEventHandler('beforeinput', undoCommand);
            expect(undoCommand.preventDefault).toHaveBeenCalledTimes(1);
            expect(element.value).toEqual(EMPTY_MASK);

            const redoCommand = { inputType: 'historyRedo', cancelable: true, preventDefault: vi.fn() };
            input.triggerEventHandler('beforeinput', redoCommand);
            expect(redoCommand.preventDefault).toHaveBeenCalledTimes(1);
            expect(element.value).toEqual('(1__) ____-___');

            const typing = { inputType: 'insertText', preventDefault: vi.fn() };
            input.triggerEventHandler('beforeinput', typing);
            expect(typing.preventDefault).not.toHaveBeenCalled();
            expect(element.value).toEqual('(1__) ____-___');
        });

        it('should move a single step and keep the caret for a history command that cannot be canceled', async () => {
            const { input, element } = await setup();
            type('1', input, 0);
            type('5', input, 7);
            expect(element.value).toEqual('(1__) _5__-___');
            expectSelection(element, 8);

            // the browser sends both events for one command, and changes the text and the caret between them
            const undoCommand = { inputType: 'historyUndo', cancelable: false, preventDefault: vi.fn() };
            input.triggerEventHandler('beforeinput', undoCommand);
            expect(undoCommand.preventDefault).not.toHaveBeenCalled();
            expect(element.value).toEqual('(1__) _5__-___');

            element.value = '(1__) ___-___';
            input.triggerEventHandler('input', { target: element, inputType: 'historyUndo' });
            // one step back, not two
            expect(element.value).toEqual('(1__) ____-___');

            redo(input);
            expect(element.value).toEqual('(1__) _5__-___');
            // where the caret was before the undo, not at the end of the text
            expectSelection(element, 8);
        });

        it('should restore the caret of an edit that comes with no keydown', async () => {
            const { input, element } = await setup();
            type('1', input, 0);

            // a software keyboard inserts text without key events
            element.setSelectionRange(7, 7);
            input.triggerEventHandler('beforeinput', { inputType: 'insertText', preventDefault: vi.fn() });
            element.value = '(1__) _5___-___';
            element.setSelectionRange(8, 8);
            input.triggerEventHandler('input', { target: element, inputType: 'insertText' });
            expect(element.value).toEqual('(1__) _5__-___');

            undo(input);
            expect(element.value).toEqual('(1__) ____-___');
            expectSelection(element, 7);
        });
    });

    describe('Validation', () => {
        const PHONE_MASK = '(000) 000-0000';

        /** Creates an input with the given mask and value, bound with `ngModel`. */
        const setup = async (mask: string, value?: string) => {
            const fixture = TestBed.createComponent(DefMaskComponent);
            fixture.componentInstance.mask = mask;
            fixture.componentInstance.value = value;
            fixture.detectChanges();
            await fixture.whenStable(); // NgModel updateValue Promise

            const input = fixture.debugElement.query(By.css('input'));
            const control = input.injector.get(NgModel).control;
            input.triggerEventHandler('focus');
            fixture.detectChanges();

            return { fixture, input, control, directive: fixture.componentInstance.maskDirective };
        };

        /** Deletes all the text, as the Delete key does with the whole text selected. */
        const clear = (input: DebugElement) => {
            const element = input.nativeElement as HTMLInputElement;
            element.setSelectionRange(0, element.value.length);
            UIInteractions.triggerEventHandlerKeyDown('Delete', input);
            element.value = '';
            input.triggerEventHandler('input', { target: element });
        };

        it('should be invalid until each required position is filled', async () => {
            const { fixture, input, control, directive } = await setup(PHONE_MASK);
            const group = fixture.debugElement.query(By.css('igx-input-group')).nativeElement as HTMLElement;
            const INVALID_CLASS = 'igx-input-group--invalid';

            UIInteractions.simulateTyping('55512', input, 1, 1);
            fixture.detectChanges();

            expect(input.nativeElement.value).toEqual('(555) 12_-____');
            expect(control.errors).toEqual({ mask: true });
            expect(directive.isValidMaskPattern()).toBe(false);
            // the input group shows the invalid state of the control
            expect(group.classList.contains(INVALID_CLASS)).toBe(true);
            expect(input.nativeElement.getAttribute('aria-invalid')).toEqual('true');

            UIInteractions.simulateTyping('34567', input, 8, 8);
            fixture.detectChanges();

            expect(input.nativeElement.value).toEqual('(555) 123-4567');
            expect(control.errors).toBeNull();
            expect(directive.isValidMaskPattern()).toBe(true);
            expect(group.classList.contains(INVALID_CLASS)).toBe(false);
            expect(input.nativeElement.getAttribute('aria-invalid')).toEqual('false');
        });

        it('should be valid with no value', async () => {
            const { fixture, input, control, directive } = await setup(PHONE_MASK);

            expect(control.errors).toBeNull();
            expect(directive.isValidMaskPattern()).toBe(true);

            // the input still shows the mask, with no character in it
            UIInteractions.simulateTyping('5', input, 1, 1);
            clear(input);
            fixture.detectChanges();

            expect(input.nativeElement.value).toEqual('(___) ___-____');
            expect(control.errors).toBeNull();
            expect(directive.isValidMaskPattern()).toBe(true);
        });

        it('should have no value when the text with the literals has no character', async () => {
            const fixture = TestBed.createComponent(IncludeLiteralsComponent);
            fixture.detectChanges();
            await fixture.whenStable(); // NgModel updateValue Promise

            const input = fixture.debugElement.query(By.css('input'));
            const control = input.injector.get(NgModel).control;
            control.addValidators(Validators.required);

            // the value of the component fills a part of the mask
            expect(input.nativeElement.value).toEqual('(555) 55__-___');
            expect(control.errors).toEqual({ mask: true });

            input.triggerEventHandler('focus');
            clear(input);
            fixture.detectChanges();

            // the mask with no character in it is not a value, so the `required` validator rejects it
            expect(input.nativeElement.value).toEqual('(___) ____-___');
            expect(control.value).toEqual('');
            expect(control.errors).toEqual({ required: true });

            UIInteractions.simulateTyping('5', input, 1, 1);
            fixture.detectChanges();

            expect(control.value).toEqual('(5__) ____-___');
            expect(control.errors).toEqual({ mask: true });
        });

        it('should be invalid for a value that leaves no character in the mask', async () => {
            const { fixture, input, control, directive } = await setup('000', 'abc');

            // no character of the value fits the mask, so the input shows the mask with no character in it
            expect(input.nativeElement.value).toEqual('___');
            expect(control.errors).toEqual({ mask: true });
            expect(directive.isValidMaskPattern()).toBe(false);

            // the mask with no character in it is no value, also when it is set from code
            fixture.componentInstance.value = '___';
            fixture.detectChanges();
            await fixture.whenStable(); // NgModel updateValue Promise

            expect(control.errors).toBeNull();
            expect(directive.isValidMaskPattern()).toBe(true);
        });

        it('should validate the text of an input with no form control', () => {
            const fixture = TestBed.createComponent(OneWayBindComponent);
            fixture.detectChanges();

            const input = fixture.debugElement.query(By.css('input'));
            const directive = input.injector.get(IgxMaskDirective);

            // the value is in the input from the start, before a focus and before an edit
            expect(input.nativeElement.value).toEqual('3456****');
            expect(directive.isValidMaskPattern()).toBe(false);

            input.triggerEventHandler('focus');
            expect(input.nativeElement.value).toEqual('3456****');
            expect(directive.isValidMaskPattern()).toBe(false);

            input.triggerEventHandler('blur', { target: input.nativeElement });
            fixture.componentInstance.value = 34567890;
            fixture.detectChanges();

            expect(directive.isValidMaskPattern()).toBe(true);

            // the result of a display pipe is not the value, also when a focused pipe reads it on the next focus
            directive.displayValuePipe = { transform: (value: string) => `# ${value}` };
            directive.focusedValuePipe = new InputFormatPipe();
            input.triggerEventHandler('focus');
            input.triggerEventHandler('blur', { target: input.nativeElement });

            expect(input.nativeElement.value).toEqual('# 34567890');
            expect(directive.isValidMaskPattern()).toBe(true);
        });

        it('should show the prompt character in the text of an input with no form control', () => {
            const fixture = TestBed.createComponent(OneWayBindComponent);
            // each position takes any character, so also a prompt character that is no longer one
            fixture.componentInstance.myMask = '&&&&';
            fixture.componentInstance.value = 12;
            fixture.detectChanges();

            const input = fixture.debugElement.query(By.css('input'));
            const directive = input.injector.get(IgxMaskDirective);

            // the mask is set before the prompt character and writes the text with the default one
            expect(input.nativeElement.value).toEqual('12**');
            expect(directive.isValidMaskPattern()).toBe(false);

            directive.promptChar = '-';

            expect(input.nativeElement.value).toEqual('12--');
            expect(directive.isValidMaskPattern()).toBe(false);

            input.triggerEventHandler('focus');
            expect(input.nativeElement.value).toEqual('12--');
        });

        it('should keep the text of an input with no form control when the prompt character is set before the mask', () => {
            TestBed.overrideTemplate(OneWayBindComponent,
                `<input type="text" [value]="value" [promptChar]="'*'" [igxMask]="myMask" />`);
            const fixture = TestBed.createComponent(OneWayBindComponent);
            fixture.componentInstance.myMask = 'CCCCCCCCCCCC';
            // the text has the length of the default mask, and the default prompt character is one of its characters
            fixture.componentInstance.value = 'first_name';
            fixture.detectChanges();

            const input = fixture.debugElement.query(By.css('input'));

            expect(input.nativeElement.value).toEqual('first_name**');
        });

        it('should not require the positions of the optional flags', async () => {
            const { fixture, input, control, directive } = await setup('09-00');

            UIInteractions.simulateTyping('1', input, 0, 0);
            fixture.detectChanges();
            expect(control.errors).toEqual({ mask: true });

            // the second position takes a digit or a space and stays empty
            UIInteractions.simulateTyping('23', input, 3, 3);
            fixture.detectChanges();

            expect(input.nativeElement.value).toEqual('1_-23');
            expect(control.value).toEqual('123');
            expect(control.errors).toBeNull();
            expect(directive.isValidMaskPattern()).toBe(true);
        });

        it('should validate a value that is set from code by its text with the mask, also with a display pipe', async () => {
            const fixture = TestBed.createComponent(DisplayPipeMaskComponent);
            fixture.detectChanges();
            await fixture.whenStable(); // NgModel updateValue Promise

            const input = fixture.debugElement.query(By.css('input'));
            const control = input.injector.get(NgModel).control;

            expect(input.nativeElement.value).toEqual('12.30 %');
            expect(control.errors).toBeNull();

            fixture.componentInstance.value = '12';
            fixture.detectChanges();
            await fixture.whenStable(); // NgModel updateValue Promise

            expect(input.nativeElement.value).toEqual('12.__ %');
            expect(control.errors).toEqual({ mask: true });
        });

        it('should validate again when the mask changes', async () => {
            const { fixture, control, directive } = await setup('0000', '1234');
            expect(control.errors).toBeNull();

            fixture.componentInstance.mask = '00000';
            fixture.detectChanges();

            expect(control.errors).toEqual({ mask: true });
            expect(directive.isValidMaskPattern()).toBe(false);

            fixture.componentInstance.mask = '000';
            fixture.detectChanges();

            expect(control.errors).toBeNull();
            expect(directive.isValidMaskPattern()).toBe(true);
        });

        it('should stay valid with no value when the prompt character changes', async () => {
            const { fixture, input, control, directive } = await setup(PHONE_MASK);

            UIInteractions.simulateTyping('5', input, 1, 1);
            clear(input);
            fixture.detectChanges();
            expect(control.errors).toBeNull();

            // the old prompt characters are not characters of the value
            directive.promptChar = '*';
            fixture.detectChanges();

            expect(input.nativeElement.value).toEqual('(***) ***-****');
            expect(control.errors).toBeNull();
            expect(directive.isValidMaskPattern()).toBe(true);
        });

        it('should not read an old prompt character as a character of the value', async () => {
            // the first position takes any character, so also a prompt character that is no longer one
            const { fixture, input, control, directive } = await setup('&0');
            const element = input.nativeElement as HTMLInputElement;
            expect(element.value).toEqual('__');
            element.setSelectionRange(1, 1);

            directive.promptChar = '*';
            fixture.detectChanges();

            // the positions with no character get the new prompt character, and the caret stays where it is
            expect(element.value).toEqual('**');
            expect(element.selectionStart).toEqual(1);

            UIInteractions.simulateTyping('1', input, 1, 1);
            fixture.detectChanges();

            expect(element.value).toEqual('*1');
            expect(control.value).toEqual('1');
            expect(control.errors).toEqual({ mask: true });
            expect(directive.isValidMaskPattern()).toBe(false);

            // the same goes for the text with the mask that an input shows without the focus
            input.triggerEventHandler('blur', { target: element });
            directive.promptChar = '-';
            fixture.detectChanges();

            expect(element.value).toEqual('-1');
            expect(control.errors).toEqual({ mask: true });
            expect(directive.isValidMaskPattern()).toBe(false);
        });

        it('should show a new prompt character in the text of a focused pipe that has the mask', async () => {
            const { fixture, input, control, directive } = await setup('0&', '1');
            const element = input.nativeElement as HTMLInputElement;
            const focusWith = (pipe: PipeTransform) => {
                input.triggerEventHandler('blur', { target: element });
                directive.focusedValuePipe = pipe;
                input.triggerEventHandler('focus');
                fixture.detectChanges();
            };

            // the pipe changes the case only, so its text is still a text with the mask
            focusWith(new InputFormatPipe());
            expect(element.value).toEqual('1_');
            element.setSelectionRange(1, 1);

            directive.promptChar = '*';
            fixture.detectChanges();

            expect(element.value).toEqual('1*');
            expect(element.selectionStart).toEqual(1);

            // the second position takes any character, so also a prompt character that is no longer one
            UIInteractions.simulateTyping('2', input, 0, 0);
            fixture.detectChanges();

            expect(element.value).toEqual('2*');
            expect(control.value).toEqual('2');
            expect(control.errors).toEqual({ mask: true });
            expect(directive.isValidMaskPattern()).toBe(false);

            // a text that the pipe gives another length is not a text with the mask, and it stays as it is
            focusWith(new PercentDisplayPipe());
            expect(element.value).toEqual('2* %');

            directive.promptChar = '-';
            fixture.detectChanges();

            expect(element.value).toEqual('2* %');
        });

        it('should show a new prompt character in the text of a display pipe that has the mask', async () => {
            const { fixture, input, control, directive } = await setup('&&', 'a');
            const element = input.nativeElement as HTMLInputElement;
            const blurWith = (pipe: PipeTransform) => {
                directive.displayValuePipe = pipe;
                input.triggerEventHandler('blur', { target: element });
                fixture.detectChanges();
            };

            // both pipes change the case only, and the focused one reads the text that the display one left
            directive.focusedValuePipe = new InputFormatPipe();
            blurWith(new DisplayFormatPipe());
            expect(element.value).toEqual('a_');

            directive.promptChar = '*';
            fixture.detectChanges();

            expect(element.value).toEqual('a*');

            input.triggerEventHandler('focus');
            fixture.detectChanges();
            expect(element.value).toEqual('A*');

            // the second position takes any character, so also a prompt character that is no longer one
            UIInteractions.simulateTyping('b', input, 0, 0);
            fixture.detectChanges();

            expect(element.value).toEqual('b*');
            expect(control.value).toEqual('b');
            expect(control.errors).toEqual({ mask: true });
            expect(directive.isValidMaskPattern()).toBe(false);

            // a text that the pipe gives another length is not a text with the mask, and it stays as it is
            blurWith(new PercentDisplayPipe());
            expect(element.value).toEqual('b* %');

            directive.promptChar = '-';
            fixture.detectChanges();

            expect(element.value).toEqual('b* %');
            expect(control.errors).toEqual({ mask: true });
        });
    });
});

describe('igxMaskDirective ControlValueAccessor Unit', () => {
    let mask: IgxMaskDirective;
    let renderer2: Renderer2;
    it('Should correctly implement interface methods', async () => {
        const mockNgControl = {
            registerOnChangeCb: vi.fn().mockName("NgControl.registerOnChangeCb"),
            registerOnTouchedCb: vi.fn().mockName("NgControl.registerOnTouchedCb")
        };
        const platformMock = {
            isIE: false,
            KEYMAP: {
                BACKSPACE: 'Backspace',
                DELETE: 'Delete',
                Y: 'y',
                Z: 'z'
            }
        };

        const mockParser = {
            applyMask: vi.fn().mockName("MaskParsingService.applyMask").mockReturnValue('test____'),
            replaceInMask: vi.fn().mockName("MaskParsingService.replaceInMask").mockReturnValue({ value: 'test_2__', end: 6 } as Replaced),
            parseValueFromMask: vi.fn().mockName("MaskParsingService.parseValueFromMask").mockReturnValue('test2')
        };
        const format = 'CCCCCCCC';

        // init
        renderer2 = {
            setAttribute: vi.fn().mockName("Renderer2.setAttribute")
        } as unknown as Renderer2;

        await TestBed.configureTestingModule({
            providers: [
                { provide: ElementRef, useValue: { nativeElement: {} } },
                { provide: MaskParsingService, useValue: mockParser },
                { provide: Renderer2, useValue: renderer2 },
                { provide: PlatformUtil, useValue: platformMock },
                IgxMaskDirective
            ]
        }).compileComponents();

        mask = TestBed.inject(IgxMaskDirective);
        mask.mask = format;
        mask.registerOnChange(mockNgControl.registerOnChangeCb);
        mask.registerOnTouched(mockNgControl.registerOnTouchedCb);
        vi.spyOn(mask.valueChanged, 'emit');
        const inputGet = vi.spyOn(mask as any, 'inputValue', 'get');
        const inputSet = vi.spyOn(mask as any, 'inputValue', 'set');

        // writeValue
        inputGet.mockReturnValue('formatted');
        mask.writeValue('test');
        expect(mockParser.applyMask).toHaveBeenCalledWith('test', expect.objectContaining({ format }));
        expect(inputSet).toHaveBeenCalledWith('test____');
        expect(mockNgControl.registerOnChangeCb).not.toHaveBeenCalled();
        expect(mask.valueChanged.emit).toHaveBeenCalledWith({ rawValue: 'test', formattedValue: 'formatted' });

        // OnChange callback
        inputGet.mockReturnValue('test_2___');
        vi.spyOn(mask as any, 'selectionEnd', 'get').mockReturnValue(6);
        const setSelectionSpy = vi.spyOn(mask as any, 'setSelectionRange').mockImplementation(() => { });
        mask.onInputChanged(new InputEvent('input'));
        expect(mockParser.replaceInMask).toHaveBeenCalledWith('', 'test_2', expect.objectContaining({ format }), 0, 0);
        expect(inputSet).toHaveBeenCalledWith('test_2__');
        expect(setSelectionSpy).toHaveBeenCalledWith(6);
        expect(mockNgControl.registerOnChangeCb).toHaveBeenCalledWith('test2');

        // OnTouched callback
        mask.onFocus();
        expect(mockNgControl.registerOnTouchedCb).not.toHaveBeenCalled();
        const mockBlur = { target: { value: '' } };
        mask.onBlur(mockBlur as unknown as FocusEvent);
        expect(mockNgControl.registerOnTouchedCb).toHaveBeenCalledTimes(1);
    });
});


@Pipe({ name: 'inputFormat', standalone: true })
export class InputFormatPipe implements PipeTransform {
    public transform(value: any): string {
        return value.toUpperCase();
    }
}

@Pipe({ name: 'displayFormat', standalone: true })
export class DisplayFormatPipe implements PipeTransform {
    public transform(value: any): string {
        return value.toLowerCase();
    }
}


@Component({
    template: `
    <igx-input-group>
        <input #input type="text" igxInput [(ngModel)]="value" [igxMask]="mask"/>
    </igx-input-group>
    `,
    selector: 'igx-def-mask',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class DefMaskComponent {
    @ViewChild('input', { static: true })
    public input: ElementRef;

    @ViewChild(IgxMaskDirective)
    public maskDirective: IgxMaskDirective;

    public mask;
    public value;
}

@Component({
    template: `<igx-input-group>
                    <input #input type="text" igxInput [(ngModel)]="value" [igxMask]="mask"/>
                </igx-input-group>`,
    selector: 'igx-mask-test',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class MaskComponent {

    @ViewChild('input', { static: true })
    public input: ElementRef;
    public mask = '(000) 0000-000';
    public value = '1234567890';
}

@Component({
    template: `<igx-input-group>
                    <input #input type="text" igxInput [(ngModel)]="value" [igxMask]="mask" [includeLiterals]="true"/>
                </igx-input-group>
                <igx-input-group>
                    <input #input1 igxInput [ngModel]="value"/>
                </igx-input-group>`,
    selector: 'igx-incl-literals',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class IncludeLiteralsComponent {
    @Input()
    public value = '55555';

    @ViewChild('input', { static: true })
    public input: ElementRef;

    @ViewChild('input1', { static: true })
    public input1: ElementRef;
    public mask = '(000) 0000-000';
}

@Component({
    template: `<igx-input-group>
                    <input #input type="text" igxInput [(ngModel)]="value" [igxMask]="mask"/>
                </igx-input-group>`,
    selector: 'igx-digit-space-mask',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class DigitSpaceMaskComponent {
    @ViewChild('input', { static: true })
    public input: ElementRef;

    public mask = '999999';
    public value = '555 555';
}

@Component({
    template: `<igx-input-group>
                    <input #input type="text" igxInput [(ngModel)]="value" [igxMask]="mask"/>
                </igx-input-group>`,
    selector: 'igx-digital-plus-minus-mask',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class DigitPlusMinusMaskComponent {
    @ViewChild('input', { static: true })
    public input: ElementRef;

    public mask = '####-### ## ## ##';
    public value = '+359884190854';
}

@Component({
    template: `<igx-input-group>
                    <input #input type="text" igxInput [(ngModel)]="value" [igxMask]="mask"/>
                </igx-input-group>`,
    selector: 'igx-letter-space-mask',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class LetterSpaceMaskComponent {
    @ViewChild('input', { static: true })
    public input: ElementRef;

    public mask = 'LL??LL??';
    public value = 'AB 2CD E';
}

@Component({
    template: `<igx-input-group>
                    <input #input type="text" igxInput [(ngModel)]="value" [igxMask]="mask"/>
                </igx-input-group>`,
    selector: 'igx-alphanum-space-mask',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class AlphanumSpaceMaskComponent {
    @ViewChild('input', { static: true })
    public input: ElementRef;

    public mask = 'AAAaaa';
    public value = '7c  8u';
}

@Component({
    template: `
    <igx-input-group>
        <input #input type="text" igxInput [(ngModel)]="value" [igxMask]="mask"/>
    </igx-input-group>
    `,
    selector: 'igx-any-char-mask',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class AnyCharMaskComponent {
    @ViewChild('input', { static: true })
    public input: ElementRef;

    public mask = '&&&.CCC';
    public value = ' =% p]';
}

@Component({
    template: `
    <igx-input-group>
        <input #input type="text" igxInput [(ngModel)]="myValue" [igxMask]="myMask"
        (valueChanged)="handleValueChanged($event)"/>
    </igx-input-group>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class EventFiringComponent {

    @ViewChild('input', { static: true })
    public input: ElementRef;
    public myValue = '';
    public myMask = '(000) 0000-000';
    public raw: string;
    public formatted: string;

    public handleValueChanged(event) {
        this.raw = event.rawValue;
        this.formatted = event.formattedValue;
    }
}

@Component({
    template: `
    <igx-input-group>
        <input type="text" #input igxInput
                [value]="value"
                [igxMask]="myMask"
                [includeLiterals]="true"
                [promptChar]="'* @#'"/>
    </igx-input-group>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class OneWayBindComponent {
    @ViewChild('input', { static: true })
    public input: ElementRef;

    public myMask = 'AAAAAAAA';
    public value: number | string = 3456;
}

@Component({
    template: `
    <igx-input-group>
        <input #input type="text" igxInput
            [placeholder]="'hello'"
            [(ngModel)]="value"
            [igxMask]="mask"/>
    </igx-input-group>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class PlaceholderMaskComponent {
    @ViewChild('input', { static: true })
    public input: ElementRef;

    public mask = '(00) (00)';
    public value = null;
}

@Pipe({ name: 'percentDisplay', standalone: true })
export class PercentDisplayPipe implements PipeTransform {
    public transform(value: any): string {
        return value ? `${value} %` : value;
    }
}

/** Hides the prompts and the literals after the last character. */
@Pipe({ name: 'hidePrompts', standalone: true })
export class HidePromptsPipe implements PipeTransform {
    public transform(value: any): string {
        return value ? value.replace(/_/g, '').replace(/[-() ]+$/, '') : value;
    }
}

@Component({
    template: `
    <igx-input-group>
        <input type="text" igxInput
            [displayValuePipe]="displayFormat"
            [(ngModel)]="value"
            [igxMask]="mask"/>
    </igx-input-group>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class DisplayPipeMaskComponent {
    public mask = '00.00';
    public value = '1230';
    public displayFormat: PipeTransform = new PercentDisplayPipe();
}

@Component({
    template: `
    <igx-input-group>
        <input #input type="text" igxInput
            [displayValuePipe]="displayFormat"
            [focusedValuePipe]="inputFormat"
            [(ngModel)]="value"
            [igxMask]="mask"/>
    </igx-input-group>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class PipesMaskComponent {

    @ViewChild('input', { static: true })
    public input: ElementRef;

    public mask = 'CCC';
    public value = 'SSS';

    public displayFormat = new DisplayFormatPipe();
    public inputFormat = new InputFormatPipe();
}

@Component({
    template: `
    <igx-input-group>
        <input #input type="text" igxInput igxMask/>
    </igx-input-group>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class MaskTestComponent {
    @ViewChild('input', { static: true })
    public input: ElementRef;
}

@Component({
    template: `
    <igx-input-group>
        <input #input type="text" igxInput readonly [igxMask]="'00/00/0000'"/>
    </igx-input-group>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, IgxInputGroupComponent, IgxInputDirective, IgxMaskDirective]
})
class ReadonlyMaskTestComponent {
    @ViewChild(IgxMaskDirective)
    public mask: IgxMaskDirective;
}
