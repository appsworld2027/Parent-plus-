// What a sign-in that outlives the page is asked before anybody may use it (S5-A4-05 to 07). Fictional data only.
import { beforeEach, describe, expect, it } from 'vitest';
import { createSessionStorage } from '../src/auth/storage';
import { UNUSED_DAYS, keptDriver, settleSignIn } from '../src/auth/keptSignIn';

const KEY = 'sb-example-auth-token', DAY = 86_400_000;
class Area { m = new Map<string, string>(); full = false; get length() { return this.m.size; } key(i: number) { return [...this.m.keys()][i] ?? null; } getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { if (this.full) throw new Error('full'); this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); } }
const io = (a: Area) => createSessionStorage({ getItem: async k => a.getItem(k), setItem: async (k, v) => a.setItem(k, v), removeItem: async k => a.removeItem(k) });
/** What the app reads in this browser. `io` is the way of the version before, in pieces. */
const here = () => keptDriver({ kept, tab });
const long = (who: string) => JSON.stringify({ who, pad: 'x'.repeat(4000) }); // several pieces
let kept: Area, tab: Area;
const settle = (now = Date.now()) => settleSignIn({ kept, tab, key: KEY, now });
beforeEach(() => { kept = new Area(); tab = new Area(); });

describe('a sign-in the version before kept in one tab', () => {
  it('moves whole, and nothing of it stays in the tab, where no sign-out would reach it', async () => {
    await io(tab).setItem(KEY, long('ana')); settle();
    expect(await here().getItem(KEY)).toBe(long('ana')); expect(tab.m.size).toBe(0);
  });
  it('takes the unfinished password reset, the typed week and the unsent set-up along', async () => {
    await io(tab).setItem(KEY, long('ana')); await io(tab).setItem('parentplus.recovery.pending.v1', 'ana'); tab.setItem('pp.v6.week.v1', 'week'); tab.setItem('pp.v6.setups.v1', 'setups'); tab.setItem('other', 'stays'); settle();
    expect(await here().getItem('parentplus.recovery.pending.v1')).toBe('ana'); expect([kept.getItem('pp.v6.week.v1'), kept.getItem('pp.v6.setups.v1')]).toEqual(['week', 'setups']); expect([...tab.m.keys()]).toEqual(['other']);
  });
  it('never replaces the one this browser has, and goes', async () => {
    await io(kept).setItem(KEY, long('ben')); await io(tab).setItem(KEY, long('ana')); settle();
    expect(await here().getItem(KEY)).toBe(long('ben')); expect(tab.m.size).toBe(0);
  });
  it('no room for it: it stays whole in the tab, the coach is still in, and signing out reaches it there', async () => {
    await io(tab).setItem(KEY, long('ana')); kept.full = true; settle(); expect(kept.m.size).toBe(0); expect([...tab.m.keys()]).toEqual([KEY]);
    settle(); expect(await here().getItem(KEY)).toBe(long('ana')); await here().removeItem(KEY); expect(tab.m.size).toBe(0);
  });
  it('pieces that no index names, left by two tabs that wrote together: gone at the next opening', async () => {
    await io(kept).setItem(KEY, long('ana')); kept.setItem(`${KEY}.old-one.0`, 'secret'); settle(); expect([...kept.m.keys()]).toEqual([KEY]); expect(await here().getItem(KEY)).toBe(long('ana'));
  });
});
it('a sign-in that is in order is not touched at an opening: another tab may be reading or renewing it at that moment', async () => {
  await here().setItem(KEY, long('ana')); const done: string[] = [], set = kept.setItem.bind(kept), remove = kept.removeItem.bind(kept); kept.setItem = (k, v) => { done.push(k); set(k, v); }; kept.removeItem = k => { done.push(k); remove(k); }; settle();
  expect(done.filter(k => k === KEY)).toEqual([]); expect(await here().getItem(KEY)).toBe(long('ana'));
});
describe('a phone that was put away', () => {
  it(`${UNUSED_DAYS} days without a use: the sign-in is gone, and only the sign-in`, async () => {
    expect(UNUSED_DAYS).toBe(30); await io(kept).setItem(KEY, long('ana')); kept.setItem('parentplus.outbox.v1', 'waits'); kept.setItem(`${KEY}-flow-abcdefgh-code-verifier`, 'proof');
    settle(Date.now() + 30 * DAY - 60_000); expect(await here().getItem(KEY)).toBe(long('ana'));
    settle(Date.now() + 30 * DAY + 60_000); expect([...kept.m.keys()]).toEqual(['parentplus.outbox.v1', `${KEY}-flow-abcdefgh-code-verifier`]);
  });
  // The key as the login service writes it: `iat` is the service's own time.
  const key = (iat: number) => JSON.stringify({ access_token: `h.${btoa(JSON.stringify({ iat: Math.floor(iat / 1000) }))}.s` });
  const at = async (clock: number, value: string) => { const real = Date.now; Date.now = () => clock; try { await here().setItem(KEY, value); } finally { Date.now = real; } };
  it('signed in while the clock was 200 days ahead, then put right: 29 unused days in, 31 out', async () => {
    const now = Date.now(); for (const [days, stays] of [[29, true], [31, false]] as const) { await at(now + 200 * DAY, key(now)); settle(now + days * DAY); expect(await here().getItem(KEY) !== null, `${days}`).toBe(stays); }
  });
  it('a clock that stays 200 days ahead, or was 200 days behind when the coach signed in: they are not asked at every opening', async () => {
    const now = Date.now(); await at(now + 200 * DAY, key(now)); settle(now + 201 * DAY); expect(await here().getItem(KEY)).not.toBeNull();
    await at(now - 200 * DAY, key(now)); settle(now + DAY); expect(await here().getItem(KEY)).not.toBeNull();
  });
  it('a clock that was set back signs nobody out', async () => { await io(kept).setItem(KEY, long('ana')); settle(Date.now() - 400 * DAY); expect(await here().getItem(KEY)).toBe(long('ana')); });
});
describe('a sign-in that cannot be read', () => {
  it.each([['not words of ours', () => kept.setItem(KEY, '{broken')], ['another version', () => kept.setItem(KEY, '{"version":2}')], ['a piece is missing', () => { const k = [...kept.m.keys()].find(x => x.endsWith('.1'))!; kept.removeItem(k); }]])('%s: it goes, so that the coach can sign in again', async (_, harm) => {
    await io(kept).setItem(KEY, long('ana')); harm(); settle();
    expect([...kept.m.keys()].filter(k => k.startsWith(KEY))).toEqual([]); await here().setItem(KEY, long('ana')); expect(await here().getItem(KEY)).toBe(long('ana'));
  });
  it('a browser that blocks its storage: the app opens all the same', () => { expect(() => settleSignIn({ get kept(): never { throw new Error('blocked'); }, tab, key: KEY })).not.toThrow(); });
});
