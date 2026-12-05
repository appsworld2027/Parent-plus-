// S-39 service: never reports success on error; refuses bad text before any call; passes the key.
import { describe, expect, it } from 'vitest';
import { loadAudience, retryFailedDeliveries, sendBatchAnnouncement, type RpcLike } from '../../../../src/messages/announcementService';
const kids = [{ id: 'a', name: 'Aarav', connected: true }, { id: 'b', name: 'Ria', connected: false }];
const rpc = (data: unknown, error: { message: string } | null = null) => { const calls: [string, unknown][] = []; const c: RpcLike = { rpc: async (n, a) => { calls.push([n, a]); return { data, error }; } }; return { c, calls }; };
describe('S-39 announcement service', () => {
  it('S-39 audience gives the recipient count and unconnected children', async () => {
    const r = await loadAudience(rpc([{ student_id: 'a', student_name: 'Aarav', connected: true }, { student_id: 'b', student_name: 'Ria', connected: false }]).c, 'batch');
    expect(r.ok && r.audience.recipients).toBe(1); expect(r.ok && r.audience.unconnected).toEqual([{ id: 'b', name: 'Ria' }]);
  });
  it('S-39 bad text is refused before any call', async () => {
    const s = rpc([]); expect((await sendBatchAnnouncement(s.c, 'b', 'Hi {time}', kids, 'k')).ok).toBe(false); expect(s.calls).toEqual([]);
  });
  it('S-39 send passes the key and reports the server result', async () => {
    const s = rpc([{ announcement_id: 'x1', duplicate: true, recipients: 1 }]);
    const r = await sendBatchAnnouncement(s.c, 'b', 'Class at 5 pm', kids, 'key-1');
    expect(r).toEqual({ ok: true, announcementId: 'x1', duplicate: true, recipients: 1 }); expect(s.calls[0]).toEqual(['send_batch_announcement', { target_batch: 'b', message: 'Class at 5 pm', key_in: 'key-1' }]);
  });
  it('S-39 an RPC error or no client is never success', async () => {
    expect((await sendBatchAnnouncement(rpc(null, { message: 'x' }).c, 'b', 'Class at 5 pm', kids, 'k')).ok).toBe(false);
    expect((await sendBatchAnnouncement(null, 'b', 'Class at 5 pm', kids, 'k')).ok).toBe(false);
    expect((await retryFailedDeliveries(rpc(null, { message: 'x' }).c, 'x1')).ok).toBe(false);
    expect((await loadAudience(rpc(null, { message: 'x' }).c, 'b')).ok).toBe(false);
  });
  it('S-39 retry reports how many were re-queued', async () => { expect(await retryFailedDeliveries(rpc(2).c, 'x1')).toEqual({ ok: true, requeued: 2 }); });
});
