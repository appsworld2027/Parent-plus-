// W7 lane PERB, part 2b: the browser was closed at "Your role"; the coach signs in again and finishes. Then the bad links.
import { test } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { b, dump, watch } from './real';
import { PASS } from './real';
const DIR = '/tmp/claude-0/s/088294314898/scratchpad/perb/', load = () => JSON.parse(readFileSync(DIR + 'state.json', 'utf8'));
test('resume and finish', async ({ page: c }) => {
  const st = load(), email = `perb-neha${st.id}@example.test`, log = watch(c); let n = 5; const d = (x: string, w = 900) => dump(c, `perb-inv${++n}-${x}`, w);
  await c.goto(st.neha); await c.getByLabel('Email', { exact: true }).fill(email); await c.getByLabel('Password', { exact: true }).fill(PASS); await b(c, 'Sign in').click();
  await c.getByTestId('v6-role').waitFor(); await d('resumed'); await b(c, 'Looks right').click(); await d('profile');
  await c.getByRole('checkbox', { name: /Phonetics/ }).click(); await c.getByRole('radio', { name: 'Female' }).click(); await b(c, 'Continue').click(); await c.getByTestId('v6-assigned').waitFor(); await d('classes');
  await b(c, 'Set up my space').click(); await d('build', 1500); await b(c, /profile is ready/).click({ timeout: 15000 }).catch(() => {}); await d('after');
  if (await b(c, /Looks good/).count()) { await b(c, /Looks good/).click(); await d('personalise'); }
  if (await b(c, 'Continue to Today').count()) await b(c, 'Continue to Today').click(); await c.getByTestId('v6-today').waitFor(); await d('today', 1500);
  writeFileSync(DIR + 'state.json', JSON.stringify({ ...st, nehaMail: email }, null, 1)); console.log('E', log.join(' || '));
});
