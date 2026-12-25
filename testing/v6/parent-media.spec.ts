// QA-DEF-5505: a class photo in the parent app. Its link lives ten seconds and is never handed out; on a slow phone, where it ran out first, a fresh one brings the picture. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from '../../e2e/support/parentBackend';

/** As tall as a photo from a phone. */
const PHOTO = '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><rect width="900" height="1200" fill="#3a7"/><circle cx="450" cy="600" r="300" fill="#fc3"/></svg>';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** A parent with one child and one approved update with a photo. `dead`: this many links have run out when the picture is asked for. */
async function open(page: Page, dead = 0, count = 1) {
  await parentBackend(page); const asked: string[] = [];
  await page.route(/\/storage\/v1\/object\/sign\/parentplus-class-media\/.*token=/, r => { asked.push(r.request().url().split('token=')[1]); return asked.length <= dead ? r.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"InvalidJWT"}' }) : r.fulfill({ status: 200, contentType: 'image/svg+xml', body: PHOTO }); });
  await page.addInitScript(count => {
    const w = window as any, inner = window.fetch.bind(window), json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }); w.__lives = [];
    window.fetch = async (i: any, o?: any) => {
      const raw = String(i?.url ?? i);
      if (raw.includes('/parent_feedback_feed')) { const kids = JSON.parse(sessionStorage.getItem('__fictional_parent') ?? '{}').children ?? [], d = '2026-11-20T10:00:00Z'; return json(kids.length ? [{ id: 'h1', child_id: kids[0].id, reviewed_at: d, snapshot: { schema_version: 1, note: 'Fictional update', academy_name: 'Fictional Academy', student_name: 'Fictional Ria', recorded_at: d, session_id: null, media_ids: Array.from({ length: count }, (_, i) => `m${i + 1}`) } }] : []); }
      if (raw.includes('/rest/v1/class_media')) return json(w.__withdrawn ? [] : { object_path: 'a/s/m1.png', kind: 'photo' });
      if (raw.includes('/storage/v1/object/sign/')) { w.__lives.push(JSON.parse(o.body).expiresIn); return json({ signedURL: `/object/sign/parentplus-class-media/a/s/m1.png?token=t${w.__lives.length}` }); }
      return inner(i, o);
    };
  }, count);
  await page.goto('/parent'); await page.getByLabel('Email address', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123'); await button(page, 'Sign in').click();
  await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent'); await page.getByLabel('Family name', { exact: true }).fill('Fictional Family'); await button(page, 'Create my family space').click(); await button(page, 'Add my first child').click(); await page.getByLabel('Child name', { exact: true }).fill('Fictional Family Ria'); await button(page, 'Save child').click();
  await expect(page.getByRole('tab', { name: 'Choose child Fictional Family Ria', exact: true })).toBeVisible(); await page.reload(); await expect(page.getByText('Fictional update', { exact: true })).toBeVisible(); return asked;
}
const FAILED = /^This could not be confirmed\./;
const picture = (page: Page) => page.getByRole('img', { name: 'Private class media 1', exact: true }), drawn = (page: Page) => picture(page).evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0), lives = (page: Page) => page.evaluate(() => (window as any).__lives as number[]);

test('the picture is asked for by a tap, shown in place over a link of ten seconds, and no link is offered', async ({ page }) => {
  const asked = await open(page); expect(await lives(page)).toEqual([]); await button(page, 'Prepare private class media 1').click(); await expect.poll(() => drawn(page)).toBe(true); expect(await lives(page)).toEqual([10]); expect(asked).toEqual(['t1']); await expect(page.getByRole('link', { name: /private preview/ })).toHaveCount(0);
});
test('a slow phone: the first two links have run out, the third brings the picture, and nothing is said', async ({ page }) => {
  const asked = await open(page, 2); await button(page, 'Prepare private class media 1').click(); await expect(picture(page)).toBeVisible(); await expect.poll(() => drawn(page)).toBe(true); expect(asked).toEqual(['t1', 't2', 't3']); expect(await lives(page)).toEqual([10, 10, 10]); await expect(page.getByText(FAILED)).toHaveCount(0);
});
test('a picture that never comes: the parent is told, and the same button tries again', async ({ page }) => {
  await open(page, 3); await button(page, 'Prepare private class media 1').click(); await expect(page.getByText(FAILED)).toBeVisible(); await expect(picture(page)).toHaveCount(0); await button(page, 'Prepare private class media 1').click(); await expect.poll(() => drawn(page)).toBe(true);
});
/** All of it can be seen without scrolling, also not behind the bar at the bottom. */
const inView = (page: Page, what: ReturnType<Page['locator']>) => expect.poll(async () => { const b = await what.boundingBox(), h = page.viewportSize()!.height; return !!b && b.height > 0 && b.y >= 0 && b.y + b.height <= h && what.evaluate(e => { const r = e.getBoundingClientRect(); return [r.top + 1, r.bottom - 1].every(y => { const at = document.elementFromPoint(r.left + r.width / 2, y); return !!at && (e.contains(at) || at.contains(e)); }); }); }).toBe(true);
test('photo 1 of 12: it stands under its own button and in view, and the button keeps the focus (QA-DEF-13747)', async ({ page }, info) => {
  await open(page, 0, 12); const first = button(page, 'Prepare private class media 1'), second = button(page, 'Prepare private class media 2'); await first.focus(); await page.keyboard.press('Enter'); await expect.poll(() => drawn(page)).toBe(true); await inView(page, picture(page)); await page.screenshot({ path: info.outputPath('photo.png') });
  const [a, p, b] = [await first.boundingBox(), await picture(page).boundingBox(), await second.boundingBox()]; expect(p!.y).toBeGreaterThanOrEqual(a!.y + a!.height); expect(b!.y).toBeGreaterThanOrEqual(p!.y + p!.height); await expect(first).toBeFocused();
});
test('photo 6 of 12 cannot be shown: the reason stands under its button and in view (QA-DEF-13747)', async ({ page }) => {
  await open(page, 3, 12); await button(page, 'Prepare private class media 6').click(); const why = page.getByText(FAILED); await expect(why).toBeVisible(); await inView(page, why); const [a, w, b] = [await button(page, 'Prepare private class media 6').boundingBox(), await why.boundingBox(), await button(page, 'Prepare private class media 7').boundingBox()]; expect(w!.y).toBeGreaterThanOrEqual(a!.y + a!.height); expect(b!.y).toBeGreaterThanOrEqual(w!.y + w!.height);
});
test('the permission is withdrawn while the photo is open: back in the app it is gone, and the parent reads why (QA-DEF-13749)', async ({ page }) => {
  await open(page); await button(page, 'Prepare private class media 1').click(); await expect.poll(() => drawn(page)).toBe(true); await page.evaluate(() => { (window as any).__withdrawn = true; document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.getByText('This photo is no longer shared with you.', { exact: true })).toBeVisible(); await expect(picture(page)).toHaveCount(0);
});
