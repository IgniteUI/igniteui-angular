import { describe, it, expect } from 'vitest';
import { MaskOptions, MaskParsingService, normalizePrompt } from './mask-parsing.service';

describe('MaskParsingService', () => {
    const parser = new MaskParsingService();
    const options = (format: string): MaskOptions => ({ format, promptChar: '_' });

    describe('astral characters', () => {
        // U+1F600, U+20BB7 (a letter) and U+1D7D9 (a decimal digit) take two UTF-16 code units each.
        const astral = ['😀', '𠮷', '𝟙'];

        it('should reject an astral character in replaceInMask and keep the mask length', () => {
            expect(parser.replaceInMask('___', '😀', options('CCC'), 0, 0)).toEqual({ value: '___', end: 0 });
        });

        it('should reject an astral character for each mask flag', () => {
            for (const flag of 'aACL09#&?') {
                for (const char of astral) {
                    expect(parser.replaceInMask('_', char, options(flag), 0, 0), `${char} in ${flag}`)
                        .toEqual({ value: '_', end: 0 });
                    expect(parser.applyMask(char, options(flag)), `${char} in ${flag}`).toEqual('_');
                }
            }
        });

        it('should reject a lone surrogate', () => {
            expect(parser.replaceInMask('___', '\uD83D', options('CCC'), 0, 0)).toEqual({ value: '___', end: 0 });
            expect(parser.replaceInMask('___', '\uDE00', options('CCC'), 0, 0)).toEqual({ value: '___', end: 0 });
        });

        it('should keep the selected text when an astral character replaces it', () => {
            expect(parser.replaceInMask('abc', '😀', options('CCC'), 0, 3)).toEqual({ value: 'abc', end: 0 });
        });

        it('should stop at an astral character as at any other invalid character', () => {
            const replaced = parser.replaceInMask('(__) __', 'ab😀cd', options('(CC) CC'), 0, 0);

            expect(replaced).toEqual({ value: '(ab) __', end: 3 });
            expect(replaced.value.length).toEqual(7);
        });

        it('should leave a prompt for an astral character in applyMask', () => {
            expect(parser.applyMask('😀ab', options('CCC'))).toEqual('_ab');
            expect(parser.applyMask('a😀b', options('(CC) C'))).toEqual('(a_) b');
            expect(parser.applyMask('😀😀😀', options('CC-C'))).toEqual('__-_');
            // a raw value with the length of the mask still takes one position for the astral character
            expect(parser.applyMask('😀a', options('CCC'))).toEqual('_a_');
        });

        it('should still accept characters of one code unit', () => {
            expect(parser.replaceInMask('___', '中я❤', options('CCC'), 0, 0)).toEqual({ value: '中я❤', end: 3 });
            expect(parser.applyMask('中я❤', options('CCC'))).toEqual('中я❤');
        });
    });

    describe('normalizePrompt', () => {
        it('should use the first character of the prompt', () => {
            expect(normalizePrompt('*', '_')).toEqual('*');
            expect(normalizePrompt('* @#', '_')).toEqual('*');
        });

        it('should keep the current prompt for a mask flag', () => {
            for (const flag of 'aACL09#&?') {
                expect(normalizePrompt(flag, '_'), flag).toEqual('_');
                expect(normalizePrompt(`${flag}*`, '-'), `${flag}*`).toEqual('-');
            }
        });

        it('should keep the current prompt for an astral character or a lone surrogate', () => {
            for (const char of ['😀', '𝟙', '\uD83D', '\uDE00']) {
                expect(normalizePrompt(char, '_'), char).toEqual('_');
            }
        });

        it('should keep the current prompt for an empty prompt', () => {
            expect(normalizePrompt('', '*')).toEqual('*');
            expect(normalizePrompt(null, '*')).toEqual('*');
            expect(normalizePrompt(undefined, '*')).toEqual('*');
        });
    });

    describe('digits of other numbering systems', () => {
        // The code point of the digit zero in each numbering system that is converted to ASCII.
        const zeros: [string, number][] = [
            ['ASCII', 0x0030],
            ['Arabic-Indic', 0x0660],
            ['Extended Arabic-Indic', 0x06f0],
            ['Devanagari', 0x0966],
            ['Bengali', 0x09e6],
            ['Gurmukhi', 0x0a66],
            ['Gujarati', 0x0ae6],
            ['Oriya', 0x0b66],
            ['Telugu', 0x0c66],
            ['Kannada', 0x0ce6],
            ['Malayalam', 0x0d66],
            ['Thai', 0x0e50],
            ['Lao', 0x0ed0],
            ['Tibetan', 0x0f20],
            ['Myanmar', 0x1040],
            ['Khmer', 0x17e0],
            ['Mongolian', 0x1810],
            ['Full-width', 0xff10]
        ];
        const digitsOf = (zero: number) => Array.from({ length: 10 }, (_, i) => String.fromCharCode(zero + i)).join('');

        it('should convert the digits of each numbering system to ASCII in replaceInMask', () => {
            for (const [name, zero] of zeros) {
                expect(parser.replaceInMask('__________', digitsOf(zero), options('0000000000'), 0, 0), name)
                    .toEqual({ value: '0123456789', end: 10 });
            }
        });

        it('should convert the digits of each numbering system to ASCII in applyMask', () => {
            for (const [name, zero] of zeros) {
                expect(parser.applyMask(digitsOf(zero), options('0000000000')), name).toEqual('0123456789');
            }
        });

        it('should apply the mask to Arabic-Indic digits', () => {
            expect(parser.applyMask('٣٤٥', options('000'))).toEqual('345');
        });

        it('should convert digits of mixed numbering systems', () => {
            expect(parser.replaceInMask('________', '12٣٤५६７8', options('00000000'), 0, 0))
                .toEqual({ value: '12345678', end: 8 });
            expect(parser.applyMask('१२৩৪५६७८', options('00000000'))).toEqual('12345678');
        });

        it('should keep the literals of the mask', () => {
            expect(parser.replaceInMask('(___) ___-____', '५५५१२३४५६७', options('(000) 000-0000'), 0, 0))
                .toEqual({ value: '(555) 123-4567', end: 14 });
            expect(parser.applyMask('५५५१२३४५६७', options('(000) 000-0000'))).toEqual('(555) 123-4567');
            expect(parser.replaceInMask('___-___', '१२', options('000-000'), 0, 0)).toEqual({ value: '12_-___', end: 2 });
        });

        it('should replace only the selected positions', () => {
            expect(parser.replaceInMask('1234', '٩', options('0000'), 1, 2)).toEqual({ value: '1934', end: 2 });
        });

        it('should accept the digits in each flag that takes a digit', () => {
            for (const flag of '09#Aa') {
                expect(parser.replaceInMask('_', '٣', options(flag), 0, 0), flag).toEqual({ value: '3', end: 1 });
                expect(parser.applyMask('٣', options(flag)), flag).toEqual('3');
            }

            expect(parser.replaceInMask('____', '+१२३', options('####'), 0, 0)).toEqual({ value: '+123', end: 4 });
            expect(parser.replaceInMask('___-___', 'ABC१२३', options('AAA-000'), 0, 0)).toEqual({ value: 'ABC-123', end: 7 });
            expect(parser.replaceInMask('_____', '१ ２ ٣', options('99999'), 0, 0)).toEqual({ value: '1 2 3', end: 5 });
        });

        it('should convert the digits in the flags that take any character', () => {
            for (const flag of 'C&') {
                expect(parser.replaceInMask('_', '٣', options(flag), 0, 0), flag).toEqual({ value: '3', end: 1 });
                expect(parser.applyMask('٣', options(flag)), flag).toEqual('3');
            }
        });

        it('should reject the digits in the flags that take only letters', () => {
            for (const flag of 'L?') {
                expect(parser.replaceInMask('_', '٣', options(flag), 0, 0), flag).toEqual({ value: '_', end: 0 });
                expect(parser.applyMask('٣', options(flag)), flag).toEqual('_');
            }
        });

        it('should keep the characters that are not digits', () => {
            expect(parser.replaceInMask('____-____', 'Тест५५५५', options('LLLL-0000'), 0, 0))
                .toEqual({ value: 'Тест-5555', end: 9 });
            expect(parser.applyMask('Тест५५५५', options('LLLL-0000'))).toEqual('Тест-5555');
        });

        it('should accept a number that has no ASCII digit and keep it as it is', () => {
            // A superscript, a fraction, a Roman numeral and the NKo digit three, a numbering system that is not converted.
            for (const char of ['²', '½', 'Ⅷ', '߃']) {
                expect(parser.replaceInMask('_', char, options('0'), 0, 0), char).toEqual({ value: char, end: 1 });
                expect(parser.applyMask(char, options('0')), char).toEqual(char);
            }
        });

        it('should still reject a letter in a digit position', () => {
            expect(parser.replaceInMask('___', 'a', options('000'), 0, 0)).toEqual({ value: '___', end: 0 });
            expect(parser.applyMask('a٣b', options('000'))).toEqual('_3_');
        });

        it('should keep a literal that is a digit of another numbering system', () => {
            expect(parser.applyMask('٣12', options('٣00'))).toEqual('٣12');
            expect(parser.applyMask('12', options('٣00'))).toEqual('٣12');
            expect(parser.replaceInMask('٣__', '٣12', options('٣00'), 0, 0)).toEqual({ value: '٣12', end: 3 });
        });

        it('should convert a digit in an editable position when the mask has it as a literal', () => {
            expect(parser.replaceInMask('٣__', '٣', options('٣00'), 1, 1)).toEqual({ value: '٣3_', end: 2 });
        });

        it('should handle a converted digit as its ASCII digit when the mask has that digit as a literal', () => {
            expect(parser.applyMask('٣12', options('300'))).toEqual(parser.applyMask('312', options('300')));
            expect(parser.replaceInMask('3__', '٣12', options('300'), 0, 0))
                .toEqual(parser.replaceInMask('3__', '312', options('300'), 0, 0));
        });

        it('should keep a prompt character that is a digit of another numbering system', () => {
            const arabicZeroPrompt: MaskOptions = { format: '000', promptChar: '٠' };

            expect(parser.applyMask('1٠٠', arabicZeroPrompt)).toEqual('1٠٠');
            expect(parser.replaceInMask('٠٠٠', '1٠٠', arabicZeroPrompt, 0, 0)).toEqual({ value: '1٠٠', end: 3 });
            // the other digits of the same numbering system are still converted
            expect(parser.applyMask('1٢٣', arabicZeroPrompt)).toEqual('123');
            expect(parser.replaceInMask('٠٠٠', '1٢٣', arabicZeroPrompt, 0, 0)).toEqual({ value: '123', end: 3 });
        });

        it('should reject a number that has no ASCII digit with asciiDigitsOnly', () => {
            const asciiOnly = (format: string): MaskOptions => ({ format, promptChar: '_', asciiDigitsOnly: true });

            for (const flag of '09#Aa') {
                for (const char of ['²', '½', 'Ⅷ', '߃']) {
                    expect(parser.replaceInMask('_', char, asciiOnly(flag), 0, 0), `${char} in ${flag}`)
                        .toEqual({ value: '_', end: 0 });
                    expect(parser.applyMask(char, asciiOnly(flag)), `${char} in ${flag}`).toEqual('_');
                }
            }
        });

        it('should still convert the digits of other numbering systems with asciiDigitsOnly', () => {
            const asciiOnly: MaskOptions = { format: '00/00/00', promptChar: '_', asciiDigitsOnly: true };

            expect(parser.replaceInMask('__/__/__', '٠٧०५２０', asciiOnly, 0, 0)).toEqual({ value: '07/05/20', end: 8 });
            expect(parser.applyMask('٠٧०५２０', asciiOnly)).toEqual('07/05/20');
            // the mask stops at the number that is not converted
            expect(parser.replaceInMask('__/__/__', '٠٧²٥', asciiOnly, 0, 0)).toEqual({ value: '07/__/__', end: 2 });
        });

        it('should return the empty mask for no value', () => {
            expect(parser.applyMask('', options('00-00'))).toEqual('__-__');
            expect(parser.applyMask(null!, options('00-00'))).toEqual('__-__');
            expect(parser.replaceInMask('____', '', options('0000'), 0, 0)).toEqual({ value: '____', end: 0 });
        });
    });

    describe('literals by position', () => {
        const phone = options('+1 (000) 000-0000');
        const text = options('CCC-CCC');

        it('should keep a character that equals a literal in the parsed value', () => {
            expect(parser.parseValueFromMask('+1 (555) 123-4567', phone)).toEqual('5551234567');
            expect(parser.parseValueFromMask('a-b-___', text)).toEqual('a-b');
        });

        it('should keep a character that equals a literal when the mask is applied to a raw value', () => {
            expect(parser.applyMask('5551234567', phone)).toEqual('+1 (555) 123-4567');
            expect(parser.applyMask('a-b', text)).toEqual('a-b-___');
        });

        it('should keep the positions of a text that already has the mask', () => {
            expect(parser.applyMask('+1 (555) 123-4567', phone)).toEqual('+1 (555) 123-4567');
            expect(parser.applyMask('+1 (_1_) 1__-___1', phone)).toEqual('+1 (_1_) 1__-___1');
        });

        it('should read a value that does not have the whole mask as a raw value', () => {
            // too short for the mask `00/00`, so the `/` is a character of the value and not a literal
            expect(parser.applyMask('12/3', options('00/00'))).toEqual('12/_3');
            expect(parser.parseValueFromMask('12/3', options('00/00'))).toEqual('12/3');
        });
    });

    describe('isValidString', () => {
        it('should require a character that fits in each position of a required flag', () => {
            // each required flag, with a character that fits it and a character that does not
            const flags: [string, string, string][] = [
                ['0', '5', 'a'],
                ['#', '-', 'a'],
                ['L', 'a', '5'],
                ['A', 'a', ' '],
                ['&', '%', ' ']
            ];

            for (const [flag, valid, invalid] of flags) {
                expect(parser.isValidString(valid, options(flag)), `${flag} with ${valid}`).toBe(true);
                expect(parser.isValidString(invalid, options(flag)), `${flag} with ${invalid}`).toBe(false);
                expect(parser.isValidString('_', options(flag)), `${flag} with the prompt`).toBe(false);
                expect(parser.isValidString('', options(flag)), `${flag} with no text`).toBe(false);
            }
        });

        it('should not require the positions of the optional flags', () => {
            for (const flag of ['9', 'a', '?', 'C']) {
                expect(parser.isValidString('_', options(flag)), flag).toBe(true);
            }
        });

        it('should read the text by position and skip the literals', () => {
            const phone = options('+1 (000) 000-0000');

            expect(parser.isValidString('+1 (555) 123-4567', phone)).toBe(true);
            expect(parser.isValidString('+1 (555) 12_-4567', phone)).toBe(false);

            // an escaped flag is a literal
            expect(parser.isValidString('0_', options('\\09'))).toBe(true);
            expect(parser.isValidString('L1', options('\\L0'))).toBe(true);
            expect(parser.isValidString('L_', options('\\L0'))).toBe(false);
        });

        it('should use the prompt character and the digit rule of the options', () => {
            expect(parser.isValidString('*', { format: '&', promptChar: '*' })).toBe(false);
            expect(parser.isValidString('_', { format: '&', promptChar: '*' })).toBe(true);

            expect(parser.isValidString('²', options('0'))).toBe(true);
            expect(parser.isValidString('²', { ...options('0'), asciiDigitsOnly: true })).toBe(false);
        });
    });
});
