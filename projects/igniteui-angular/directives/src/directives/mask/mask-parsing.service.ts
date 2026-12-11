import { Injectable } from '@angular/core';


const FLAGS = new Set('aACL09#&?');
/** The flags whose position must be filled for the text to be valid. */
const REQUIRED_FLAGS = new Set('0#LA&');
const REGEX = new Map([
    ['C', /(?!^$)/u], // Non-empty
    ['&', /[^\p{Separator}]/u], // Non-whitespace
    ['a', /[\p{Letter}\p{Number}\p{Separator}]/u], // Alphanumeric & whitespace
    ['A', /[\p{Letter}\p{Number}]/u], // Alphanumeric
    ['?', /[\p{Letter}\p{Separator}]/u], // Alpha & whitespace
    ['L', /\p{Letter}/u], // Alpha
    ['0', /\p{Number}/u], // Numeric
    ['9', /[\p{Number}\p{Separator}]/u], // Numeric & whitespace
    ['#', /[\p{Number}\-+]/u], // Numeric and sign
]);

const ASCII_ZERO = 0x0030;

/** The code point of the digit zero in each numbering system that is converted to ASCII. */
const DIGIT_ZERO_CODEPOINTS = [
    ASCII_ZERO, // ASCII
    0x0660, // Arabic-Indic
    0x06f0, // Extended Arabic-Indic
    0x0966, // Devanagari
    0x09e6, // Bengali
    0x0a66, // Gurmukhi
    0x0ae6, // Gujarati
    0x0b66, // Oriya
    0x0c66, // Telugu
    0x0ce6, // Kannada
    0x0d66, // Malayalam
    0x0e50, // Thai
    0x0ed0, // Lao
    0x0f20, // Tibetan
    0x1040, // Myanmar
    0x17e0, // Khmer
    0x1810, // Mongolian
    0xff10, // Full-width
] as const;

/** Maps the code point of each digit in {@link DIGIT_ZERO_CODEPOINTS} to its ASCII digit. */
const UNICODE_DIGIT_TO_ASCII = new Map<number, string>(
    DIGIT_ZERO_CODEPOINTS.flatMap((zeroCodePoint) =>
        Array.from({ length: 10 }, (_, i): [number, string] => [zeroCodePoint + i, String.fromCharCode(ASCII_ZERO + i)])
    )
);

/** Converts the decimal digits of other numbering systems to ASCII. A digit of a system that is not listed stays as it is. */
const replaceUnicodeNumbers = (text: string) =>
    text.replace(/\p{Nd}/gu, (digit) => UNICODE_DIGIT_TO_ASCII.get(digit.charCodeAt(0)) ?? digit);

/** Converts `char` as {@link replaceUnicodeNumbers} does, except for the prompt character, which stays as it is. */
const toAsciiDigit = (char: string, promptChar: string) => char === promptChar ? char : replaceUnicodeNumbers(char);

/** Returns whether `char` is a Unicode number other than the digits 0-9, such as `²` or `½`. */
const isNonAsciiNumber = (char: string) => /\p{Number}/u.test(char) && !/[0-9]/.test(char);

/** @hidden */
export interface MaskOptions {
    format: string;
    promptChar: string;
    /**
     * Rejects a number that is not one of the digits 0-9 after the conversion, such as `²` or `½`.
     * For masks whose digits are parsed as numbers, as in the date time editor.
     */
    asciiDigitsOnly?: boolean;
}

/** @hidden */
export interface Replaced {
    value: string;
    end: number;
}

interface ParsedMask {
    literals: Map<number, string>,
    mask: string
}

const replaceCharAt = (string: string, idx: number, char: string) =>
    `${string.substring(0, idx)}${char}${string.substring(idx + 1)}`;

/** Returns whether `char` starts with a UTF-16 surrogate, half of an astral character. */
const isSurrogate = (char: string) => (char.charCodeAt(0) & 0xf800) === 0xd800;

/**
 * Returns the first character of the prompt. Falls back to `current` for an empty prompt,
 * for an astral character and for a mask flag, which can't be told apart from typed input.
 *
 * @hidden
 */
export function normalizePrompt(value: string | null | undefined, current: string): string {
    const char = value ? value.substring(0, 1) : current;
    return FLAGS.has(char) || isSurrogate(char) ? current : char;
}

/**
 * Returns whether `value` is a text with the mask: it has the length of the mask and each literal
 * is in its place. Any other value is a raw value, with no literals in it.
 * A literal is recognized as it is written in the mask, and also after the conversion of its digit to ASCII.
 */
export function isMaskedText(value: string, { literals, mask }: ParsedMask, promptChar: string): boolean {
    if (value.length !== mask.length) {
        return false;
    }

    for (let position = 0; position < value.length; position++) {
        const char = value[position];
        const literal = literals.get(position);

        if (literal === undefined) {
            // The mask never writes half of an astral character, so a value that has one is a raw value.
            if (isSurrogate(char)) {
                return false;
            }
        } else if (char !== literal && toAsciiDigit(char, promptChar) !== literal) {
            return false;
        }
    }

    return true;
}

export function parseMask(format: string): ParsedMask {
    const literals = new Map<number, string>();
    let mask = format;

    for (let i = 0, j = 0; i < format.length; i++, j++) {
        const [current, next] = [format.charAt(i), format.charAt(i + 1)];

        if (current === '\\' && FLAGS.has(next)) {
            mask = replaceCharAt(mask, j, '');
            literals.set(j, next);
            i++;
        } else {
            if (!FLAGS.has(current)) {
                literals.set(j, current);
            }
        }
    }

    return { literals, mask };
}

/** @hidden */
@Injectable({
    providedIn: 'root'
})
export class MaskParsingService {

    public applyMask(inputVal: string, maskOptions: MaskOptions, pos = 0): string {
        let outputVal = '';
        let value = '';
        const parsedMask = parseMask(maskOptions.format);
        const { literals, mask } = parsedMask;
        const literalKeys: number[] = Array.from(literals.keys());
        const nonLiteralIndices: number[] = this.getNonLiteralIndices(mask, literalKeys);

        if (inputVal != null) {
            value = inputVal.toString();
        }

        for (const _maskSym of mask) {
            outputVal += maskOptions.promptChar;
        }

        literals.forEach((val: string, key: number) => {
            outputVal = replaceCharAt(outputVal, key, val);
        });

        if (!value) {
            return outputVal;
        }

        // A literal is told by its position and not by its value, so that the same character can be typed.
        const chars = isMaskedText(value, parsedMask, maskOptions.promptChar)
            ? value.split('').filter((_, position) => !literals.has(position))
            : Array.from(value);
        const nonLiteralValues: string[] = chars.map((char) => toAsciiDigit(char, maskOptions.promptChar));

        for (let i = 0; i < nonLiteralValues.length; i++) {
            const char = nonLiteralValues[i];
            const isCharValid = this.validateCharOnPosition(char, nonLiteralIndices[i], mask, maskOptions.asciiDigitsOnly);

            if (!isCharValid && char !== maskOptions.promptChar) {
                nonLiteralValues[i] = maskOptions.promptChar;
            }
        }

        if (nonLiteralValues.length > nonLiteralIndices.length) {
            nonLiteralValues.splice(nonLiteralIndices.length);
        }

        for (const nonLiteralValue of nonLiteralValues) {
            const char = nonLiteralValue;
            outputVal = replaceCharAt(outputVal, nonLiteralIndices[pos++], char);
        }

        return outputVal;
    }

    public parseValueFromMask(maskedValue: string, maskOptions: MaskOptions): string {
        let outputVal = '';
        const parsedMask = parseMask(maskOptions.format);
        // A text without the mask, such as the result of a display pipe, has no literals to skip.
        const masked = isMaskedText(maskedValue, parsedMask, maskOptions.promptChar);

        for (let i = 0; i < maskedValue.length; i++) {
            const val = maskedValue[i];
            const isLiteral = masked && parsedMask.literals.has(i);

            if (!isLiteral && val !== maskOptions.promptChar) {
                outputVal += val;
            }
        }

        return outputVal;
    }

    public replaceInMask(maskedValue: string, value: string, maskOptions: MaskOptions, start: number, end: number): Replaced {
        const { literals, mask } = parseMask(maskOptions.format);
        const literalsPositions = Array.from(literals.keys());
        // A literal and the prompt character are recognized as they are written, also when they are
        // digits of another numbering system. The other digits are converted to ASCII.
        const rawChars = Array.from(value);
        const chars = rawChars.map((char) => toAsciiDigit(char, maskOptions.promptChar));
        let cursor = start;
        end = Math.min(end, maskedValue.length);

        for (let i = start; i < end || (chars.length && i < maskedValue.length); i++) {
            if (literalsPositions.indexOf(i) !== -1) {
                if (chars[0] === maskedValue[i] || rawChars[0] === maskedValue[i] || value.length < 1) {
                    cursor = i + 1;
                    chars.shift();
                    rawChars.shift();
                }
                continue;
            }
            if (chars[0]
                && !this.validateCharOnPosition(chars[0], i, mask, maskOptions.asciiDigitsOnly)
                && chars[0] !== maskOptions.promptChar) {
                break;
            }

            let char = maskOptions.promptChar;
            if (chars.length) {
                cursor = i + 1;
                char = chars.shift()!;
                rawChars.shift();
            }
            if (value.length < 1) {
                // on `delete` the cursor should move forward
                cursor++;
            }
            maskedValue = replaceCharAt(maskedValue, i, char);
        }

        return { value: maskedValue, end: cursor };
    }

    /**
     * Returns whether each required position of the mask (`0`, `#`, `L`, `A`, `&`) holds a character that fits it.
     * A prompt character and a missing character do not fill a position.
     * `maskedValue` is a text with the mask, so each position is read as it is.
     */
    public isValidString(maskedValue: string, maskOptions: MaskOptions): boolean {
        const { literals, mask } = parseMask(maskOptions.format);

        for (let position = 0; position < mask.length; position++) {
            if (literals.has(position) || !REQUIRED_FLAGS.has(mask.charAt(position))) {
                continue;
            }

            const char = maskedValue.charAt(position);
            if (!char
                || char === maskOptions.promptChar
                || !this.validateCharOnPosition(char, position, mask, maskOptions.asciiDigitsOnly)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Validates only non literal positions. A position holds one UTF-16 code unit,
     * so an astral character, such as most emoji, never fits. With `asciiDigitsOnly`, a number
     * other than the digits 0-9 does not fit either.
     */
    private validateCharOnPosition(inputChar: string, position: number, mask: string, asciiDigitsOnly = false): boolean {
        if (isSurrogate(inputChar) || (asciiDigitsOnly && isNonAsciiNumber(inputChar))) {
            return false;
        }

        const regex = REGEX.get(mask.charAt(position));
        return regex ? regex.test(inputChar) : false;
    }

    private getNonLiteralIndices(mask: string, literalKeys: number[]): number[] {
        const nonLiteralsIndices: number[] = [];

        for (let i = 0; i < mask.length; i++) {
            if (literalKeys.indexOf(i) === -1) {
                nonLiteralsIndices.push(i);
            }
        }

        return nonLiteralsIndices;
    }
}
