// QA-DEF-14012: a fee saved ahead of its start day takes effect when Fees or the fee records are opened, not only inside a button that is hidden while the fee is 0.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Plan = { id: string; batch_id: string; monthly_fee_paise: number; effective_from: string };
const db = vi.hoisted(() => ({ day: '2026-12-31', batches: [] as any[], plans: [] as any[], calls: 0, refuse: null as null | { code?: string; message: string }, noPlans: null as null | { code?: string; message: string } }));
vi.mock('../src/auth/client', () => {
  const table = (name: string) => ({ students: [{ id: 's1', name: 'Fictional Ria', archived_at: null }], batches: db.batches, enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-12-01', ends_on: null }], fee_plan_versions: db.plans } as Record<string, unknown[]>)[name] ?? [];
  const from = (name: string) => { const q: any = { then: (ok: any, no: any) => Promise.resolve(name === 'fee_plan_versions' && db.noPlans ? { data: null, error: db.noPlans } : { data: structuredClone(table(name)), error: null }).then(ok, no) }; for (const k of ['select', 'eq', 'is', 'order', 'range', 'limit', 'gte', 'lte', 'or', 'in']) q[k] = () => q; return q; };
  // As coach_private.sync_batch_fee: the latest plan whose day has come, by the server's own date.
  const rpc = async (name: string) => { if (name !== 'apply_due_fee_plans') return { data: null, error: null }; db.calls++; if (db.refuse) return { data: null, error: db.refuse }; for (const b of db.batches) { const p = (db.plans as Plan[]).filter(x => x.batch_id === b.id && x.effective_from <= db.day).sort((a, c) => c.effective_from.localeCompare(a.effective_from))[0]; if (p) b.monthly_fee_paise = p.monthly_fee_paise; } return { data: 1, error: null }; };
  return { supabase: { from, rpc } };
});
import { plansUnused } from '../src/fees/duePlans';
import { loadFeeContext } from '../src/fees/service';
import { billableForMonth } from '../src/fees/v3';

const plan = (batch: string, fee: number, from: string): Plan => ({ id: `${batch}${from}`, batch_id: batch, monthly_fee_paise: fee, effective_from: from });
const clock = (iso: string, serverDay = iso.slice(0, 10)) => { vi.setSystemTime(new Date(iso)); db.day = serverDay; };
const fee = async (id = 'b1') => (await loadFeeContext('a')).batches.find(b => b.id === id)!.monthly_fee_paise;
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); db.calls = 0; db.refuse = db.noPlans = null; db.batches = [{ id: 'b1', name: 'Clay Club', monthly_fee_paise: 0, archived_at: null }]; db.plans = [plan('b1', 0, '2000-01-01'), plan('b1', 300000, '2027-01-01')]; });

describe('a fee saved ahead of its start day', () => {
  it('is not in force the day before, and every child can be billed from the day itself', async () => {
    clock('2026-12-30T06:00:00Z'); expect(await fee()).toBe(0); expect(db.calls).toBe(0);
    clock('2027-01-01T06:00:00Z'); const context = await loadFeeContext('a'); expect(billableForMonth(context, [], '2027-01')).toMatchObject({ total: 300000, rows: [{ student: expect.stringContaining('Ria') }] });
    expect(await fee()).toBe(300000); expect(db.calls).toBe(1); // in force: not asked for again
  });
  it('a raise of a fee that works takes effect the same way, also after more than one missed plan', async () => {
    db.batches[0].monthly_fee_paise = 200000; db.plans = [plan('b1', 200000, '2000-01-01'), plan('b1', 250000, '2027-01-01'), plan('b1', 275000, '2027-02-01')];
    clock('2026-12-30T06:00:00Z'); expect(await fee()).toBe(200000); clock('2027-02-03T06:00:00Z'); expect(await fee()).toBe(275000);
  });
  it('the server’s date decides: a phone whose clock runs ahead changes nothing', async () => {
    clock('2027-01-01T06:00:00Z', '2026-12-31'); expect(await fee()).toBe(0);
  });
  it('a fee typed by hand after the plan is not undone by opening a screen', async () => {
    db.batches[0].monthly_fee_paise = 180000; clock('2026-12-30T06:00:00Z'); expect(await fee()).toBe(180000); clock('2027-01-05T06:00:00Z'); expect(await fee()).toBe(180000); expect(db.calls).toBe(0);
  });
  it('someone who may not, or a server without plans: the fees are read as they are', async () => {
    clock('2027-01-01T06:00:00Z'); db.refuse = { code: '42501', message: 'Not available' }; expect(await fee()).toBe(0);
    for (const code of ['42P01', 'PGRST205', '42501']) { db.noPlans = { code, message: 'no' }; expect(await fee()).toBe(0); }
  });
  it('no answer: the old amount is not shown as if it were the fee of today', async () => {
    clock('2027-01-01T06:00:00Z'); db.refuse = { message: 'Failed to fetch' }; await expect(fee()).rejects.toMatchObject({ message: 'Failed to fetch' });
  });
});

describe('a planned fee that did not start because of a fee typed by hand (P266)', () => {
  const day = '2027-01-05', shown = (fee: number, plans: Plan[], archived_at: string | null = null) => plansUnused([{ id: 'b1', name: 'Clay Club', monthly_fee_paise: fee, archived_at }], plans, day).map(u => u.planned);
  const PLANS = [plan('b1', 0, '2000-01-01'), plan('b1', 300000, '2027-01-01')];
  it('is said with its amount', () => expect(plansUnused([{ id: 'b1', name: 'Clay Club', monthly_fee_paise: 150000, archived_at: null }], PLANS, day)).toEqual([{ batch: 'b1', name: 'Clay Club', planned: 300000, now: 150000, from: '2027-01-01' }]));
  it('not while it is in force, waits for its day, or is about to be put in force', () => { expect(shown(300000, PLANS)).toEqual([]); expect(shown(150000, [PLANS[0], plan('b1', 300000, '2027-01-06')])).toEqual([]); expect(shown(0, PLANS)).toEqual([]); });
  it('not for a class without a plan, or one that has ended', () => { expect(shown(150000, [])).toEqual([]); expect(shown(150000, [PLANS[0]])).toEqual([]); expect(shown(150000, PLANS, '2027-01-02T00:00:00Z')).toEqual([]); });
});
