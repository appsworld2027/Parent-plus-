import { describe, expect, it } from 'vitest';
import { SPACE_LABEL, loadMySpaces, parseSpaces, pickActiveSpace } from '../src/spaces/spaces';

const row = (o: Record<string, unknown> = {}) => ({ id: 'a1', name: 'Fictional', timezone: 'Asia/Kolkata', currency: 'INR', role: 'owner', is_own: true, ...o });
describe('FB16-S4a spaces reader', () => {
  it('uses the founder wording', () => { expect(SPACE_LABEL).toBe('Teaching business profile'); });
  it('keeps valid rows in order and drops malformed or unknown-role rows (fail closed)', () => {
    const s = parseSpaces([row(), row({ id: 'a2', role: 'coach', is_own: false }), row({ id: '' }), row({ role: 'god' }), null, row({ name: 3 })]);
    expect(s.map(x => x.id)).toEqual(['a1', 'a2']);
    expect(parseSpaces('nope')).toEqual([]);
  });
  it('picks the preferred space if still listed, else the own space, else the first', () => {
    const s = parseSpaces([row({ id: 'b', role: 'coach', is_own: false }), row({ id: 'own' })]);
    expect(pickActiveSpace(s, 'b')?.id).toBe('b');
    expect(pickActiveSpace(s, 'gone')?.id).toBe('own');
    expect(pickActiveSpace(s.slice(0, 1), null)?.id).toBe('b');
    expect(pickActiveSpace([], 'x')).toBeNull();
  });
  it('loadMySpaces calls my_spaces and throws on a database error', async () => {
    expect((await loadMySpaces({ rpc: async () => ({ data: [row()], error: null }) })).length).toBe(1);
    await expect(loadMySpaces({ rpc: async () => ({ data: null, error: { m: 1 } }) })).rejects.toThrow('Spaces lookup failed');
  });
});
