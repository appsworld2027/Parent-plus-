// Lane RTZ: Namrata typed in English on the list; the class message names her in Hindi. Expected: asked before it can go. And 13734: Yes stays with its text in one sheet.
import { test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { b, family, into, main, mine, msgs, phone, q, say, sheetFor, shot } from './rtz-kit';
const v = mine(process.env.SEED ?? 'two');
test('namrata', async ({ browser }) => { test.setTimeout(110_000); execFileSync('python3', ['testing/v6/w7/rtz_kid.py', process.env.SEED ?? 'two', 'Namrata Joshi']); const p = await phone(browser); await into(p, v.owner); await sheetFor(p); const box = p.getByLabel('Your message'), go = main(p, 'Approve and send');
  await box.fill('दिया ने गाया'); await go.click(); await p.waitForTimeout(500); await b(p, 'Yes').click(); await box.fill('आज सब खुश थे'); await p.waitForTimeout(400); say('other text after yes: free', await go.isEnabled()); await box.fill('दिया ने गाया'); await p.waitForTimeout(400); say('back to the text with yes: free', await go.isEnabled(), await q(p));
  const n = msgs(v.b).length; await box.fill('नम्रता आज रो रही थी'); await p.waitForTimeout(400); await shot(p, 's1-namrata'); await go.click(); await p.waitForTimeout(1800); await shot(p, 's2-namrata'); say('asked', await q(p), 'sent', msgs(v.b).length - n, msgs(v.b).slice(-1));
  const f = await family(browser, v.pm); say('family of Mira', await f.getByText('नम्रता आज रो रही थी').count()); await f.getByText('नम्रता आज रो रही थी').first().evaluate(e => e.scrollIntoView({ block: 'center' })).catch(() => {}); await shot(f, 's3-family'); });
