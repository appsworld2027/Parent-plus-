// P121 item 2 (C9): with candidate 202612070320 applied, a Coach gets no rows from public.batches, so screens that read the table
// showed blank class names. Each screen now reads names through staff_batch_list for a Coach; Owner and Admin keep the table read.
// A refused list is an error, never an empty or invented list. Plus the review LOW: the role cache is keyed by the signed-in user.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { freshStaff, staffBatchClient, type StaffFake } from './support/staffBatchClient';

const holder = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('../src/auth/client', () => ({ get supabase() { return holder.client; } }));
vi.mock('../src/fees/service', () => ({ allMonthInvoices: async () => [] }));
vi.mock('../src/diagnostics', () => ({ diagnostics: { record: () => ({ reference: 'ref-1' }) } }));
import { resetStaffRoleCache, staffRole } from '../src/staff/staffBatches';
import { loadBatchMembership } from '../src/roster/familiesService';
import { loadTodayHeader } from '../src/today/todayTilesService';
import { defaultVoiceClient } from '../src/voice/service';

let st: StaffFake;
const use = (role: string | null, user = 'u1') => { st = freshStaff(role, user); holder.client = staffBatchClient(st); return st; };
beforeEach(() => { resetStaffRoleCache(); });

describe('Families per-batch rows (loadBatchMembership)', () => {
  it('a Coach sees the class name through staff_batch_list and never reads the batches table', async () => {
    use('coach');
    expect((await loadBatchMembership('ac')).batches).toEqual([{ id: 'b1', name: 'Fictional Clay' }]);
    expect(st.tables).not.toContain('batches'); expect(st.rpcs).toContain('staff_batch_list');
  });
  it.each(['owner', 'admin'])('the %s keeps the table read', async role => {
    use(role); expect((await loadBatchMembership('ac')).batches).toEqual([{ id: 'b1', name: 'Fictional Clay' }]);
    expect(st.tables).toContain('batches'); expect(st.rpcs).not.toContain('staff_batch_list');
  });
  it('a refused Coach list is an error, never an empty list', async () => {
    use('coach').listError = true; await expect(loadBatchMembership('ac')).rejects.toMatchObject({ code: '42501' });
  });
});

describe('Today next class (loadTodayHeader)', () => {
  const soon = () => new Date(Date.now() + 3_600_000).toISOString();
  it('a Coach sees the next class name', async () => {
    use('coach').sessionStart = soon();
    const h = await loadTodayHeader('ac', 'Asia/Kolkata', '2026-12');
    expect(JSON.stringify(h.next)).toContain('Fictional Clay'); expect(st.tables).not.toContain('batches');
  });
  it('the owner keeps the table read', async () => {
    use('owner').sessionStart = soon();
    const h = await loadTodayHeader('ac', 'Asia/Kolkata', '2026-12');
    expect(JSON.stringify(h.next)).toContain('Fictional Clay'); expect(st.rpcs).not.toContain('staff_batch_list');
  });
  it('a refused Coach list marks the tile failed instead of showing a nameless class', async () => {
    const s = use('coach'); s.sessionStart = soon(); s.listError = true;
    expect((await loadTodayHeader('ac', 'Asia/Kolkata', '2026-12')).nextFailed).toBe(true);
  });
});

describe('Speak: which academy a batch belongs to (voice batchAcademy)', () => {
  it('a Coach gets the academy of an assigned batch (the table returns no row for them)', async () => {
    use('coach'); expect(await defaultVoiceClient().batchAcademy('b1')).toBe('ac');
  });
  it('a Coach gets null for a batch that is not assigned to them (fail closed)', async () => {
    use('coach'); expect(await defaultVoiceClient().batchAcademy('b-other')).toBeNull();
  });
  it('the owner keeps the table read and never asks the staff functions', async () => {
    use('owner'); expect(await defaultVoiceClient().batchAcademy('b1')).toBe('ac');
    expect(st.rpcs).toEqual([]);
  });
});

describe('Review LOW: the role cache follows the signed-in user', () => {
  it('a second user on the same device gets their own role, not the first user\'s', async () => {
    use('owner', 'u-owner'); expect(await staffRole('ac')).toBe('owner');
    use('coach', 'u-coach'); expect(await staffRole('ac')).toBe('coach');
  });
  it('the same user is asked once per academy', async () => {
    use('coach'); await staffRole('ac'); await staffRole('ac');
    expect(st.rpcs.filter(r => r === 'staff_role')).toHaveLength(1);
  });
});
