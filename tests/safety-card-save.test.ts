// P280, S1: until 202612232180 is on the database, the app itself looks at the card again right before it saves, and never writes over a different one. Fictional data only.
import { beforeEach, expect, it, vi } from 'vitest';
const rpc = vi.hoisted(() => vi.fn());
vi.mock('../src/auth/client', () => ({ supabase: { rpc } }));
import { cardChanged } from '../src/safety/cardRules';
import { saveSafetyCard } from '../src/safety/service';
const WAS = { contact: 'Fictional Aunt 000', pickup: 'Grandmother' }, MINE = { contact: 'Fictional Aunt 000', pickup: 'Neighbour' };
let kept: unknown, readFails = false, missing: string | null = 'PGRST202';
beforeEach(() => { rpc.mockReset(); readFails = false; missing = 'PGRST202'; kept = { emergency_contact: WAS.contact, pickup: WAS.pickup };
  rpc.mockImplementation(async (name: string) => name === 'save_safety_card_checked' ? { error: missing ? { code: missing } : null } : name === 'get_student_safety_card' ? readFails ? { error: { code: 'x' } } : { data: kept, error: null } : { error: null }); });
const names = () => rpc.mock.calls.map(c => c[0]), refusal = (was: typeof WAS | null) => saveSafetyCard('s', MINE, was).then(() => null, e => e);
it('the database compares: one call, with what was read', async () => { missing = null; await saveSafetyCard('s', MINE, null); expect(rpc.mock.calls).toEqual([['save_safety_card_checked', { target_student: 's', contact_text: MINE.contact, pickup_text: 'Neighbour', was_contact: null, was_pickup: null }]]); });
for (const code of ['PGRST202', '42883']) it(`${code}: reads again, and saves when the card is still the one that was read`, async () => { missing = code; await saveSafetyCard('s', MINE, WAS); expect(names()).toEqual(['save_safety_card_checked', 'get_student_safety_card', 'save_student_safety_card']); });
it('a different card, one that appeared, or one that is gone: refused, nothing written', async () => {
  kept = { emergency_contact: 'Fictional Uncle 111', pickup: 'Grandmother' }; expect(cardChanged(await refusal(WAS))).toBe(true); expect(cardChanged(await refusal(null))).toBe(true); kept = null; expect(cardChanged(await refusal(WAS))).toBe(true); expect(names()).not.toContain('save_student_safety_card');
});
it('the card cannot be read again: refused, nothing written', async () => { readFails = true; expect(cardChanged(await refusal(WAS))).toBe(false); expect(await refusal(WAS)).toBeTruthy(); expect(names()).not.toContain('save_student_safety_card'); });
it('already the card that is wanted: done, nothing written', async () => { kept = { emergency_contact: MINE.contact, pickup: MINE.pickup }; expect(await refusal(WAS)).toBeNull(); expect(names()).not.toContain('save_student_safety_card'); });
it('any other refusal is passed on and nothing else is tried', async () => { missing = '42501'; expect((await refusal(WAS)).code).toBe('42501'); expect(names()).toEqual(['save_safety_card_checked']); });
