// Browserless: Student profile reads (parent connection, consent) and the consent withdrawal call.
import { describe, expect, it, vi } from 'vitest';
import { fakeSupabase } from './support/fakeSupabase';
const holder = vi.hoisted(() => ({ client: null as any }));
vi.mock('../src/auth/client', () => ({ get supabase() { return holder.client; } }));
vi.mock('../src/diagnostics', () => ({ diagnostics: { record: () => ({ reference: 'ref-1' }) } }));
import { loadParentConnection, loadStudentConsents, recordConsentWithdrawal } from '../src/roster/service';

describe('loadParentConnection', () => {
  it('is true only when an active link exists for this academy and child', async () => {
    const f = fakeSupabase(() => ({ data: [{ id: 'l1', active: true }] })); holder.client = f.client;
    expect(await loadParentConnection('acad', 's1')).toBe(true);
    expect(f.calls[0].table).toBe('parent_coach_links');
    expect(f.calls[0].filters).toEqual(expect.arrayContaining([['eq', 'academy_id', 'acad'], ['eq', 'student_id', 's1'], ['eq', 'active', true]]));
  });
  it('is false with no link and rejects on a read error (never reads as "not connected")', async () => {
    holder.client = fakeSupabase(() => ({ data: [] })).client; expect(await loadParentConnection('acad', 's1')).toBe(false);
    holder.client = fakeSupabase(() => ({ error: { message: 'x' } })).client; await expect(loadParentConnection('acad', 's1')).rejects.toBeTruthy();
  });
});
describe('loadStudentConsents', () => {
  it('returns the child consent row scoped to academy and child, or null', async () => {
    const row = { student_id: 's1', guardian_name: 'G', evidence_note: 'n', allow_photos: true, allow_videos: false, allow_parent_sharing: true, recorded_at: 't' };
    const f = fakeSupabase(() => ({ data: [row] })); holder.client = f.client;
    expect(await loadStudentConsents('acad', 's1')).toEqual(row);
    expect(f.calls[0].table).toBe('coach_media_consents');
    expect(f.calls[0].filters).toEqual(expect.arrayContaining([['eq', 'academy_id', 'acad'], ['eq', 'student_id', 's1']]));
    holder.client = fakeSupabase(() => ({ data: [] })).client; expect(await loadStudentConsents('acad', 's1')).toBeNull();
  });
  it('rejects on a read error', async () => { holder.client = fakeSupabase(() => ({ error: { message: 'x' } })).client; await expect(loadStudentConsents('acad', 's1')).rejects.toBeTruthy(); });
});
describe('recordConsentWithdrawal', () => {
  it('records all-false consent through the existing RPC, keeping the guardian name', async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null }); holder.client = { rpc };
    await recordConsentWithdrawal('acad', 's1', 'Fictional Parent');
    expect(rpc).toHaveBeenCalledWith('record_coach_media_consent', expect.objectContaining({ target_academy: 'acad', target_student: 's1', guardian_name: 'Fictional Parent', allow_photos: false, allow_videos: false, allow_parent_sharing: false }));
    expect(rpc.mock.calls[0][1].evidence_note).toMatch(/withdrawn/i);
  });
  it('throws when the call fails so the screen does not show consent as withdrawn', async () => {
    holder.client = { rpc: vi.fn().mockResolvedValue({ error: { message: 'no' } }) };
    await expect(recordConsentWithdrawal('acad', 's1', 'G')).rejects.toBeTruthy();
  });
});
