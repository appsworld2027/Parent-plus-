// V6-SCR-62, route `teach` (V6.6-CHG-40): My teaching beside the locked prototype, four subjects, and its states. Only the coach's own lines (V6-R-85).
import { expect, test } from '@playwright/test';
import { SIZES, SUBJECTS, at, fits, goTo, keptIn, openMemory, ready, same, v6With, week } from './memoryFixture';

for (const [subject, key] of SUBJECTS) for (const [name, state] of [['nothing repeats yet', ''], ['something keeps coming up', `act('rvdemo:kept',1);`]] as const) test(`matches V6, ${subject}, ${name}`, async ({ page, browser }, info) => {
  const v6 = await v6With(browser, 'teach', key, state), { kept, data } = await keptIn(v6, subject); await openMemory(page, 'teach', {}, { subject, kept, data }); await ready(page); await same(page, v6, 'teach', info);
});
test('nothing yet: as in V6', async ({ page, browser }, info) => { const v6 = await v6With(browser, 'teach', 'drawing', 'S.hist=false;'); await openMemory(page, 'teach', {}, { kept: { rows: [], teaching: [] } }); await ready(page); await same(page, v6, 'teach', info); });
test('an owner with staff sees nothing of the staff coach here', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'teach', 'drawing'), 'drawing'); await openMemory(page, 'teach', {}, { kept: { rows: kept.rows.map(r => ({ ...r, mine: false, coach_id: 'c2', coach_name: 'Meera Iyer', reflections: [] })), teaching: [] }, data });
  await expect(page.getByText('Your reflections start here')).toBeVisible(); await expect(page.getByText('Gallery walk')).toHaveCount(0);
});
test('a reflection without a class stands in the list; one with a class opens its review', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'teach', 'drawing'), 'drawing'); kept.teaching.push({ ...kept.teaching[0], id: 'alone', body: 'Ask one open question a class', at: at('2026-12-19', '20:00'), session_id: null, batch_id: null, class_name: null, reviewed: false });
  await openMemory(page, 'teach', {}, { kept, data }); await expect(page.getByText('Ask one open question a class')).toBeVisible(); await expect(page.getByText('Sat, 19 Dec')).toBeVisible();
  await page.getByRole('button', { name: /^I spent too much time/ }).click(); await expect(page.getByTestId('v6-crec')).toBeVisible();
});
test('one class: the words speak of one; the counts are counts, no score or percentage', async ({ page, browser }) => {
  const { kept, data } = await keptIn(await v6With(browser, 'teach', 'drawing'), 'drawing'); await openMemory(page, 'teach', {}, { kept: { rows: kept.rows.slice(-1), teaching: [] }, data }); await expect(page.getByText('Last 1 class. A gap may only mean a quiet day.')).toBeVisible();
  await expect(page.getByLabel('Aarav: 1')).toBeVisible(); await expect(page.getByLabel('Rohan: None')).toBeVisible(); expect(await page.getByTestId('v6-teach').innerText()).not.toMatch(/%|\bscore|\brank|master/i);
});
test('a database without the new tables shows the empty page; a failed read the error card', async ({ page }) => {
  await openMemory(page, 'teach', {}, { data: week(), kept: { rows: [], teaching: [], missing: true } }); await expect(page.getByText('Your reflections start here')).toBeVisible(); await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.evaluate(() => { const m = (window as any).__memory; m.missing = false; m.fails = true; }); await goTo(page, 'teach'); await expect(page.getByTestId('v6-error')).toBeVisible();
});
for (const [size, width] of SIZES) test(`no word is cut or covered, ${width}`, async ({ page, browser }) => { const { kept, data } = await keptIn(await v6With(browser, 'teach', 'drawing', `act('rvdemo:kept',1);`), 'drawing'); await page.setViewportSize({ width, height: 812 }); await openMemory(page, 'teach', {}, { size, kept, data }); await ready(page); await fits(page, 'teach', width); });
test('matches V6, with a recording about my teaching; it opens that recording, and one about a child does not stand here', async ({ page, browser }, info) => {
  const v6 = await v6With(browser, 'teach', 'drawing', `S.lib.push({id:'l1',mode:'audio',title:'Shorter cues work better',secs:12,n:21,dest:'me',who:[],words:'One cue at a time',pts:[],orig:true});`), { kept, data } = await keptIn(v6, 'drawing');
  const one = { id: 'l1', revision: 1, session_id: null, batch_id: null, class_name: null, starts_at: null, students: [], mode: 'audio', purpose: 'me', title: 'Shorter cues work better', words: 'One cue at a time', points: [], seconds: 12, activity_key: null, activity_name: null, has_sound: true, from_file: false, with_ai: false, share: null, created_at: at('2026-12-21', '17:01') };
  await openMemory(page, 'teach', {}, { kept: { ...kept, captures: [one, { ...one, id: 'l2', purpose: 'student', title: 'About Aarav' }] }, data }); await ready(page); await expect(page.getByText('Shorter cues work better')).toBeVisible(); await expect(page.getByText('About Aarav')).toHaveCount(0); await same(page, v6, 'teach', info);
  await page.getByRole('button', { name: /Shorter cues/ }).click(); await expect(page.getByTestId('v6-rec1')).toBeVisible(); await expect(page.getByText('One cue at a time')).toBeVisible();
});
test('nothing else yet and the recordings cannot be read: no "start here", the error card (P358)', async ({ page }) => {
  await openMemory(page, 'today', {}, { data: week(), kept: { rows: [], teaching: [] } }); await page.evaluate(() => { const inner = window.fetch.bind(window); (window as any).__bad = true; window.fetch = async (input: any, init?: any) => (/rpc\/my_captures/.test(String(input.url ?? input)) && (window as any).__bad ? new Response(JSON.stringify({ code: '57014', message: 'timeout' }), { status: 500, headers: { 'Content-Type': 'application/json' } }) : inner(input, init)); });
  await goTo(page, 'teach'); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('Your reflections start here')).toHaveCount(0);
  await page.evaluate(() => { (window as any).__bad = false; }); await page.getByRole('button', { name: 'Try again' }).click(); await expect(page.getByText('Your reflections start here')).toBeVisible();
});
