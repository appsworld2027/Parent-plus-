// Q302: Settings, Coach type and Let coaches find: one tap and two quick taps.
import { test } from '@playwright/test';
import { D, WHO, b, log, secure, settled, walk, words } from './q302-kit';
test('settings taps', async ({ browser }) => { const p = await secure(browser, WHO[0]), L = (x: string) => log('type', x), end = async () => (await words(p)).split('Feedback').slice(1).join('Feedback').slice(0, 300);
  for (const n of [1, 2]) { await walk(p, 'settings'); const l = b(p, /^Coach type/).first(); if (n === 1) await l.click(); else await l.dblclick(); await p.waitForTimeout(900); L(`coach type ${n}: "${await end()}" ${(await words(p)).slice(0, 260)}`); await p.screenshot({ path: `${D}type-${n}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(900); }
  for (const n of [1, 2]) { await walk(p, 'settings'); const l = b(p, /^Let coaches find/).first(); if (n === 1) await l.click(); else await l.dblclick(); await p.waitForTimeout(1500); L(`find ${n}: ${(await words(p)).match(/Let coaches find my academy \| \w+/)} ${await p.getByTestId('v6-toast').allInnerTexts()} ${await end()}`); } void settled; });
