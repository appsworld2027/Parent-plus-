// Q267 re-check of QA-DEF-13850 on the real local services.
import { test, type Page } from '@playwright/test';
import { b } from './real'; import { sql } from './real';
import { API, coach, say, seen, settled, shot, tap } from './st-kit';
test.use({ timezoneId: 'Asia/Kolkata' });
const J = { status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"Fictional outage"}' };
async function net(p: Page) { let mode = 'ok'; await p.route(API, r => r.request().method() === 'OPTIONS' || mode === 'ok' ? r.fallback() : mode === '500' ? r.fulfill(J) : mode === 'offline' ? r.abort('internetdisconnected') : undefined as any); return async (m: string) => { mode = m; await p.context().setOffline(m === 'offline'); await p.waitForTimeout(200); }; }
const st = async (p: Page) => { const s = await seen(p); return { load: s.load, err: s.err, off: s.off, box: await p.getByText('Fees need attention').count(), again: await b(p, 'Try again').count(), words: s.words.slice(0, 330) }; };
for (const mode of ['500', 'offline', 'hang']) test(`fees ${mode}`, async ({ page }) => { test.setTimeout(200_000); const { a } = await coach(page, 'fee' + mode); sql(`update batches set monthly_fee_paise=150000 where academy_id='${a}'`); const set = await net(page), wait = () => page.waitForTimeout(mode === 'hang' ? 17_000 : mode === 'offline' ? 9000 : 1800);
  await page.goto('/'); await settled(page); await tap(page, 'Menu'); await tap(page, /Fees/); await settled(page); await set(mode); await tap(page, /Open fee records/); if (mode === 'hang') { await page.waitForTimeout(1500); say(mode, 'waiting', await st(page)); } await wait(); say(mode, 'list', await st(page)); await shot(page, `re-${mode}-list`);
  await b(page, 'Jan').click(); await wait(); say(mode, 'other month', await st(page));
  await b(page, 'Fee plan').click(); await wait(); say(mode, 'plan', await st(page)); await shot(page, `re-${mode}-plan`); await b(page, /Back to fees/).click(); await wait(); say(mode, 'back', await st(page));
  await set('ok'); await page.waitForTimeout(1500); const n = await b(page, 'Try again').count(); if (n) await b(page, 'Try again').first().click(); await page.waitForTimeout(2000); say(mode, n ? 'try again' : 'came back by itself', await st(page)); await shot(page, `re-${mode}-ok`);
  await b(page, 'Dec').click().catch(() => undefined); await page.waitForTimeout(1500); await set(mode); await b(page, 'Create monthly invoices').click(); await wait(); say(mode, 'monthly', await st(page)); await shot(page, `re-${mode}-monthly`); await set('ok'); await page.waitForTimeout(1200); if (await b(page, 'Try again').count()) await b(page, 'Try again').first().click(); await page.waitForTimeout(1800); say(mode, 'monthly after', await st(page));
  if (mode === '500') { await b(page, /Create these/).click(); await page.waitForTimeout(500); await set('500'); await b(page, /^(Create|Confirm|Yes)/).last().click().catch(e => say('confirm', String(e).slice(0, 80))); await page.waitForTimeout(1800); say('a tap that failed', await st(page)); await shot(page, 're-tap'); await set('ok'); }
});
