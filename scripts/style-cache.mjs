import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Bump when the shape of the cache file changes.
const FORMAT = 1;

const nodeModules = path.resolve(import.meta.dirname, "../node_modules");

/**
 * Reads the version of an installed package, for build fingerprints.
 *
 * @param {string} pkg - The package name
 * @returns {string} The version, or `"missing"` when the package is not installed
 */
export function installedVersion(pkg) {
  try {
    return JSON.parse(readFileSync(path.join(nodeModules, pkg, "package.json"), "utf8")).version;
  } catch {
    return "missing";
  }
}

/**
 * Lists the files a Sass compilation loaded.
 *
 * @param {{ loadedUrls: URL[] }} result - A Sass compile result
 * @returns {string[]} Absolute paths
 */
export function loadedFiles(result) {
  return result.loadedUrls.filter((url) => url.protocol === "file:").map((url) => fileURLToPath(url));
}

/**
 * Remembers which files each Sass entry loaded, with their content hashes, so a later build compiles only
 * the entries whose files changed.
 */
export class StyleCache {
  #file;
  #fingerprint;
  #entries;
  #hashes = new Map();

  /**
   * @param {string} file - The cache file
   * @param {string} fingerprint - Identifies the build settings; a cache saved with another one is ignored
   * @param {Record<string, Record<string, string>>} [entries] - Entry path -> (loaded file -> content hash)
   */
  constructor(file, fingerprint, entries = {}) {
    this.#file = file;
    this.#fingerprint = fingerprint;
    this.#entries = entries;
  }

  /**
   * Reads a cache file. Returns an empty cache when the file is missing or unreadable,
   * or when it was saved with different build settings.
   *
   * @param {string} file - The cache file
   * @param {string} fingerprint - Identifies the current build settings
   * @returns {StyleCache} The cache
   */
  static load(file, fingerprint) {
    try {
      const data = JSON.parse(readFileSync(file, "utf8"));
      if (data?.format === FORMAT && data.fingerprint === fingerprint && data.entries && typeof data.entries === "object") {
        return new StyleCache(file, fingerprint, data.entries);
      }
    } catch {
      // A missing or broken cache only costs a full build.
    }
    return new StyleCache(file, fingerprint);
  }

  #hash(file) {
    if (!this.#hashes.has(file)) {
      let hash = null;
      try {
        hash = createHash("sha1").update(readFileSync(file)).digest("hex");
      } catch {
        // A deleted file never matches a recorded hash.
      }
      this.#hashes.set(file, hash);
    }
    return this.#hashes.get(file);
  }

  /**
   * Tells whether an entry can be skipped: its output exists and every file it loaded last time is unchanged.
   *
   * @param {string} entry - The Sass entry file
   * @param {string} output - The file the build writes for the entry
   * @returns {boolean} `true` when the entry does not need compiling
   */
  isFresh(entry, output) {
    const files = this.#entries[path.resolve(entry)];
    return !!files && existsSync(output) && Object.entries(files).every(([file, hash]) => this.#hash(file) === hash);
  }

  /**
   * Records the files an entry loaded, with their current content hashes.
   *
   * @param {string} entry - The Sass entry file
   * @param {string[]} files - The files the compiler loaded for it, the entry included
   */
  record(entry, files) {
    this.#entries[path.resolve(entry)] = Object.fromEntries(
      files.map((file) => path.resolve(file)).map((file) => [file, this.#hash(file)])
    );
  }

  /**
   * Drops the records of entries that are not in the list, such as deleted components.
   *
   * @param {string[]} entries - Every current entry
   */
  prune(entries) {
    const keep = new Set(entries.map((entry) => path.resolve(entry)));
    for (const entry of Object.keys(this.#entries)) {
      if (!keep.has(entry)) delete this.#entries[entry];
    }
  }

  /** Writes the cache file. */
  save() {
    mkdirSync(path.dirname(this.#file), { recursive: true });
    writeFileSync(this.#file, JSON.stringify({ format: FORMAT, fingerprint: this.#fingerprint, entries: this.#entries }));
  }
}
