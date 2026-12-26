// Lane TYP, part 2: a coach whose facts share nothing with the prototype (Hindi, Jaipur, one class, no students) opens every screen; every word is kept and compared with the prototype's sample values.
import { test, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { PASS, b, onboard, sql, watch } from './real';
import { DIR, keep, read, type Seen } from './typ-kit';
import { moreWays, publishPage } from './real';
const HOST = 'coach.example.test', o = { viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true }, id = Date.now().toString(36);
test.use({ launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ['--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessRespectPreflightResults,BlockInsecurePrivateNetworkRequests'] } });
// A page code is only made for an https address: the same build under a fictional host.
const https = (p: Page) => p.route(`https://${HOST}/**`, async r => { const h = { ...r.request().headers() }; delete h.origin; delete h.referer; await r.fulfill({ response: await r.fetch({ url: r.request().url().replace(`https://${HOST}`, 'http://127.0.0.1:18092'), headers: h }) }); });
test('fifty-four screens', async ({ browser }) => {
  test.setTimeout(580_000); const OUT: Record<string, Seen | string> = {}, email = `typ-hindi-${id}@example.test`; keep({ hindi: email });
  const ctx = await browser.newContext({ ...o, baseURL: `https://${HOST}`, acceptDownloads: true }), p = await ctx.newPage(), log = watch(p); await https(p);
  const note = async (pg: Page, n: string, w = 700) => { await pg.waitForTimeout(w); OUT[n] = await read(pg); await pg.screenshot({ path: `${DIR}shots/h-${n}.png` }); writeFileSync(`${DIR}hindi.json`, JSON.stringify(OUT, null, 1)); };
  const step = async (n: string, f: () => Promise<unknown>, pg = p, w = 1000) => { try { await f(); await note(pg, n, w); } catch (e) { OUT[n] = 'NO WAY ' + String(e).split('\n')[0].slice(0, 100); await pg.screenshot({ path: `${DIR}shots/h-${n}-noway.png` }); console.log('!!', n, OUT[n]); } };
  const home = async () => { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 20000 }); await p.waitForTimeout(1000); };
  const tile = (x: RegExp) => b(p, x).first().click(), tab = (x: string) => b(p, new RegExp(x + '$')).last().click();
  await onboard(p, { email, name: 'Savitri Sharma', gender: 'Female', subjects: [], week: 'Sun 11.30am Vyakaran' }, async n => {
    if (n === 'welcome') { for (let i = 1; i <= 8; i++) { await note(p, `welcome-${i}`, 200); await p.waitForTimeout(4400); } return; }
    if (n === 'profile') { await b(p, '+ Other').click(); await p.getByLabel('Search subjects', { exact: true }).fill('Hin'); await note(p, 'b_profile-search', 300); await p.getByRole('checkbox', { name: 'Hindi', exact: true }).first().click(); }
    if (n === 'schedule') { for (const [t, x] of [['voice', /Voice/], ['photo', /Photo/], ['text', /Text/], ['manual', /Manual/]] as const) await step(`b_schedule-${t}`, () => b(p, x).first().click(), p, 300); return; }
    if (n === 'week') { await note(p, 'b_review'); return; }
    if (n === 'snapshot') { for (const t of ['About', 'Programme', 'Batches', 'FAQ']) await step(`profprev-${t}`, () => p.getByRole('tab', { name: t }).or(b(p, t)).first().click(), p, 300); return; }
    await note(p, n);
  });
  await home(); await note(p, 'today'); await p.screenshot({ path: `${DIR}shots/h-today-full.png`, fullPage: true });
  await step('plan', () => tile(/open plan/)); await step('prep', () => tile(/Make it your own/)); await home(); await step('try', () => tile(/Try this today$/)); await home(); await step('ideas', () => tile(/Explore Class Activities$/));
  await home(); await step('roadmap', () => p.getByRole('button', { name: /Explore →/ }).last().click());
  await home(); await step('classes', () => tab('Classes')); await step('classes-sunday', () => tile(/^Sun/)); await step('class', () => tile(/^Open /)); await step('attendance', () => tile(/Attendance|No students yet/));
  await home(); await tab('Classes'); await step('cancel', async () => { await tile(/^Sun/); await tile(/Cancel the class|Change|Vyakaran/); await tile(/Cancel the class/); });
  await home(); await step('add-class', async () => { await tab('Classes'); await tile(/^Sat/); await tile(/Add a class/); }); await step('add-class-manual', () => tile(/Manual/));
  await home(); await step('students', () => tab('Students')); await step('addstudents', () => tile(/Add students/i)); await home(); await step('feedback', () => tab('Feedback')); await step('feedback-voice', () => tile(/Voice/)); await step('feedback-type', () => tile(/Type/));
  await home(); await step('menu', () => tile(/^Menu$/)); for (const [n, x] of [['inbox-empty', /Enquiries/], ['fees-empty', /Fees/], ['academy', /Academy/], ['settings', /Settings/], ['growth', /Growth/]] as const) { await home(); await tile(/^Menu$/); await step(n, () => tile(x)); }
  for (const [n, x] of [['observe', /Smart schedule/], ['sim', /growth simulator/], ['opps', /Business expansion/], ['glance', /at a glance/i]] as const) { await home(); await tile(/^Growth|Growth.*Expand your/); await p.waitForTimeout(700); await step(n, () => tile(x)); }
  await home(); await step('notif', () => tile(/^Notifications$/)); await home(); await step('personalise', () => tile(/^Personalize/)); await step('library', () => tile(/Browse the full library/));
  for (const t of ['Themes', 'Palettes', 'Fonts']) await step(`library-${t}`, () => p.getByRole('tab', { name: new RegExp(t) }).or(b(p, new RegExp(t))).first().click(), p, 400);
  await home(); await step('page-draft', () => tile(/View Your Profile/)); await step('page-refused', () => publishPage(p), p, 1500);
  sql(`insert into coach_pages(user_id,activity,about,age_group,area) select id,'Hindi','Hindi reading and writing for children, one small group.','8 to 11 years','Vaishali Nagar, Jaipur' from auth.users where email='${email}' on conflict (user_id) do update set age_group=excluded.age_group,area=excluded.area`);
  await home(); await tile(/View Your Profile/); await step('page-live', () => publishPage(p), p, 3500);
  for (const [n, x] of [['kit', null], ['card', /Digital card/], ['qr', /QR code/], ['wa', /WhatsApp kit/], ['brochure', /Brochure/], ['creative', /Poster/]] as const) { await home(); await tile(/^Menu$/); await tile(/Marketing kit/); await step(n, async () => { if (x) await tile(x); }, p, 1300);
    if (x) { const dl = p.waitForEvent('download', { timeout: 7000 }).catch(() => null); await b(p, 'Share').click().catch(() => {}); const f = await dl; if (f) { await f.saveAs(`${DIR}h-file-${n}-${f.suggestedFilename()}`); console.log('file', n, f.suggestedFilename()); } else console.log('file', n, 'none'); } }
  await home(); await tile(/View Your Profile/); await step('share', () => moreWays(p));
  const token = sql(`select token from coach_pages p join auth.users u on u.id=p.user_id where u.email='${email}'`)[0], g = await (await browser.newContext(o)).newPage(); const guest = `http://127.0.0.1:18092/c/${token}`;
  await step('par_open', () => g.goto(guest), g, 2500); await g.screenshot({ path: `${DIR}shots/h-par_open-full.png`, fullPage: true }); await step('par_faq', () => b(g, 'Ask a question').click(), g);
  for (const q of ['What are the timings?', 'Where are the classes?', 'What are the fees?', 'What age is it for?', 'Can we try a class?', 'Is it safe?']) await b(g, q).first().click().catch(() => {}); await note(g, 'par_faq-answers', 700);
  await step('par_enq', async () => { await g.goto(guest); await b(g, 'Enquire now').last().click(); }, g); await step('par_enq-sent', async () => { await g.getByLabel(/name/i).first().fill('Rukmini'); await g.getByLabel(/age/i).first().fill('9'); await g.getByLabel(/phone|number/i).first().fill('9000000011'); await g.getByLabel(/message/i).first().fill('Namaste'); await g.getByRole('checkbox').first().click(); await g.locator('[role=button]').filter({ hasText: /Send|Enquire|Submit/ }).last().click(); }, g, 1800);
  await home(); await tile(/^Menu$/); await step('inbox', () => tile(/Enquiries/)); await step('inbox-reply', () => b(p, 'Reply').first().click());
  // One child, only now: Student, Review, Sent and What a parent sees need one.
  await home(); await step('student', async () => { await tile(/^Add Students|Add your first students/); await p.getByLabel('Student names').fill('Harsh'); await b(p, 'Add these students').click(); await p.waitForTimeout(1500); await home(); await tab('Students'); await tile(/Harsh/); });
  await home(); await tab('Feedback'); await step('feedback-child', () => b(p, 'Harsh').first().click()); await step('review', async () => { await p.getByLabel('Topic covered').fill('Matra'); await b(p, 'Preview message').click(); }); await step('sent', () => b(p, /^Approve/).first().click(), p, 2000); await step('par_update', () => tile(/Parent Plus view|See what the parent sees/));
  await home(); await tile(/^Menu$/); await step('fees', () => tile(/Fees/)); await home(); await note(p, 'today-later');
  console.log('screens', Object.keys(OUT).length, 'no way', Object.entries(OUT).filter(([, v]) => typeof v === 'string').map(([k]) => k).join()); console.log('ERR', [...new Set(log)].slice(0, 6).join(' || ')); void PASS;
});
