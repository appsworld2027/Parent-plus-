import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PASS } from './real';
import { phone } from './rtb';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtj/ui.json', 'utf8'));
test('here or left', async ({ browser }) => { test.setTimeout(90_000); const c = await phone(browser); await c.goto('/'); await c.locator('input:visible').first().fill(v.coach); await c.locator('input[type=password]').first().fill(PASS); await c.getByRole('button', { name: /^Sign in$/ }).last().click(); await c.waitForTimeout(4500); const f = c.getByLabel(/announcement|message to/i).or(c.getByPlaceholder(/announc|families|parents/i)).first(), p = c.getByRole('button', { name: 'Post announcement' });
  for (const w of ['Tara was great today', 'Joy was great today']) { await f.fill(w); await c.waitForTimeout(400); console.log(w, 'button off', await p.isDisabled()); if (!await p.isDisabled()) await p.click(); await c.waitForTimeout(1800); console.log((await c.locator('[role=alert],[role=status]').allInnerTexts()).filter(Boolean).join(' / ')); } });
