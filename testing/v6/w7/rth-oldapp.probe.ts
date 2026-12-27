// Lane RTH, QA-DEF-13497: the app from before the repair (the files of the build of 804c7b4f6, V6 off, handed to the browser in place of the served ones) against the database with 202612232180.
import { existsSync, readFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { b, box, db, openCard, phone, save, say, shot, sql, st, words } from './rth-kit';
const D = '/tmp/claude-0/s/088294314898/scratchpad/roff7' /* the copy that asks the local services */;
test('an older app and a newer one', async ({ browser }) => {
  test.setTimeout(150_000); const kid = 'Jay'; sql(`delete from student_safety_cards where student_id='${st.kids[kid]}'`); const O = await phone(browser), N = await phone(browser); let calls: string[] = [];
  await O.route(u => u.hostname !== '127.0.0.1', r => r.abort());
  await O.route('http://127.0.0.1:18093/**', async r => { const u = decodeURIComponent(new URL(r.request().url()).pathname), f = D + (/js\/web\/index-/.test(u) ? '/_expo/static/js/web/index-eb398a8afbb2c23f9511f678dea48cf2.js' : u); if (u === '/') return r.fallback(); if (!existsSync(f)) return r.fulfill({ status: 404 }); await r.fulfill({ body: readFileSync(f), contentType: /js$/.test(f) ? 'application/javascript' : /css$/.test(f) ? 'text/css' : /html$/.test(f) ? 'text/html' : /json$/.test(f) ? 'application/json' : /ttf$/.test(f) ? 'font/ttf' : /svg$/.test(f) ? 'image/svg+xml' : 'image/png' }); });
  O.on('response', r => { if (/save_(student_)?safety/.test(r.url())) calls.push(r.url().split('/').pop() + ' ' + r.status()); });
  await openCard(O, 'old', kid).catch(async e => { await shot(O, 'dbg'); throw e; }); await box(O, 0).fill('Older app 90000 00001'); await save(O).click(); await O.waitForTimeout(1500); say('older app, first card', calls.splice(0), db(kid), (await words(O, 'old')).slice(0, 260));
  await openCard(N, 'old', kid); await box(N, 0).fill('Newer app 90000 00002'); await save(N).click(); await N.waitForTimeout(1500); say('newer app changes it', db(kid));
  await box(O, 1).fill('Aunt'); await save(O).click(); await O.waitForTimeout(1800); say('older app, stale', calls.splice(0), db(kid), (await words(O, 'old')).slice(0, 300)); await b(O, 'Save safety card').scrollIntoViewIfNeeded(); await shot(O, 'with-olderapp');
  await openCardAgain(O, kid); await box(O, 1).fill('Aunt'); await save(O).click(); await O.waitForTimeout(1800); say('older app, fresh card, a harmless change', calls.splice(0), db(kid), (await words(O, 'old')).slice(0, 300));
});
async function openCardAgain(p: import('@playwright/test').Page, kid: string) { await b(p, 'Back to students').click(); await p.waitForTimeout(900); await b(p, new RegExp(kid)).first().click(); await box(p, 0).waitFor(); await p.waitForTimeout(1000); }
