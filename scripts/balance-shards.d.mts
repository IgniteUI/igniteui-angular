/** Types for balance-shards.mjs, which vitest.config.ts imports. */
export declare function assignShards(files: string[], count: number, durations: Record<string, number>): string[][];
export declare function durationsFromReport(
    report: { testResults: { name: string; startTime: number; endTime: number }[] },
    root: string
): Record<string, number>;
