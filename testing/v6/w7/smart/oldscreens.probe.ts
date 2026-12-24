// P296 round 8: the old S1 and S2 list on real local services. V6 off (OFF_URL): 12905, 13003, 6205. V6 on: 4101, a new class in Classes, 13701 and 13583 on the way to families. EXPECTED: expected-oldlist.ts.
import { readFileSync } from 'node:fs';
import { test, type Browser, type Page } from '@playwright/test';
import { b, signIn, sql } from '../real';

const DIR = process.env.SMART_SHOTS!, OFF = process.env.OFF_URL!, st = JSON.parse(readFileSync(process.env.SMART_F!, 'utf8')) as Record<string, { email: string }>;
const words = async (p: Page, wait = 1300) => { await p.waitForTimeout(wait); return (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | '); };
const phone = async (browser: Browser, baseURL?: string) => { const p = await (await browser.newContext({ viewport: { width: 390, height: 812 }, timezoneId: 'Asia/Kolkata', ...(baseURL ? { baseURL } : {}) })).newPage(); p.setDefaultTimeout(9000); return p; };
const say = (k: string, text: string, n = 700) => console.log(`=> ${k}: ${text.slice(0, n)}`);
const shot = (p: Page, n: string) => p.screenshot({ path: `${DIR}Q296q-${n}.png` });
const old = async (browser: Browser, k: string) => { const p = await phone(browser, OFF); await p.goto('/'); await p.getByLabel('Email address').fill(st[k].email); await p.getByLabel('Password').first().fill('fictional-pass-9'); await b(p, 'Sign in').click(); await words(p, 6000); return p; };
test.describe.configure({ timeout: 100_000 });

test('12905 old', async ({ browser }) => {
  const p = await old(browser, 'rep'); say('old home', await words(p, 300), 300);
  await p.getByRole('tab', { name: 'Schedule', exact: true }).click(); say('old schedule before', await words(p), 500);
  await b(p, 'Repeating schedule').click(); const pick = p.getByLabel('Batch for the repeating schedule').first(); if (await pick.evaluate(e => e.tagName) === 'SELECT') await pick.selectOption({ label: 'Clay Club' }); else { await pick.click(); await words(p, 600); await p.getByRole('button', { name: /Clay Club/ }).or(p.getByRole('radio', { name: /Clay Club/ })).last().click(); } await words(p, 600);
  await b(p, 'Repeat a class weekly').click(); const today = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Asia/Kolkata' }).format(new Date());
  await b(p, new RegExp(`^${today}$`)).first().click(); await p.getByLabel('Start time').fill('23:05'); await p.getByLabel('End time').fill('23:45'); await b(p, 'Preview dates').click(); await words(p, 1500);
  await b(p, /^Create/).first().click(); const w = await words(p, 2500); say('old after Create', w, 1600); say('old: in the list of the day', String(/11:05|23:05/.test(w))); await p.getByText(/11:05|23:05/).first().scrollIntoViewIfNeeded().catch(() => undefined); await shot(p, '12905--created');
});
test('6205 old', async ({ browser }) => {
  const p = await old(browser, 'hol'); await p.route(/rpc\/cancel_class/, r => (r.request().method() === 'OPTIONS' ? r.fallback() : r.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"code":"XX000","message":"forced"}' })));
  await p.getByRole('tab', { name: 'Schedule', exact: true }).click(); await words(p); await b(p, 'Holidays').click(); await b(p, 'Mark this day as a holiday').click(); await words(p, 500); await b(p, 'Cancel classes').click();
  for (const s of [1500, 4000]) { const w = await words(p, s); say(`6205 after ${s} ms`, (w.match(/[^|]*(could not|not cancelled|not saved|try again|retry|Reference)[^|]*/gi) ?? ['no message']).join(' / '), 500); } await shot(p, '6205--failed');
  say('6205 in the database', sql(`select status,count(*) from class_sessions s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${st.hol.email}' group by 1`).join(' ; ').replace(/\t/g, ' '));
});
test('13003 old', async ({ browser }) => {
  const p = await old(browser, 'rep'); await p.goto(`${OFF}/`); await words(p, 3000);
  for (const name of [/My Class Page|Class page|Your page/i, /Menu|More/i]) { const x = b(p, name).first(); if (await x.count()) { await x.click(); say('13003 opened', await words(p), 400); break; } }
  const again = b(p, /My Class Page|Class page|Your page/i).first(); if (!await p.getByTestId('page-editor').count() && await again.count()) await again.click(); await words(p, 1800);
  const edit = b(p, /^Edit|Edit my page|Edit page/i).first(); if (!await p.getByTestId('page-editor').count() && await edit.count()) { await edit.click(); await words(p, 1500); }
  const pill = p.getByRole('checkbox', { name: /my place/i }).first(); if (!await pill.count()) { say('13003', `no such choice here: ${await words(p, 200)}`, 700); await shot(p, '13003--where'); return; }
  await pill.scrollIntoViewIfNeeded(); if (await pill.getAttribute('aria-checked') !== 'true') await pill.click(); await words(p, 500);
  say('13003 colours', JSON.stringify(await pill.evaluate(e => { const t = [...e.querySelectorAll('*')].find(x => x.children.length === 0 && x.textContent) ?? e; return { text: getComputedStyle(t).color, pill: getComputedStyle(e).backgroundColor, checked: e.getAttribute('aria-checked') }; }))); await shot(p, '13003--chosen');
});
test('4101 V6', async ({ browser }) => {
  const p = await phone(browser); await signIn(p, st.rep.email); await words(p, 3500); let how: 'hold' | 'fail' | 'ok' = 'hold';
  await p.route(/rest\/v1\/(students|enrolments)|rpc\/.*(student|roster)/i, async r => { if (r.request().method() === 'OPTIONS' || how === 'ok') return r.fallback(); if (how === 'fail') return r.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"forced"}' }); await new Promise(done => setTimeout(done, 45000)); return r.abort().catch(() => undefined); });
  await p.goto('/'); await words(p, 1500); await b(p, /Students$/).last().click(); const t0 = Date.now(); let last = '';
  while (Date.now() - t0 < 40000) { const w = (await words(p, 500)).replace(/^coachplus\. \| [^|]+\| 🔔 \| ☰ \| /, '').slice(0, 150); if (w !== last) { say(`4101 held, ${Math.round((Date.now() - t0) / 1000)} s`, w, 170); last = w; } if (/try again/i.test(w)) break; }
  await shot(p, '4101--held'); how = 'ok'; await b(p, /try again/i).first().click().catch(() => say('4101', 'no Try again')); say('4101 after Try again', await words(p, 3000), 260); await shot(p, '4101--again');
  await b(p, /Add students/i).first().click(); await p.getByLabel('Student names').fill('Mina Test'); how = 'fail'; await b(p, 'Add these students').click(); say('4101 save fails', (await words(p, 2500)).slice(0, 420), 440); await shot(p, '4101--save'); how = 'ok'; await words(p, 9000); say('4101 saved by itself', sql(`select count(*) from students s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${st.rep.email}' and s.name like 'Mina%'`).join(), 60); await words(p, 2500);
});
test('names on the way to families', async ({ browser }) => {
  const p = await phone(browser); await signIn(p, st.nam.email); await words(p, 3500); const sent = () => sql(`select count(*) from batch_announcements where batch_id in (select b.id from batches b join academies a on a.id=b.academy_id join auth.users u on u.id=a.owner_id where u.email='${st.nam.email}')`).join();
  await b(p, /Classes$/).last().click(); await words(p); await p.getByText('Art Club').first().click(); await words(p, 900); await b(p, /Send broadcast message/).click(); say('sheet', (await words(p, 900)).slice(-420), 430);
  for (const [n, text] of [['script', 'रोहन ने अच्छा गाया'], ['bengali', 'সুজিতের গান সুন্দর'], ['word', 'આશા છે કે સૌ મજામાં હશો'], ['everyday', 'Please bring a water bottle and a towel']] as const) {
    const box = p.getByRole('textbox').last(); await box.fill(text); await words(p, 700); const send = b(p, /Send/i).last(); await send.click().catch(() => undefined); const w = await words(p, 2200); say(`message ${n}`, (w.match(/[^|]*[“"][^|]*[”"][^|]*/g) ?? [w.slice(-260)]).slice(0, 3).join(' / '), 420); await shot(p, `names--${n}`); say(`messages in the database after ${n}`, sent());
    const back = b(p, /^(Reword|Yes|Change|Not now)/i).first(); if (await back.count()) { await back.click().catch(() => undefined); await words(p, 600); } if (n === 'everyday') break;
  }
});
