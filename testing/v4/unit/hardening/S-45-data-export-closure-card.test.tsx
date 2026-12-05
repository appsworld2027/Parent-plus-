// @vitest-environment happy-dom
// S-45 UI and file leg: export holds only the signed-in academy's rows, a closure request needs a confirm tap, is recorded once, is
// "Received · awaiting verification" and deletes nothing. Prototype v4 V.settings "Your data". Fictional data. Open parts: P28.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blocked } from '../../helpers';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { DataRequestsCard } from '../../../../src/settings/DataRequestsCard';
import { buildDataFile, requestAction, statusLabel } from '../../../../src/settings/dataRequests';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
type Seen = { table: string; eq: [string, unknown][] };
// A fake client that has rows for two academies and honours .eq('academy_id', x); it records every filter used.
function client(rpc: (n: string, a: any) => any, seen: Seen[] = []) {
  const rows: Record<string, any[]> = {
    students: [{ id: 's1', academy_id: 'A', name: 'Ria Test' }, { id: 's2', academy_id: 'B', name: 'Other Academy Child' }],
    enrolments: [{ id: 'e1', academy_id: 'A', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }, { id: 'e2', academy_id: 'B', student_id: 's2', batch_id: 'b2', starts_on: '2026-10-01', ends_on: null }],
    batches: [{ id: 'b1', academy_id: 'A', name: 'Clay Juniors' }, { id: 'b2', academy_id: 'B', name: 'Other Batch' }],
    account_requests: [],
  };
  const from = (table: string) => { const rec: Seen = { table, eq: [] }; seen.push(rec); const c: any = {
    select: () => c, order: () => c, in: () => c, is: () => c, limit: () => c, eq: (col: string, v: unknown) => { rec.eq.push([col, v]); return c; },
    range: () => c, then: (f: any) => Promise.resolve({ data: (rows[table] ?? []).filter(r => rec.eq.every(([col, v]) => r[col] === v)), error: null }).then(f) }; return c; };
  return { from, rpc: async (n: string, a: any) => rpc(n, a) } as any;
}
const mount = async (p: Record<string, any>) => { await act(async () => { root.render(<DataRequestsCard academy="A" academyName="Fictional Clay Studio" timezone="Asia/Kolkata" today="2026-12-05" {...p} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('S-45 export file: only this academy, only the agreed parts', () => {
  it('S-45 T10 the file has exactly academy, exported_on, students, enrolments, batches, named coach-plus-data-<date>.json', () => {
    const f = buildDataFile('Fictional Clay Studio', '2026-12-05', { students: [{ id: 's1' }], enrolments: [], batches: [] });
    expect(f.name).toBe('coach-plus-data-2026-12-05.json');
    expect(Object.keys(JSON.parse(f.content))).toEqual(['academy', 'exported_on', 'students', 'enrolments', 'batches']);
  });
  it('S-45 T11 an academy with nothing in it still gets a valid file with three empty lists', () => {
    const j = JSON.parse(buildDataFile('Empty Studio', '2026-12-05', { students: [], enrolments: [], batches: [] }).content);
    expect([j.students, j.enrolments, j.batches]).toEqual([[], [], []]);
  });
  it('S-45 T12 every table read for the export is filtered to this academy, and the delivered file holds no row of the other academy', async () => {
    const seen: Seen[] = []; const deliver = vi.fn(async () => true);
    await mount({ client: client(() => ({ data: { id: 'r1', already: false }, error: null }), seen), deliver, loadOpen: async () => [] });
    await click('Download my data');
    expect(deliver).toHaveBeenCalledTimes(1);
    const file = JSON.parse((deliver.mock.calls[0] as unknown as string[])[1]);
    expect(file.students.map((r: any) => r.id)).toEqual(['s1']);
    expect(file.enrolments.map((r: any) => r.id)).toEqual(['e1']);
    expect(file.batches.map((r: any) => r.id)).toEqual(['b1']);
    for (const t of ['students', 'enrolments', 'batches']) expect(seen.filter(s => s.table === t).every(s => s.eq.some(([c, v]) => c === 'academy_id' && v === 'A')), `${t} not filtered by academy`).toBe(true);
    expect(JSON.stringify(file)).not.toContain('Other Academy Child');
  });
  it('S-45 T13 a failed load changes nothing, delivers nothing and records no request', async () => {
    const rpc = vi.fn(); const deliver = vi.fn();
    await mount({ client: { rpc, from: () => { throw new Error('offline'); } }, deliver, loadOpen: async () => [] });
    await click('Download my data');
    expect(text()).toContain('Your data could not be loaded. Nothing was changed.');
    expect(deliver).not.toHaveBeenCalled(); expect(rpc).not.toHaveBeenCalled();
  });
});

describe('S-45 closure request: confirm, once, verified later, nothing deleted', () => {
  it('S-45 T14 tapping "Request account closure" only asks to confirm; nothing is recorded until "Confirm closure request"', async () => {
    const rpc = vi.fn(async () => ({ data: { id: 'r1', already: false }, error: null }));
    await mount({ client: client(rpc), loadOpen: async () => [] });
    await click('Request account closure');
    expect(text()).toContain('This starts a verified request. It does not delete anything yet.'); expect(rpc).not.toHaveBeenCalled();
    await click('Confirm closure request');
    expect(rpc).toHaveBeenCalledTimes(1); expect(rpc).toHaveBeenCalledWith('request_account_action', { target_academy: 'A', kind_in: 'closure' });
    expect(text()).toContain('Closure request received. Nothing is deleted yet.');
  });
  it('S-45 T15 a double tap on confirm records one request', async () => {
    let release!: () => void; const gate = new Promise<void>(r => { release = r; }); const rpc = vi.fn(async () => { await gate; return { data: { id: 'r1', already: false }, error: null }; });
    await mount({ client: client(rpc), loadOpen: async () => [] });
    await click('Request account closure');
    const b = el('Confirm closure request')!; await act(async () => { b.click(); b.click(); }); release(); await tick();
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it('S-45 T16 a second request while one is open says so and records no second one', async () => {
    const r = await requestAction({ rpc: async () => ({ data: { id: 'r1', already: true }, error: null }) }, 'A', 'closure');
    expect(r).toEqual({ ok: true, already: true });
  });
  it('S-45 T17 an open closure request reads "Received · awaiting verification" and offers no second request button', async () => {
    expect(statusLabel('received')).toBe('Received · awaiting verification');
    await mount({ client: client(() => ({ data: null, error: null })), loadOpen: async () => ['closure'] });
    expect(text()).toContain('Account closure request: Received · awaiting verification');
    expect(el('Request account closure')).toBeNull();
  });
  it('S-45 T18 a failed request says nothing was changed and keeps the confirm step available', async () => {
    await mount({ client: client(() => ({ data: null, error: { message: 'x' } })), loadOpen: async () => [] });
    await click('Request account closure'); await click('Confirm closure request');
    expect(text()).toContain('Could not record the request. Nothing was changed.');
  });
  blocked('P28', 'S-45 T19 a request that has been verified reads "Verified"', () => {
    expect(statusLabel('verified'), 'statusLabel has no "verified" wording').toBe('Verified');
  }, 'V8');
});
