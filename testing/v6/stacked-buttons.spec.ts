// Two small buttons that go under each other: each answers in at least 44 by 44, and the middle of each is its own (QA-DEF-13799). Narrow phones, every text size.
import { expect, test, type Page } from '@playwright/test';
import { reach } from './reach';
import { SUBJECTS, button, openMenu, openToday } from './w6-support';

const NOTE = { id: 'n1', batch_id: 'b1', note: 'The group sang together.', revision: 1, audience: 'batch', student_ids: ['k0', 'k1'], coach_name: 'Fictional Asha' };
const ENQUIRY = { id: 'r1', child_name: 'Priya’s child', guardian_phone: '9876543210', note: 'Is there a trial class on Saturday?', status: 'new', created_at: '2026-12-20T10:00:00Z', child_age: 6, parent_first_name: 'Priya' };
const plan = (id: string, monthly_fee_paise: number, effective_from: string) => ({ id, batch_id: 'b1', monthly_fee_paise, effective_from });
const small = async (page: Page, names: (string | RegExp)[]) => { const out: string[] = []; for (const n of names) { const b = button(page, n).first(); await b.scrollIntoViewIfNeeded(); const r = await reach(b); if (r.w < 44 || r.h < 44) out.push(`${n} answers in ${r.w} by ${r.h}`); } return out; };
for (const width of [320, 360, 390]) for (const size of ['S', 'M', 'L'] as const) {
  test(`Today, a message that waits, ${size} at ${width}`, async ({ page }) => { await openToday(page, SUBJECTS[0], { size, rpcs: { v6_waiting_for_owner: [NOTE] } }); await page.setViewportSize({ width, height: 812 }); expect(await small(page, ['Approve and send all', 'Review one by one'])).toEqual([]); });
  test(`Fees, a planned fee not in use, ${size} at ${width}`, async ({ page }) => {
    await openToday(page, SUBJECTS[0], { size, tables: { batches: [{ id: 'b1', name: 'Saturday morning intermediate group', room: '', monthly_fee_paise: 12550000, archived_at: null, instructor: '' }], fee_plan_versions: [plan('p0', 0, '2000-01-01'), plan('p1', 13000000, '2026-12-05')] } });
    await openMenu(page); await button(page, /Fees/).click(); await page.setViewportSize({ width, height: 812 }); await expect(button(page, 'Use the planned fee')).toBeVisible(); expect(await small(page, ['Use the planned fee', /^Keep ₹/])).toEqual([]);
  });
  test(`Enquiries, ${size} at ${width}`, async ({ page }) => { await openToday(page, SUBJECTS[0], { size, tables: { visitor_requests: [ENQUIRY] }, rpcs: { mark_visitor_request_seen: true } }); await openMenu(page); await button(page, /Enquiries/).click(); await page.setViewportSize({ width, height: 812 }); await expect(button(page, 'Reply to Priya').first()).toBeVisible(); expect(await small(page, ['Reply to Priya', 'Invite Priya to connect', 'Remove the enquiry from Priya'])).toEqual([]); });
}
