// S-35 service: every RPC failure or odd answer is {ok:false}; success only when the server says so.
import { describe, expect, it } from 'vitest';
import { acceptMakeup, createMakeupSlot, proposeMakeupSlot, requestMakeup, type RpcLike } from '../../../../src/classes/makeup';
const rpc = (data: unknown, error: { message?: string } | null = null): RpcLike & { calls: string[] } => { const calls: string[] = []; return { calls, rpc: async (fn: string) => { calls.push(fn); return { data, error }; } } as never; };
const boom: RpcLike = { rpc: async () => { throw new Error('net'); } };
describe('S-35 make-up service', () => {
  it('S-35 success returns ids and expiry from the server', async () => {
    expect(await requestMakeup(rpc('r1'), 's', 'k')).toEqual({ ok: true, id: 'r1' });
    expect(await createMakeupSlot(rpc('sl1'), 'b', '2026-12-12T11:00:00Z', 8, 7)).toEqual({ ok: true, id: 'sl1' });
    expect(await proposeMakeupSlot(rpc('2026-12-12T00:00:00Z'), 'r1', 'sl1')).toEqual({ ok: true, expiresAt: '2026-12-12T00:00:00Z' });
    expect(await acceptMakeup(rpc(true), 'r1')).toEqual({ ok: true });
  });
  it('S-35 a server error, a thrown network error, no client or an empty answer is never success', async () => {
    const err = rpc(null, { message: 'full' });
    for (const f of [() => requestMakeup(err, 's', 'k'), () => createMakeupSlot(err, 'b', 'x', 8, 7), () => proposeMakeupSlot(err, 'r', 's'), () => acceptMakeup(err, 'r'),
      () => requestMakeup(boom, 's', 'k'), () => proposeMakeupSlot(boom, 'r', 's'), () => acceptMakeup(boom, 'r'), () => acceptMakeup(null, 'r'),
      () => requestMakeup(rpc(null), 's', 'k'), () => acceptMakeup(rpc(false), 'r'), () => acceptMakeup(rpc(null), 'r')]) expect((await f()).ok).toBe(false);
  });
});
