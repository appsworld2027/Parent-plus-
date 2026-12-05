// S-38 browser leg (CP-H2 CP-M6 / 9.1-F2): the coach blocks and reports a parent message from the student profile thread.
// Prototype v4 view `thread` copy: confirm "No new messages either way.", blocked note "This conversation is blocked.", pill "Reported · case opened",
// toast "Reported privately.", case text "Reported from messages. The other person is not told who reported."
// Product (src/messages/MessageThread.tsx): "Block conversation" > "Confirm block", "You blocked this conversation. Unblock it to send messages.",
// "Report conversation" > "Send report", receipt "Report received by independent Parent Plus support. Reference PP-XXXXXXXX. The other person is not told."
// Fictional data only. The fixture backend (e2e/support/backend.ts) returns [] for the family tables, so this spec layers a small stateful
// stub for parent_coach_links, family_messages, family_thread_states and the four thread RPCs on top of it (installed after backend()).
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedTest } from './blocked';

const STUDENT = '00000000-0000-0000-0000-000000000021';
const BATCH = '00000000-0000-0000-0000-000000000031';
const LINK = '00000000-0000-0000-0000-000000000a01';
const REASON = 'Fictional message pressured me to waive the fee';

type Opts = { failReports?: number; blockedBy?: 'coach' | 'parent' | null };
type Fx = { blockedBy: string | null; msgs: { id: string; sender: string; body: string; created_at: string }[]; reports: { key: string; reason: string }[]; sends: string[]; failReports: number; calls: string[] };
declare global { interface Window { __s38: Fx } }

async function openThread(page: Page, opts: Opts = {}) {
  await page.addInitScript(({ student, batch }) => {
    if (sessionStorage.getItem('__fictional_roster')) return;
    sessionStorage.setItem('__fictional_roster', JSON.stringify({
      students: [{ id: student, name: 'Fictional Asha', age_years: 7, archived_at: null }], contacts: [],
      batches: [{ id: batch, name: 'Fictional Studio Clay', room: 'Room 1', monthly_fee_paise: 250000, archived_at: null }],
      enrolments: [{ id: '00000000-0000-0000-0000-000000000041', student_id: student, batch_id: batch, starts_on: '2020-01-01', ends_on: null }],
    }));
  }, { student: STUDENT, batch: BATCH });
  await backend(page, { academy: true });
  // Installed after backend(): wraps the fixture fetch and answers only the family thread endpoints.
  await page.addInitScript(({ link, opts }) => {
    const KEY = '__s38fx';
    const load = (): Fx => JSON.parse(sessionStorage.getItem(KEY) ?? 'null') ?? { blockedBy: opts.blockedBy ?? null, msgs: [
      { id: 'm1', sender: 'parent', body: 'Fictional hello, will Asha need an apron?', created_at: '2026-12-01T05:00:00.000Z' },
      { id: 'm2', sender: 'coach', body: 'Fictional reply: yes, bring one.', created_at: '2026-12-01T06:00:00.000Z' }], reports: [], sends: [], failReports: opts.failReports ?? 0, calls: [] };
    let fx = load(); window.__s38 = fx;
    const save = () => sessionStorage.setItem(KEY, JSON.stringify(fx));
    save();
    const prev = window.fetch.bind(window);
    const json = (data: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return prev(input, init);
      const p = url.pathname; const body = init?.body ? JSON.parse(String(init.body)) : {};
      fx = load(); window.__s38 = fx;
      if (p.endsWith('/parent_coach_links')) return json([{ id: link, active: true }]);
      if (p.endsWith('/family_messages')) return json(fx.msgs.slice().reverse());
      if (p.endsWith('/family_thread_states')) return json(fx.blockedBy ? [{ blocked_by: fx.blockedBy }] : []);
      if (p.endsWith('/rpc/mark_family_thread_read') || p.includes('/rpc/mark_')) return json(null, 204);
      if (p.endsWith('/rpc/block_family_thread')) { fx.calls.push('block'); fx.blockedBy ??= 'coach'; save(); return json(null, 204); }
      if (p.endsWith('/rpc/unblock_family_thread')) { fx.calls.push('unblock'); if (fx.blockedBy !== 'coach') return json({ message: 'Only the blocker can unblock' }, 400); fx.blockedBy = null; save(); return json(null, 204); }
      if (p.endsWith('/rpc/send_family_message')) {
        fx.calls.push('send'); save(); if (fx.blockedBy) return json({ message: 'Conversation is blocked' }, 400);
        fx.sends.push(body.body_in); fx.msgs.push({ id: `m${fx.msgs.length + 1}`, sender: 'coach', body: body.body_in, created_at: new Date().toISOString() }); save(); return json(null, 204);
      }
      if (p.endsWith('/rpc/submit_family_thread_report')) {
        fx.calls.push('report');
        if (fx.failReports > 0) { fx.failReports--; save(); return json({ message: 'Fictional failure' }, 500); }
        const dup = fx.reports.some(r => r.key === body.request_key_in);
        if (!dup) fx.reports.push({ key: body.request_key_in, reason: body.reason_in });
        save(); return json([{ reference: 'PP-A1B2C3D4', duplicate: dup }]);
      }
      return prev(input, init);
    };
  }, { link: LINK, opts });
  await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for Fictional Asha', exact: true }).click();
  await expect(page.getByRole('heading', { name: "Messages with Fictional Asha's family", exact: true })).toBeVisible();
}
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const fx = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__s38fx') ?? 'null') as Fx);

test('S-38 B1 the thread shows both messages, the in-app note and the Block and Report actions', async ({ page }) => {
  await openThread(page);
  await expect(page.getByText('Fictional hello, will Asha need an apron?')).toBeVisible();
  await expect(page.getByText('Fictional reply: yes, bring one.')).toBeVisible();
  await expect(page.getByText('Saved in the app. Nothing is sent by WhatsApp or SMS.', { exact: false })).toBeVisible();
  await expect(btn(page, 'Block conversation')).toBeVisible();
  await expect(btn(page, 'Report conversation')).toBeVisible();
});

test('S-38 B2 blocking asks first, then shows "You blocked this conversation. Unblock it to send messages." and removes the message box', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Block conversation').click();
  await expect(page.getByText('Block this conversation? Neither of you can send messages until you unblock it.')).toBeVisible();
  expect((await fx(page))?.calls ?? []).not.toContain('block'); // asking changes nothing
  await btn(page, 'Confirm block').click();
  await expect(page.getByText('You blocked this conversation. Unblock it to send messages.')).toBeVisible();
  await expect(page.getByText('Conversation blocked.', { exact: true })).toBeVisible();
  expect((await fx(page)).calls.filter(c => c === 'block')).toHaveLength(1); // exactly one block call after the confirm
  await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toHaveCount(0);
  await expect(btn(page, 'Send message')).toHaveCount(0);
  await expect(btn(page, 'Block conversation')).toHaveCount(0);
  await expect(btn(page, 'Unblock conversation')).toBeVisible();
  // history stays readable and no send was stored
  await expect(page.getByText('Fictional hello, will Asha need an apron?')).toBeVisible();
  expect((await fx(page)).sends).toEqual([]);
});

test('S-38 B3 Cancel on the block question leaves the thread open and stores nothing', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Block conversation').click();
  await btn(page, 'Cancel').click();
  await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeVisible();
  await expect(btn(page, 'Block conversation')).toBeVisible();
  expect((await fx(page))?.calls ?? []).not.toContain('block');
});

test('S-38 B4 a block survives a reload and Unblock reopens the message box', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Block conversation').click();
  await btn(page, 'Confirm block').click();
  await expect(btn(page, 'Unblock conversation')).toBeVisible();
  await page.reload();
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'View profile for Fictional Asha', exact: true }).click();
  await expect(page.getByText('You blocked this conversation. Unblock it to send messages.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toHaveCount(0);
  await btn(page, 'Unblock conversation').click();
  await expect(page.getByText('Conversation unblocked.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toBeVisible();
  await expect(page.getByText('You blocked this conversation.', { exact: false })).toHaveCount(0);
});

test('S-38 B5 when the PARENT blocked, the coach sees "This conversation is blocked.", cannot send and has no Unblock', async ({ page }) => {
  await openThread(page, { blockedBy: 'parent' });
  await expect(page.getByText('This conversation is blocked.', { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message', exact: true })).toHaveCount(0);
  await expect(btn(page, 'Unblock conversation')).toHaveCount(0);
  await expect(btn(page, 'Block conversation')).toHaveCount(0);
  await expect(btn(page, 'Report conversation')).toBeVisible(); // reporting stays possible while blocked
});

test('S-38 T1 reporting stores the 300-character reason once, shows a PP- reference receipt and tells nobody else who reported', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Report conversation').click();
  await expect(page.getByText('Tell us what happened. The other person is not told who reported.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Reason for report', exact: true }).fill(REASON);
  await btn(page, 'Send report').click();
  await expect(page.getByText('Report received by independent Parent Plus support. Reference PP-A1B2C3D4. The other person is not told.')).toBeVisible();
  const s = await fx(page);
  expect(s.reports).toHaveLength(1);
  expect(s.reports[0].reason).toBe(REASON);
  // private case: the report text is not echoed into the thread the other person can see, and the thread is not deleted
  await expect(page.getByText(REASON, { exact: false })).toHaveCount(0);
  expect(s.msgs.map(m => m.body)).not.toContain(REASON);
  await expect(page.getByText('Fictional hello, will Asha need an apron?')).toBeVisible();
  await expect(page.getByText('Fictional reply: yes, bring one.')).toBeVisible();
});

test('S-38 N1 a blank or spaces-only reason is refused with "Tell us what happened." and nothing is stored', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Report conversation').click();
  await page.getByRole('textbox', { name: 'Reason for report', exact: true }).fill('    ');
  await btn(page, 'Send report').click();
  await expect(page.getByRole('alert').filter({ hasText: 'Tell us what happened.' })).toBeVisible();
  await expect(page.getByText('Reference PP-', { exact: false })).toHaveCount(0);
  expect((await fx(page))?.calls ?? []).not.toContain('report');
});

test('S-38 N2 boundary: a 301-character reason is held at 300 characters and stored once at exactly 300', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Report conversation').click();
  const box = page.getByRole('textbox', { name: 'Reason for report', exact: true });
  await box.fill('x'.repeat(301));
  await expect(box).toHaveValue('x'.repeat(300));
  await btn(page, 'Send report').click();
  await expect(page.getByText('Reference PP-A1B2C3D4', { exact: false })).toBeVisible();
  const s = await fx(page);
  expect(s.reports).toHaveLength(1);
  expect(s.reports[0].reason).toHaveLength(300);
});

test('S-38 N3 double tap on Send report stores one case', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Report conversation').click();
  await page.getByRole('textbox', { name: 'Reason for report', exact: true }).fill(REASON);
  const send = btn(page, 'Send report');
  await send.dblclick();
  await expect(page.getByText('Reference PP-A1B2C3D4', { exact: false })).toBeVisible();
  expect((await fx(page)).reports).toHaveLength(1);
  expect((await fx(page)).calls.filter(c => c === 'report')).toHaveLength(1); // the screen itself sent one request, not two
});

test('S-38 N4 a failed report shows no reference, keeps the text, and the retry stores one case', async ({ page }) => {
  await openThread(page, { failReports: 1 });
  await btn(page, 'Report conversation').click();
  const box = page.getByRole('textbox', { name: 'Reason for report', exact: true });
  await box.fill(REASON);
  await btn(page, 'Send report').click();
  await expect(page.getByRole('alert').filter({ hasText: 'Could not send the report. Your text is kept. Try again.' })).toBeVisible();
  await expect(page.getByText('Reference PP-', { exact: false })).toHaveCount(0);
  await expect(box).toHaveValue(REASON);
  expect((await fx(page)).reports).toHaveLength(0);
  await btn(page, 'Send report').click();
  await expect(page.getByText('Reference PP-A1B2C3D4', { exact: false })).toBeVisible();
  expect((await fx(page)).reports).toHaveLength(1);
});

test('S-38 N5 while blocked the coach cannot send: the server refuses even a late send and nothing is stored', async ({ page }) => {
  await openThread(page);
  await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Fictional draft typed before the block');
  // the other side blocks while the coach screen is open: the next load shows the block, a stale send is refused by the server
  await page.evaluate(() => { const f = JSON.parse(sessionStorage.getItem('__s38fx')!); f.blockedBy = 'parent'; sessionStorage.setItem('__s38fx', JSON.stringify(f)); });
  await btn(page, 'Send message').click();
  await expect(page.getByRole('alert').filter({ hasText: 'Could not send. The conversation may be blocked, the connection ended, or you sent too many messages this hour.' })).toBeVisible();
  const s = await fx(page);
  expect(s.calls).toContain('send'); // the send really reached the server and was refused there
  expect(s.sends).toEqual([]);
  expect(s.msgs.map(m => m.body)).not.toContain('Fictional draft typed before the block');
});

// Prototype v4 copy not in the product yet (P42): the block question, the "Reported · case opened" pill and the "Reported privately." toast.
blockedTest('P42', 'S-38 G1 prototype block question reads "No new messages either way."', 'V4', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Block conversation').click();
  await expect(page.getByText('No new messages either way.', { exact: false })).toBeVisible({ timeout: 3000 });
});

blockedTest('P42', 'S-38 G2 after reporting, the thread shows the pill "Reported · case opened" and the toast "Reported privately."', 'V4', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Report conversation').click();
  await page.getByRole('textbox', { name: 'Reason for report', exact: true }).fill(REASON);
  await btn(page, 'Send report').click();
  await expect(page.getByText('Reported · case opened', { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Reported privately.', { exact: true })).toBeVisible({ timeout: 3000 });
});

blockedTest('P42', 'S-38 G3 once reported, the Report action is replaced so the same thread cannot be reported twice by tapping again', 'V4', async ({ page }) => {
  await openThread(page);
  await btn(page, 'Report conversation').click();
  await page.getByRole('textbox', { name: 'Reason for report', exact: true }).fill(REASON);
  await btn(page, 'Send report').click();
  await expect(page.getByText('Reference PP-A1B2C3D4', { exact: false })).toBeVisible();
  await expect(btn(page, 'Report conversation')).toHaveCount(0, { timeout: 3000 });
});

test('S-38 N6 offline: Block is not applied and no success message appears', async ({ page, context }) => {
  await openThread(page);
  await btn(page, 'Block conversation').click();
  await context.setOffline(true);
  await page.evaluate(() => { window.fetch = () => Promise.reject(new TypeError('Failed to fetch')); });
  await btn(page, 'Confirm block').click();
  await expect(page.getByRole('alert').filter({ hasText: /^Could not block the conversation\./ })).toBeVisible();
  await expect(page.getByText('Conversation blocked.', { exact: true })).toHaveCount(0);
  await expect(page.getByText('You blocked this conversation.', { exact: false })).toHaveCount(0);
  await expect(btn(page, 'Block conversation')).toHaveCount(0); // the question is still open, the thread is not shown as blocked
  expect((await fx(page))?.calls ?? []).not.toContain('block');
});

blockedTest('P42', 'S-38 G4 offline block says "You are offline. Nothing was changed or sent."', 'V4', async ({ page, context }) => {
  await openThread(page);
  await btn(page, 'Block conversation').click();
  await context.setOffline(true);
  await page.evaluate(() => { window.fetch = () => Promise.reject(new TypeError('Failed to fetch')); });
  await btn(page, 'Confirm block').click();
  await expect(page.getByText('You are offline. Nothing was changed or sent.', { exact: true })).toBeVisible({ timeout: 3000 });
});
