import { beforeEach, describe, expect, it, vi } from 'vitest';
const invoke = vi.hoisted(() => vi.fn());
vi.mock('../src/auth/client', () => ({ supabase: { functions: { invoke } } }));
import { notifyConnected } from '../src/roster/familiesService';
beforeEach(() => invoke.mockReset());
describe('notifyConnected', () => {
  it('asks notify-batch to tell this one link, sending ids only', async () => {
    invoke.mockResolvedValue({ data: { sent: 1 } });
    await notifyConnected('11111111-1111-1111-1111-111111111111');
    expect(invoke).toHaveBeenCalledWith('notify-batch', { body: { action: 'connected', link_id: '11111111-1111-1111-1111-111111111111' } });
  });
  it('never throws: the in-app approval already worked', async () => {
    const fns = (await import('../src/auth/client')).supabase!.functions as unknown as { invoke: unknown };
    const real = fns.invoke; let calls = 0;
    fns.invoke = async () => { calls++; throw new Error('network'); }; // plain function: vi.fn would re-surface the rejection
    try {
      expect(await notifyConnected('x').then(() => 'ok', () => 'threw')).toBe('ok');
      expect(await notifyConnected('').then(() => 'ok', () => 'threw')).toBe('ok');
      expect(calls).toBe(1);
    } finally { fns.invoke = real; }
  });
});
