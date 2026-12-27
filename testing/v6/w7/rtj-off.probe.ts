// Lane RTJ 6: V6 off (18093): what the coach can open; explore.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PASS } from './real';
import { buttons, phone, text } from './rtb';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtj/ui.json', 'utf8'));
test('explore', async ({ browser }) => { test.setTimeout(120_000); const c = await phone(browser); await c.goto('/'); await c.locator('input:visible').first().fill(v.coach); await c.locator('input[type=password]').first().fill(PASS); await c.getByRole('button', { name: /^Sign in$/ }).last().click(); await c.waitForTimeout(4500); console.log((await text(c)).slice(0, 300)); console.log(await buttons(c)); await c.getByRole('button', { name: 'Menu' }).first().click(); await c.waitForTimeout(700); console.log('MENU', (await buttons(c)).slice(0, 900)); await c.goto('/'); await c.waitForTimeout(3000); await c.getByRole('tab', { name: /Schedule/ }).or(c.getByRole('button', { name: /Schedule$/ })).last().click(); await c.waitForTimeout(1500); console.log('SCHED', (await buttons(c)).slice(0, 1500)); });
