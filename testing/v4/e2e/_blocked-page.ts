// Page-only twin of ./blocked.ts blockedTest. blocked.ts hands Playwright a (fixtures, info) callback, which Playwright rejects
// ("First argument must use the object destructuring pattern"), so every blockedTest crashes before running. This keeps the same
// rules: red by a failed expect() while the gap is open, red when it unexpectedly passes, a plain test in strict mode or once the gate passed.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isExpectFailure } from './blocked';

const gates = JSON.parse(readFileSync(join(__dirname, '..', 'gates.json'), 'utf8')) as { gates: Record<string, string> };
export function blockedPage(by: string, title: string, phase: string, body: (page: Page) => Promise<void>) {
  const name = `${title} [BLOCKED-BY ${by}]`;
  if (process.env.V4_STRICT === '1' || gates.gates[phase] === 'passed') return test(name, async ({ page }) => { await body(page); });
  return test(name, async ({ page }) => {
    try { await body(page); } catch (e) {
      if (isExpectFailure(e)) return;
      throw new Error(`${name}: failed for the WRONG reason (not an expect failure): ${(e as Error).message}`);
    }
    throw new Error(`${name}: now passes. Remove blockedPage(...) and set the REGISTER row to pass with evidence.`);
  });
}
