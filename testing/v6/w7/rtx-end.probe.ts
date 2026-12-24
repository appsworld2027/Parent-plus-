// Lane RTX: again with other names: ordinary first, the child afterwards (आशा: hope and Asha); what the family reads; a longer word on its own; the answered word when only something is added.
import { test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { asks, b, family, into, main, msgs, no, phone, S, say, seed, sheetFor, steps } from './rtw-all';
const v = seed('xtwo');
test('again', async ({ browser }) => { test.setTimeout(150_000); execFileSync('python3', ['testing/v6/w7/rtx_kid.py', 'xtwo', 'Asha Kulkarni']); const p = await phone(browser), s = steps(p, 'xe', 0); await into(p, v.owner); await sheetFor(p); const box = p.getByLabel('Your message'), go = main(p, 'Approve and send');
  await box.fill('दियासलाई मत लाना'); await p.waitForTimeout(900); say('longer word on its own', await asks(p)); await box.fill('आशा है सब ठीक हैं'); await p.waitForTimeout(900); await s('hope'); say('hope', await asks(p)); await no(p).click(); await p.waitForTimeout(300); await box.fill('आशा आज रो रही थी'); await p.waitForTimeout(1000); await s('asha'); say('Asha was crying', await asks(p), await go.isEnabled()); await go.click(); await p.waitForTimeout(1800); say(msgs(v.b).slice(-2));
  const q = await family(browser, v.pm); const x = q.getByText('आशा आज रो रही थी').first(); say('family of Mira reads it', await x.count()); await x.evaluate(e => e.scrollIntoView({ block: 'center' })); await q.waitForTimeout(400); await q.screenshot({ path: S + 'xe-family.png' }); });
