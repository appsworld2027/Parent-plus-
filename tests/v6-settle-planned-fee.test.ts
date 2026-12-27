// The answer about a planned fee goes in one step with what the owner saw (202612253400); a server without that step is asked in two, as before (P281, P308). Fictional data.
import { beforeEach, expect, it, vi } from 'vitest';
const db = vi.hoisted(() => ({ calls: [] as [string, any][], error: null as any, fee: 100 }));
vi.mock('../src/auth/client', () => { const q: any = { select: () => q, eq: () => q, limit: async () => { db.calls.push(['read', null]); return { data: [{ monthly_fee_paise: db.fee }], error: null }; } }; return { supabase: { from: () => q, rpc: async (name: string, a: any) => { db.calls.push([name, a]); return name === 'settle_fee_plan' ? { data: db.error ? null : 'id', error: db.error } : { data: 'id', error: null }; } } }; });
vi.mock('../src/roster/service', () => ({ loadPauses: async () => [] }));
import { settlePlannedFee } from '../src/fees/service';
const u = { batch: 'b1', name: 'Clay', planned: 200, now: 100, from: '2026-01-01' }, names = () => db.calls.map(c => c[0]);
beforeEach(() => { Object.assign(db, { calls: [], error: null, fee: 100 }); });
it.each([['planned', 200], ['typed', 100]] as const)('%s: one request, with the fee that was on the screen', async (take, paise) => { await settlePlannedFee('a1', u, take, '2026-12-25', 'r1'); expect(db.calls).toEqual([['settle_fee_plan', { target_academy: 'a1', target_batch: 'b1', seen_fee_paise: 100, new_fee_paise: paise, from_day: '2026-12-25', plan_request: 'r1' }]]); });
it.each(['P0409', '40001', '57014'])('refused or failed (%s): said, and not tried another way', async code => { db.error = { code, message: 'x' }; await expect(settlePlannedFee('a1', u, 'planned', '2026-12-25', 'r1')).rejects.toBeTruthy(); expect(names()).toEqual(['settle_fee_plan']); });
it.each(['PGRST202', '42883'])('a server without that step (%s): read, then planned; a fee that changed is left alone', async code => {
  db.error = { code, message: 'x' }; await settlePlannedFee('a1', u, 'planned', '2026-12-25', 'r1'); expect(names()).toEqual(['settle_fee_plan', 'read', 'set_fee_plan']); db.calls = []; db.fee = 150; await expect(settlePlannedFee('a1', u, 'planned', '2026-12-25', 'r1')).rejects.toThrow('Fee changed'); expect(names()).toEqual(['settle_fee_plan', 'read']);
});
