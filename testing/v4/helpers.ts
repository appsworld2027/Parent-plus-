// Shared helpers for the independent V4 tests (test-integrity lane). No product code is imported here.
import { it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = join(__dirname, '..', '..');
/** `npm run gate:v4` (the reviewer's command) sets this so every open gap is a plain red test. Normal runs read gates.json instead. */
export const STRICT = process.env.V4_STRICT === '1';

type Gates = { gates: Record<string, string> };
const gates = JSON.parse(readFileSync(join(__dirname, 'gates.json'), 'utf8')) as Gates;
/** A phase whose gate has passed is strict in every run, `npm run check` included. */
export const phaseClosed = (phase: string) => gates.gates[phase] === 'passed';

function isAssertion(e: unknown): boolean {
  const n = (e as { name?: string; constructor?: { name?: string } } | null);
  return !!n && (n.name === 'AssertionError' || n.constructor?.name === 'AssertionError');
}

/**
 * A test that must pass once a builder lane ships. Never skipped, never hidden.
 * - Open gate, default run: the test must FAIL WITH AN ASSERTION (the right reason). A crash (TypeError, missing
 *   module, bad import) or an unexpected pass turns the test red, so a gap cannot hide behind the wrong error and
 *   a builder who ships is told to remove `blocked(...)`.
 * - Strict (`npm run gate:v4`) or a passed gate: a plain test, red until the product is right.
 * Every blocked() owner must appear in REGISTER.csv `blocked_by` (checked by `npm run check:v4-register`).
 */
export function blocked(by: string, title: string, fn: () => void | Promise<void>, phase = '') {
  const name = `${title} [BLOCKED-BY ${by}]`;
  if (STRICT || (phase && phaseClosed(phase))) return it(name, fn);
  return it(name, async () => {
    try { await fn(); } catch (e) {
      if (isAssertion(e)) return; // red for the right reason: the product behaviour is missing
      throw new Error(`${name}: failed for the WRONG reason (not an assertion): ${(e as Error)?.message ?? e}`);
    }
    throw new Error(`${name}: now passes. Remove blocked(...) (make it a plain test) and set the REGISTER row to pass with evidence.`);
  });
}

export function readText(rel: string): string { return readFileSync(join(ROOT, rel), 'utf8'); }

/** Whole-word, Unicode-safe, case-insensitive name match (so "Ria" is not found inside "Maria"). */
export function hasWord(text: string, word: string): boolean {
  const esc = word.trim().normalize('NFC').toLocaleLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${esc}(?![\\p{L}\\p{M}\\p{N}])`, 'u').test(text.normalize('NFC').toLocaleLowerCase());
}
