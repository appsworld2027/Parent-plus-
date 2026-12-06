// @vitest-environment happy-dom
// V7 S-42 (G7 HIGH, P98): the family sees the camp cancellation notice inside Parent Plus, for the selected child only.
// Fictional data. The query goes to workshop_notices (parent RLS: active link only); the component also drops any row not matching a link it was given.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WorkshopNotices, CAMP_CANCELLED_TITLE } from '../../src/parent/WorkshopNotices';
import { loadWorkshopNotices } from '../../src/parent/workshopNotices';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const link = (n: number, child = 'c1', active = true) => ({ id: `l${n}`, academy_id: `a${n}`, student_id: `s${n}`, child_id: child, active, academy_name: `Fictional Studio ${n}`, student_name: 'Coach record' });
const row = (n: number, at = '2026-12-05T10:00:00Z') => ({ id: `n${n}`, academy_id: `a${n}`, student_id: `s${n}`, workshop_id: `w${n}`, kind: 'cancelled', created_at: at });
function client(rows: unknown[] | 'fail') {
  const calls: { table: string; ids?: string[] }[] = [];
  const q: any = { _t: '', select() { return q; }, in(_c: string, ids: string[]) { calls[calls.length - 1].ids = ids; return q; }, order() { return q; }, limit() { return Promise.resolve(rows === 'fail' ? { data: null, error: { message: 'x' } } : { data: rows, error: null }); } };
  return { calls, from(table: string) { calls.push({ table }); return q; } };
}
const show = async (props: Parameters<typeof WorkshopNotices>[0]) => { await act(async () => { root.render(<WorkshopNotices {...props} />); }); await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('loadWorkshopNotices', () => {
  it('reads workshop_notices for the linked students only and keeps rows that match an active link', async () => {
    const c = client([row(1), row(9)]);
    const out = await loadWorkshopNotices(c as never, [link(1), link(2, 'c1', false)]);
    expect(c.calls).toEqual([{ table: 'workshop_notices', ids: ['s1'] }]);
    expect(out.map(n => n.id)).toEqual(['n1']);
    expect(out[0].academy_name).toBe('Fictional Studio 1');
  });
  it('with no active link it asks nothing and returns nothing', async () => {
    const c = client([row(1)]);
    expect(await loadWorkshopNotices(c as never, [link(1, 'c1', false)])).toEqual([]);
    expect(c.calls).toEqual([]);
  });
  it('a read failure throws (the screen shows a retry, never a silent empty)', async () => {
    await expect(loadWorkshopNotices(client('fail') as never, [link(1)])).rejects.toThrow();
  });
});

describe('WorkshopNotices', () => {
  it('shows the cancellation in the app with the date and a next action, and no reason, fee or other child', async () => {
    await show({ client: client([row(1)]) as never, links: [link(1)], childName: 'Ria', timezone: 'Asia/Kolkata' });
    expect(host.textContent).toContain(CAMP_CANCELLED_TITLE);
    expect(host.textContent).toContain('Fictional Studio 1 cancelled a camp Ria was booked into');
    expect(host.textContent).toContain('5 Dec');
    expect(host.textContent).toContain('Message your coach in Parent Plus about any fee you already paid.');
    expect(host.textContent).not.toMatch(/₹|refund/i);
  });
  it('shows nothing when there is no notice', async () => {
    await show({ client: client([]) as never, links: [link(1)], childName: 'Ria', timezone: 'Asia/Kolkata' });
    expect(host.textContent).toBe('');
  });
  it('on a read failure it says so and offers Try again, which reloads', async () => {
    let fail = true; const c: any = { from() { const q: any = { select: () => q, in: () => q, order: () => q, limit: () => Promise.resolve(fail ? { data: null, error: { message: 'x' } } : { data: [row(1)], error: null }) }; return q; } };
    await show({ client: c, links: [link(1)], childName: 'Ria', timezone: 'Asia/Kolkata' });
    expect(host.textContent).toContain('Camp notices could not be loaded.');
    fail = false;
    const btn = Array.from(host.querySelectorAll('[role=button]')).find(e => e.textContent === 'Try again') as HTMLElement;
    await act(async () => { btn.click(); }); await act(async () => { await new Promise(r => setTimeout(r, 0)); });
    expect(host.textContent).toContain(CAMP_CANCELLED_TITLE);
  });
});
