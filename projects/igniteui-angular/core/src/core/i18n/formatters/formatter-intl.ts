import {
    getNumberFormatter,
    getDateFormatter
} from 'igniteui-i18n-core';
import { BaseFormatter, I18N_FORMATTER } from './formatter-base';
import { Provider } from '@angular/core';

/** Set up provider for Ignite UI components to use Intl formatting, replacing the default Angular's one. */
export function provideIgniteIntl() {
    const providers: Provider[] = [{provide: I18N_FORMATTER, useValue: new IntlFormatter()}];
    return providers;
}

/**
 * Fixed-offset time zones for the US time zone abbreviations that the Angular date pipe supports.
 * `Intl` rejects some of them and treats others, such as `CST` and `PST`, as zones with daylight saving time.
 * `EST` and `MST` are not listed: `Intl` already formats them with fixed offsets and shows their zone names.
 * The values are IANA names, not offsets such as `-06:00`, because older browsers and Node 20 reject offsets.
 * The sign of an `Etc/GMT` name is inverted: `Etc/GMT+6` is UTC-6.
 */
const US_TIMEZONE_OFFSETS: Readonly<Record<string, string>> = {
    UT: 'Etc/Greenwich',
    EDT: 'Etc/GMT+4',
    CST: 'Etc/GMT+6',
    CDT: 'Etc/GMT+5',
    MDT: 'Etc/GMT+6',
    PST: 'Etc/GMT+8',
    PDT: 'Etc/GMT+7'
};

export class IntlFormatter extends BaseFormatter {
    public override verifyLocale(locale: string): string {
        try {
            // Any angular method should work.
            return Intl.getCanonicalLocales(locale)[0];
        } catch {
            return undefined;
        }
    }

    public override formatDate(value: Date | string | number | null | undefined, format: string, locale: string, timezone?: string): string {
        if (value === null || value === undefined || value === '') {
            return '';
        }
        if (typeof value === "string" || typeof value === "number") {
            value = getDateFormatter().createDateFromValue(value);
        }
        if (timezone) {
            timezone = US_TIMEZONE_OFFSETS[timezone.toUpperCase()] ?? timezone;
        }
        const formatOptions = this.getFormatOptions(format);
        if (!formatOptions && format) {
            return getDateFormatter().formatDateCustomFormat(value, format, { locale, timezone });
        }

        const options: Intl.DateTimeFormatOptions = {
            ...formatOptions,
            timeZone: timezone
        };
        return getDateFormatter().formatDateTime(value, locale, options);
    }

    public override formatNumber(value: number | string | null | undefined, locale?: string, digitsInfo?: string): string {
        return this.formatNumberGeneric(value, "decimal", locale, digitsInfo);
    }

    public override formatPercent(value: number | string | null | undefined, locale?: string, digitsInfo?: string) {
        return this.formatNumberGeneric(value, "percent", locale, digitsInfo);
    }

    public override formatCurrency(value: number | string | null | undefined, locale?: string, display?: 'code' | 'symbol' | 'symbol-narrow' | string, currencyCode?: string, digitsInfo?: string): string {
        return this.formatNumberGeneric(value, "currency", locale, digitsInfo, currencyCode, display);
    }

    public override getCurrencyCode(_locale: string, overrideCode?: string): string {
        return overrideCode ?? 'USD';
    }

    public override getCurrencySymbol(currencyCode: string, locale?: string, currencyDisplay: keyof Intl.NumberFormatOptionsCurrencyDisplayRegistry = "symbol"): string {
        return getNumberFormatter().getCurrencySymbol(currencyCode, locale, currencyDisplay);
    }

    public override getLocaleFirstDayOfWeek(locale?: string): number {
        return getDateFormatter().getFirstDayOfWeek(locale);
    }

    private parseDigitsInfo(value?: string) {
        let minIntegerDigits = undefined, minFractionDigits = undefined, maxFractionDigits = undefined;
        if (value) {
            const parts = value.split("-");
            const innerParts = parts[0].split(".");
            if (innerParts.length > 0) {
                minIntegerDigits = parseInt(innerParts[0]);
            }
            if (innerParts.length == 2) {
                minFractionDigits = parseInt(innerParts[1]);
            }
            if (parts.length == 2) {
                maxFractionDigits = parseInt(parts[1]);
            }
        }
        return { minIntegerDigits, minFractionDigits, maxFractionDigits };
    }

    private formatNumberGeneric(value: number | string | null | undefined, style?: 'decimal' | 'percent' | 'currency', locale?: string, digitsInfo?: string, currencyCode?: string, display?: 'code' | 'symbol' | 'symbol-narrow' | string): string {
        if (value === null || value === undefined || value === '') {
            return '';
        }
        if (typeof value === "string") {
            value = parseFloat(value);
        }
        const parsedDigitsInfo = this.parseDigitsInfo(digitsInfo);
        let currencyDisplay: keyof Intl.NumberFormatOptionsCurrencyDisplayRegistry;
        if (display !== 'code' && display !== 'symbol' && display !== 'symbol-narrow' && display !== 'narrowSymbol' && display !== "name") {
            currencyDisplay = 'symbol';
        } else if (display === 'symbol-narrow') {
            currencyDisplay = 'narrowSymbol';
        } else {
            currencyDisplay = display || undefined;
        }
        const options: Intl.NumberFormatOptions = {
            style: style,
            currency: currencyCode,
            currencyDisplay: currencyDisplay,
            minimumIntegerDigits: parsedDigitsInfo.minIntegerDigits,
            minimumFractionDigits: parsedDigitsInfo.minFractionDigits,
            maximumFractionDigits: parsedDigitsInfo.maxFractionDigits
        };
        return getNumberFormatter().formatNumber(value, locale, options);
    }
}
