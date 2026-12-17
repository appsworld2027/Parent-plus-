import { describe, expect, it } from 'vitest';
import { duplicateScore, duplicatesService, normalizeName, parseClaims, parseHints } from '../src/spaces/duplicates';

describe('FB16-S4d client rules', () => {
  it('normalizes names like the database and never matches empty names', () => {
    expect(normalizeName('  The Fictional CLAY, Class! ')).toBe('fictional clay');
    const a = { name: 'Clay', room: 'Hall A', teacher: 'Meera' };
    expect(duplicateScore(a, { name: 'clay class', room: 'hall a', teacher: 'meera' }, true)).toBe(6);
    expect(duplicateScore(a, { name: 'Chess', room: 'Hall B', teacher: '' }, false)).toBe(0);
    expect(duplicateScore({ name: '', room: '', teacher: '' }, { name: '', room: '', teacher: '' }, false)).toBe(0);
  });
  it('parseHints keeps only hints at score 3 or more with the right ids; claim hints never carry the coach class id', () => {
    const h = parseHints([{ kind: 'within', a: 'x', b: 'y', a_name: 'A', b_name: 'B', claim_id: null, score: 5 }, { kind: 'within', a: 'x', b: 'y', score: 2 }, { kind: 'within', a: null, b: 'y', score: 5 },
      { kind: 'claim', a: null, b: 'y', claim_id: 'c1', score: 3 }, { kind: 'claim', a: null, b: 'y', score: 4 }, null, { kind: 'weird', b: 'y', score: 9 }]);
    expect(h.map(x => x.kind)).toEqual(['within', 'claim']); expect(h[1].a).toBeNull(); expect(parseHints('x')).toEqual([]);
  });
  it('parseClaims keeps the four fields and drops malformed rows', () => {
    expect(parseClaims([{ claim_id: 'c1', name: 'Clay', venue: 'Hall A', seats: 8, schedule: ['Mon 16:05', 3] }, { claim_id: '', name: 'x' }, null])).toEqual([{ claimId: 'c1', name: 'Clay', venue: 'Hall A', seats: 8, schedule: ['Mon 16:05'] }]);
  });
  it('service calls fail closed with one safe message', async () => {
    expect(await duplicatesService.hints(null, 'a')).toEqual([]); expect(await duplicatesService.possibleClaims({ rpc: async () => { throw new Error('x'); } }, 'a')).toEqual([]);
    expect(await duplicatesService.claim(null, 'b', 'a')).toMatchObject({ ok: false });
    expect(await duplicatesService.merge({ rpc: async () => ({ data: null, error: { m: 1 } }) }, 'k', 'd', null)).toMatchObject({ ok: false });
    expect(await duplicatesService.confirmMerge({ rpc: async () => ({ data: 'applied', error: null }) }, 'm')).toEqual({ ok: true, value: 'applied' });
    expect(await duplicatesService.decideClaim({ rpc: async () => ({ data: 'other', error: null }) }, 'c', true)).toMatchObject({ ok: false });
  });
});
