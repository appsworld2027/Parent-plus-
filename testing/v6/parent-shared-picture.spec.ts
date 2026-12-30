// V6-SCR-63, V6-R-87, the parent's side: the shared picture in the Parent Plus feed looks like the card the coach saw before sending, opens by itself, and is gone when it is taken back. And the parent's own answers, with the one about AI (10-V6.6-CHANGES.md 6.6). Fictional data, a drawn picture.
import { expect, test, type Page } from '@playwright/test';
import { prototype } from './compare';
import { parentHome } from './parentHome';

const DRAWN = '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><rect width="900" height="1200" fill="#3a7"/><circle cx="450" cy="600" r="300" fill="#fc3"/></svg>';
async function open(page: Page) {
  await page.addInitScript(() => { const later = window.setTimeout.bind(window); later(() => {
    const w = window as any, inner = window.fetch.bind(window), json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }), d = '2026-12-27T10:00:00Z'; w.__lives = [];
    window.fetch = async (i: any, o?: any) => { const raw = String(i?.url ?? i);
      if (raw.includes('/parent_feedback_feed')) return json(w.__withdrawn ? [] : [{ id: 'h1', child_id: 'k1', reviewed_at: d, snapshot: { schema_version: 1, note: 'Mixed green all alone', academy_name: 'Fictional Arts', student_name: 'Fictional Tara', recorded_at: d, session_id: 's1', media_ids: ['m1'], moment: { share: 'sh1', activity: 'Colour table', class_name: 'Little Artists', class_at: d, coach_name: 'Ananya' } } }]);
      if (raw.includes('/rest/v1/class_media')) return json(w.__withdrawn ? [] : { object_path: 'a/s/m1.jpg' });
      if (raw.includes('/storage/v1/object/sign/')) { w.__lives.push(JSON.parse(o.body).expiresIn); return json({ signedURL: `/object/sign/parentplus-class-media/a/s/m1.jpg?token=t${w.__lives.length}` }); }
      return inner(i, o); };
  }, 0); });
  await parentHome(page, { linked: true });
  await page.route(/\/storage\/v1\/object\/sign\/parentplus-class-media\/.*token=/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: DRAWN })); // after the shared one, which answers with a picture of one point
  await page.reload(); await expect(page.getByText('Mixed green all alone', { exact: true })).toBeVisible();
}
const card = (page: Page) => page.getByTestId('v6-picture-card'), picture = (page: Page) => page.getByRole('img', { name: 'Shared picture', exact: true });

test('the picture stands on the card without a tap, over a link of ten seconds; there is nothing to save it with', async ({ page }, info) => {
  await open(page); await card(page).scrollIntoViewIfNeeded(); await expect.poll(() => picture(page).evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth)).toBe(900); expect(await page.evaluate(() => (window as any).__lives)).toEqual([10]);
  await expect(page.getByText(/Prepare private class media/)).toHaveCount(0); await expect(card(page).locator('a, button, [role=button], [download]')).toHaveCount(0); await expect(page.getByText('Let your coach know:', { exact: true })).toBeVisible();
  expect(await picture(page).evaluate(e => { const m = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }), r = e.getBoundingClientRect(); document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)!.dispatchEvent(m); return m.defaultPrevented; })).toBe(true);
  await page.evaluate(() => { document.querySelector('[data-testid=v6-picture-card]')!.scrollIntoView({ block: 'center' }); }); await page.screenshot({ path: info.outputPath('card.png') });
});
test('the card is the one V6.6 draws: same frame, same words in the same places', async ({ page, browser }) => {
  await open(page); const v6 = await prototype(browser, 'shr1', { state: "act('crdemo:shr',1);S.shares=[{id:'x',k:S.kids[0],cls:'Little Artists',act:'Colour table',cap:'Mixed green all alone',n:21,sim:true}];S.shid='x';S.cr=null" });
  const shape = (p: Page, root: string) => p.evaluate(sel => { const e = document.querySelector(sel)!, r = e.getBoundingClientRect(), s = getComputedStyle(e), out: unknown[] = []; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const text = n.textContent!.trim(); if (!text || (n.parentElement as Element).closest('svg')) continue; const q = document.createRange(); q.selectNodeContents(n); const b = q.getBoundingClientRect(), c = getComputedStyle(n.parentElement!); out.push([text, b.x - r.x, b.y + b.height / 2 - r.y, c.fontSize, c.color, c.fontFamily.split(',')[0].replace(/[" ]/g, '')]); }
    return { radius: s.borderTopLeftRadius, back: s.backgroundColor, tall: r.height, out }; }, root);
  await v6.evaluate(() => { document.querySelector('#p1 .pcb small')!.textContent = 'Ananya · Little Artists · Colour table'; }); const near = (v: unknown): unknown => (typeof v === 'number' ? expect.closeTo(v, -0.6 /* within 2 points, as compare.ts: machines round a line of words differently */) : Array.isArray(v) ? v.map(near) : v), is = await (async () => { await expect.poll(() => page.getByText('Mixed green all alone', { exact: true }).evaluate(e => getComputedStyle(e).fontFamily)).toContain('Jakarta'); await page.evaluate(() => document.fonts.ready); return shape(page, '[data-testid=v6-picture-card]'); })(), want = await shape(v6, '#p1 .pcard'); expect(want.out).toHaveLength(2); expect(is).toEqual({ ...want, tall: near(want.tall), out: near(want.out) });
});
test('the letters of the card are fetched after its picture, never beside it', async ({ page }) => {
  const seen: string[] = [], own = /PlusJakartaSans/; page.on('request', r => { if (own.test(r.url())) seen.push('letters'); else if (/object\/sign\/.*token=/.test(r.url())) seen.push('picture'); }); page.on('response', r => { if (own.test(r.url())) seen.push(`${r.status()}`); });
  // One file holds all five weights (src/start/fonts.web.ts): exactly one is asked for after the picture, it is answered, and no other comes behind it once the card is drawn with it.
  const one = async () => { await card(page).scrollIntoViewIfNeeded(); const since = () => seen.slice(seen.lastIndexOf('picture')), want = ['picture', 'letters', '200']; await expect.poll(since, { timeout: 15_000 }).toEqual(want);
    await expect.poll(() => page.getByText('Mixed green all alone', { exact: true }).evaluate(e => getComputedStyle(e).fontFamily)).toContain('Jakarta'); await page.evaluate(() => document.fonts.ready); await page.waitForLoadState('networkidle'); expect(since()).toEqual(want); };
  await open(page); await one(); /* the first card has asked for all of its own: none of them comes in among those of the second */ seen.length = 0; await page.reload(); await one(); expect(seen).toEqual(['picture', 'letters', '200']);
});
test('taken back while the parent looks at it: picture and caption are gone when the app comes back to the front', async ({ page }) => {
  await open(page); await card(page).scrollIntoViewIfNeeded(); await expect(picture(page)).toBeVisible(); await page.evaluate(() => { (window as any).__withdrawn = true; document.dispatchEvent(new Event('visibilitychange')); }); await expect(picture(page)).toHaveCount(0); await expect(page.getByText('Mixed green all alone')).toHaveCount(0);
});
test('the parent’s own answers: AI notes are off, say what they mean, and are saved with the others', async ({ page }, info) => {
  await open(page); await page.evaluate(() => { const s = (window as any).__parentFixture; s.permissions.push({ link_id: 'l1', allow_photos: true, allow_videos: false, allow_parent_sharing: false, source: 'parent_account', recorded_at: 'x' }); sessionStorage.setItem('__fictional_parent', JSON.stringify(s)); }); await page.reload();
  await page.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await page.getByRole('button', { name: 'Media permissions for Fictional Arts', exact: true }).click();
  const ai = page.getByRole('checkbox', { name: 'Still pictures from class videos may be read by an outside AI service to prepare the coach’s notes. They are not kept.', exact: true }); await expect(ai).not.toBeChecked(); await expect(page.getByRole('checkbox', { name: 'Allow class photos of my child', exact: true })).toBeChecked();
  await ai.check(); await page.screenshot({ path: info.outputPath('choices.png') }); await page.getByRole('checkbox', { name: 'I am the guardian and confirm these choices', exact: true }).check(); await page.getByRole('button', { name: 'Save my media choices', exact: true }).click(); await expect(page.getByText('Your media choices were saved. You can change or withdraw them here.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as any).__parentFixture.permissions[0])).toMatchObject({ allow_photos: true, allow_videos: false, allow_parent_sharing: false, allow_ai_notes: true });
});
