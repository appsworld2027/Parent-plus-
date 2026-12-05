// Page-fixture twin of blocked.ts blockedTest. blocked.ts passes (fixtures, info) to Playwright, which rejects that signature
// ("First argument must use the object destructuring pattern"), so this wrapper destructures { page } itself. Same semantics:
// default run = must fail by a failed expect; strict run or a passed gate = plain test.
import { test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isExpectFailure } from './blocked';

const gates = JSON.parse(readFileSync(join(__dirname, '..', 'gates.json'), 'utf8')) as { gates: Record<string, string> };
const strict = process.env.V4_STRICT === '1';
export function blockedPage(by: string, title: string, phase: string, body: (args: { page: Page }) => Promise<void>) {
  const name = `${title} [BLOCKED-BY ${by}]`;
  if (strict || gates.gates[phase] === 'passed') return test(name, async ({ page }) => { await body({ page }); });
  return test(name, async ({ page }) => {
    try { await body({ page }); } catch (e) {
      if (isExpectFailure(e)) return;
      throw new Error(`${name}: failed for the WRONG reason (not an expect failure): ${(e as Error).message}`);
    }
    throw new Error(`${name}: now passes. Remove blockedPage(...) and set the REGISTER row to pass with evidence.`);
  });
}
