// Perf root cause (P148, 15 Dec): the weekly plan view re-tokenised a 400-name roster 2-3 times per call (~3.6 ms each),
// pushing the W4 L11 perf budget over its limit. learnerTokens is a pure function of the roster's content, so it is memoised.
import { describe, expect, it } from 'vitest';
import { learnerTokens, validatePublic } from '../../src/coachpage/validate';

describe('learnerTokens memo (same content → same tokens, never stale)', () => {
  it('equal rosters give equal tokens, and a caller changing its copy never leaks into the next call', () => {
    const a = learnerTokens(['Ria Sharma', 'Om Patel']);
    expect(learnerTokens(['Ria Sharma', 'Om Patel'])).toEqual(a);
    a.length = 0; a.push('zz');
    expect(learnerTokens(['Ria Sharma', 'Om Patel']).sort()).toEqual(['om', 'patel', 'ria', 'sharma']);
  });
  it('is keyed on content: changing the roster array gives the new names, not the cached ones', () => {
    const roster = ['Ria Sharma'];
    expect(learnerTokens(roster)).toContain('ria');
    roster[0] = 'Kabir Rao';
    const t = learnerTokens(roster);
    expect(t).toContain('kabir');
    expect(t).not.toContain('ria');
  });
  it('a cached list still blocks a child name in public text', () => {
    learnerTokens(['Ria Sharma']);
    expect(validatePublic('Great work today, Ria!', { learnerTokens: learnerTokens(['Ria Sharma']), coachIdentity: '' })?.kind).toBe('child');
  });
  it('two different rosters never share a cache entry (QA: a name holding the key separator must not hide another roster\'s names)', () => {
    learnerTokens(['ab\u0000cd']);
    expect(learnerTokens(['ab', 'cd']).sort()).toEqual(['ab', 'cd']);
    learnerTokens(['xy', 'zw']);
    expect(learnerTokens(['xy\u0000zw'])).not.toEqual(expect.arrayContaining(['xy', 'zw']));
  });
});
