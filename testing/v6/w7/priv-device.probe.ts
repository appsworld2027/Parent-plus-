// W7 lane PRIV (c): what stays on the device after sign-out, after a session that ended by itself, and for a second coach in the same browser.
import { test, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { b, onboard, PASS, SHOTS, signIn, sql } from './real';
const S = JSON.parse(readFileSync(SHOTS + 'priv-state.json', 'utf8')), OUT: string[] = [], say = (x: string) => { OUT.push(x); console.log(x.slice(0, 900)); };
const NAMES = /Mira|Om Patil|Joy|Fernandes|आरव|Zoë|Kabir|Farah|Ananya|priv-|@example|access_token|refresh_token|secretish/i;
async function kept(page: Page, tag: string) {
  const k = await page.evaluate(async () => { const all = (s: Storage) => Object.fromEntries(Object.keys(s).map(x => [x, s.getItem(x) ?? '']));
    const dbs = await Promise.all((await indexedDB.databases()).map(async d => `${d.name} v${d.version}`)); return { local: all(localStorage), session: all(sessionStorage), dbs, caches: await caches.keys().catch(() => ['n/a']), sw: (await navigator.serviceWorker?.getRegistrations().catch(() => []))?.length ?? 0, url: location.href, title: document.title, history: history.length, state: JSON.stringify(history.state) }; });
  const cookies = await page.context().cookies(), flag = (o: Record<string, string>) => Object.entries(o).map(([n, v]) => { let t = v; try { t = decodeURIComponent(v); } catch { /* raw */ } return `${n}(${v.length}b${NAMES.test(t) || NAMES.test(n) ? ' HAS ' + NAMES.exec(n + ' ' + t)![0] : ''})`; });
  say(`-- ${tag}\n   local: ${flag(k.local).join(' ; ')}\n   session: ${flag(k.session).join(' ; ')}\n   indexedDB: ${k.dbs} caches: ${k.caches} cookies: ${cookies.length} workers: ${k.sw} url: ${k.url} title: ${k.title} state: ${k.state}`); return k;
}
const out = async (page: Page) => { await b(page, 'Menu').click(); await b(page, /^Settings|Settings/).last().click(); await b(page, 'Sign out').click(); };
test('device', async ({ browser }) => {
  test.setTimeout(200_000); const o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true }, ctx = await browser.newContext(o), page = await ctx.newPage();
  await signIn(page, S.coach); await page.getByTestId('v6-today').waitFor(); await b(page, /Students$/).last().click(); await page.waitForTimeout(700); await page.getByText('Mira S').first().click(); await page.waitForTimeout(700); await kept(page, 'signed in, child open'); await b(page, 'Back').click();
  await b(page, /Feedback$/).last().click(); await b(page, /Type$/).click(); await b(page, 'Mira S').click(); await page.getByLabel('Write feedback').fill('secretish words about Mira'); await kept(page, 'feedback half written'); 
  await b(page, /Today$/).last().click(); await page.waitForTimeout(500); await out(page); await page.waitForTimeout(2500); say('screen after sign-out: ' + (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 160)); await page.screenshot({ path: SHOTS + 'priv-c-signedout.png' }); await kept(page, 'after sign-out');
  await page.goBack().catch(() => undefined); await page.waitForTimeout(800); say('browser Back: ' + NAMES.exec(await page.locator('body').innerText())?.[0] + ' ' + page.url()); await page.goto('/'); await page.waitForTimeout(1500); say('reload: ' + (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 120)); await kept(page, 'after reload');
  // the same tab, half-written words, then the session is ended on the server
  await signIn(page, S.coach); await page.getByTestId('v6-today').waitFor(); await b(page, /Feedback$/).last().click(); await b(page, /Type$/).click(); await page.waitForTimeout(300); say('own words offered again after sign-in: ' + await page.getByLabel('Write feedback').inputValue()); await page.getByLabel('Write feedback').fill('secretish again Mira');
  sql(`delete from auth.sessions where user_id=(select id from auth.users where email='${S.coach}')`); await page.evaluate(() => { for (const s of [sessionStorage, localStorage]) for (const k of Object.keys(s)) if (/auth-token\./.test(k)) { /* leave: the token is still there, the server refuses it */ } });
  await b(page, /Students$/).last().click(); await page.waitForTimeout(1500); await b(page, /Today$/).last().click().catch(() => undefined); await page.waitForTimeout(2500); say('server ended the session, same tab: ' + (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 220)); await kept(page, 'server ended session');
  await page.reload(); await page.waitForTimeout(3500); say('reloaded: ' + (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 260)); await page.screenshot({ path: SHOTS + 'priv-c-ended.png' }); await kept(page, 'server ended session, reloaded');
  // a second coach in the same tab without closing the browser
  await page.context().clearCookies(); if (await b(page, 'Menu').count()) await out(page); await page.waitForTimeout(1500);
  const second = `priv-s${Date.now().toString(36)}@example.test`; await onboard(page, { email: second, name: 'Bela Iyer', gender: 'Female', week: 'Mon Wed Fri 4pm Juniors' }); say('second coach Today names the first coach’s people: ' + /Mira|Ananya|Kabir|Farah/.exec(await page.locator('body').innerText()));
  await b(page, /Students$/).last().click(); await page.waitForTimeout(900); say('second coach Students: ' + (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200)); await b(page, /Feedback$/).last().click(); await page.waitForTimeout(900); say('second coach Feedback: ' + (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200)); await page.screenshot({ path: SHOTS + 'priv-c-second.png' });
  const k = await kept(page, 'second coach signed in'); const leftover = Object.entries({ ...k.local, ...k.session }).filter(([n, v]) => /Mira|Ananya|priv-a|Kabir/.test(n + safe(v))); say('left from the first coach: ' + JSON.stringify(leftover.map(x => x[0])));
  await b(page, /Today$/).last().click(); await out(page); await page.waitForTimeout(2000); await kept(page, 'second coach signed out');
  // a parent
  const pc = await browser.newContext(o), p = await pc.newPage(); await p.goto('/parent'); await p.getByLabel('Email address').first().fill(S.parent); await p.locator('input[type=password]').first().fill(PASS); await b(p, 'Sign in').click(); await b(p, 'Refresh family records').waitFor(); await p.waitForTimeout(1500); await kept(p, 'parent signed in');
  await b(p, 'My family setup').click(); await p.waitForTimeout(500); await b(p, /Sign out|Log out/).last().click(); await p.waitForTimeout(800); if (await b(p, /^Sign out/).count()) await b(p, /^Sign out/).last().click(); await p.waitForTimeout(1500); say('parent out: ' + (await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 120)); await kept(p, 'parent signed out');
  writeFileSync(SHOTS + '../priv-device.txt', OUT.join('\n'));
});
const safe = (v: string) => { try { return decodeURIComponent(v); } catch { return v; } };
