// Browser-side twin of testing/v4/helpers.ts blocked(): never test.fixme / test.fail / skip.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const gates = JSON.parse(readFileSync(join(__dirname, '..', 'gates.json'), 'utf8')) as { gates: Record<string, string> };
const strict = process.env.V4_STRICT === '1';

/** True when a Playwright `expect` assertion failed (the product is wrong), false for a crash, missing page or setup error (the test is wrong). */
export function isExpectFailure(e: unknown): boolean {
  return !!e && typeof e === 'object' && 'matcherResult' in (e as object);
}

/**
 * A journey that must pass once builder lane `by` ships. Default run: it must fail by a failed `expect` (right reason);
 * a crash or an unexpected pass turns it red. Strict run (`npm run gate:v4`) or a passed gate: plain test.
 * `by` must appear in REGISTER.csv blocked_by (npm run check:v4-register).
 */
export function blockedTest(by: string, title: string, phase: string, body: Parameters<typeof test>[2]) {
  const name = `${title} [BLOCKED-BY ${by}]`;
  if (strict || gates.gates[phase] === 'passed') return test(name, body);
  // Playwright requires an object-destructuring first argument; journeys may use page, context, request, browser.
  return test(name, async ({ page, context, request, browser }, info) => {
    try { await (body as (f: { page: typeof page; context: typeof context; request: typeof request; browser: typeof browser }, i: typeof info) => Promise<void>)({ page, context, request, browser }, info); } catch (e) {
      if (isExpectFailure(e)) return;
      throw new Error(`${name}: failed for the WRONG reason (not an expect failure): ${(e as Error).message}`);
    }
    throw new Error(`${name}: now passes. Remove blockedTest(...) and set the REGISTER row to pass with evidence.`);
  });
}
