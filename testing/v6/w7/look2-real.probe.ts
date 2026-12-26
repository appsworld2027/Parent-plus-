// S36-14, R44-06, 07, 09 on the real local services (stack/up.sh): new coaches sign up, publish and share; a guest opens the page. The app is served under an https name, because a file is only made for one.
import { appendFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { flat, missing, noShareSheet, pdfPictures, pdfText, share, sheet } from './look2';
import { b, onboard, sql, type Coach } from './real';
import { publishPage } from './real';

const HOST = 'https://coach.example.test', OUT = process.env.LOOK2_OUT!, TAG = Date.now().toString(36), say = (...x: unknown[]) => appendFileSync(`${OUT}/real.txt`, x.map(y => (typeof y === 'string' ? y : JSON.stringify(y))).join(' ') + '\n');
test.use({ baseURL: HOST, actionTimeout: 15_000, timezoneId: 'Asia/Kolkata' });
/** The browser keeps an https name away from this machine's own address, so the services' answers are carried over by the test, unchanged. */
const serve = async (page: Page) => { await page.route('https://127.0.0.1:54322/**', async r => { try { await r.fulfill({ response: await r.fetch() }); } catch { /* the test ended */ } }); await page.route(`${HOST}/**`, async r => { try { await r.fulfill({ response: await r.fetch({ url: r.request().url().replace(HOST, 'http://127.0.0.1:18092') }) }); } catch { /* the test ended */ } }); };
/** As this coach, through the database function the earlier editor used. */
const as = (id: string, call: string) => sql(`begin; set local role authenticated; select set_config('request.jwt.claims','{"sub":"${id}","role":"authenticated"}',true); ${call}; commit`).slice(1).join(' ');
const OLD = [`select save_coach_page('Superstar art with prizes','OLDWORDS my children always win medals and I am the best','5 to 9 years','Indiranagar, Bengaluru','Rs 1500 a month')`,
  `select save_coach_page_v2(jsonb_build_object('experience','OLDWORDS experience ten years','qualifications','OLDWORDS gold medal','philosophy','OLDWORDS philosophy','teaching_modes',jsonb_build_array('offline'),'programmes','[]'::jsonb,'contact_channels','[]'::jsonb))`];
const home = async (page: Page) => { await page.goto('/'); await expect(page.getByTestId('v6-today')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const COACHES: [string, Coach, string[]?][] = [
  ['drawing', { email: '', name: 'Ananya Rao', call: 'Ananya', subjects: ['Drawing & Art'], gender: 'Female', week: 'Mon Wed Fri 4pm Beginners, Mon Wed Fri 5pm Intermediate, Mon Wed Fri 6pm Advanced' }],
  ['gymnastics', { email: '', name: 'Arjun Nair', call: 'Arjun', subjects: ['Gymnastics'], gender: 'Male', week: 'Tue Thu 5pm Juniors, Sat 9am Seniors' }],
  ['old words', { email: '', name: 'Meera Iyer', call: 'Meera', subjects: ['Drawing & Art'], gender: 'Female', week: 'Mon Wed 4pm Beginners' }, OLD],
  ['phonetics', { email: '', name: 'Neha Shah', call: 'Neha', subjects: ['Phonetics & Reading'], gender: 'Female', week: 'Tue Thu 4pm Beginners' }],
  ['football', { email: '', name: 'Rahul Das', call: 'Rahul', subjects: ['Football'], gender: 'Male', week: 'Sat Sun 7am Beginners' }],
  ['hindi name', { email: '', name: 'मीरा जोशी', call: 'मीरा', subjects: ['Drawing & Art'], gender: 'Female', week: 'Mon Wed 4pm Beginners' }],
  ['hindi area', { email: '', name: 'Meera Joshi', call: 'Meera', subjects: ['Drawing & Art'], gender: 'Female', week: 'Mon Wed 4pm Beginners' }],
  ['hindi long', { email: '', name: 'राजलक्ष्मी विश्वनाथन कृष्णमूर्ति', call: 'राजलक्ष्मी विश्वनाथन', subjects: ['Drawing & Art'], gender: 'Female', week: 'Mon Wed 4pm Beginners, Tue Thu 5pm Juniors, Sat 9am Seniors' }],
  ['tamil', { email: '', name: 'மீனாட்சி சுந்தரம்', call: 'மீனாட்சி', subjects: ['Phonetics & Reading'], gender: 'Female', week: 'Mon Wed 4pm Beginners' }],
  ['bengali', { email: '', name: 'সৌমিত্র চট্টোপাধ্যায়', call: 'সৌমিত্র', subjects: ['Football'], gender: 'Male', week: 'Mon Wed 4pm Beginners' }],
  ['urdu', { email: '', name: 'مریم خان', call: 'مریم', subjects: ['Gymnastics'], gender: 'Female', week: 'Mon Wed 4pm Beginners' }],
  ['hindi class', { email: '', name: 'Meera Joshi', call: 'Meera', subjects: ['Drawing & Art'], gender: 'Female', week: 'Mon Wed 4pm चित्रकला' }],
];
for (const [name, c, before] of COACHES) test(`real ${name}`, async ({ page, browser }) => {
  test.setTimeout(240_000); const id = name.replace(/ /g, '-'), email = `look2-${id}-${TAG}@example.test`, shot = (n: string) => page.screenshot({ path: `${OUT}/real-${id}-${n}.png` });
  await noShareSheet(page); await serve(page); await onboard(page, { ...c, email }); const user = sql(`select id from auth.users where email='${email}'`)[0];
  await home(page); await b(page, 'View Your Profile').click(); await expect(page.getByTestId('v6-page')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); if (before) { for (const q of before) as(user, q); say(name, 'earlier editor saved:', sql(`select activity,left(about,40),age_group,area,price_note,experience from coach_pages where user_id='${user}'`)); await home(page); await b(page, 'View Your Profile').click(); await page.getByTestId('v6-page').waitFor(); }
  if (name === 'drawing') { // the coach's own facts, typed where the app lets them, and the course approved
    await page.getByText('Correct what parents read', { exact: true }).click(); for (const [k, v] of [['Ages', '5 to 12 years'], ['Area', 'Indiranagar, Bengaluru'], ['Fee note', 'Rs 1500 a month']]) await page.getByLabel(k, { exact: true }).fill(v);
    await page.getByTestId('v6-correct').getByRole('button', { name: /^Save/ }).click(); await page.waitForTimeout(1200); await home(page); await page.getByText(/^(Explore|Open) →/).first().click(); await b(page, 'Use this course').click(); await b(page, 'Approve and use it').click(); await page.waitForTimeout(1500); say('course approved:', sql(`select count(*) from batch_teaching_paths p join academies a on a.id=p.academy_id where a.owner_id='${user}'`)); await home(page); await b(page, 'View Your Profile').click(); await page.getByTestId('v6-page').waitFor();
  }
  const FACTS: Record<string, [string, string][]> = { 'hindi area': [['Area', 'इंदिरानगर']], 'hindi long': [['Ages', '५ से १२ साल'], ['Area', 'श्री लक्ष्मीनारायण सामुदायिक भवन के पीछे, पुराना इंदिरानगर, बेंगलुरु'], ['Fee note', 'हर महीने पंद्रह सौ रुपये, पहली कक्षा मुफ़्त']] };
  if (FACTS[name]) { await page.getByText('Correct what parents read', { exact: true }).click(); for (const [k, v] of FACTS[name]) await page.getByLabel(k, { exact: true }).fill(v); await page.getByTestId('v6-correct').getByRole('button', { name: /^Save/ }).click(); await page.waitForTimeout(1200); say('typed:', name, flat(await page.getByTestId('v6-correct').innerText())); }
  await publishPage(page); await expect(page.getByText('Live · this is what parents see', { exact: true })).toBeVisible(); await page.waitForTimeout(800); say('PAGE', name, await sheet(page, 'page')); await shot('page');
  say('  saved:', sql(`select activity,left(about,60),age_group,area,price_note from coach_page_snapshots where user_id='${user}'`));
  const slug = sql(`select coalesce(nullif(slug,''),token) from coach_pages where user_id='${user}'`)[0], guest = await (await browser.newContext({ baseURL: HOST, ignoreHTTPSErrors: true, viewport: { width: 390, height: 812 } })).newPage(); await serve(guest); await guest.goto(`/c/${slug}`); await expect(guest.getByTestId('v6-par_open')).toContainText('About the programme', { timeout: 15_000 }); say('GUEST', name, flat(await guest.locator('body').innerText())); await guest.screenshot({ path: `${OUT}/real-${id}-guest.png` });
  for (const q of ['What are the fees?']) if (await b(guest, 'Ask a question').count()) { await b(guest, 'Ask a question').click(); await b(guest, q).click(); await guest.waitForTimeout(500); say('  answer:', flat(await guest.getByTestId('v6-par_faq').innerText()).slice(0, 420)); } await guest.context().close();
  for (const [kind, door] of [['brochure', /^Brochure/], ...(name === 'old words' ? [['creative', /^Poster/], ['card', /^Digital card/], ['wa', /^WhatsApp kit/]] as const : [])] as const) {
    await home(page); await b(page, 'Menu').click(); await page.getByRole('button', { name: /Marketing kit/ }).click(); await page.getByRole('button', { name: door }).click(); await expect(page.getByTestId(`v6-${kind}`)).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); const said = await sheet(page, kind); await shot(kind); say('SCREEN', kind, name, said);
    await page.evaluate(() => { const w = window as any; w.__told = []; new MutationObserver(() => document.querySelectorAll('[role=alert],[role=status]').forEach(e => { const t = e.textContent?.trim(); if (t && !w.__told.includes(t)) w.__told.push(t); })).observe(document, { subtree: true, childList: true, characterData: true }); });
    const ext = kind === 'brochure' ? 'pdf' : 'png', file = await share(page, `${OUT}/real-${id}-${kind}.${ext}`); say('  file:', !!file, 'told:', file ? '' : flat(await page.evaluate(() => (window as any).__told.join(' / ')))); if (kind !== 'brochure' || !file) continue;
    const text = pdfText(file); pdfPictures(file, `${OUT}/real-${id}-pdf`); const lines = said.slice(said.findIndex(l => / Programme$/.test(l)), said.indexOf('Share')); say('  not in file:', missing(lines, text)); say('  text:', flat(text));
  }
});
