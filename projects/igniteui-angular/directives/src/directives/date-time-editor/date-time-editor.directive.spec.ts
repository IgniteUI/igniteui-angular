import type { MockedObject } from "vitest";
import { IgxDateTimeEditorDirective } from './date-time-editor.directive';
import { formatDate, registerLocaleData } from '@angular/common';
import { Component, ViewChild, DebugElement, EventEmitter, Output, SimpleChange, SimpleChanges, DOCUMENT, inject, Renderer2, ElementRef, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule, UntypedFormGroup, UntypedFormBuilder, ReactiveFormsModule, Validators, NgControl } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { IgxInputGroupComponent, IgxInputDirective } from '../../../../input-group/src/public_api';
import { ControlsFunction } from '../../../../test-utils/controls-functions.spec';
import { UIInteractions } from '../../../../test-utils/ui-interactions.spec';
import { ViewEncapsulation } from '@angular/core';
import localeJa from "@angular/common/locales/ja";
import localeBg from "@angular/common/locales/bg";
import { DatePart } from 'igniteui-angular/core';
import { MaskParsingService } from '../mask/mask-parsing.service';
import { removeUnicodeSpaces } from 'igniteui-angular/test-utils/helper-utils.spec';
import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('IgxDateTimeEditor', () => {
    let dateTimeEditor: IgxDateTimeEditorDirective;
    describe('Unit tests', () => {
        let maskParsingService: MockedObject<MaskParsingService>;
        let renderer2: MockedObject<Renderer2>;
        let elementRef: ElementRef;
        let inputFormat: string;
        let displayFormat: string;
        let inputDate: string;
        const initializeDateTimeEditor = (_control?: NgControl) => {
            // const injector = { get: () => control };
            dateTimeEditor = TestBed.inject(IgxDateTimeEditorDirective);
            dateTimeEditor.inputFormat = inputFormat;
            dateTimeEditor.ngOnInit();

            const change: SimpleChange = new SimpleChange(undefined, inputFormat, true);
            const changes: SimpleChanges = { inputFormat: change };
            dateTimeEditor.ngOnChanges(changes);
        };

        beforeEach(async () => {
            const mockNativeEl = document.createElement("div");
            (mockNativeEl as any).setSelectionRange = () => { };
            maskParsingService = {
                parseMask: vi.fn().mockName("MaskParsingService.parseMask"),
                restoreValueFromMask: vi.fn().mockName("MaskParsingService.restoreValueFromMask"),
                parseMaskValue: vi.fn().mockName("MaskParsingService.parseMaskValue"),
                applyMask: vi.fn().mockName("MaskParsingService.applyMask"),
                parseValueFromMask: vi.fn().mockName("MaskParsingService.parseValueFromMask")
            } as unknown as MockedObject<MaskParsingService>;
            renderer2 = {
                setAttribute: vi.fn().mockName("Renderer2.setAttribute")
            } as unknown as MockedObject<Renderer2>;
            elementRef = { nativeElement: mockNativeEl };

            await TestBed.configureTestingModule({
                providers: [
                    { provide: MaskParsingService, useValue: maskParsingService },
                    { provide: Renderer2, useValue: renderer2 },
                    { provide: ElementRef, useValue: elementRef },
                    { provide: DOCUMENT, useValue: document },
                    { provide: NgControl, useValue: null },
                    IgxDateTimeEditorDirective,
                ]
            });
        });
        describe('Properties & Events', () => {
            it('should emit valueChange event on clear()', () => {
                inputFormat = 'dd/M/yy';
                inputDate = '6/6/2000';
                elementRef = { nativeElement: { value: inputDate, setSelectionRange: () => { } } };
                initializeDateTimeEditor();

                const date = new Date(2000, 5, 6);
                dateTimeEditor.value = date;
                vi.spyOn(dateTimeEditor.valueChange, 'emit');
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.clear();
                expect(dateTimeEditor.value).toBeNull();
                expect(dateTimeEditor.valueChange.emit).toHaveBeenCalledTimes(1);
                expect(dateTimeEditor.valueChange.emit).toHaveBeenCalledWith(null);
            });

            it('should update mask according to the input format', () => {
                inputFormat = 'd/M/yy';
                inputDate = '';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.inputFormat = inputFormat;
                expect(dateTimeEditor.mask).toEqual('00/00/00');

                dateTimeEditor.inputFormat = 'dd-MM-yyyy HH:mm:ss:SS';
                expect(dateTimeEditor.mask).toEqual('00-00-0000 00:00:00:000');

                dateTimeEditor.inputFormat = 'H:m:s:S';
                expect(dateTimeEditor.mask).toEqual('00:00:00:000');
            });

            it('should set default inputFormat with parts for day, month, year based on locale', () => {
                registerLocaleData(localeBg);
                registerLocaleData(localeJa);
                inputFormat = undefined;
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                expect(dateTimeEditor.locale).toEqual('en-US');
                expect(dateTimeEditor.inputFormat.normalize('NFKC')).toEqual('MM/dd/yyyy');

                dateTimeEditor.locale = 'bg-BG';
                let change: SimpleChange = new SimpleChange('en-US', 'bg-BG', false);
                let changes: SimpleChanges = { locale: change };
                dateTimeEditor.ngOnChanges(changes);
                expect(dateTimeEditor.inputFormat.normalize('NFKC')).toEqual('dd.MM.yyyy г.');

                dateTimeEditor.locale = 'ja-JP';
                change = new SimpleChange('bg-BG', 'ja-JP', false);
                changes = { locale: change };
                dateTimeEditor.ngOnChanges(changes);
                expect(dateTimeEditor.inputFormat).toEqual('yyyy/MM/dd');
            });

            it('should resolve inputFormat, if not set, to the value of displayFormat if it contains only numeric date/time parts', () => {
                inputFormat = undefined;
                displayFormat = 'shortDate';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.displayFormat = displayFormat;
                const change: SimpleChange = new SimpleChange(undefined, displayFormat, false);
                const changes: SimpleChanges = { displayFormat: change };
                dateTimeEditor.ngOnChanges(changes);

                expect(dateTimeEditor.inputFormat).toEqual('MM/dd/yyyy');
            });

            it('should resolve to the default locale-based input format in case inputFormat is not set and displayFormat contains non-numeric date/time parts', () => {
                registerLocaleData(localeBg);
                displayFormat = undefined;
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                expect(dateTimeEditor.locale).toEqual('en-US');

                let oldDisplayFormat = inputFormat;
                displayFormat = 'MMM d, y, h:mm:ss a';
                dateTimeEditor.displayFormat = displayFormat;
                let change: SimpleChange = new SimpleChange(oldDisplayFormat, displayFormat, false);
                let changes: SimpleChanges = { displayFormat: change };
                dateTimeEditor.ngOnChanges(changes);

                expect(dateTimeEditor.inputFormat.normalize('NFKC')).toEqual('MM/dd/yyyy');

                oldDisplayFormat = displayFormat;
                displayFormat = 'full';
                dateTimeEditor.locale = 'bg-BG';
                change = new SimpleChange('en-US', 'bg-BG', false);
                const changeInputFormat = new SimpleChange(oldDisplayFormat, displayFormat, false);
                changes = { locale: change, displayFormat: changeInputFormat };
                dateTimeEditor.ngOnChanges(changes);

                expect(dateTimeEditor.displayFormat.normalize('NFKC')).toEqual('MMM d, y, h:mm:ss a');
                expect(dateTimeEditor.inputFormat.normalize('NFKC')).toEqual('dd.MM.yyyy г.');
            });

            it('should set the default input format as per the defaultFormatType property', () => {
                inputFormat = undefined;
                displayFormat = undefined;
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                expect(dateTimeEditor.defaultFormatType).toEqual('date');
                expect(dateTimeEditor.inputFormat.normalize('NFKC')).toEqual('MM/dd/yyyy');

                dateTimeEditor.defaultFormatType = 'dateTime';
                let change: SimpleChange = new SimpleChange('date', 'dateTime', false);
                let changes: SimpleChanges = { defaultFormatType: change };
                dateTimeEditor.ngOnChanges(changes);
                expect(dateTimeEditor.inputFormat.normalize('NFKC')).toEqual('MM/dd/yyyy, hh:mm:ss tt');

                dateTimeEditor.defaultFormatType = 'time';
                change = new SimpleChange('dateTime', 'time', false);
                changes = { defaultFormatType: change };
                dateTimeEditor.ngOnChanges(changes);
                expect(dateTimeEditor.inputFormat.normalize('NFKC')).toEqual('hh:mm tt');
            });
        });

        describe('Date portions spinning', () => {
            it('should correctly increment / decrement date portions with passed in DatePart', () => {
                inputFormat = 'dd/M/yy';
                inputDate = '12/10/2015';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2015, 11, 12);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);
                const date = dateTimeEditor.value.getDate();
                const month = dateTimeEditor.value.getMonth();

                dateTimeEditor.increment(DatePart.Date);
                expect(dateTimeEditor.value.getDate()).toBeGreaterThan(date);

                dateTimeEditor.decrement(DatePart.Month);
                expect(dateTimeEditor.value.getMonth()).toBeLessThan(month);
            });

            it('should correctly increment / decrement date portions without passed in DatePart', () => {
                inputFormat = 'dd/MM/yyyy';
                inputDate = '12/10/2015';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2015, 11, 12);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);
                const date = dateTimeEditor.value.getDate();

                dateTimeEditor.increment();
                expect(dateTimeEditor.value.getDate()).toBeGreaterThan(date);

                dateTimeEditor.decrement();
                expect(dateTimeEditor.value.getDate()).toEqual(date);
            });

            it('should correctly increment / decrement date portions with passed in spinDelta', () => {
                inputFormat = 'dd/MM/yyyy';
                inputDate = '12/10/2015';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                const date = new Date(2015, 11, 12, 14, 35, 12);
                dateTimeEditor.value = date;
                dateTimeEditor.spinDelta = { date: 2, month: 2, year: 2, hours: 2, minutes: 2, seconds: 2 };
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment();
                expect(dateTimeEditor.value.getDate()).toEqual(14);

                dateTimeEditor.decrement();
                expect(dateTimeEditor.value.getDate()).toEqual(12);

                dateTimeEditor.increment(DatePart.Minutes);
                expect(dateTimeEditor.value.getMinutes()).toEqual(date.getMinutes() + 2);

                dateTimeEditor.decrement(DatePart.Hours);
                expect(dateTimeEditor.value.getHours()).toEqual(date.getHours() - 2);
            });

            it('should not loop over to next month when incrementing date', () => {
                inputFormat = 'dd/MM/yyyy';
                inputDate = '29/02/2020';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2020, 1, 29);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment();
                expect(dateTimeEditor.value.getDate()).toEqual(1);
                expect(dateTimeEditor.value.getMonth()).toEqual(1);
            });

            it('should not loop over to next year when incrementing month', () => {
                inputFormat = 'dd/MM/yyyy';
                inputDate = '29/12/2020';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2020, 11, 29);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment(DatePart.Month);
                expect(dateTimeEditor.value.getMonth()).toEqual(0);
                expect(dateTimeEditor.value.getFullYear()).toEqual(2020);
            });

            it('should update date part if next/previous month\'s max date is less than the current one\'s', () => {
                inputFormat = 'dd/MM/yyyy';
                inputDate = '31/01/2020';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2020, 0, 31);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment(DatePart.Month);
                expect(dateTimeEditor.value.getDate()).toEqual(29);
                expect(dateTimeEditor.value.getMonth()).toEqual(1);
            });

            it('should prioritize Date for spinning, if it is set in format', () => {
                inputFormat = 'dd/M/yy HH:mm:ss tt';
                inputDate = '11/03/2020 00:00:00 AM';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2020, 2, 11);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment();
                expect(dateTimeEditor.value.getDate()).toEqual(12);

                dateTimeEditor.decrement();
                expect(dateTimeEditor.value.getDate()).toEqual(11);
            });

            it('should not loop over when isSpinLoop is false', () => {
                inputFormat = 'dd/MM/yyyy';
                inputDate = '31/03/2020';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();
                dateTimeEditor.spinLoop = false;

                dateTimeEditor.value = new Date(2020, 2, 31);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment(DatePart.Date);
                expect(dateTimeEditor.value.getDate()).toEqual(31);

                dateTimeEditor.value = new Date(2020, 1, 31);
                dateTimeEditor.decrement(DatePart.Month);
                expect(dateTimeEditor.value.getMonth()).toEqual(1);
            });

            it('should loop over when isSpinLoop is true (default)', () => {
                inputFormat = 'dd/MM/yyyy';
                inputDate = '31/03/2020';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2020, 2, 31);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);
                dateTimeEditor.increment(DatePart.Date);
                expect(dateTimeEditor.value.getDate()).toEqual(1);

                dateTimeEditor.value = new Date(2020, 0, 31);
                dateTimeEditor.decrement(DatePart.Month);
                expect(dateTimeEditor.value.getMonth()).toEqual(11);
            });
        });

        describe('Time portions spinning', () => {
            it('should correctly increment / decrement time portions with passed in DatePart', () => {
                inputFormat = 'dd/MM/yyyy HH:mm:ss:SS';
                inputDate = '10/10/2010 12:10:34:555';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2010, 11, 10, 12, 10, 34, 555);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);
                const minutes = dateTimeEditor.value.getMinutes();
                const seconds = dateTimeEditor.value.getSeconds();
                const ms = dateTimeEditor.value.getMilliseconds();

                dateTimeEditor.increment(DatePart.Minutes);
                expect(dateTimeEditor.value.getMinutes()).toBeGreaterThan(minutes);

                dateTimeEditor.decrement(DatePart.Seconds);
                expect(dateTimeEditor.value.getSeconds()).toBeLessThan(seconds);

                dateTimeEditor.increment(DatePart.FractionalSeconds);
                expect(dateTimeEditor.value.getMilliseconds()).toBeGreaterThan(ms);
            });

            it('should correctly increment / decrement time portions without passed in DatePart', () => {
                inputFormat = 'HH:mm:ss:SS aa';
                inputDate = '';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();
                /*
                 * format must be set because the editor will prioritize Date if Hours is not set
                 * and no DatePart is provided to increment / decrement
                 */
                // do not use new Date. This test will fail if run between 23:00 and 23:59
                dateTimeEditor.value = new Date(1900, 1, 1, 12, 0, 0, 0);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);
                const hours = dateTimeEditor.value.getHours();

                dateTimeEditor.increment();
                expect(dateTimeEditor.value.getHours()).toBeGreaterThan(hours);

                dateTimeEditor.decrement();
                expect(dateTimeEditor.value.getHours()).toEqual(hours);
            });

            it('should not loop over to next minute when incrementing seconds', () => {
                inputFormat = 'dd/MM/yyyy HH:mm:ss';
                inputDate = '20/01/2019 20:05:59';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2019, 1, 20, 20, 5, 59);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment(DatePart.Seconds);
                expect(dateTimeEditor.value.getMinutes()).toEqual(5);
                expect(dateTimeEditor.value.getSeconds()).toEqual(0);
            });

            it('should not loop over to next hour when incrementing minutes', () => {
                inputFormat = 'dd/MM/yyyy HH:mm:ss';
                inputDate = '20/01/2019 20:59:12';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2019, 1, 20, 20, 59, 12);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment(DatePart.Minutes);
                expect(dateTimeEditor.value.getHours()).toEqual(20);
                expect(dateTimeEditor.value.getMinutes()).toEqual(0);
            });

            it('should not loop over to next day when incrementing hours', () => {
                inputFormat = 'dd/MM/yyyy HH:mm:ss';
                inputDate = '20/01/2019 23:13:12';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2019, 1, 20, 23, 13, 12);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment(DatePart.Hours);
                expect(dateTimeEditor.value.getDate()).toEqual(20);
                expect(dateTimeEditor.value.getHours()).toEqual(0);
            });

            it('should not loop over when isSpinLoop is false', () => {
                inputFormat = 'dd/MM/yyyy HH:mm:ss';
                inputDate = '20/01/2019 23:13:12';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();
                dateTimeEditor.spinLoop = false;
                dateTimeEditor.value = new Date(2019, 1, 20, 23, 0, 12);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment(DatePart.Hours);
                expect(dateTimeEditor.value.getHours()).toEqual(23);

                dateTimeEditor.decrement(DatePart.Minutes);
                expect(dateTimeEditor.value.getMinutes()).toEqual(0);
            });

            it('should loop over when isSpinLoop is true (default)', () => {
                inputFormat = 'dd/MM/yyyy HH:mm:ss';
                inputDate = '20/02/2019 23:15:12';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.value = new Date(2019, 1, 20, 23, 15, 0);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment(DatePart.Hours);
                expect(dateTimeEditor.value.getHours()).toEqual(0);

                dateTimeEditor.decrement(DatePart.Seconds);
                expect(dateTimeEditor.value.getSeconds()).toEqual(59);
            });

            it('should properly parse AM/PM no matter where it is in the format', () => {
                inputFormat = 'dd tt yyyy-MM mm-ss-hh';
                inputDate = '12 AM 2020-06 14-15-11';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                dateTimeEditor.inputFormat = inputFormat;
                expect(dateTimeEditor.mask).toEqual('00 LL 0000-00 00-00-00');

                dateTimeEditor.value = new Date(2020, 5, 12, 11, 15, 14);
                vi.spyOn((dateTimeEditor as any), 'inputValue', 'get').mockReturnValue(inputDate);

                dateTimeEditor.increment(DatePart.AmPm);
                expect(dateTimeEditor.value).toEqual(new Date(2020, 5, 12, 23, 15, 14));

                inputFormat = 'dd aa yyyy-MM mm-ss-hh';

                dateTimeEditor.inputFormat = inputFormat;
                expect(dateTimeEditor.mask).toEqual('00 LL 0000-00 00-00-00');

                dateTimeEditor.value = new Date(2020, 5, 12, 11, 15, 14);

                dateTimeEditor.increment(DatePart.AmPm);
                expect(dateTimeEditor.value).toEqual(new Date(2020, 5, 12, 23, 15, 14));
            });

            it('should support AM/PM part formats as Angular\'s DatePipe Period - a, aa, aaa, aaaa & aaaaa', () => {
                inputFormat = 'HH:mm:ss ';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();

                for (let i = 0; i < 5; i++) {
                    inputFormat += 'a';
                    dateTimeEditor.inputFormat = inputFormat;
                    const expectedMask = '00:00:00 ' + 'L'.repeat(i === 4 ? 1 : 2);
                    expect(dateTimeEditor.mask).toEqual(expectedMask);
                }
                // make sure it works for multiple occurrences of the AmPm part variations at once and at last position
                inputFormat = 'a aaa aa aaaaa HH:mm:ss a';
                const expectedMask = 'LL LL LL L 00:00:00 LL';
                dateTimeEditor.inputFormat = inputFormat;
                expect(dateTimeEditor.mask).toEqual(expectedMask);
            });

            it('should use \'tt\' format as an alias to a, aa, etc. Period formats', () => {
                inputFormat = 'HH:mm:ss tt';
                elementRef = { nativeElement: { value: inputDate } };
                initializeDateTimeEditor();
                const expectedMask = '00:00:00 LL';
                dateTimeEditor.inputFormat = inputFormat;
                expect(dateTimeEditor.mask).toEqual(expectedMask);
            });
        });
    });

    describe('Integration tests', () => {
        const dateTimeOptions = {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: 'numeric', minute: 'numeric', second: 'numeric', fractionalSecondDigits: 3
        };
        let fixture;
        let inputElement: DebugElement;
        let dateTimeEditorDirective: IgxDateTimeEditorDirective;
        describe('Key interaction tests', () => {
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        IgxDateTimeEditorSampleComponent,
                        IgxDateTimeEditorBaseTestComponent,
                        IgxDateTimeEditorShadowDomComponent
                    ]
                }).compileComponents();
            });
            beforeEach(async () => {
                fixture = TestBed.createComponent(IgxDateTimeEditorSampleComponent);
                fixture.detectChanges();
                inputElement = fixture.debugElement.query(By.css('input'));
                dateTimeEditorDirective = inputElement.injector.get(IgxDateTimeEditorDirective);
            });

            it('should properly update mask with inputFormat onInit', () => {
                fixture = TestBed.createComponent(IgxDateTimeEditorBaseTestComponent);
                fixture.detectChanges();
                expect(fixture.componentInstance.dateEditor.elementRef.nativeElement.value).toEqual('09/11/2009');
            });

            it('should update value and mask according to the display format and ISO string date as value', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.componentInstance.displayFormat = 'shortDate';
                dateTimeEditorDirective.value = new Date(2003, 3, 5).toISOString();
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                expect(dateTimeEditorDirective.mask).toEqual('00/00/00');
                expect(inputElement.nativeElement.value).toEqual('05/04/03');
                UIInteractions.simulateTyping('1', inputElement);
                expect(inputElement.nativeElement.value).toEqual('15/04/03');
            });

            it('should correctly display input format during user input', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('1', inputElement);
                expect(inputElement.nativeElement.value).toEqual('1_/__/__');
                UIInteractions.simulateTyping('9', inputElement, 1, 1);
                expect(inputElement.nativeElement.value).toEqual('19/__/__');
                UIInteractions.simulateTyping('1', inputElement, 2, 2);
                expect(inputElement.nativeElement.value).toEqual('19/1_/__');
                UIInteractions.simulateTyping('2', inputElement, 4, 4);
                expect(inputElement.nativeElement.value).toEqual('19/12/__');
                UIInteractions.simulateTyping('0', inputElement, 5, 5);
                expect(inputElement.nativeElement.value).toEqual('19/12/0_');
                UIInteractions.simulateTyping('8', inputElement, 7, 7);
                expect(inputElement.nativeElement.value).toEqual('19/12/08');
            });
            it('should not accept invalid date.', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('333333', inputElement);
                expect(inputElement.nativeElement.value).toEqual('33/33/33');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('');
            });
            it('should autofill missing date/time segments on blur.', () => {
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('8', inputElement);
                expect(inputElement.nativeElement.value).toEqual('8_/__/____ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                const date = new Date(2000, 0, 8, 0, 0, 0);
                let result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('5', inputElement, 7, 7);
                expect(inputElement.nativeElement.value).toEqual('__/__/_5__ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date.setFullYear(2005);
                date.setDate(1);
                result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('3', inputElement, 11, 11);
                expect(inputElement.nativeElement.value).toEqual('__/__/____ 3_:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date.setFullYear(2000);
                date.setHours(3);
                result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);
            });
            it('should not accept invalid date and time parts.', () => {
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('63', inputElement);
                expect(inputElement.nativeElement.value).toEqual('63/__/____ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('');

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('63', inputElement, 3, 3);
                expect(inputElement.nativeElement.value).toEqual('__/63/____ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('');

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('25', inputElement, 11, 11);
                expect(inputElement.nativeElement.value).toEqual('__/__/____ 25:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('');

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('78', inputElement, 14, 14);
                expect(inputElement.nativeElement.value).toEqual('__/__/____ __:78:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('');

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('78', inputElement, 17, 17);
                expect(inputElement.nativeElement.value).toEqual('__/__/____ __:__:78:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('');
            });
            it('should correctly show year based on century threshold.', () => {
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('0000', inputElement, 6, 6);
                expect(inputElement.nativeElement.value).toEqual('__/__/0000 __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                const date = new Date(2000, 0, 1, 0, 0, 0);
                let result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('5', inputElement, 6, 6);
                expect(inputElement.nativeElement.value).toEqual('__/__/5___ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date.setFullYear(2005);
                result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('16', inputElement, 6, 6);
                expect(inputElement.nativeElement.value).toEqual('__/__/16__ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date.setFullYear(2016);
                result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('169', inputElement, 6, 6);
                expect(inputElement.nativeElement.value).toEqual('__/__/169_ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date.setFullYear(169);
                result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/169,/g, '0169').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);
            });
            it('should support different display and input formats.', () => {
                fixture.componentInstance.displayFormat = 'longDate';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('9', inputElement);
                expect(inputElement.nativeElement.value).toEqual('9_/__/____ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                let date = new Date(2000, 0, 9, 0, 0, 0);
                const options = { month: 'long', day: 'numeric' };
                let result = `${ControlsFunction.formatDate(date, options)}, ${date.getFullYear()}`;
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                fixture.componentInstance.displayFormat = 'dd/MM/yyy';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('169', inputElement, 6, 6);
                expect(inputElement.nativeElement.value).toEqual('__/__/169_ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date = new Date(169, 0, 1, 0, 0, 0);
                const customOptions = { day: '2-digit', month: '2-digit', year: 'numeric' };
                result = ControlsFunction.formatDate(date, customOptions);
                expect(inputElement.nativeElement.value).toEqual(result);
            });
            it('should support long and short date formats', () => {
                fixture.componentInstance.displayFormat = 'longDate';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('9', inputElement);
                expect(inputElement.nativeElement.value).toEqual('9_/__/____ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                let date = new Date(2000, 0, 9, 0, 0, 0);
                const longDateOptions = { month: 'long', day: 'numeric' };
                let result = `${ControlsFunction.formatDate(date, longDateOptions)}, ${date.getFullYear()}`;
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                fixture.componentInstance.displayFormat = 'shortDate';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('9', inputElement);
                expect(inputElement.nativeElement.value).toEqual('9_/__/____ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                const shortDateOptions = { day: 'numeric', month: 'numeric', year: '2-digit' };
                result = ControlsFunction.formatDate(date, shortDateOptions);
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                fixture.componentInstance.displayFormat = 'fullDate';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('9', inputElement);
                expect(inputElement.nativeElement.value).toEqual('9_/__/____ __:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                const fullDateOptions = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
                result = ControlsFunction.formatDate(date, fullDateOptions);
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                fixture.componentInstance.displayFormat = 'shortTime';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('1', inputElement, 11, 11);
                expect(inputElement.nativeElement.value).toEqual('__/__/____ 1_:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date = new Date(0, 0, 0, 1, 0, 0);
                const shortTimeOptions = { hour: 'numeric', minute: 'numeric', hour12: true };
                result = ControlsFunction.formatDate(date, shortTimeOptions);
                expect(removeUnicodeSpaces(inputElement.nativeElement.value)).toEqual(result);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                fixture.componentInstance.displayFormat = 'longTime';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('2', inputElement, 11, 11);
                expect(inputElement.nativeElement.value).toEqual('__/__/____ 2_:__:__:___');
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date = new Date(2000, 0, 1, 2, 0, 0);
                result = formatDate(date, 'longTime', 'en-US').normalize("NFKD");
                expect(removeUnicodeSpaces(inputElement.nativeElement.value)).toContain(result);
            });
            it('should be able to apply custom display format.', async () => {
                // default format
                const date = new Date(2003, 3, 5, 0, 0, 0, 0);
                fixture.componentInstance.date = new Date(2003, 3, 5, 0, 0, 0, 0);
                fixture.detectChanges();
                await fixture.whenStable();
                let result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);

                // custom format
                fixture.componentInstance.displayFormat = 'EEEE d MMMM y h:mm a';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('1', inputElement);
                date.setDate(15);
                result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);

                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date.setMonth(3);
                const shortTimeOptions = { hour: 'numeric', minute: 'numeric', hour12: true };
                const dateOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
                const resultDate = ControlsFunction.formatDate(date, dateOptions, 'en-GB').replace(/,/g, '');
                result = `${resultDate} ${ControlsFunction.formatDate(date, shortTimeOptions)}`;
                expect(inputElement.nativeElement.value).toEqual(result);
            });
            it('should convert dates correctly on paste when different display and input formats are set.', () => {
                // display format = input format
                let date = new Date(2020, 10, 10, 10, 10, 10);
                let inputDate = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 19);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual(inputDate);

                // display format != input format
                fixture.componentInstance.displayFormat = 'd/M/yy';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 19);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                const shortDateOptions = { day: 'numeric', month: 'numeric', year: '2-digit' };
                const result = ControlsFunction.formatDate(date, shortDateOptions, 'en-GB');
                expect(inputElement.nativeElement.value).toEqual(result);

                inputDate = '6/7/28';
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 19);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('');

                fixture.componentInstance.dateTimeFormat = 'd/M/yy';
                fixture.detectChanges();
                fixture.componentInstance.displayFormat = 'dd/MM/yyyy';
                fixture.detectChanges();

                // inputElement.triggerEventHandler('focus', {});
                // fixture.detectChanges();
                // UIInteractions.simulatePaste(inputDate, inputElement, 0, 19);
                // fixture.detectChanges();
                // inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                // fixture.detectChanges();
                // expect(inputElement.nativeElement.value).toEqual('__/__/__');

                date = new Date(2028, 7, 16, 0, 0, 0);
                inputDate = '16/07/28';
                const longDateOptions = { day: '2-digit', month: '2-digit', year: '2-digit' };
                inputDate = ControlsFunction.formatDate(date, longDateOptions, 'en-GB');
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 19);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                longDateOptions.year = 'numeric';
                inputDate = ControlsFunction.formatDate(date, longDateOptions, 'en-GB');
                expect(inputElement.nativeElement.value).toEqual(inputDate);
            });
            it('should clear input date on clear()', async () => {
                const date = new Date(2003, 3, 5);
                fixture.componentInstance.date = date;
                fixture.detectChanges();
                await fixture.whenStable();
                const result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);

                dateTimeEditorDirective.clear();
                expect(inputElement.nativeElement.value).toEqual('');
            });
            it('should move the caret to the start/end of the portion with CTRL + arrow left/right keys.', async () => {
                const date = new Date(2003, 4, 5);
                fixture.componentInstance.date = date;
                fixture.detectChanges();
                await fixture.whenStable();
                const result = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(result);

                const inputHTMLElement = inputElement.nativeElement as HTMLInputElement;
                inputHTMLElement.setSelectionRange(0, 0);
                fixture.detectChanges();

                UIInteractions.triggerEventHandlerKeyDown('ArrowRight', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(2);
                expect(inputHTMLElement.selectionEnd).toEqual(2);

                UIInteractions.triggerEventHandlerKeyDown('ArrowLeft', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(0);
                expect(inputHTMLElement.selectionEnd).toEqual(0);

                inputHTMLElement.setSelectionRange(8, 8);
                fixture.detectChanges();

                UIInteractions.triggerEventHandlerKeyDown('ArrowLeft', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(6);
                expect(inputHTMLElement.selectionEnd).toEqual(6);

                UIInteractions.triggerEventHandlerKeyDown('ArrowRight', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(10);
                expect(inputHTMLElement.selectionEnd).toEqual(10);

                UIInteractions.triggerEventHandlerKeyDown('ArrowRight', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(13);
                expect(inputHTMLElement.selectionEnd).toEqual(13);

                inputHTMLElement.setSelectionRange(15, 15);
                fixture.detectChanges();

                UIInteractions.triggerEventHandlerKeyDown('ArrowRight', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(16);
                expect(inputHTMLElement.selectionEnd).toEqual(16);

                UIInteractions.triggerEventHandlerKeyDown('ArrowLeft', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(14);
                expect(inputHTMLElement.selectionEnd).toEqual(14);

                UIInteractions.triggerEventHandlerKeyDown('ArrowRight', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(16);
                expect(inputHTMLElement.selectionEnd).toEqual(16);

                UIInteractions.triggerEventHandlerKeyDown('ArrowRight', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(19);
                expect(inputHTMLElement.selectionEnd).toEqual(19);

                UIInteractions.triggerEventHandlerKeyDown('ArrowLeft', inputElement, false, false, true);
                fixture.detectChanges();
                expect(inputHTMLElement.selectionStart).toEqual(17);
                expect(inputHTMLElement.selectionEnd).toEqual(17);
            });
            it('should not block the user from typing/pasting dates outside of min/max range', () => {
                fixture.componentInstance.minDate = '01/01/2000';
                fixture.componentInstance.maxDate = '31/12/2000';
                fixture.detectChanges();

                let date = new Date(2009, 10, 10, 10, 10, 10);
                let inputDate = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 19);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual(inputDate);

                dateTimeEditorDirective.clear();
                fixture.detectChanges();

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('27', inputElement, 8, 8);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                date = new Date(2027, 0, 1, 0, 0, 0);
                inputDate = ControlsFunction.formatDate(date, dateTimeOptions, 'en-GB').replace(/,/g, '').replace(/\./g, ':');
                expect(inputElement.nativeElement.value).toEqual(inputDate);
            });
            it('should be able to customize prompt char.', () => {
                fixture.componentInstance.promptChar = '.';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('../../.... ..:..:..:...');
            });
            it('should read the typed date with a prompt char that is also a literal of the format.', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yyyy';
                fixture.componentInstance.promptChar = '/';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();

                expect(inputElement.nativeElement.value).toEqual('//////////');
                expect(dateTimeEditorDirective.isValidMaskPattern()).toBe(true);

                UIInteractions.simulateTyping('2103202', inputElement);
                fixture.detectChanges();

                expect(inputElement.nativeElement.value).toEqual('21/03/202/');
                expect(dateTimeEditorDirective.isValidMaskPattern()).toBe(false);
                expect(dateTimeEditorDirective.value).toBeNull();

                // the literals of the format are not positions to fill
                UIInteractions.simulateTyping('0', inputElement, 9, 9);
                fixture.detectChanges();

                expect(inputElement.nativeElement.value).toEqual('21/03/2020');
                expect(dateTimeEditorDirective.isValidMaskPattern()).toBe(true);
                expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 2, 21));
            });
            it('should keep the text of the display format when the prompt char changes.', () => {
                // the prompt char is also a character of the shown time, which has the length and the literals of the mask
                fixture.componentInstance.dateTimeFormat = 'hh:mm tt';
                fixture.componentInstance.promptChar = 'M';
                fixture.detectChanges();
                dateTimeEditorDirective.value = new Date(2021, 3, 24, 9, 5);
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('09:05 AM');

                fixture.componentInstance.promptChar = '_';
                fixture.detectChanges();

                expect(inputElement.nativeElement.value).toEqual('09:05 AM');
            });
            it('should keep the text of a whole date when the prompt char changes on focus.', () => {
                fixture.componentInstance.dateTimeFormat = 'hh:mm tt';
                fixture.detectChanges();
                dateTimeEditorDirective.value = new Date(2021, 3, 24, 11, 5);
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('11:05 AM');

                // a letter and a digit of the time as the prompt char: each position of the time is filled
                for (const promptChar of ['M', '_', '1', '_']) {
                    fixture.componentInstance.promptChar = promptChar;
                    fixture.detectChanges();

                    expect(inputElement.nativeElement.value, promptChar).toEqual('11:05 AM');
                }
                expect(dateTimeEditorDirective.isValidMaskPattern()).toBe(true);

                // the time is still whole for the next edit
                UIInteractions.simulateTyping('0', inputElement, 1, 2);
                fixture.detectChanges();

                expect(inputElement.nativeElement.value).toEqual('10:05 AM');
                expect((dateTimeEditorDirective.value as Date).getHours()).toEqual(10);
                expect((dateTimeEditorDirective.value as Date).getMinutes()).toEqual(5);

                // a part of a time has unfilled positions, which move to the new prompt char
                dateTimeEditorDirective.clear();
                fixture.detectChanges();
                UIInteractions.simulateTyping('1', inputElement);
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('1_:__ __');

                fixture.componentInstance.promptChar = '*';
                fixture.detectChanges();

                expect(inputElement.nativeElement.value).toEqual('1*:** **');
                expect(dateTimeEditorDirective.value).toBeNull();
            });
            it('should read the typed date with a prompt char that is special in a regular expression.', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy hh:mm tt';
                fixture.detectChanges();

                // Of '[x]' only '[' is used, which alone is not a valid regular expression. '.' matches any character.
                for (const promptChar of ['[x]', '.']) {
                    fixture.componentInstance.promptChar = promptChar;
                    fixture.detectChanges();
                    inputElement.triggerEventHandler('focus', {});
                    fixture.detectChanges();

                    UIInteractions.simulateTyping('191208', inputElement);
                    fixture.detectChanges();

                    // the unfinished input is read on blur
                    inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                    fixture.detectChanges();
                    expect(dateTimeEditorDirective.value, promptChar).toEqual(new Date(2008, 11, 19));

                    // the 12-hour part of the mask is built again from the value
                    inputElement.triggerEventHandler('focus', {});
                    fixture.detectChanges();
                    expect(inputElement.nativeElement.value, promptChar).toEqual('19/12/08 12:00 AM');

                    dateTimeEditorDirective.clear();
                    inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                    fixture.detectChanges();
                }
            });
            it('should be en/disabled when the input is en/disabled.', async () => {
                vi.spyOn(dateTimeEditorDirective, 'setDisabledState');
                fixture.componentInstance.disabled = true;
                fixture.detectChanges();
                await fixture.whenStable();
                expect(dateTimeEditorDirective.setDisabledState).toHaveBeenCalledTimes(1);
                expect(dateTimeEditorDirective.setDisabledState).toHaveBeenCalledWith(true);

                fixture.componentInstance.disabled = false;
                fixture.detectChanges();
                await fixture.whenStable();
                expect(dateTimeEditorDirective.setDisabledState).toHaveBeenCalledTimes(2);
                expect(dateTimeEditorDirective.setDisabledState).toHaveBeenCalledWith(false);
            });
            it('should emit valueChange event on blur', () => {
                const newDate = new Date(2004, 11, 18);
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                vi.spyOn(dateTimeEditorDirective.valueChange, 'emit');

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('18124', inputElement);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();

                const options = { day: '2-digit', month: '2-digit', year: '2-digit' };
                const result = ControlsFunction.formatDate(newDate, options, 'en-GB');
                expect(inputElement.nativeElement.value).toEqual(result);
                expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledTimes(1);
                expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledWith(newDate);
            });
            it('should emit valueChange event after input is complete', () => {
                const newDate = new Date(2012, 11, 12);
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                vi.spyOn(dateTimeEditorDirective.valueChange, 'emit');
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('121212', inputElement);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledTimes(1);
                expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledWith(newDate);
            });
            it('should fire validationFailed when input date is outside date range.', () => {
                fixture.componentInstance.dateTimeFormat = 'dd-MM-yyyy';
                fixture.componentInstance.minDate = new Date(2020, 1, 20);
                fixture.componentInstance.maxDate = new Date(2020, 1, 25);
                fixture.detectChanges();
                vi.spyOn(dateTimeEditorDirective.validationFailed, 'emit');

                // date within the range
                let inputDate = '22-02-2020';
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 10);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual(inputDate);
                expect(dateTimeEditorDirective.validationFailed.emit).not.toHaveBeenCalled();

                // date > maxValue
                let oldDate = new Date(2020, 1, 22);
                let newDate = new Date(2020, 1, 26);
                inputDate = '26-02-2020';
                let args = { oldValue: oldDate, newValue: newDate, userInput: inputDate };
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 19);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual(inputDate);
                expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledTimes(1);
                expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledWith(args);

                // date < minValue
                oldDate = newDate;
                newDate = new Date(2020, 1, 12);
                inputDate = '12-02-2020';
                args = { oldValue: oldDate, newValue: newDate, userInput: inputDate };
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 19);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual(inputDate);
                expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledTimes(2);
                expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledWith(args);
            });
            it('should fire validationFailed when input date is invalid.', () => {
                fixture.componentInstance.dateTimeFormat = 'dd-MM-yyyy';
                fixture.componentInstance.minDate = new Date(2000, 1, 1);
                fixture.componentInstance.maxDate = new Date(2050, 1, 25);
                fixture.detectChanges();
                vi.spyOn(dateTimeEditorDirective.validationFailed, 'emit');

                // valid date
                let inputDate = '22-02-2020';
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 10);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual(inputDate);
                expect(dateTimeEditorDirective.validationFailed.emit).not.toHaveBeenCalled();

                // invalid date
                const oldDate = new Date(2020, 1, 22);
                inputDate = '99-99-2020';
                const args = { oldValue: oldDate, newValue: null, userInput: inputDate };
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 10);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('');
                expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledTimes(1);
                expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledWith(args);
            });
            it('should properly increment/decrement date-time portions on wheel', async () => {
                fixture.componentInstance.dateTimeFormat = 'dd-MM-yyyy';
                fixture.detectChanges();
                const today = new Date(2021, 12, 12);
                dateTimeEditorDirective.value = today;

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                dateTimeEditorDirective.nativeElement.setSelectionRange(1, 1);
                // typical wheel scrolls are 120px and the date-editor employs touchpad-friendly implementation
                // that accumulates to 50 before incrementing/decrementing
                // we'll test the behavior by doing two scrolls with the first one not expected to trigger a change
                inputElement.triggerEventHandler('wheel', new WheelEvent('wheel', { deltaY: 20 }));
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getDate()).toEqual(today.getDate());
                inputElement.triggerEventHandler('wheel', new WheelEvent('wheel', { deltaY: 40 }));
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getDate()).toEqual(today.getDate() - 1);
            });
            it('should properly set placeholder with inputFormat applied', () => {
                fixture.componentInstance.placeholder = 'Date:';
                fixture.detectChanges();
                expect(dateTimeEditorDirective.nativeElement.placeholder).toEqual('Date:');
            });
            it('should be able to switch placeholders at runtime', () => {
                let placeholder = 'Placeholder';
                fixture.componentInstance.placeholder = placeholder;
                fixture.detectChanges();
                expect(dateTimeEditorDirective.nativeElement.placeholder).toEqual(placeholder);

                placeholder = 'Placeholder1';
                fixture.componentInstance.placeholder = placeholder;
                fixture.detectChanges();
                expect(dateTimeEditorDirective.nativeElement.placeholder).toEqual(placeholder);

                // when an empty placeholder (incl. null, undefined) is provided, at run-time, we do not default to the inputFormat
                placeholder = '';
                fixture.componentInstance.placeholder = placeholder;
                fixture.detectChanges();
                expect(dateTimeEditorDirective.nativeElement.placeholder).toEqual(placeholder);
            });
            it('should convert correctly full-width characters after blur', () => {
                const fullWidthText = '１９１２０８';
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateCompositionEvent(fullWidthText, inputElement, 0, 8);
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('19/12/08');
            });
            it('should convert correctly full-width characters after enter', () => {
                const fullWidthText = '１３０９４８';
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateCompositionEvent(fullWidthText, inputElement, 0, 8, false);
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('13/09/48');
            });
            it('should convert correctly full-width characters on paste', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                const inputDate = '０７０５２０';
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 8);
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('07/05/20');
            });
            it('should convert typed digits of other numbering systems', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                // Arabic-Indic, Devanagari and Thai digits
                UIInteractions.simulateTyping('١٩१२๐๘', inputElement);
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('19/12/08');
                expect(dateTimeEditorDirective.value).toEqual(new Date(2008, 11, 19));
            });
            it('should convert pasted digits of other numbering systems', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste('٠٧٠٥٢٠', inputElement, 0, 8);
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('07/05/20');
                expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 4, 7));
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('07/05/20');
            });
            it('should reject a number that is not converted to a digit', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yy';
                fixture.detectChanges();
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                const validationFailed = vi.fn();
                dateTimeEditorDirective.validationFailed.subscribe(validationFailed);

                // a superscript, a fraction, a Roman numeral and the NKo digit two, a numbering system that is not converted
                for (const char of ['²', '½', 'Ⅷ', '߂']) {
                    UIInteractions.simulateTyping(char, inputElement);
                    fixture.detectChanges();
                    expect(inputElement.nativeElement.value, char).toEqual('__/__/__');
                }

                // the NKo text for 22/12/20: before, the day was read as 1
                UIInteractions.simulatePaste('߂߂߁߂߂߀', inputElement, 0, 8);
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('__/__/__');
                expect(dateTimeEditorDirective.value).toBeFalsy();

                UIInteractions.simulatePaste('²²1220', inputElement, 0, 8);
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual('__/__/__');
                expect(dateTimeEditorDirective.value).toBeFalsy();
                expect(validationFailed).not.toHaveBeenCalled();
            });
            it('should properly increment/decrement date-time portions with arrow up/down keys in shadow DOM', () => {
                fixture = TestBed.createComponent(IgxDateTimeEditorShadowDomComponent);
                fixture.detectChanges();

                fixture.componentInstance.dateTimeFormat = 'dd-MM-yyyy hh:mm:ss:SS';
                fixture.detectChanges();
                inputElement = fixture.debugElement.query(By.css('input'));
                dateTimeEditorDirective = inputElement.injector.get(IgxDateTimeEditorDirective);

                const today = new Date(2022, 5, 12, 14, 35, 12, 555);
                dateTimeEditorDirective.value = today;

                inputElement.nativeElement.focus();
                fixture.detectChanges();

                dateTimeEditorDirective.nativeElement.setSelectionRange(1, 1);
                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getDate()).toEqual(today.getDate() + 1);

                dateTimeEditorDirective.nativeElement.setSelectionRange(1, 1);
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getDate()).toEqual(today.getDate());

                dateTimeEditorDirective.nativeElement.setSelectionRange(4, 4);
                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getMonth()).toEqual(today.getMonth() + 1);

                dateTimeEditorDirective.nativeElement.setSelectionRange(4, 4);
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getMonth()).toEqual(today.getMonth());

                dateTimeEditorDirective.nativeElement.setSelectionRange(9, 9);
                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getFullYear()).toEqual(today.getFullYear() + 1);

                dateTimeEditorDirective.nativeElement.setSelectionRange(9, 9);
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getFullYear()).toEqual(today.getFullYear());

                dateTimeEditorDirective.nativeElement.setSelectionRange(12, 12);
                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getHours()).toEqual(today.getHours() + 1);

                dateTimeEditorDirective.nativeElement.setSelectionRange(12, 12);
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getHours()).toEqual(today.getHours());

                dateTimeEditorDirective.nativeElement.setSelectionRange(15, 15);
                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getMinutes()).toEqual(today.getMinutes() + 1);

                dateTimeEditorDirective.nativeElement.setSelectionRange(15, 15);
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getMinutes()).toEqual(today.getMinutes());

                dateTimeEditorDirective.nativeElement.setSelectionRange(18, 18);
                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getSeconds()).toEqual(today.getSeconds() + 1);

                dateTimeEditorDirective.nativeElement.setSelectionRange(18, 18);
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getSeconds()).toEqual(today.getSeconds());

                dateTimeEditorDirective.nativeElement.setSelectionRange(21, 21);
                UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getMilliseconds()).toEqual(today.getMilliseconds() + 1);

                dateTimeEditorDirective.nativeElement.setSelectionRange(21, 21);
                UIInteractions.triggerEventHandlerKeyDown('ArrowDown', inputElement, false, false, true);
                fixture.detectChanges();
                expect(dateTimeEditorDirective.value.getMilliseconds()).toEqual(today.getMilliseconds());
            });

            it('should update the displayed value on locale change when both inputFormat and displayFormat are set', () => {
                registerLocaleData(localeBg);
                dateTimeEditorDirective.inputFormat = 'dd/MM/yyyy';
                dateTimeEditorDirective.displayFormat = 'shortDate';
                dateTimeEditorDirective.value = new Date(2023, 1, 1);
                fixture.detectChanges();

                expect(inputElement.nativeElement.value.normalize('NFKC')).toBe('2/1/23');

                fixture.componentInstance.locale = 'bg-BG';
                fixture.detectChanges();

                expect(inputElement.nativeElement.value.normalize('NFKC')).toBe('1.02.23 г.');
            });

            describe('Undo / redo', () => {
                const focus = () => {
                    inputElement.triggerEventHandler('focus', {});
                    fixture.detectChanges();
                };
                const blur = () => {
                    inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                    fixture.detectChanges();
                };
                const undo = () => UIInteractions.triggerEventHandlerKeyDown('z', inputElement, false, false, true);
                const redo = () => UIInteractions.triggerEventHandlerKeyDown('y', inputElement, false, false, true);
                const setFormat = (inputFormat: string, displayFormat?: string) => {
                    fixture.componentInstance.dateTimeFormat = inputFormat;
                    fixture.componentInstance.displayFormat = displayFormat;
                    fixture.detectChanges();
                };

                it('should undo a typed date as a single step and redo it', () => {
                    setFormat('dd/MM/yyyy');
                    vi.spyOn(dateTimeEditorDirective.valueChange, 'emit');
                    focus();

                    UIInteractions.simulateTyping('18122004', inputElement);
                    expect(inputElement.nativeElement.value).toEqual('18/12/2004');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2004, 11, 18));
                    expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledTimes(1);

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('__/__/____');
                    expect(dateTimeEditorDirective.value).toBeNull();
                    expect(fixture.componentInstance.date).toBeNull();
                    expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledTimes(2);
                    expect(inputElement.nativeElement.selectionStart).toEqual(0);

                    redo();
                    expect(inputElement.nativeElement.value).toEqual('18/12/2004');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2004, 11, 18));
                    expect(fixture.componentInstance.date).toEqual(new Date(2004, 11, 18));
                    expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledTimes(3);
                });

                it('should undo each spin as a separate step and keep the parts that the input format hides', () => {
                    setFormat('dd/MM/yyyy');
                    dateTimeEditorDirective.value = new Date(2020, 5, 15, 14, 35, 12, 500);
                    focus();
                    expect(inputElement.nativeElement.value).toEqual('15/06/2020');

                    // the focus selects the whole text, so put the caret in the date part
                    inputElement.nativeElement.setSelectionRange(1, 1);
                    UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement);
                    UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement);
                    UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement);
                    expect(inputElement.nativeElement.value).toEqual('18/06/2020');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('17/06/2020');
                    // the text alone would bring the time back as 00:00:00
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 17, 14, 35, 12, 500));

                    undo();
                    undo();
                    expect(inputElement.nativeElement.value).toEqual('15/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 15, 14, 35, 12, 500));

                    // nothing more to undo
                    undo();
                    expect(inputElement.nativeElement.value).toEqual('15/06/2020');

                    redo();
                    expect(inputElement.nativeElement.value).toEqual('16/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 16, 14, 35, 12, 500));
                });

                it('should restore an incomplete text without a value and then the date before it', () => {
                    const date = new Date(2020, 5, 15);
                    setFormat('dd/MM/yyyy');
                    dateTimeEditorDirective.value = date;
                    focus();

                    // replace the whole date, then continue in the month part
                    UIInteractions.simulateTyping('1', inputElement, 0, 10);
                    UIInteractions.simulateTyping('2', inputElement, 3, 3);
                    expect(inputElement.nativeElement.value).toEqual('1_/2_/____');
                    expect(dateTimeEditorDirective.value).toBeNull();

                    vi.spyOn(dateTimeEditorDirective.valueChange, 'emit');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('1_/__/____');
                    expect(dateTimeEditorDirective.value).toBeNull();
                    // as while typing, an incomplete date does not emit
                    expect(dateTimeEditorDirective.valueChange.emit).not.toHaveBeenCalled();
                    expect(inputElement.nativeElement.selectionStart).toEqual(3);

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('15/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(date);
                    expect(fixture.componentInstance.date).toEqual(date);
                    expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledTimes(1);
                    expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledWith(date);
                    expect(inputElement.nativeElement.selectionStart).toEqual(0);
                    expect(inputElement.nativeElement.selectionEnd).toEqual(10);
                });

                it('should emit validationFailed when an invalid date is restored', () => {
                    setFormat('dd/MM/yy');
                    vi.spyOn(dateTimeEditorDirective.validationFailed, 'emit');
                    focus();

                    UIInteractions.simulateTyping('333333', inputElement);
                    expect(inputElement.nativeElement.value).toEqual('33/33/33');
                    expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledTimes(1);

                    UIInteractions.simulateTyping('1', inputElement, 0, 8);
                    expect(inputElement.nativeElement.value).toEqual('1_/__/__');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('33/33/33');
                    expect(dateTimeEditorDirective.value).toBeNull();
                    expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledTimes(2);
                });

                it('should undo an IME composition as a single step', () => {
                    setFormat('dd/MM/yyyy');
                    focus();

                    UIInteractions.simulateCompositionEvent('18122004', inputElement, 0, 0, false);
                    expect(inputElement.nativeElement.value).toEqual('18/12/2004');
                    undo();
                    expect(inputElement.nativeElement.value).toEqual('__/__/____');
                    expect(dateTimeEditorDirective.value).toBeNull();
                });

                it('should keep the history after a blur and a refocus with a different display format', () => {
                    setFormat('dd/MM/yyyy', 'longDate');
                    focus();

                    UIInteractions.simulateTyping('18122004', inputElement);
                    blur();
                    expect(inputElement.nativeElement.value).toEqual('December 18, 2004');
                    focus();
                    expect(inputElement.nativeElement.value).toEqual('18/12/2004');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('__/__/____');
                    expect(dateTimeEditorDirective.value).toBeNull();

                    redo();
                    expect(inputElement.nativeElement.value).toEqual('18/12/2004');
                });

                it('should drop the history when the blur completes an incomplete date', () => {
                    setFormat('dd/MM/yyyy');
                    focus();

                    UIInteractions.simulateTyping('18', inputElement);
                    expect(inputElement.nativeElement.value).toEqual('18/__/____');
                    blur();
                    focus();
                    const completed = inputElement.nativeElement.value;
                    expect(completed).not.toContain('_');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual(completed);
                });

                it('should drop the history when the value is set from outside', () => {
                    setFormat('dd/MM/yyyy');
                    focus();

                    UIInteractions.simulateTyping('18122004', inputElement);
                    undo();
                    expect(inputElement.nativeElement.value).toEqual('__/__/____');

                    // only a redo step is left when the new value comes, e.g. from the calendar of a picker
                    dateTimeEditorDirective.value = new Date(2010, 0, 1);
                    fixture.detectChanges();
                    expect(inputElement.nativeElement.value).toEqual('01/01/2010');

                    redo();
                    expect(inputElement.nativeElement.value).toEqual('01/01/2010');
                    undo();
                    expect(inputElement.nativeElement.value).toEqual('01/01/2010');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2010, 0, 1));
                });

                it('should drop the history when a different date with the same text is set from outside', () => {
                    setFormat('dd/MM/yyyy');
                    dateTimeEditorDirective.value = new Date(2020, 5, 15, 10, 0);
                    focus();
                    inputElement.nativeElement.setSelectionRange(1, 1);

                    // through the value
                    UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement);
                    expect(inputElement.nativeElement.value).toEqual('16/06/2020');
                    dateTimeEditorDirective.value = new Date(2020, 5, 16, 18, 30);
                    expect(inputElement.nativeElement.value).toEqual('16/06/2020');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('16/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 16, 18, 30));

                    // through the form control, with the instance that the editor holds
                    UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement);
                    expect(inputElement.nativeElement.value).toEqual('17/06/2020');
                    const current = dateTimeEditorDirective.value as Date;
                    current.setHours(20, 0);
                    dateTimeEditorDirective.writeValue(current);
                    expect(inputElement.nativeElement.value).toEqual('17/06/2020');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('17/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 17, 20, 0));
                });

                it('should keep the history when the same date is set again from outside', () => {
                    setFormat('dd/MM/yyyy');
                    dateTimeEditorDirective.value = new Date(2020, 5, 15, 10, 0);
                    focus();
                    inputElement.nativeElement.setSelectionRange(1, 1);

                    UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement);
                    // an application that keeps its own copy of the value writes it back
                    dateTimeEditorDirective.value = new Date(2020, 5, 16, 10, 0);
                    dateTimeEditorDirective.writeValue(new Date(2020, 5, 16, 10, 0));

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('15/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 15, 10, 0));
                });

                it('should restore the time that typing over a part of the date has dropped', () => {
                    setFormat('dd/MM/yyyy');
                    dateTimeEditorDirective.value = new Date(2020, 5, 15, 14, 35);
                    focus();

                    // the first character is the same as the one it replaces, so the text does not change yet
                    UIInteractions.simulateTyping('16', inputElement, 0, 0);
                    expect(inputElement.nativeElement.value).toEqual('16/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 16));

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('15/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 15, 14, 35));

                    // nothing more to undo: it was a single step
                    undo();
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 15, 14, 35));

                    redo();
                    expect(inputElement.nativeElement.value).toEqual('16/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 16));
                });

                it('should drop the history when a spin changes the date while the input is not focused', () => {
                    setFormat('dd/MM/yyyy');
                    dateTimeEditorDirective.value = new Date(2020, 5, 15, 10, 0);
                    focus();
                    inputElement.nativeElement.setSelectionRange(1, 1);
                    UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement);
                    blur();

                    // the hours are not in the input format, so the text stays the same
                    dateTimeEditorDirective.increment(DatePart.Hours);
                    focus();
                    expect(inputElement.nativeElement.value).toEqual('16/06/2020');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('16/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 16, 11, 0));
                });

                it('should record an edit that changes only a part that the input format hides', () => {
                    vi.useFakeTimers({ toFake: ['Date'] });
                    try {
                        vi.setSystemTime(new Date(2024, 5, 15, 14, 35, 12, 500));
                        setFormat('dd/MM/yyyy');
                        dateTimeEditorDirective.value = new Date(2024, 5, 15, 8, 0);
                        focus();
                        inputElement.nativeElement.setSelectionRange(1, 1);

                        // the current date and time: the same day, another time
                        UIInteractions.triggerEventHandlerKeyDown(';', inputElement, false, false, true);
                        expect(inputElement.nativeElement.value).toEqual('15/06/2024');
                        expect(dateTimeEditorDirective.value).toEqual(new Date(2024, 5, 15, 14, 35, 12, 500));

                        undo();
                        expect(inputElement.nativeElement.value).toEqual('15/06/2024');
                        expect(dateTimeEditorDirective.value).toEqual(new Date(2024, 5, 15, 8, 0));

                        redo();
                        expect(dateTimeEditorDirective.value).toEqual(new Date(2024, 5, 15, 14, 35, 12, 500));

                        // such an edit also discards the steps that could be redone
                        undo();
                        vi.setSystemTime(new Date(2024, 5, 15, 20, 0));
                        UIInteractions.triggerEventHandlerKeyDown(';', inputElement, false, false, true);
                        redo();
                        expect(dateTimeEditorDirective.value).toEqual(new Date(2024, 5, 15, 20, 0));
                    } finally {
                        vi.useRealTimers();
                    }
                });

                it('should drop the history when the input format changes, but not when the display format is set again', () => {
                    setFormat('dd/MM/yyyy', 'longDate');
                    focus();
                    UIInteractions.simulateTyping('18122004', inputElement);

                    dateTimeEditorDirective.displayFormat = 'longDate';
                    undo();
                    expect(inputElement.nativeElement.value).toEqual('__/__/____');
                    redo();
                    expect(inputElement.nativeElement.value).toEqual('18/12/2004');

                    // both formats produce the same mask
                    setFormat('MM/dd/yyyy', 'longDate');
                    expect(dateTimeEditorDirective.mask).toEqual('00/00/0000');
                    expect(inputElement.nativeElement.value).toEqual('12/18/2004');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('12/18/2004');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2004, 11, 18));
                });

                it('should keep typing after a spin as a separate step', () => {
                    setFormat('dd/MM/yyyy');
                    dateTimeEditorDirective.value = new Date(2020, 5, 15);
                    focus();

                    UIInteractions.triggerEventHandlerKeyDown('ArrowUp', inputElement);
                    fixture.detectChanges();
                    UIInteractions.simulateTyping('2', inputElement, 0, 0);
                    expect(inputElement.nativeElement.value).toEqual('26/06/2020');

                    undo();
                    expect(inputElement.nativeElement.value).toEqual('16/06/2020');
                    undo();
                    expect(inputElement.nativeElement.value).toEqual('15/06/2020');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2020, 5, 15));
                });

                it('should handle the undo and redo commands that do not come from the keyboard', () => {
                    setFormat('dd/MM/yyyy');
                    focus();
                    UIInteractions.simulateTyping('18122004', inputElement);

                    const undoCommand = { inputType: 'historyUndo', cancelable: true, preventDefault: vi.fn() };
                    inputElement.triggerEventHandler('beforeinput', undoCommand);
                    expect(undoCommand.preventDefault).toHaveBeenCalledTimes(1);
                    expect(inputElement.nativeElement.value).toEqual('__/__/____');
                    expect(dateTimeEditorDirective.value).toBeNull();

                    // where `beforeinput` cannot be canceled the command arrives as an input event
                    vi.spyOn(dateTimeEditorDirective.valueChange, 'emit');
                    inputElement.triggerEventHandler('input', { target: inputElement.nativeElement, inputType: 'historyRedo' });
                    expect(inputElement.nativeElement.value).toEqual('18/12/2004');
                    expect(dateTimeEditorDirective.value).toEqual(new Date(2004, 11, 18));
                    expect(dateTimeEditorDirective.valueChange.emit).toHaveBeenCalledTimes(1);
                });
            });
        });

        describe('Form control tests: ', () => {
            let form: UntypedFormGroup;
            beforeEach(async () => {
                await TestBed.configureTestingModule({
                    imports: [
                        NoopAnimationsModule,
                        IgxDateTimeEditorFormComponent
                    ]
                }).compileComponents();
            });
            beforeEach(() => {
                fixture = TestBed.createComponent(IgxDateTimeEditorFormComponent);
                fixture.detectChanges();
                form = fixture.componentInstance.reactiveForm;
                inputElement = fixture.debugElement.query(By.css('input'));
                dateTimeEditorDirective = inputElement.injector.get(IgxDateTimeEditorDirective);
            });
            it('should validate properly when used as form control.', () => {
                vi.spyOn(dateTimeEditorDirective.validationFailed, 'emit');
                const dateEditor = form.controls['dateEditor'];
                const inputDate = '99-99-9999';

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 10);
                fixture.detectChanges();
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();

                expect(inputElement.nativeElement.value).toEqual('');
                expect(form.valid).toBeFalsy();
                expect(dateEditor.valid).toBeFalsy();
                expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledTimes(1);
                // expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledWith(args);
            });
            it('should validate properly min/max value when used as form control.', () => {
                fixture.componentInstance.minDate = new Date(2020, 2, 20);
                fixture.componentInstance.maxDate = new Date(2020, 2, 25);
                vi.spyOn(dateTimeEditorDirective.validationFailed, 'emit');
                const dateEditor = form.controls['dateEditor'];

                let inputDate = '21-03-2020';
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 10);
                fixture.detectChanges();
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual(inputDate);
                expect(form.valid).toBeTruthy();
                expect(dateEditor.valid).toBeTruthy();
                expect(dateTimeEditorDirective.validationFailed.emit).not.toHaveBeenCalled();

                inputDate = '21-02-2020';
                const args = { oldValue: new Date(2020, 2, 21), newValue: new Date(2020, 1, 21), userInput: inputDate };
                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulatePaste(inputDate, inputElement, 0, 10);
                fixture.detectChanges();
                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();
                expect(inputElement.nativeElement.value).toEqual(inputDate);
                expect(form.valid).toBeFalsy();
                expect(dateEditor.valid).toBeFalsy();
                expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledTimes(1);
                expect(dateTimeEditorDirective.validationFailed.emit).toHaveBeenCalledWith(args);
            });
            it('should not add the mask error for a part of a date', () => {
                const dateEditor = form.controls['dateEditor'];

                inputElement.triggerEventHandler('focus', {});
                fixture.detectChanges();
                UIInteractions.simulateTyping('21', inputElement);
                fixture.detectChanges();

                // a part of a date is not a value, so only the validators of the value answer
                expect(inputElement.nativeElement.value).toEqual('21-__-____');
                expect(dateTimeEditorDirective.isValidMaskPattern()).toBe(false);
                expect(dateEditor.errors).toEqual({ required: true });

                UIInteractions.simulatePaste('21-03-2020', inputElement, 0, 10);
                fixture.detectChanges();

                expect(dateTimeEditorDirective.isValidMaskPattern()).toBe(true);
                expect(dateEditor.errors).toBeNull();

                inputElement.triggerEventHandler('blur', { target: inputElement.nativeElement });
                fixture.detectChanges();

                expect(dateTimeEditorDirective.isValidMaskPattern()).toBe(true);
                expect(dateEditor.errors).toBeNull();
            });
            it('should properly submit values when used as a form control', () => {
                const inputDate = '09-04-2020';
                expect(form.valid).toBeFalsy();
                form.controls['dateEditor'].setValue(inputDate);
                expect(form.valid).toBeTruthy();

                let result: string;
                fixture.componentInstance.submitted.subscribe((value) => result = value);
                fixture.componentInstance.submit();
                expect(result).toBe(inputDate);
            });
            it('should default to inputFormat as placeholder if none is provided', () => {
                fixture.componentInstance.dateTimeFormat = 'dd/MM/yyyy';
                fixture.detectChanges();
                expect(dateTimeEditorDirective.nativeElement.placeholder).toEqual('dd/MM/yyyy');
            });
        });
    });
});

@Component({
    template: `
    <igx-input-group>
        <input igxInput [igxDateTimeEditor]="'dd/MM/yyyy'" [value]="date"/>
    </igx-input-group>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxInputGroupComponent, IgxInputDirective, IgxDateTimeEditorDirective]
})
export class IgxDateTimeEditorBaseTestComponent {
    @ViewChild(IgxDateTimeEditorDirective)
    public dateEditor: IgxDateTimeEditorDirective;
    public date = new Date(2009, 10, 9);
}

@Component({
    template: `
    <igx-input-group #igxInputGroup>
        <input type="text" igxInput [disabled]="disabled" [readonly]="readonly" [locale]="locale"
            [igxDateTimeEditor]="dateTimeFormat" [displayFormat]="displayFormat" [placeholder]="placeholder"
            [(ngModel)]="date" [minValue]="minDate" [maxValue]="maxDate" [promptChar]="promptChar"/>
    </igx-input-group>

    <input [(ngModel)]="placeholder" />
`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxInputGroupComponent, IgxInputDirective, IgxDateTimeEditorDirective, FormsModule]
})
export class IgxDateTimeEditorSampleComponent {
    @ViewChild('igxInputGroup', { static: true })
    public igxInputGroup: IgxInputGroupComponent;
    public date: Date;
    public dateTimeFormat = 'dd/MM/yyyy HH:mm:ss:SSS';
    public displayFormat: string;
    public minDate: string | Date;
    public maxDate: string | Date;
    public promptChar = '_';
    public disabled = false;
    public readonly = false;
    public placeholder = null;
    public locale = 'en-US';
}

@Component({
    template: `
<form (ngSubmit)="submit()" [formGroup]="reactiveForm">
    <igx-input-group>
        <input formControlName="dateEditor" type="text"
        igxInput [igxDateTimeEditor]="dateTimeFormat" [minValue]="minDate" [maxValue]="maxDate"/>
    </igx-input-group>
</form>
`,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxInputGroupComponent, IgxInputDirective, IgxDateTimeEditorDirective, ReactiveFormsModule]
})
class IgxDateTimeEditorFormComponent {
    @ViewChild('dateEditor', { read: IgxInputDirective, static: true })
    public formInput: IgxInputDirective;
    @Output()
    public submitted = new EventEmitter<any>();
    public reactiveForm: UntypedFormGroup;
    public dateTimeFormat = 'dd-MM-yyyy';
    public minDate: Date;
    public maxDate: Date;

    constructor() {
        const fb = inject(UntypedFormBuilder);

        this.reactiveForm = fb.group({
            dateEditor: ['', Validators.required]
        });
    }

    public submit() {
        if (this.reactiveForm.valid) {
            this.submitted.emit(this.reactiveForm.value.dateEditor);
        }
    }
}

@Component({
    template: `
        <igx-input-group>
            <label igxLabel>Choose Date</label>
            <input type="text" igxInput [igxDateTimeEditor]="dateTimeFormat"/>
        </igx-input-group>`,
    encapsulation: ViewEncapsulation.ShadowDom,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxInputGroupComponent, IgxInputDirective, IgxDateTimeEditorDirective]
})
export class IgxDateTimeEditorShadowDomComponent {
    public dateTimeFormat = 'dd/MM/yyyy hh:mm:ss:SSS';
}
