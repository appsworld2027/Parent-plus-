// G7 step 2 client rules (IN-2, IN-4, IN-6): link building, token capture from the address bar, RPC wrappers. No browser, no database.
import { describe, expect, it, vi } from 'vitest';
import { createInvite, inviteLink, listInvites, parseInviteToken, redeemInvite, revokeInvite, type RpcLike } from '../src/staff/rules';
import { captureInvite, forgetInvite, takeInvite } from '../src/staff/inviteLink';

const T = 'a1'.repeat(32), A = 'acad', B1 = 'b1';
const ok = (data: unknown = null) => ({ data, error: null }); const err = () => ({ data: null, error: { message: 'x' } });
const rpc = (fn: (n: string, a: any) => any): RpcLike => ({ rpc: async (n, a) => fn(n, a) });
const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };

describe('link and token parsing', () => {
  it('builds a link on the given origin and parses it back', () => { expect(inviteLink('https://app.example.test', T)).toBe(`https://app.example.test/?assistant_invite=${T}`); expect(parseInviteToken(`?assistant_invite=${T}`)).toBe(T); expect(parseInviteToken(`?x=1&assistant_invite=${T}&y=2`)).toBe(T); });
  it.each([[''], ['?assistant_invite='], ['?assistant_invite=abc'], [`?assistant_invite=${T}0`], [`?assistant_invite=${T.toUpperCase()}`], ['?other=' + T]])('rejects %j', s => { expect(parseInviteToken(s)).toBeNull(); });
});

describe('captureInvite / takeInvite (IN-6)', () => {
  it('stores the token, removes it from the address bar, and hands it over exactly once', () => {
    const st = store(); const replaced: string[] = []; const loc = { search: `?assistant_invite=${T}&keep=1`, pathname: '/', hash: '' };
    expect(captureInvite({ storage: st, location: loc, replaceUrl: u => replaced.push(u) })).toBe(true); expect(replaced).toEqual(['/?keep=1']);
    expect(takeInvite(st)).toBe(T); expect(takeInvite(st)).toBeNull(); expect(st.m.size).toBe(0);
  });
  it('ignores a page without a valid token and never throws on a broken storage', () => {
    const st = store(); expect(captureInvite({ storage: st, location: { search: '?assistant_invite=bad', pathname: '/', hash: '' }, replaceUrl: () => { throw new Error('no'); } })).toBe(false); expect(st.m.size).toBe(0);
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } };
    expect(() => captureInvite({ storage: bad, location: { search: `?assistant_invite=${T}`, pathname: '/', hash: '' }, replaceUrl: () => undefined })).not.toThrow(); expect(takeInvite(bad)).toBeNull();
  });
  it('a stored value that is not a valid token is discarded', () => { const st = store(); st.setItem('parentplus.assistant-invite', 'junk'); expect(takeInvite(st)).toBeNull(); expect(st.m.size).toBe(0); });
});

describe('invite RPC wrappers', () => {
  it('createInvite validates first (no call), then returns the token once', async () => {
    const fn = vi.fn(() => ok({ id: 'i1', token: T, expires_at: '2026-12-07T00:00:00Z' }));
    expect((await createInvite(rpc(fn), A, { batches: [], days: 90 })).ok).toBe(false); expect((await createInvite(rpc(fn), A, { batches: [B1], days: 0 })).ok).toBe(false); expect(fn).not.toHaveBeenCalled();
    expect(await createInvite(rpc(fn), A, { batches: [B1], days: 30 })).toEqual({ ok: true, id: 'i1', token: T, expires_at: '2026-12-07T00:00:00Z' }); expect(fn).toHaveBeenCalledWith('create_assistant_invite', { target_academy: A, batch_ids: [B1], valid_days: 30 });
  });
  it('a malformed or failed create is a failure, never a link', async () => { expect((await createInvite(rpc(() => ok({ id: 'i', token: 'short', expires_at: 'x' })), A, { batches: [B1], days: 30 })).ok).toBe(false); expect((await createInvite(rpc(() => err()), A, { batches: [B1], days: 30 })).ok).toBe(false); expect((await createInvite({ rpc: async () => { throw new Error('x'); } }, A, { batches: [B1], days: 30 })).ok).toBe(false); expect((await createInvite(null, A, { batches: [B1], days: 30 })).ok).toBe(false); });
  const row = { id: 'i1', created_at: '2026-11-30T00:00:00Z', expires_at: '2026-12-07T00:00:00Z', valid_days: 90, status: 'pending', batches: [{ id: B1, name: 'Art' }] };
  it('listInvites parses, drops malformed rows, and keeps failure apart from empty', async () => {
    expect(await listInvites(rpc(() => ok([row, { id: 1 }, { ...row, status: 'weird' }])), A)).toEqual({ ok: true, rows: [row] }); expect(await listInvites(rpc(() => ok({})), A)).toEqual({ ok: true, rows: [] }); expect((await listInvites(rpc(() => err()), A)).ok).toBe(false);
  });
  it('revokeInvite', async () => { const fn = vi.fn(() => ok(true)); expect(await revokeInvite(rpc(fn), 'i1')).toEqual({ ok: true }); expect(fn).toHaveBeenCalledWith('revoke_assistant_invite', { target_invite: 'i1' }); expect((await revokeInvite(rpc(() => err()), 'i1')).ok).toBe(false); });
  it('redeemInvite: a bad token makes no call; every server failure gives the same message', async () => {
    const fn = vi.fn(() => ok({ academy_name: 'Fictional Studio' })); expect((await redeemInvite(rpc(fn), 'nope')).ok).toBe(false); expect(fn).not.toHaveBeenCalled();
    expect(await redeemInvite(rpc(fn), T)).toEqual({ ok: true, academy_name: 'Fictional Studio' }); expect(fn).toHaveBeenCalledWith('redeem_assistant_invite', { invite_token: T });
    const a = await redeemInvite(rpc(() => err()), T), b = await redeemInvite({ rpc: async () => { throw new Error('x'); } }, T), c = await redeemInvite(rpc(() => ok('weird')), T);
    expect(a).toEqual(b); expect(b).toEqual(c); expect(a).toEqual({ ok: false, reason: 'This invite link cannot be used. It may have expired or been used already. Ask the academy owner for a new one.' });
  });
});

describe('forgetInvite (review MED-2)', () => {
  it('clears a stored token so a user who already has an academy leaves nothing behind', () => { const st = store(); st.setItem('parentplus.assistant-invite', T); forgetInvite(st); expect(st.m.size).toBe(0); expect(takeInvite(st)).toBeNull(); });
  it('never throws on a broken storage', () => { expect(() => forgetInvite({ getItem: () => null, setItem: () => undefined, removeItem: () => { throw new Error('x'); } })).not.toThrow(); });
});
