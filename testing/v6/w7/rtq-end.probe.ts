// Lane RTQ: 13318 again: the administrator's remaining buttons on Today (Quick note, End class) and what stands there after the class; adding a child through the server.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql } from './real';
import { buttons, home, phone, steps } from './rtc';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtq/main.json', 'utf8'));
test('admin end', async ({ browser }) => { const p = await phone(browser), s = steps(p, '../rtq/ae', 700); await signIn(p, v.admin); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1500); await s('note', () => b(p, /Quick note/).click(), 900); console.log((await buttons(p)).slice(0, 400)); await home(p); await s('end', () => b(p, 'End class').click(), 1800); console.log(await buttons(p)); await home(p); await s('after', undefined, 1200); console.log(await buttons(p), sql(`select status,ends_at from class_sessions where id='${v.now}'`)); const a = b(p, /attendance/i).first(); if (await a.count()) await s('see', () => a.click(), 1200); });
