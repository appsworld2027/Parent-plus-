// QA-DEF-13524: fee figures read before are never shown again after a fee change the database answered. Without an answer they stay: the pending save blocks the next one.
import { beforeEach, expect, it, vi } from 'vitest';
const db = vi.hoisted(() => ({ answer: { data: 'i1' as unknown, error: null as unknown } }));
vi.mock('../src/auth/client', () => ({ supabase: { rpc: async () => db.answer } }));
vi.mock('../src/ui/useOnline', () => ({ isOnline: () => true, useOnline: () => true }));
import { confirmClaim, issueCredit } from '../src/fees/moneyService';
import { executeFee, setDispute } from '../src/fees/service';
import { seen } from '../src/v6/shell/seen';
const kept = () => seen.read('fees a1 2026-12', async () => { throw new TypeError('Failed to fetch'); }).then(() => true, () => false);
const pay = () => executeFee('a1', { kind: 'payment', id: 'r1', invoice: 'i1', amount: 100, date: '2026-12-21', method: 'upi', reference: '' }).catch(() => undefined);
beforeEach(async () => { seen.forget(); await seen.read('fees a1 2026-12', async () => 1); db.answer = { data: 'i1', error: null }; });
it('saved', async () => { await pay(); expect(await kept()).toBe(false); });
it('refused: the balance is another one now', async () => { db.answer = { data: null, error: { code: 'P0409' } }; await pay(); expect(await kept()).toBe(false); });
it('no answer: nothing is known yet', async () => { db.answer = { data: null, error: { code: '', message: 'TypeError: Failed to fetch' } }; await pay(); expect(await kept()).toBe(true); });
it.each([['a claim confirmed', () => confirmClaim('a1', 'k1', 'r1')], ['a credit', () => issueCredit('a1', 'i1', 100, 'Fictional', 'r1')], ['a dispute', () => setDispute('a1', 'i1', 'Open', 'Fictional')]] as const)('%s', async (_, change) => { await change(); expect(await kept()).toBe(false); });
it('a claim or a credit the database refused says as much: the figures are other ones now; without an answer they stay', async () => { db.answer = { data: null, error: { code: '22023' } }; await confirmClaim('a1', 'k1', 'r1').catch(() => undefined); expect(await kept()).toBe(false); await seen.read('fees a1 2026-12', async () => 1); await issueCredit('a1', 'i1', 100, 'Fictional', 'r1').catch(() => undefined); expect(await kept()).toBe(false); await seen.read('fees a1 2026-12', async () => 1); db.answer = { data: null, error: { code: '', message: 'TypeError: Failed to fetch' } }; await issueCredit('a1', 'i1', 100, 'Fictional', 'r1').catch(() => undefined); expect(await kept()).toBe(true); });
