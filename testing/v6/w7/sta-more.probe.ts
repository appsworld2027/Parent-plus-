// W7 round 2, lane STA, second looks: confirms what the first runs found, and the states they could not reach.
import { appendFileSync, mkdirSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { b, onboard, signIn, sql } from './real';
const OUT = `${process.env.W7_SHOTS ?? 'test-results/sta/'}`; mkdirSync(OUT, { recursive: true });
const say = (o: object) => { appendFileSync(`${OUT}more.jsonl`, JSON.stringify(o) + '\n'); };
const API = 'https://127.0.0.1:54322/rest/**', mail = (x: string) => `sta-${x}-${Date.now().toString(36)}@example.test`;
const seen = (p: Page) => p.evaluate(() => ({ ids: [...new Set([...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!))].join(), w: document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 330) })), pic = (p: Page, n: string) => p.screenshot({ path: `${OUT}${n}.png` });
const down = (p: Page, what: RegExp) => p.route(API, r => (what.test(r.request().url()) ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"Fictional outage"}' }) : r.continue()));
test('three subjects', async ({ page }) => {
  let once = true; await onboard(page, { email: mail('three'), name: 'Ananya Rao', week: null }, async n => { if (n !== 'profile' || !once) return; once = false; await page.waitForTimeout(6500); for (const s of ['Phonetics & Reading', 'Gymnastics', 'Football']) await page.getByRole('checkbox', { name: s, exact: true }).click(); await page.waitForTimeout(250); await pic(page, 'more-three'); say({ step: 'three', ...(await seen(page)) }); });
});
test('opening again', async ({ page }) => {
  const email = mail('open'); await onboard(page, { email, name: 'Ananya Rao', gender: 'Female' });
  // As it is, no delay: what is painted until Today is there.
  await page.goto('/', { waitUntil: 'commit' }); const t0 = Date.now(), at: string[] = []; for (let i = 0; i < 40; i++) { const w = (await seen(page).catch(() => ({ ids: '', w: '' }))); const k = `${w.ids.split(',')[0]}/${w.w.slice(0, 70)}`; if (at.at(-1)?.split('ms ')[1] !== k) at.push(`${Date.now() - t0}ms ${k}`); if (w.ids.includes('v6-weeks')) break; await page.waitForTimeout(40); } say({ step: 'opening, normal speed', at });
  await page.route('https://127.0.0.1:54322/**', async r => { await new Promise(ok => setTimeout(ok, 1500)); await r.continue().catch(() => undefined); }); await page.goto('/'); await page.waitForTimeout(700); await pic(page, 'more-open'); say({ step: 'opening, slow', ...(await seen(page)) });
  await page.unroute('https://127.0.0.1:54322/**'); await page.waitForTimeout(5000);
  // The coach's own facts cannot be read.
  await down(page, /coach_look|coach_profile|profiles/); await page.goto('/'); await page.waitForTimeout(5000); await pic(page, 'more-nofacts-today'); say({ step: 'own facts fail, Today', ...(await seen(page)) }); await b(page, /Personalize/).click().catch(() => undefined); await page.waitForTimeout(1500); await pic(page, 'more-nofacts-look'); say({ step: 'own facts fail, Make it yours', ...(await seen(page)) }); await page.unroute(API);
});
test('page ready without facts, look offline', async ({ page, context }) => {
  await onboard(page, { email: mail('facts'), name: 'Ananya Rao', gender: 'Female' }, async n => { if (n === 'week') await down(page, /coach_profile|profiles/); if (n === 'snapshot') { await page.waitForTimeout(800); await pic(page, 'more-page'); say({ step: 'page ready, own facts fail', ...(await seen(page)) }); await page.unroute(API); }
    if (n === 'personalise') { await page.waitForTimeout(6000); await context.setOffline(true); await page.getByText('Sketchbook', { exact: true }).click(); await page.waitForTimeout(1200); await pic(page, 'more-look-offline'); say({ step: 'look offline', ...(await seen(page)) }); await context.setOffline(false); await page.waitForTimeout(1500); } });
});
test('build fails again', async ({ page }) => {
  const email = mail('again'); let stop = false; await onboard(page, { email, name: 'Ananya Rao' }, async n => { if (n === 'week') await page.route(API, r => (/rest\/v1\/batches|save_class_session/.test(r.request().url()) && r.request().method() === 'POST' ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Fictional outage"}' }) : r.continue())); if (n === 'snapshot') { await pic(page, 'more-lost-page'); say({ step: 'page after a failed save', ...(await seen(page)) }); } }).catch(e => { stop = true; say({ stop: String(e).slice(0, 100) }); }); void stop;
  await page.unroute(API); await b(page, /Classes$/).last().click(); await page.waitForTimeout(1500); await pic(page, 'more-lost-classes'); say({ step: 'same visit, Classes', ...(await seen(page)) }); await b(page, 'Add my schedule').click().catch(() => undefined); await page.waitForTimeout(700); await b(page, /Manual/).click().catch(() => undefined); await page.waitForTimeout(500); await pic(page, 'more-lost-manual'); say({ step: 'same visit, Add my schedule, Manual', ...(await seen(page)) });
  await page.goto('/'); await page.waitForTimeout(3500); await b(page, /Manual/).click().catch(() => undefined); await page.waitForTimeout(400); say({ step: 'opened again, Manual', ...(await seen(page)), batches: sql(`select count(*) from batches b join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0] });
});
void signIn;
