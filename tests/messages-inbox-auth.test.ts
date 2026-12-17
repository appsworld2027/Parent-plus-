// FB16 UX lane: the inbox never calls the server without a session and never treats 401/403 as a retryable failure.
import { describe, expect, it } from 'vitest';
import { loadInbox, isUnauthorized } from '../src/messages/inbox';
import type { RpcLike } from '../src/messages/rules';
const rpcWith = (res: unknown): RpcLike & { n: number } => { const c = { n: 0, rpc: async () => { c.n++; return res as never; } }; return c; };
describe('inbox auth gating', () => {
  it('recognises a rejected session by HTTP status, PostgREST code or JWT wording', () => {
    expect(isUnauthorized({ status: 401, error: { message: 'x' } })).toBe(true);
    expect(isUnauthorized({ status: 403, error: { message: 'x' } })).toBe(true);
    expect(isUnauthorized({ error: { code: 'PGRST301', message: 'x' } })).toBe(true);
    expect(isUnauthorized({ error: { message: 'JWT expired' } })).toBe(true);
    expect(isUnauthorized({ error: { message: 'boom' }, status: 500 })).toBe(false);
    expect(isUnauthorized({ error: null })).toBe(false);
  });
  it('a 401 comes back as unauthorized, not as a plain failure', async () => {
    const r = await loadInbox(rpcWith({ data: null, status: 401, error: { message: 'Unauthorized' } }), 'coach');
    expect(r).toMatchObject({ ok: false, unauthorized: true });
  });
  it('a 500 stays a normal failure (Try again is allowed)', async () => {
    const r = await loadInbox(rpcWith({ data: null, status: 500, error: { message: 'x' } }), 'coach');
    expect(r.ok).toBe(false); expect((r as { unauthorized?: boolean }).unauthorized).toBeFalsy();
  });
});
