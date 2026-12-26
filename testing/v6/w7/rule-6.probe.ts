// Lane RULE: draft, publish, guest, ask, enquire, unpublish (V6-R-30, 31, 32, 43, 44); closed text boxes; picking a course; ideas.
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, watch, SHOTS, sql } from './real';
import { publishPage } from './real';
const D = '/tmp/claude-0/s/088294314898/scratchpad/rule/';
test('page', async ({ page, browser }) => {
  const log = watch(page), email = readFileSync(D + 'more.txt', 'utf8').split('\n').filter(l => l.startsWith('chess ')).pop()!.split(' ')[1];
  const shot = async (p: typeof page, n: string, k = 500) => { await p.waitForTimeout(1200); await p.screenshot({ path: `${SHOTS}rule-${n}.png` }); const w = await p.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ')); console.log(`## ${n}: ${w.slice(0, k)}`); if (log.length) console.log('   E:', log.splice(0).join(' || ')); };
  const uid = sql(`select id from auth.users where email='${email}'`)[0], slug = () => sql(`select coalesce(slug,''),status,coalesce(token,'') from coach_pages where user_id='${uid}'`)[0]?.split('\t') ?? [];
  await signIn(page, email); await page.getByText('Personalize').first().waitFor({ timeout: 25000 });
  await b(page, 'View Your Profile').click(); await shot(page, 'f-page', 700); console.log('draft row', slug());
  const o = await browser.newContext({ viewport: { width: 390, height: 812 } }), g = await o.newPage();
  await g.goto(`/coach/dev-phonetics`); await shot(g, 'f-guest-coachlink', 200); if (slug()[0]) { await g.goto(`/c/${slug()[0]}`); await shot(g, 'f-guest-draft', 200); }
  await publishPage(page); await shot(page, 'f-publish', 900); console.log('after publish', slug().slice(0, 2));
  if (await b(page, 'Add these details').isVisible().catch(() => false)) { await b(page, 'Add these details').click(); await shot(page, 'f-details', 1200); console.log('boxes', await page.locator('input,textarea').evaluateAll(e => e.map(x => x.getAttribute('aria-label') + ':' + x.tagName)));
    // the closed text box, tried straight at the database with the coach's own words
    const key = 'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5', tok = (await (await page.request.post('http://127.0.0.1:54321/auth/v1/token?grant_type=password', { headers: { apikey: key }, data: { email, password: 'fictional-pass-9' } })).json()).access_token;
    const r = await page.request.post('http://127.0.0.1:54321/rest/v1/rpc/save_coach_page', { headers: { apikey: key, authorization: `Bearer ${tok}` }, data: { p_activity: 'Chess', p_about: 'My very own words about a purple rhinoceros.', p_age_group: '6 to 12', p_area: 'Indiranagar', p_price_note: '' } }); console.log('own text saved:', r.status()); }
  await page.goto('/'); await page.getByText('Personalize').first().waitFor({ timeout: 25000 }); await b(page, 'View Your Profile').click(); await page.waitForTimeout(1500); await publishPage(page); await shot(page, 'f-live', 700);
  const s = slug(); console.log('row', s[0], s[1], s[2]?.length, sql(`select left(about,60) from coach_page_snapshots where user_id='${uid}'`)); const ref = s[0] || s[2];
  await g.goto(`/c/${ref}`); await shot(g, 'f-guest', 900); console.log('rhino on page:', (await g.content()).includes('rhinoceros'));
  await b(g, /Ask a question/).first().click(); await g.waitForTimeout(800); for (const q of ['What are the timings?', 'What are the fees?', 'Is it safe?', 'Can we try a class?']) await b(g, q).first().click(); await g.getByLabel('Your question').fill('Has the coach won the national championship?'); await b(g, 'Ask').click(); await shot(g, 'f-ask', 1500);
  await b(g, 'Back').click(); await b(g, /Enquire now/).first().click(); await g.getByLabel('Your name').fill('Nita'); await g.getByLabel(/child.*age/i).fill('8'); await g.getByLabel(/Phone/i).fill('9000000001'); await g.getByRole('checkbox').click(); await b(g, 'Send to the coach').click(); await shot(g, 'f-sent', 300); console.log('enquiry rows', sql(`select child_name,parent_first_name,child_age from visitor_requests where coach_user_id='${uid}'`));
  await b(page, 'Unpublish').click(); await page.waitForTimeout(1500); await g.goto(`/c/${ref}`); await shot(g, 'f-off', 300); if (s[2]) { await g.goto(`/c/${s[2]}`); await shot(g, 'f-off-token', 200); }
  await publishPage(page); await shot(page, 'f-again', 420); console.log('again', slug().slice(0, 2));
});
