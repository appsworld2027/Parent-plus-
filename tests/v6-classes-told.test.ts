// Review of #745: a sent notice whose "told" mark is not saved yet settles only that same change to the class, never a later one made on another phone.
import { beforeEach, expect, test, vi } from 'vitest';
const db = vi.hoisted(() => ({ calls: [] as string[], fail: true }));
vi.mock('../src/auth/client', () => ({ supabase: { rpc: async (name: string) => { db.calls.push(name); return name === 'mark_class_notice_sent' && db.fail ? { data: null, error: { code: 'P0001' } } : { data: null, error: null }; } } }));
vi.mock('../src/today/pushNotify', () => ({ notifyFamilies: async () => undefined }));
import { tellFamilies, withTold } from '../src/v6/classes/service';

const session = { id: 'c1', status: 'cancelled', starts_at: '2026-12-23T10:30:00+00:00', notice_state: 'not_sent' };
const told = (s: object) => withTold([{ ...session, ...s }])[0].notice_state;
beforeEach(async () => { db.fail = true; await tellFamilies({ id: 'c1', batchId: 'b1', session } as never, 'Class update', 1); db.calls.length = 0; });
test('the change parents heard about counts as told, and its mark is tried again', () => {
  expect(told({ starts_at: '2026-12-23T10:30:00.000Z' })).toBe('sent'); expect(db.calls).toEqual(['mark_class_notice_sent']);
});
test('another change to the same class is still untold, and is not marked', () => {
  expect(told({ status: 'scheduled' })).toBe('not_sent'); expect(told({ starts_at: '2026-12-24T10:30:00+00:00' })).toBe('not_sent'); expect(db.calls).toEqual([]);
});
