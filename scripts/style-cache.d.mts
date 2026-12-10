/** Types for style-cache.mjs, which vitest.config.ts imports. */
export declare function installedVersion(pkg: string): string;
export declare function loadedFiles(result: { loadedUrls: URL[] }): string[];
export declare class StyleCache {
    public constructor(file: string, fingerprint: string, entries?: Record<string, Record<string, string>>);
    public static load(file: string, fingerprint: string): StyleCache;
    public isFresh(entry: string, output: string): boolean;
    public record(entry: string, files: string[]): void;
    public prune(entries: string[]): void;
    public save(): void;
}
