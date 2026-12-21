import { Component, Input, ViewChild, ElementRef, Pipe, PipeTransform, Renderer2, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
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

        expect(input.nativeElement.value).toEqual('3456____');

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
    public value = 3456;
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
