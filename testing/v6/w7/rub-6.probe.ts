// Lane RUB: a child of one class leaves today or later, and Undo. EXPECTED: back in that class alone, no other class named.
import { test } from '@playwright/test';
import { b, signIn } from './real';
import { child, enrol, home, phone, text } from './rtc';
import { v } from './rub-media';
import { EV } from './rub-kit';
import { appendFileSync } from 'node:fs';
const say = (s: string) => { console.log(s); appendFileSync(`${EV}Q280K2-13566--log.txt`, s + '\n'); };
test('leave and undo', async ({ browser }) => { const p = await phone(browser); p.setDefaultTimeout(7000); await signIn(p, v.owner); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(1000);
  for (const d of [0, 7]) { await home(p); await child(p, 'Mira'); await b(p, /Pause, move or leave/).click(); await p.waitForTimeout(1200); await b(p, 'Leave Beginners').click(); const f = p.getByLabel(/Last class date in Beginners/); say(`date offered: ${await f.inputValue()}`); await f.fill(new Date(Date.now() + 19800_000 + d * 864e5).toISOString().slice(0, 10)); await b(p, 'Confirm leaving Beginners').click(); await p.waitForTimeout(1800); say(`Mira leaves in ${d} days: ${enrol(v.ac, 'Mira Shah')} | ${(await text(p)).slice(0, 300)}`);
    await b(p, 'Transfer Beginners').click({ timeout: 2000 }).catch(() => say('no transfer offered while leaving')); await p.getByRole('button', { name: /^Undo leaving/ }).first().click().catch(async () => { say('undo hidden by the form'); await b(p, /Cancel/).first().click(); await p.getByRole('button', { name: /^Undo leaving/ }).first().click(); }); await p.waitForTimeout(1800); say(`Undo: ${enrol(v.ac, 'Mira Shah')} | ${(await text(p)).slice(0, 300)}`); } });
