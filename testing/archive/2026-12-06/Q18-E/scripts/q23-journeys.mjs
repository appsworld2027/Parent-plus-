// Q23 lane E: independent re-run of critical journeys on the 605aba0f preview (real parentplus-dev).
// Password comes from env Q23_PW (never written to a file).
import { chromium } from '/home/user/Parent-plus-/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const BASE = 'https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app';
const OUT = '/home/claude/qa-q23/testing/2026-12-06/Q18-E';
const RUN = process.env.Q23_RUN, PW = process.env.Q23_PW;
const EM = r => `qa-q23-${RUN}-${r}@example.test`;
const R = {}; const step = process.argv[2];
async function open(vp = { width: 390, height: 844 }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  const log = { console: [], failed: [] };
  page.on('console', m => { if (m.type() === 'error') log.console.push(m.text().slice(0, 200)); });
  page.on('response', r => { if (r.status() >= 400) log.failed.push(`${r.status()} ${r.request().method()} ${r.url().replace(/\?.*/, '').slice(0, 120)}`); });
  return { browser, ctx, page, log };
}
const shot = (p, id, s) => p.screenshot({ path: `${OUT}/screenshots/${id}--${s}.png` });
const body = async p => (await p.locator('body').innerText()).replace(/\s+/g, ' ');
async function signup(page, path, who) {
  await page.goto(BASE + path);
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Email address', { exact: true }).fill(EM(who));
  await page.getByLabel('Password', { exact: true }).fill(PW);
  await page.getByLabel('Confirm password', { exact: true }).fill(PW);
  const t = Date.now(); await page.getByRole('button', { name: 'Create account', exact: true }).click(); return t;
}
async function signin(page, path, who) {
  await page.goto(BASE + path);
  await page.getByLabel('Email address', { exact: true }).fill(EM(who));
  await page.getByLabel('Password', { exact: true }).fill(PW);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
const { browser, ctx, page, log } = await open(step === 'p1280' ? { width: 1280, height: 800 } : undefined);
try {
  if (step === 'coach') {
    const t = await signup(page, '/', 'coach');
    await page.getByLabel('Academy name', { exact: true }).waitFor({ timeout: 60000 }); R.signupMs = Date.now() - t;
    await page.getByLabel('Your name', { exact: true }).fill('Q23 Fictional Coach');
    await page.getByLabel('Academy name', { exact: true }).fill('Q23 Fictional Studio');
    await page.getByRole('button', { name: 'Create my workspace', exact: true }).click();
    await page.getByText('Needs you').first().waitFor({ timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(6000);
    await shot(page, 'core-academy-onboarding-X-002', 'q23-01-coach-today');
    R.today = (await body(page)).slice(0, 700);
    // QA-DEF-902 menu routes
    R.menu = {};
    for (const row of ['My Teaching Path', 'Child cards', 'Packs, terms, camps', 'Batches', 'My Class Page']) {
      await page.getByRole('button', { name: /menu|support and diagnostics/i }).first().click().catch(() => page.getByText('☰').click());
      await page.waitForTimeout(1200);
      const el = page.getByText(row, { exact: true }).first();
      await el.scrollIntoViewIfNeeded(); await el.click(); await page.waitForTimeout(2500);
      const sel = await page.locator('[role=tab][aria-selected=true]').allInnerTexts().catch(() => []);
      const h = await page.locator('h1,[role=heading]').first().innerText().catch(() => '');
      R.menu[row] = { heading: h.slice(0, 60), selectedTab: sel.join('/') };
      await shot(page, 'coach-v3-menu-toast-Q7-010', 'q23-QA-DEF-902-' + row.replace(/[^A-Za-z]+/g, '-'));
    }
  }
  if (step === 'rate') {
    // QA-DEF-2802: 20 wrong sign-ins on our own account, same Auth call as the app, then the real password.
    const cfg = JSON.parse(fs.readFileSync('/home/claude/qa-q23/config/public-client.json', 'utf8'));
    const codes = [];
    for (let i = 0; i < 20; i++) {
      const r = await fetch(`${cfg.supabaseUrl}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: cfg.supabasePublishableKey, 'content-type': 'application/json' }, body: JSON.stringify({ email: EM('coach'), password: 'wrong-' + i + '-x' }) });
      codes.push(r.status);
    }
    R.wrong20 = codes.join(',');
    await signin(page, '/', 'coach');
    await page.getByText('Needs you').first().waitFor({ timeout: 60000 }).then(() => R.correctAfter = 'signed in').catch(async () => R.correctAfter = (await body(page)).slice(0, 300));
    await shot(page, 'login-signin-verification-X-023', 'q23-01-correct-after-20-wrong');
  }
  if (step === 'parent') {
    const t = await signup(page, '/parent', 'parent');
    await page.getByLabel('Your parent name', { exact: true }).waitFor({ timeout: 60000 }); R.signupMs = Date.now() - t;
    await page.getByLabel('Your parent name', { exact: true }).fill('Q23 Parent');
    await page.getByLabel('Family name', { exact: true }).fill('Q23 Test family');
    await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
    await page.getByRole('button', { name: 'Add my first child', exact: true }).waitFor({ timeout: 60000 });
    await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
    await page.getByLabel('Child name', { exact: true }).fill('Aarav Test');
    await page.getByRole('button', { name: 'Save child', exact: true }).click({ timeout: 10000 });
    await page.getByRole('tab', { name: 'Choose child Aarav Test', exact: true }).waitFor({ timeout: 60000 });
    await page.waitForTimeout(3000);
    await shot(page, 'core-parent-identity-X-001', 'q23-01-child-added-390');
    // QA-DEF-2001 scan for any pay surface across parent tabs
    const found = {};
    for (const tab of ['Home', 'Week', 'Together', 'Explore']) {
      await page.getByRole('tab', { name: new RegExp(tab) }).first().click().catch(() => {});
      await page.waitForTimeout(2000);
      const b = await body(page); found[tab] = /I have paid|Pay by UPI|fee due|Fees?\b/i.test(b) ? (b.match(/.{0,40}(I have paid|Pay by UPI|fee due|Fees?\b).{0,40}/i) || [''])[0] : 'none';
    }
    R.payScan = found;
    await shot(page, 'coach-w3-money-SC-029', 'q23-01-parent-explore-no-pay');
    // QA-DEF-2101 feed failure
    await page.route('**/rest/v1/parent_feedback_feed*', r => r.fulfill({ status: 503, body: '{"message":"QA forced"}' }));
    await page.route('**/rest/v1/rpc/parent_feedback_feed*', r => r.fulfill({ status: 503, body: '{"message":"QA forced"}' }));
    await page.reload(); await page.waitForTimeout(15000);
    const b2 = await body(page);
    R.feedFail = { createFamilyForm: /Your family, your space|Create my family workspace/.test(b2), childVisible: /Aarav Test/.test(b2), snippet: b2.slice(0, 400) };
    await shot(page, 'core-parent-workspace-X-017', 'q23-01-feed-503');
  }
  if (step === 'p1280') {
    await signin(page, '/parent', 'parent');
    await page.getByRole('tab', { name: 'Choose child Aarav Test', exact: true }).waitFor({ timeout: 60000 });
    await page.waitForTimeout(2000);
    await page.getByRole('button', { name: /Add child|Add a child/ }).first().click();
    await page.getByLabel('Child name', { exact: true }).fill('Ria Test');
    const save = page.getByRole('button', { name: 'Save child', exact: true });
    R.saveBox = await save.evaluate(el => { const r = el.getBoundingClientRect(); return `${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}`; });
    await page.mouse.wheel(0, 600); await page.waitForTimeout(800);
    R.saveBoxAfterWheel = await save.evaluate(el => { const r = el.getBoundingClientRect(); return `${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}`; });
    await shot(page, 'core-parent-workspace-X-025', 'q23-01-1280x800-add-child');
    try { await save.click({ timeout: 6000 }); R.click = 'clicked'; } catch (e) { R.click = 'click failed: ' + String(e).split('\n')[0].slice(0, 120); }
    await page.waitForTimeout(3000);
    R.riaAdded = await page.getByRole('tab', { name: 'Choose child Ria Test', exact: true }).count();
  }
} catch (e) { R.error = String(e).slice(0, 300); await shot(page, 'Q23-' + step, '99-fail'); R.at = (await body(page)).slice(0, 500); }
R.console = log.console.slice(0, 8); R.failed = log.failed.slice(0, 10);
fs.writeFileSync(`${OUT}/run-${step}.json`, JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1).slice(0, 2500));
await browser.close();
