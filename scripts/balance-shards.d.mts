/** Types for balance-shards.mjs, which vitest.config.ts imports. */
export declare const SPEC_DURATIONS_FILE: string;
export declare function specKey(file: string): string;
export declare function assignShards(files: string[], count: number, durations: Record<string, number>): string[][];
export declare function durationsFromReport(
    report: { testResults: { name: string; startTime: number; endTime: number }[] }
): Record<string, number>;
