// QA-DEF-15068: a class review saved offline, the page closed, is sent once after the same coach signs in again.
// node walk.js <base address> [second]     "second": another coach uses the phone in between (point 5).
// "local" as address starts the static server for rel/dist on port 4599. Invented people only; nothing is sent to a parent.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const LOCAL = 'http://localhost:4599', arg = process.argv[2] || 'local', BASE = (arg === 'local' ? LOCAL : arg).replace(/\/$/, ''), SECOND = process.argv[3] === 'second';
const run = Date.now(), OUT = path.join(__dirname, 'shots', `${BASE === LOCAL ? 'local' : 'live'}${SECOND ? '-second' : ''}`); fs.mkdirSync(OUT, { recursive: true });
const pw = () => 'Tw!' + crypto.randomBytes(9).toString('hex') + 'Qz7';
const A = { mail: `p405-walk-${run}1@example.test`, pw: pw(), name: 'Walka Fernley' }, B = { mail: `p405-walk-${run}2@example.test`, pw: pw(), name: 'Ottiline Marsh' };
const CLASS = 'Story Colours', CHILD = 'Nilo Testwren', WORDS = 'Nilo was unsure at first but drew a bold zebra. The pattern strips worked really well.', KID = 'Unsure at first but drew a bold zebra', LINE = 'Pattern strips worked really well';
const SECRET = /zebra|pattern strips worked|Nilo|Testwren|Story Colours|Walka|not saved yet|kept on this phone/i, KEY = 'parentplus.outbox.v1';
const results = [], accounts = []; let failed = 0, stage = 'start', page, shotNo = 0;
const say = (id, ok, what, seen = '') => { if (!ok) failed++; results.push(id); console.log(`${ok ? 'PASS' : 'FAIL'} (${id}) ${what}${seen ? ' | seen: ' + String(seen).replace(/\s+/g, ' ').slice(0, 420) : ''}`); };
const pageErrors = [], consoleErrors = [], saves = []; // saves: every save_class_review request and its answer

function serve() {
  const D = path.join(__dirname, 'rel/dist'), T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
  return new Promise(done => { const s = http.createServer((q, r) => { let f = path.join(D, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = D + '/index.html'; r.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); }).listen(4599, () => done(s)); });
}
const pause = (ms = 1200) => page.waitForTimeout(ms), body = () => page.innerText('body');
const btn = n => page.getByRole('button', { name: n, exact: typeof n === 'string' });
const tap = async (n, last = false) => { const b = last ? btn(n).last() : btn(n).first(); await b.click({ timeout: 30000 }); await pause(900); };
const see = async n => { await page.screenshot({ path: path.join(OUT, `${String(++shotNo).padStart(2, '0')}-${n}.png`) }); };
const box = () => page.evaluate(k => ({ local: localStorage.getItem(k) || '', tab: sessionStorage.getItem(k) || '' }), KEY);
const words = b => { try { return decodeURIComponent(b.local + b.tab); } catch { return b.local + b.tab; } };
/** Every word of the page's text, sheet and all, also what a screen reader hears. */
const all = () => page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' ') + ' ' + [...document.querySelectorAll('input,textarea')].map(e => e.value).join(' '));
const count = async t => { let n = 0; for (const e of await page.getByText(t, { exact: true }).all()) if (await e.isVisible()) n++; return n; };

async function open(context) {
  page = await context.newPage(); page.on('pageerror', e => pageErrors.push(`${stage}: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(`${stage}: ${m.text().slice(0, 160)}`); });
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' }); await btn('Get started').waitFor({ timeout: 45000 }).catch(async () => { const t = await body(); if (/verify your browser|security checkpoint/i.test(t)) throw new Error('BLOCKED by the robot check of the host: ' + t.slice(0, 120)); throw new Error('the first page did not come: ' + t.slice(0, 200)); }); await pause();
}
async function signUp(who) {
  await tap('Get started'); await page.getByLabel('Email', { exact: true }).fill(who.mail); await page.getByLabel('Password', { exact: true }).fill(who.pw); await page.getByLabel('Confirm password', { exact: true }).fill(who.pw); await tap('Create account');
  await page.getByText('Your profile', { exact: true }).waitFor({ timeout: 45000 }); accounts.push(who.mail);
  await page.getByLabel('Name', { exact: true }).fill(who.name); await page.getByRole('checkbox', { name: 'Drawing & Art' }).click(); await page.getByRole('radio', { name: 'Female', exact: true }).click(); await tap('Continue');
  await page.getByLabel('Academy name', { exact: true }).fill(`P405 ${who.name.split(' ')[1]} Studio`); await tap('Continue'); await btn('✋ Manual').waitFor({ timeout: 45000 });
}
async function signIn(who) {
  await tap('I already have an account'); await page.getByLabel('Email', { exact: true }).fill(who.mail); await page.getByLabel('Password', { exact: true }).fill(who.pw); await tap('Sign in', true);
  await page.getByText(`Hi ${who.name.split(' ')[0]}`).or(page.getByText(CLASS)).or(btn('Students')).first().waitFor({ timeout: 45000 });
}
/** A class that begins at the next five minutes of today. Started and ended by hand, it can be reviewed at once. */
async function makeClass() {
  const d = new Date(Math.ceil((Date.now() + 90000) / 300000) * 300000 + 19800000), H = d.getUTCHours(), M = String(d.getUTCMinutes()).padStart(2, '0');
  await tap('✋ Manual'); await tap(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]); await page.getByLabel('Time, opens the time picker').click(); const s = page.locator('select'); await s.nth(0).selectOption({ label: String(H % 12 || 12) }); await s.nth(1).selectOption({ label: M }); await tap(H > 11 ? 'PM' : 'AM');
  await page.getByLabel('Class name', { exact: true }).fill(CLASS); await tap('+ Add this class'); await tap('Preview my week'); await tap('Confirm my week'); await tap('Your profile is ready →'); await tap('Skip to Home');
}

(async () => {
  const server = BASE === LOCAL ? await serve() : null, browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-IN', timezoneId: 'Asia/Kolkata' }); context.setDefaultTimeout(30000);
    context.on('request', r => { if (/\/rpc\/save_class_review/.test(r.url()) && r.method() === 'POST') saves.push({ r, stage, status: 'none' }); });
    context.on('response', r => { const s = saves.find(x => x.r === r.request()); if (s) s.status = r.status(); });
    const sentOk = () => saves.filter(s => s.status >= 200 && s.status < 300);

    stage = 'set-up'; await open(context); await signUp(A); await makeClass();
    await tap('Students'); await tap('Add students'); await page.getByLabel('Student names', { exact: true }).fill(CHILD); await tap('Add these students'); await page.getByText(CHILD).first().waitFor(); await pause();
    await tap('Classes'); await tap(`Open ${CLASS}`); await tap('▶ Start class'); await tap('✓ Mark attendance'); await tap('Present'); await tap('Done'); await page.getByText('1 of 1 marked present').waitFor(); await tap('End class');
    await tap(new RegExp(`Review ${CLASS}`)); await tap('Write'); await see('review-open');

    stage = 'offline'; await context.setOffline(true); await page.getByLabel('Your words about the class').fill(WORDS); await tap('Prepare my review'); await page.getByText('Check your review', { exact: true }).waitFor(); await see('offline-check');
    await tap(/^Save \d+ notes?$/); await pause(2500); await see('offline-saved'); let t = await body();
    say('0', /Not saved yet/.test(t) && /saves by itself when you’re online/.test(t) && !/added to Nilo’s page|Done, Coach/.test(t), 'offline Save says it is not saved yet, kept on this phone, and never "done"', t.slice(t.lastIndexOf('Not saved yet')));
    await tap('Done', true); await see('offline-home'); t = await body(); say('0', /Not saved yet/i.test(t) && !/\d notes? saved/.test(t), 'Home while it waits: "Not saved yet", no "notes saved"', (t.match(/📡[^\n]*/) || [''])[0] + ' / ' + (t.match(/⏳[^\n]*\n[^\n]*\n?[^\n]*/) || [''])[0]);
    let b = await box(); say('0', b.local && !b.tab && /zebra/.test(words(b)), 'it lies in the local storage, not in the tab', `local ${b.local.length} characters, tab ${b.tab.length}`); say('0', sentOk().length === 0, 'nothing reached the server', saves.length + ' tries');

    stage = 'closed'; await page.close(); await context.setOffline(false); await new Promise(r => setTimeout(r, 1500));
    stage = 'signed out'; await open(context); await pause(4000); await see('signed-out'); t = await all(); b = await box();
    say('1', !SECRET.test(t), 'before signing in nothing of the review, child, class or coach is visible', (t.match(SECRET) || [t.slice(0, 80)])[0]); await tap('I already have an account'); await see('sign-in-page'); t = await all(); say('1', !SECRET.test(t) && !t.includes('@example.test'), 'nor on the sign-in page', t.slice(0, 80));
    say('1', /zebra/.test(words(b)), 'it is still on the phone'); say('1', saves.filter(s => s.stage === 'signed out').length === 0, 'and nothing was sent while signed out'); await tap('Back');

    if (SECOND) {
      stage = 'second coach'; const mark = saves.length; await signUp(B); await tap('I’ll add this later'); await pause(4000); if (await btn('Your profile is ready →').isVisible().catch(() => false)) await tap('Your profile is ready →'); if (await btn('Skip to Home').isVisible().catch(() => false)) await tap('Skip to Home'); await btn('Students').waitFor();
      await page.close(); await new Promise(r => setTimeout(r, 1500)); await open(context); await signIn(B); await pause(8000);
      for (const tabName of ['Home', 'Classes', 'Students', 'Feedback']) { await tap(tabName); await pause(); await see(`second-${tabName}`); t = await all(); say('5', !SECRET.test(t), `second coach, ${tabName}: nothing of the first coach`, (t.match(SECRET) || [''])[0]); }
      say('5', saves.length === mark, 'nothing was sent under the second coach', saves.length - mark); say('5', /zebra/.test(words(await box())), 'the review still waits for its own coach');
      await page.close(); await new Promise(r => setTimeout(r, 1500)); await open(context);
    }

    stage = 'back'; await signIn(A); for (let i = 0; i < 40 && !sentOk().length; i++) await pause(500); await pause(3000); await see('home-after-sign-in'); t = await body();
    say('2', sentOk().length === 1, 'the same coach signs in and the review is sent once', saves.filter(s => s.stage === 'back').map(s => s.status).join(', ') || 'no try');
    say('3', !/not saved yet|kept on this phone/i.test(t) && !(await box()).local && !(await box()).tab, 'without a reload: the waiting notice is gone and nothing waits on the phone', (t.match(/not saved yet[^\n]*|kept on this phone/i) || [''])[0]);
    say('3', /CLASS REVIEWED[\s\S]*2 notes saved/i.test(t) && !/Unfinished review|Review Story Colours/i.test(t), 'without a reload: Home says reviewed, 2 notes saved', t.slice(t.indexOf('Hi Walka') < 0 ? 0 : t.indexOf('Hi Walka'), 700));
    stage = 'reload'; await page.reload({ waitUntil: 'domcontentloaded' }); await btn('Students').waitFor({ timeout: 45000 }); await pause(4000); await see('home-after-reload'); t = await body();
    say('3', /CLASS REVIEWED[\s\S]*2 notes saved/i.test(t) && !/not saved yet|Unfinished review|Review Story Colours/i.test(t), 'after a reload: Home says reviewed, 2 notes saved, nothing waits', (t.match(/✓ CLASS[\s\S]{0,60}/i) || [''])[0]);
    await tap(/Class reviewed/); await pause(2500); await see('class-review'); const inReview = [await count(LINE), await count(KID)]; say('2', inReview[0] === 1 && inReview[1] === 1, 'in the class review each line stands once', `class line ${inReview[0]}, child line ${inReview[1]} | ` + (await body()).slice(-500));
    await page.reload({ waitUntil: 'domcontentloaded' }); await btn('Students').waitFor({ timeout: 45000 }); await pause(2000); await tap('Students'); await tap(new RegExp(CHILD)); await pause(2500); await see('child'); const tabs = page.getByRole('tab'); console.log('INFO child page', (await body()).replace(/\s+/g, ' ').slice(0, 600));
    const moments = page.getByText(/^Moments/).first(); if (await moments.isVisible().catch(() => false)) { await moments.click(); await pause(2500); } await see('child-moments'); const n = await count(KID); say('2', n === 1, 'on the child’s page (Moments) the line stands once', `${n} | ` + (await body()).slice(0, 500)); say('2', await count(LINE) === 0, 'the class line is not on the child’s page');
    say('2', sentOk().length === 1 && saves.filter(s => ['reload'].includes(s.stage)).length === 0, 'no second save after two reloads', `${sentOk().length} accepted, ${saves.length} tries in all`);
  } catch (e) { failed++; console.log(`FAIL (script or app, look) at "${stage}": ${e.message.slice(0, 700)}`); try { await see('stopped'); console.log('SCREEN', (await body()).replace(/\s+/g, ' ').slice(0, 900)); } catch {} }
  say('4', pageErrors.length === 0, 'no page errors', pageErrors.join(' || ')); console.log('INFO console errors', consoleErrors.length, [...new Set(consoleErrors)].slice(0, 12)); console.log('INFO save_class_review', saves.map(s => `${s.stage}: ${s.status}`)); console.log('INFO accounts', accounts.length, accounts.join(', ')); console.log('INFO pictures', OUT); console.log(failed ? `RESULT: ${failed} failed` : 'RESULT: all passed');
  await browser.close(); server?.close(); process.exit(failed ? 1 : 0);
})();
