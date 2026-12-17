// P247 (QA-DEF-6345; C9, C10): the Coach Post screen and the Students screen showed NO batches for a coach-role staff member because they
// read the batches table (a Coach has no row policy there on purpose: the fee column). They now read staff_batch_list for a Coach, as
// the Families, Today and Classes screens already do. A 403 on save_observation says what is true, never "check your connection".
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { freshStaff, staffBatchClient, type StaffFake } from './support/staffBatchClient';

const holder = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('../src/auth/client', () => ({ get supabase() { return holder.client; } }));
vi.mock('../src/diagnostics', () => ({ diagnostics: { record: () => ({ reference: 'ref-1' }) } }));
import { resetStaffRoleCache } from '../src/staff/staffBatches';
import { loadObservationContext, observationFailure } from '../src/observations/service';
import { loadRoster } from '../src/roster/service';

let st: StaffFake;
const use = (role: string | null, user = 'u1') => { st = freshStaff(role, user); holder.client = staffBatchClient(st); return st; };
beforeEach(() => { resetStaffRoleCache(); });

describe('Post screen batch list (loadObservationContext)', () => {
  it('a Coach gets the assigned batch through staff_batch_list and never reads the batches table', async () => {
    use('coach');
    expect((await loadObservationContext('ac')).batches.map(b => b.name)).toEqual(['Fictional Clay']);
    expect(st.tables).not.toContain('batches'); expect(st.rpcs).toContain('staff_batch_list');
  });
  it.each(['owner', 'admin'])('the %s keeps the table read', async role => {
    use(role);
    expect((await loadObservationContext('ac')).batches.map(b => b.name)).toEqual(['Fictional Clay']);
    expect(st.tables).toContain('batches'); expect(st.rpcs).not.toContain('staff_batch_list');
  });
  it('a refused Coach list is an error, never an empty list (so the screen cannot say "create a batch")', async () => {
    use('coach').listError = true; await expect(loadObservationContext('ac')).rejects.toMatchObject({ code: '42501' });
  });
});

describe('Students screen batch list (loadRoster)', () => {
  it('a Coach sees the assigned batch (not "0 batches") through staff_batch_list', async () => {
    use('coach');
    expect((await loadRoster('ac')).batches.map(b => (b as { name: string }).name)).toEqual(['Fictional Clay']);
    expect(st.tables).not.toContain('batches');
  });
  it('the Coach list carries no fee (a 0 placeholder, never a price)', async () => {
    use('coach'); expect(((await loadRoster('ac')).batches[0] as { monthly_fee_paise: number }).monthly_fee_paise).toBe(0);
  });
  it('the owner keeps the table read', async () => {
    use('owner'); await loadRoster('ac'); expect(st.tables).toContain('batches'); expect(st.rpcs).not.toContain('staff_batch_list');
  });
});

describe('a refusal from save_observation is explained honestly', () => {
  it.each([{ code: '42501' }, { code: 'PGRST301', status: 403 }, { status: 403 }])('%j says the role or class access is the problem, not the connection', e => {
    const m = observationFailure(e, 'The action could not be confirmed. Your device draft is retained. Check your connection and retry.');
    expect(m).toMatch(/not allowed|does not allow|assigned/i); expect(m).not.toMatch(/connection/i); expect(m).toMatch(/Reference: ref-1/);
    expect(m).toMatch(/draft/i);
  });
  it('a real network failure keeps the connection advice', () => {
    expect(observationFailure({ message: 'Failed to fetch' }, 'Check your connection and retry.')).toMatch(/Check your connection/);
  });
});

describe('Q70-AS3-06: a refused class change (42501 or 403) says it is a permission, not a failed save', () => {
  it.each([{ code: '42501' }, { status: 403 }])('%j', async e => {
    vi.resetModules();
    const { classFailure } = await import('../src/classes/service');
    const m = classFailure(e, 'The class save could not be confirmed. Keep your entries and retry.');
    expect(m).toMatch(/not allowed|owner/i); expect(m).not.toMatch(/retry|confirmed/i); expect(m).toMatch(/Reference: ref-1/);
  });
});
