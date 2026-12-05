// Shared helpers for the independent V4 tests (P30). No product code is imported here.
import { it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = join(__dirname, '..', '..');
/** V4_STRICT=1 is how a gate reviewer runs the suite: every blocked test is a plain, red test. */
export const STRICT = process.env.V4_STRICT === '1';

/**
 * A test that must pass once a builder lane delivers. Default run: `it.fails`, so `npm run check`
 * stays green while the gap is real, and the moment the builder fixes it the test turns red until
 * its id is removed from testing/v4/eval/known-red.json (or the helper call is changed).
 * Strict run: plain `it`, red for the right reason. Never skipped.
 */
export function blocked(by: string, title: string, fn: () => void | Promise<void>) {
  const name = `${title} [BLOCKED-BY ${by}]`;
  return STRICT ? it(name, fn) : it.fails(name, fn);
}

export function readText(rel: string): string { return readFileSync(join(ROOT, rel), 'utf8'); }

/** Whole-word, Unicode-safe, case-insensitive name match (so "Ria" is not found inside "Maria"). */
export function hasWord(text: string, word: string): boolean {
  const esc = word.trim().normalize('NFC').toLocaleLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${esc}(?![\\p{L}\\p{M}\\p{N}])`, 'u').test(text.normalize('NFC').toLocaleLowerCase());
}
