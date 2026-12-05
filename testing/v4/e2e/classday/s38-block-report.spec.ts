// S-38 browser leg: the coach blocks a family thread (nobody can send, Unblock appears) and reports it (a receipt with a reference, the other person is not told).
// Oracle: 05-scenarios.md S-38 and prototype v4 messages. Fictional data. The family-thread endpoints are stubbed in the page (fixture transport, no real service);
// the database rules are tested in testing/v4/db/classday/S-38-block-report.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../../e2e/support/backend';
import { snap } from './screens';

test.use({ viewport: { width: 390, height: 844 } });
const SID = '00000000-0000-0000-0000-000000000021', LINK = '00000000-0000-0000-0000-0000000000a1';
async function open(page: Page, opts: { failReport?: boolean } = {}) {
  await backend(page, { academy: true, readyClass: true });
  await page.addInitScript(({ sid, link, failReport }) => {
    const st = { blocked: null as string | null, msgs: [{ id: 'm1', sender: 'parent', body: 'Will Ria need an apron?', created_at: '2026-12-01T05:00:00Z' }] as { id: string; sender: string; body: string; created_at: string }[], reports: [] as { reason: string; key: string }[], sends: 0 };
    (window as unknown as { __thread: typeof st }).__thread = st;
    const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });
    const real = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url), body = init?.body ? JSON.parse(String(init.body)) : {};
      if (url.includes('/rpc/list_message_inbox')) return json([{ link_id: link, student_id: sid, student_name: 'Fictional Ria', side: 'coach', last_sender: 'parent', last_body: 'Will Ria need an apron?', last_at: '2026-12-01T05:00:00Z', unread_count: 1, thread_open: true }]);
      if (url.includes('/parent_coach_links')) return json({ id: link, active: true });
      if (url.includes('/family_messages')) return json(st.msgs);
      if (url.includes('/family_thread_states')) return json(st.blocked ? { blocked_by: st.blocked } : null);
      if (url.includes('/rpc/mark_family_thread_read')) return json(true);
      if (url.includes('/rpc/block_family_thread')) { st.blocked = 'coach'; return json(true); }
      if (url.includes('/rpc/unblock_family_thread')) { st.blocked = null; return json(true); }
      if (url.includes('/rpc/send_family_message')) { if (st.blocked) return json({ code: '42501', message: 'blocked' }, 400); st.sends++; st.msgs.push({ id: 'm' + st.msgs.length, sender: 'coach', body: body.body_in, created_at: '2026-12-01T06:00:00Z' }); return json(true); }
      if (url.includes('/rpc/submit_family_thread_report')) { if (failReport) return json({ message: 'down' }, 500); const dup = st.reports.some(r => r.key === body.request_key_in); if (!dup) st.reports.push({ reason: body.reason_in, key: body.request_key_in }); return json([{ reference: 'PP-ABCD1234', created_at: '2026-12-01T06:00:00Z', duplicate: dup }]); }
      return real(input, init);
    };
  }, { sid: SID, link: LINK, failReport: !!opts.failReport });
  await login(page);
  await page.getByRole('button', { name: "Open messages from Fictional Ria's family" }).click();
  await expect(page.getByRole('heading', { name: /Messages with/ })).toBeVisible({ timeout: 15000 });
}
const thread = (page: Page) => page.evaluate(() => (window as unknown as { __thread: { blocked: string | null; reports: unknown[]; sends: number } }).__thread);

test('S-38 B1 the coach blocks the thread: the message box goes, Unblock appears, and a send is refused', async ({ page }) => {
  await open(page); await expect(page.getByRole('button', { name: 'Send message', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Block conversation', exact: true }).click();
  await expect(page.getByText('Block this conversation? Neither of you can send messages until you unblock it.')).toBeVisible();
  await snap(page, 'S-38-block-confirm');
  await page.getByRole('button', { name: 'Confirm block', exact: true }).click();
  await expect(page.getByText('Conversation blocked.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send message', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Unblock conversation', exact: true })).toBeVisible();
  expect((await thread(page)).blocked).toBe('coach'); expect((await thread(page)).sends).toBe(0);
});
test('S-38 B2 unblock puts the message box back', async ({ page }) => {
  await open(page); await page.getByRole('button', { name: 'Block conversation', exact: true }).click(); await page.getByRole('button', { name: 'Confirm block', exact: true }).click();
  await page.getByRole('button', { name: 'Unblock conversation', exact: true }).click();
  await expect(page.getByText('Conversation unblocked.')).toBeVisible(); await expect(page.getByRole('button', { name: 'Send message', exact: true })).toBeVisible();
});
test('S-38 B3 a report shows a receipt with a reference only after it is stored, and says the other person is not told', async ({ page }) => {
  await open(page); await page.getByRole('button', { name: 'Report conversation', exact: true }).click();
  await page.getByLabel('Reason for report', { exact: true }).fill('Fictional coach report: abusive tone');
  await page.getByRole('button', { name: 'Send report', exact: true }).click();
  await expect(page.getByText(/Report received by independent Parent Plus support\. Reference PP-ABCD1234\. The other person is not told\./)).toBeVisible();
  await snap(page, 'S-38-report-receipt');
  expect((await thread(page)).reports).toHaveLength(1);
});
test('S-38 B4 a failed report shows no receipt, keeps the text and stores nothing; an empty reason is refused', async ({ page }) => {
  await open(page, { failReport: true }); await page.getByRole('button', { name: 'Report conversation', exact: true }).click();
  await page.getByRole('button', { name: 'Send report', exact: true }).click(); await expect(page.getByRole('alert').first()).toBeVisible();
  await page.getByLabel('Reason for report', { exact: true }).fill('Fictional coach report: pressure to pay'); await page.getByRole('button', { name: 'Send report', exact: true }).click();
  await expect(page.getByText(/Could not send the report\. Your text is kept\./)).toBeVisible(); await expect(page.getByText(/Report received/)).toHaveCount(0);
  await expect(page.getByLabel('Reason for report', { exact: true })).toHaveValue('Fictional coach report: pressure to pay'); expect((await thread(page)).reports).toHaveLength(0);
});
