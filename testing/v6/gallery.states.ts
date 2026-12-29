// Only with V6_GALLERY (scripts/build-v6-side-by-side.mjs): the prototype's own picture of every state V6.6 brings, for each subject, so the founder's page has a left side also where the app has no right side yet. Compares nothing. At its end the pairs that are only looked at.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { SCREEN_STATES, sheetStates, steps } from '../../scripts/v6-side-by-side-states.mjs';
import { prototype } from './compare';
import { GALLERY, keep, look, markReviewTags } from './gallery';
import { parentHome } from './parentHome';
import { BATCH, KID, SESSION, SUBJECTS as COACHES, at, people, signIn, uuid, v6On } from './studentsBackend';

const SUBJECTS = [['drawing', 'drawing'], ['phonetics', 'phonetics'], ['gymnastics', 'gym'], ['football', 'football']] as const;
const all = [...SCREEN_STATES, ...sheetStates(readFileSync('docs/product/coach-v6/03-SCREENS.md', 'utf8')).map(s => ({ ...s, route: 'today' }))];
for (const [subject, key] of SUBJECTS) for (const s of all) test(`prototype picture, ${subject}, ${s.id}`, async ({ browser }) => {
  test.skip(!GALLERY, 'only for the founder’s pages');
  const page = await prototype(browser, s.route, { state: `S.exp='${key}'`, is: { screen: 'V6.6', bar: 'V6.6' } }), broken: string[] = []; page.on('pageerror', e => broken.push(String(e)));
  for (const [i, line] of steps(s.parts).entries()) { if (i) await page.waitForTimeout(3000); if (line) await page.evaluate(line); }
  await expect(page.locator('#p1 .hov.rv')).toHaveCount('sheet' in s ? 1 : 0);
  expect(broken).toEqual([]);
  // The recorder's clock and bars stand still, so two runs give one picture.
  await page.evaluate(() => { for (let i = 1; i < 9999; i++) clearInterval(i); (document.activeElement as HTMLElement | null)?.blur(); });
  await keep(page, s.id, key); await page.close();
});

// The shared picture (V6-SCR-63). Its comparison takes the picture out on both sides, which leaves a black box; here it stands in the card, and once more in the parent's own app. Nothing is measured: each side has its own drawn sample.
const DRAWN = '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#3a7"/><circle cx="450" cy="300" r="200" fill="#fc3"/></svg>', CAPTION = 'Tried it alone and smiled at the end', NOT = '(only looked at)';
const inV6 = (kid: number, cls: string, act: string, cap: string) => `setStage(9);act('crdemo:shr',1);S.shares=[{id:'x',k:S.kids[${kid}],cls:${JSON.stringify(cls)},act:${JSON.stringify(act)},cap:${JSON.stringify(cap)},n:21,sim:true}];S.shid='x';S.cr=null`, HIDDEN = '.sb,.sim[data-review],.frb,.frn{visibility:hidden!important}';
for (const who of COACHES) test(`prototype picture, ${who.id}, the shared picture beside the app's`, async ({ page, browser }) => {
  test.skip(!GALLERY, 'only for the founder’s pages');
  await signIn(page, who, { data: people(who, { moment_shares: [{ id: uuid(901), academy_id: 'academy-test', batch_id: BATCH, session_id: SESSION(5), coach_id: 'u', capture_id: uuid(902), student_id: KID(1), media_id: uuid(903), observation_id: uuid(904), activity_name: 'Shape game', caption: CAPTION, from_video: false, shared_at: at('2026-12-23', '17:05'), withdrawn_at: null, file_deleted_at: null }], class_media: [{ id: uuid(903), object_path: 'a/s/m.jpg' }] }) });
  await page.evaluate(() => { const w = window as any, inner = w.fetch.bind(w); w.fetch = async (i: any, o?: any) => (String(i?.url ?? i).includes('/storage/v1/object/sign/') ? new Response(JSON.stringify({ signedURL: '/object/sign/parentplus-class-media/a/s/m.jpg?token=t' }), { status: 200, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); });
  await page.route(/\/storage\/v1\/object\/sign\/.*token=/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: DRAWN }));
  await page.evaluate(share => { const el = document.querySelector('[data-testid=v6-today]')!, key = Object.keys(el).find(k => k.startsWith('__reactFiber$'))!; for (let f = (el as any)[key]; f; f = f.return) { const v = f.memoizedProps?.value; if (typeof v?.go === 'function' && typeof v.replace === 'function') return v.go('shr1', { share }); } throw new Error('no shell'); }, uuid(901)); // as shr1.spec.ts opens it
  await expect.poll(() => page.getByRole('img', { name: 'Shared picture', exact: true }).evaluate((e: HTMLImageElement) => e.naturalWidth)).toBe(900);
  const v6 = await v6On(browser, who, 'shr1', inV6(1, 'Beginners', 'Shape game', CAPTION)); await markReviewTags(v6); await v6.addStyleTag({ content: HIDDEN }); await look(v6, page, 'shr1', who.proto, `With its picture ${NOT}`);
});
test('prototype picture, drawing, the shared picture in the parent’s app', async ({ page, browser }) => {
  test.skip(!GALLERY, 'only for the founder’s pages');
  await page.addInitScript(() => { const later = window.setTimeout.bind(window); later(() => { const w = window as any, inner = window.fetch.bind(window), json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }), d = '2026-12-27T10:00:00Z';
    w.fetch = async (i: any, o?: any) => { const raw = String(i?.url ?? i);
      if (raw.includes('/parent_feedback_feed')) return json([{ id: 'h1', child_id: 'k1', reviewed_at: d, snapshot: { schema_version: 1, note: 'Mixed green all alone', academy_name: 'Fictional Arts', student_name: 'Fictional Tara', recorded_at: d, session_id: 's1', media_ids: ['m1'], moment: { share: 'sh1', activity: 'Colour table', class_name: 'Little Artists', class_at: d, coach_name: 'Ananya' } } }]);
      if (raw.includes('/rest/v1/class_media')) return json({ object_path: 'a/s/m1.jpg' });
      if (raw.includes('/storage/v1/object/sign/')) return json({ signedURL: '/object/sign/parentplus-class-media/a/s/m1.jpg?token=t' });
      return inner(i, o); }; }, 0); });
  await parentHome(page, { linked: true }); await page.route(/\/storage\/v1\/object\/sign\/parentplus-class-media\/.*token=/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: DRAWN })); await page.reload();
  const card = page.getByTestId('v6-picture-card'); await card.scrollIntoViewIfNeeded(); await expect.poll(() => page.getByRole('img', { name: 'Shared picture', exact: true }).evaluate((e: HTMLImageElement) => e.naturalWidth)).toBe(900); await card.evaluate(e => e.scrollIntoView({ block: 'center' }));
  const v6 = await prototype(browser, 'shr1', { state: inV6(0, 'Little Artists', 'Colour table', 'Mixed green all alone') }); await markReviewTags(v6); await v6.addStyleTag({ content: HIDDEN }); await look(v6, page, 'shr1', 'drawing', `The same card in the parent’s app ${NOT}`);
});
