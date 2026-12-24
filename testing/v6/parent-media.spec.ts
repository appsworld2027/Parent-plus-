// QA-DEF-5505: a class photo in the parent app. Its link lives ten seconds and is never handed out; on a slow phone, where it ran out first, a fresh one brings the picture. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from '../../e2e/support/parentBackend';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** A parent with one child and one approved update with a photo. `dead`: this many links have run out when the picture is asked for. */
async function open(page: Page, dead = 0) {
  await parentBackend(page); const asked: string[] = [];
  await page.route(/\/storage\/v1\/object\/sign\/parentplus-class-media\/.*token=/, r => { asked.push(r.request().url().split('token=')[1]); return asked.length <= dead ? r.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"InvalidJWT"}' }) : r.fulfill({ status: 200, contentType: 'image/png', body: PNG }); });
  await page.addInitScript(() => {
    const w = window as any, inner = window.fetch.bind(window), json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }); w.__lives = [];
    window.fetch = async (i: any, o?: any) => {
      const raw = String(i?.url ?? i);
      if (raw.includes('/parent_feedback_feed')) { const kids = JSON.parse(sessionStorage.getItem('__fictional_parent') ?? '{}').children ?? [], d = '2026-11-20T10:00:00Z'; return json(kids.length ? [{ id: 'h1', child_id: kids[0].id, reviewed_at: d, snapshot: { schema_version: 1, note: 'Fictional update', academy_name: 'Fictional Academy', student_name: 'Fictional Ria', recorded_at: d, session_id: null, media_ids: ['m1'] } }] : []); }
      if (raw.includes('/rest/v1/class_media')) return json({ object_path: 'a/s/m1.png', kind: 'photo' });
      if (raw.includes('/storage/v1/object/sign/')) { w.__lives.push(JSON.parse(o.body).expiresIn); return json({ signedURL: `/object/sign/parentplus-class-media/a/s/m1.png?token=t${w.__lives.length}` }); }
      return inner(i, o);
    };
  });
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
