// @vitest-environment happy-dom
// P121 item 2 (C9): Coach screens showed blank class names once a Coach could no longer read public.batches (candidate 202612070320).
// My Week, Announce, Venues and Visitor requests now read names through staff_batch_list for a Coach; Owner and Admin keep the table.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { freshStaff, staffBatchClient, type StaffFake } from '../support/staffBatchClient';

const holder = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('../../src/auth/client', () => ({ get supabase() { return holder.client; } }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
import { resetStaffRoleCache } from '../../src/staff/staffBatches';
import { liveVenueBatches } from '../../src/classes/MyWeekMore';
import { ownedAcademySource } from '../../src/today/MyWeekCard';
import { CoachAnnounce } from '../../src/today/CoachAnnounce';
import { VisitorRequestsCard } from '../../src/visitors/VisitorRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement, st: StaffFake;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const use = (role: string | null) => { st = freshStaff(role); holder.client = staffBatchClient(st); return st; };
const render = async (n: React.ReactElement) => { await act(async () => { root.render(n); }); await tick(); };
beforeEach(() => { resetStaffRoleCache(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const ACADEMY = { id: 'ac', name: 'Fictional Academy', timezone: 'Asia/Kolkata' };

describe('My Week (ownedAcademySource)', () => {
  it('a Coach gets class names through staff_batch_list', async () => {
    use('coach'); const [a] = await ownedAcademySource(ACADEMY, '2026-12-07').load();
    expect(a.error).toBe(false); expect(a.batches).toEqual({ b1: 'Fictional Clay' }); expect(st.tables).not.toContain('batches');
  });
  it('the owner keeps the table read', async () => {
    use('owner'); const [a] = await ownedAcademySource(ACADEMY, '2026-12-07').load();
    expect(a.batches).toEqual({ b1: 'Fictional Clay' }); expect(st.rpcs).not.toContain('staff_batch_list');
  });
  it('a refused Coach list shows "could not load", never a week without names', async () => {
    use('coach').listError = true; const [a] = await ownedAcademySource(ACADEMY, '2026-12-07').load();
    expect(a.error).toBe(true);
  });
});

describe('Venues under My Week (liveVenueBatches)', () => {
  it('a Coach gets class names through staff_batch_list', async () => {
    use('coach'); expect(await liveVenueBatches('ac')).toEqual([{ id: 'b1', name: 'Fictional Clay', archived_at: null }]);
    expect(st.tables).not.toContain('batches');
  });
  it('the admin keeps the table read', async () => {
    use('admin'); expect((await liveVenueBatches('ac'))[0].name).toBe('Fictional Clay'); expect(st.rpcs).not.toContain('staff_batch_list');
  });
});

describe('Announce to a batch (CoachAnnounce)', () => {
  it('a Coach sees the batch name in the picker', async () => {
    use('coach'); await render(<CoachAnnounce academyId="ac" />);
    expect(host.textContent).toContain('Fictional Clay'); expect(st.tables).not.toContain('batches');
  });
  it('the owner keeps the table read', async () => {
    use('owner'); await render(<CoachAnnounce academyId="ac" />);
    expect(host.textContent).toContain('Fictional Clay'); expect(st.rpcs).not.toContain('staff_batch_list');
  });
});

describe('Trial requests from your page (VisitorRequestsCard)', () => {
  it('a Coach sees the batch name on the request', async () => {
    use('coach'); await render(<VisitorRequestsCard academy="ac" client={holder.client as never} />);
    expect(host.textContent).toContain('Fictional Clay'); expect(st.tables).not.toContain('batches');
  });
  it('the owner keeps the table read', async () => {
    use('owner'); await render(<VisitorRequestsCard academy="ac" client={holder.client as never} />);
    expect(host.textContent).toContain('Fictional Clay'); expect(st.rpcs).not.toContain('staff_batch_list');
  });
});
