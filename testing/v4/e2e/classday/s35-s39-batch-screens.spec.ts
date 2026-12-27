// S-35 make-up propose and S-39 announcement send, in the browser on the batch page. Fictional data; own fetch wrapper (no edit to the shared backend fixture).
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../../e2e/support/backend';
import { snap } from './screens';

async function openBatch(page: Page, opts: { booked?: number; failPropose?: boolean; failSendOnce?: boolean } = {}) {
  await backend(page, { academy: true, readyClass: true });
  await page.addInitScript((o) => {
    const prev = window.fetch.bind(window);
    const f = ((window as any).__cd = { rpcs: [] as [string, any][], reqStatus: 'requested', slotId: null as string | null, booked: o.booked ?? 7, slots: [] as any[], sendFails: o.failSendOnce ? 1 : 0, keys: [] as string[] });
    f.slots = [{ id: 'sl1', batch_id: '00000000-0000-0000-0000-000000000031', starts_at: '2030-12-14T10:30:00Z', capacity: 8, booked_base: f.booked }];
    const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json' } });
    window.fetch = async (input: any, init?: any) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, u = new URL(raw, location.origin);
      if (!u.hostname.endsWith('.supabase.co')) return prev(input, init);
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (u.pathname.endsWith('/makeup_requests')) return json([{ id: 'r1', student_id: '00000000-0000-0000-0000-000000000021', original_session_id: 's1', reason: 'excused', status: f.reqStatus, slot_id: f.slotId, expires_at: null }]);
      if (u.pathname.endsWith('/makeup_slots')) return json(f.slots);
      if (u.pathname.endsWith('/batch_venue_notes')) { const row = { venue: 'Fictional Community Hall', rent_note: 'Fictional rent, paid monthly', rent_ends_on: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10) }; return json(String(init?.headers?.Accept ?? init?.headers?.accept ?? '').includes('pgrst.object') ? row : [row]); }
      if (u.pathname.endsWith('/rpc/propose_makeup_slot')) { f.rpcs.push(['propose_makeup_slot', body]); if (o.failPropose) return json({ message: 'full' }, 400); f.reqStatus = 'proposed'; f.slotId = body.target_slot; return json('2030-12-21T10:30:00Z'); }
      if (u.pathname.endsWith('/rpc/announcement_audience')) return json([{ student_id: '00000000-0000-0000-0000-000000000021', student_name: 'Ria Shah', connected: true }, { student_id: 'x2', student_name: 'Cal Nair', connected: false }]);
      if (u.pathname.endsWith('/rpc/send_batch_announcement')) { f.rpcs.push(['send_batch_announcement', body]); if (f.sendFails > 0) { f.sendFails--; return json({ message: 'x' }, 500); } const dup = f.keys.includes(body.key_in); f.keys.push(body.key_in); return json([{ announcement_id: 'an1', duplicate: dup, recipients: 1 }]); }
      if (u.pathname.endsWith('/rpc/retry_failed_announcement')) { f.rpcs.push(['retry_failed_announcement', body]); return json(0); }
      return prev(input, init);
    };
  }, opts);
  await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'See your batch Fictional Clay Class', exact: true }).click();
}
// FB19 C32: Make-up classes is one button on the batch page that opens its own page; S-35 lives there.
async function openMakeup(page: Page, opts: Parameters<typeof openBatch>[1] = {}) {
  await openBatch(page, opts);
  await page.getByRole('button', { name: 'Make-up classes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Make-up requests', exact: true })).toBeVisible();
}
const calls = (page: Page) => page.evaluate(() => (window as any).__cd.rpcs as [string, any][]);

test('S-35 coach proposes a class with room: shows 7 of 8, proposes once, families told in the app only', async ({ page }) => {
  await openMakeup(page);
  await expect(page.getByText('7 of 8 booked').first()).toBeVisible(); await snap(page, 'S-35-makeup-propose', page.getByText('7 of 8 booked').first());
  await page.getByRole('button', { name: 'Propose this class to Fictional Ria: 7 of 8 booked', exact: true }).click();
  await expect(page.getByText('Proposed. The family sees it in the app only.')).toBeVisible();
  expect(await calls(page)).toEqual([['propose_makeup_slot', { target_request: 'r1', target_slot: 'sl1' }]]);
  await expect(page.getByText(/whatsapp|wa\.me/i)).toHaveCount(0);
});
test('S-35 a full class cannot be proposed and no call is made', async ({ page }) => {
  await openMakeup(page, { booked: 8 });
  await expect(page.getByText('Full, 8 of 8').first()).toBeVisible();
  await page.getByRole('button', { name: 'Propose this class to Fictional Ria: Full, 8 of 8', exact: true }).click({ force: true });
  expect(await calls(page)).toEqual([]);
});
test('S-35 a refused proposal says so and keeps the request', async ({ page }) => {
  await openMakeup(page, { failPropose: true });
  await page.getByRole('button', { name: 'Propose this class to Fictional Ria: 7 of 8 booked', exact: true }).click();
  await expect(page.getByText('Could not propose that class. It may be full.')).toBeVisible();
  await expect(page.getByText('Fictional Ria · excused · waiting for a class')).toBeVisible();
});
test('S-39 announcement: count and unconnected child shown, sent once, failure keeps text and reuses the key', async ({ page }) => {
  await openBatch(page, { failSendOnce: true });
  await expect(page.getByText('1 family will be told in the app.')).toBeVisible();
  await expect(page.getByText(/1 child has no connected parent.*Cal Nair/)).toBeVisible(); await snap(page, 'S-39-announce', page.getByLabel('Announcement text', { exact: true }));
  await page.getByLabel('Announcement text', { exact: true }).fill('Class starts at 5 pm sharp');
  await page.getByRole('button', { name: 'Send announcement', exact: true }).click();
  await expect(page.getByText('Could not send. Your text is kept. Try again.')).toBeVisible();
  await expect(page.getByLabel('Announcement text', { exact: true })).toHaveValue('Class starts at 5 pm sharp');
  await page.getByRole('button', { name: 'Send announcement', exact: true }).click();
  await expect(page.getByText('Sent to 1 family in the app.')).toBeVisible();
  const sends = (await calls(page)).filter(c => c[0] === 'send_batch_announcement');
  expect(sends.length).toBe(2); expect(sends[0][1].key_in).toBe(sends[1][1].key_in);
  await expect(page.getByRole('button', { name: 'Send announcement', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Retry failed deliveries', exact: true }).click();
  await expect(page.getByText('No failed deliveries to retry.')).toBeVisible();
});
test('S-39 a group message naming a child is refused with no send call', async ({ page }) => {
  await openBatch(page);
  await page.getByLabel('Announcement text', { exact: true }).fill('Ria please bring a cloth');
  await page.getByRole('button', { name: 'Send announcement', exact: true }).click();
  await expect(page.getByText('A group message cannot name a child. Remove the child name.')).toBeVisible();
  expect((await calls(page)).filter(c => c[0] === 'send_batch_announcement')).toEqual([]);
});
// FB19 C33 (founder): the Venue and rent card left the batch page. The 45-day rule still renders in the same private card under Menu, My Week, Venues.
test('S-36 the venue card is gone from the batch page; My Week Venues still warns "Ends within 45 days" when the hall rental ends in 20 days (private to the coach)', async ({ page }) => {
  await openBatch(page);
  await expect(page.getByText('Ends within 45 days', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Venue/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: /My Week/ }).click();
  await page.getByRole('button', { name: 'Venues', exact: true }).click();
  const warn = page.getByText('Ends within 45 days', { exact: true }).first();
  await expect(warn).toBeVisible(); await snap(page, 'S-36-venue-ends', warn);
  await expect(page.getByText('Private to you. Families never see this note.').first()).toBeVisible();
});
