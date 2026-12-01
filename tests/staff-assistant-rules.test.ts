// G7 step 1 client rules (ST-R5..R7, ST-R8): validation, RPC wrappers, failure messages. No browser, no database.
import { describe, expect, it, vi } from 'vitest';
import { assistantClasses, assistantRoster, assistantSave, checkGrant, grantAssistant, listAssistants, removeAssistant, statusLabel, markAll, type Roster, type RpcLike } from '../src/staff/rules';

const ok = (data: unknown = null) => ({ data, error: null });
const err = (message = 'x') => ({ data: null, error: { message } });
const rpc = (fn: (n: string, a: any) => any): RpcLike => ({ rpc: async (n, a) => fn(n, a) });
const A = '00000000-0000-0000-0000-000000000011', B1 = '00000000-0000-0000-0000-000000000031', B2 = '00000000-0000-0000-0000-000000000032';

describe('checkGrant (ST-R5, ST-R7)', () => {
  it('accepts a normal request and trims/lowercases nothing the server does not', () => { expect(checkGrant('  Tara.Coach@Example.test ', [B1], 90)).toBeNull(); });
  it.each([['', 'Enter the assistant’s email.'], ['   ', 'Enter the assistant’s email.'], ['nope', 'Enter a valid email address.'], ['a@b', 'Enter a valid email address.'], ['a b@c.de', 'Enter a valid email address.']])('email %j -> %s', (e, m) => { expect(checkGrant(e, [B1], 90)).toBe(m); });
  it('needs 1 to 50 batches', () => { expect(checkGrant('a@b.co', [], 90)).toBe('Choose at least one batch.'); expect(checkGrant('a@b.co', Array.from({ length: 51 }, (_, i) => String(i)), 90)).toBe('Choose up to 50 batches.'); expect(checkGrant('a@b.co', Array.from({ length: 50 }, (_, i) => String(i)), 90)).toBeNull(); });
  it.each([[0], [366], [1.5], [NaN]])('days %s refused', d => { expect(checkGrant('a@b.co', [B1], d)).toBe('Choose 1 to 365 days.'); });
  it.each([[1], [365]])('days %s accepted', d => { expect(checkGrant('a@b.co', [B1], d)).toBeNull(); });
});

describe('grantAssistant / removeAssistant', () => {
  it('sends trimmed email, batches and days; returns the id', async () => {
    const fn = vi.fn(() => ok('g1')); const r = await grantAssistant(rpc(fn), A, { email: ' T@Example.test ', batches: [B1, B2], days: 30 });
    expect(r).toEqual({ ok: true, id: 'g1' }); expect(fn).toHaveBeenCalledWith('grant_assistant', { target_academy: A, assistant_email: 'T@Example.test', batch_ids: [B1, B2], valid_days: 30 });
  });
  it('invalid input makes no call', async () => { const fn = vi.fn(() => ok()); expect((await grantAssistant(rpc(fn), A, { email: '', batches: [B1], days: 30 })).ok).toBe(false); expect(fn).not.toHaveBeenCalled(); });
  it('server refusal gives one safe message that does not reveal whether the account exists', async () => {
    const r = await grantAssistant(rpc(() => err('That account is not available')), A, { email: 'a@b.co', batches: [B1], days: 30 });
    expect(r).toEqual({ ok: false, reason: 'Could not add this assistant. Check the email belongs to a verified account, they are not already an assistant, and the batches are active. Nothing was changed.' });
  });
  it('a thrown network failure is reported and never throws', async () => { const r = await grantAssistant({ rpc: async () => { throw new Error('offline'); } }, A, { email: 'a@b.co', batches: [B1], days: 30 }); expect(r.ok).toBe(false); });
  it('no client -> not available', async () => { expect((await grantAssistant(null, A, { email: 'a@b.co', batches: [B1], days: 30 })).ok).toBe(false); expect((await removeAssistant(undefined, 'g')).ok).toBe(false); });
  it('remove calls revoke_assistant; error is reported', async () => {
    const fn = vi.fn(() => ok(true)); expect(await removeAssistant(rpc(fn), 'g1')).toEqual({ ok: true }); expect(fn).toHaveBeenCalledWith('revoke_assistant', { target_assistant: 'g1' });
    expect((await removeAssistant(rpc(() => err()), 'g1')).ok).toBe(false);
  });
});

describe('listAssistants', () => {
  const row = { id: 'g', email: 'a@b.co', granted_at: '2026-11-01T00:00:00Z', expires_at: '2027-01-01T00:00:00Z', revoked_at: null, status: 'active', batches: [{ id: B1, name: 'Art' }] };
  it('returns parsed rows and drops malformed ones', async () => { const r = await listAssistants(rpc(() => ok([row, { id: 5 }, null, 'x', { ...row, status: 'weird' }])), A); expect(r).toEqual({ ok: true, rows: [row] }); });
  it('non-list data is an empty list; an error is a failure, not an empty list', async () => { expect(await listAssistants(rpc(() => ok({})), A)).toEqual({ ok: true, rows: [] }); expect((await listAssistants(rpc(() => err()), A)).ok).toBe(false); });
  it('status labels', () => { expect(statusLabel('active')).toBe('Active'); expect(statusLabel('expired')).toBe('Expired'); expect(statusLabel('removed')).toBe('Removed'); });
});

describe('assistant calls (ST-R1, ST-R6)', () => {
  const cls = { id: 's1', batch_id: B1, batch_name: 'Art', starts_at: '2026-11-30T10:00:00Z', ends_at: '2026-11-30T11:00:00Z', room: '', status: 'scheduled', attendance_revision: 0 };
  it('classes: window args, parses, drops malformed, failure is distinguishable from empty', async () => {
    const fn = vi.fn(() => ok([cls, { id: 1 }])); const r = await assistantClasses(rpc(fn), new Date('2026-11-30T12:00:00Z'));
    expect(r).toEqual({ ok: true, rows: [cls] }); const a = (fn.mock.calls[0] as any)[1]; expect(Date.parse(a.to_ts) - Date.parse(a.from_ts)).toBeLessThanOrEqual(14 * 86400000);
    expect(await assistantClasses(rpc(() => ok([])), new Date())).toEqual({ ok: true, rows: [] }); expect((await assistantClasses(rpc(() => err()), new Date())).ok).toBe(false);
  });
  const roster: Roster = { id: 's1', status: 'scheduled', revision: 2, context: 'ctx', students: [{ id: 'a', name: 'Tara', mark: null }, { id: 'b', name: 'Ravi', mark: 'late' }] };
  it('roster parses; a malformed roster is a failure', async () => { expect(await assistantRoster(rpc(() => ok(roster)), 's1')).toEqual({ ok: true, roster }); expect((await assistantRoster(rpc(() => ok({ students: 'x' })), 's1')).ok).toBe(false); expect((await assistantRoster(rpc(() => err()), 's1')).ok).toBe(false); });
  const fresh: Roster = { ...roster, revision: 0, students: roster.students.map(x => ({ ...x, mark: null })) };
  it('save needs every student marked; sends revision and context; reports conflict clearly', async () => {
    const fn = vi.fn(() => ok(3)); expect(await assistantSave(rpc(fn), fresh, { a: 'present', b: 'late' })).toEqual({ ok: true, revision: 3 });
    expect(await assistantSave(rpc(fn), roster, { a: 'present', b: 'late' })).toEqual({ ok: false, reason: 'Attendance is already saved. Ask the coach to correct it.' });
    expect(fn).toHaveBeenCalledWith('assistant_save_attendance', { target_session: 's1', expected_revision: 0, expected_context: 'ctx', marks: [{ student_id: 'a', status: 'present' }, { student_id: 'b', status: 'late' }] });
    const none = vi.fn(() => ok(1)); expect(await assistantSave(rpc(none), fresh, { a: 'present' })).toEqual({ ok: false, reason: 'Mark every student before saving.' }); expect(none).not.toHaveBeenCalled();
    const stale = await assistantSave(rpc(() => ({ data: null, error: { message: 'Attendance changed; reload before saving', code: '40001' } })), fresh, { a: 'present', b: 'late' }); expect(stale).toEqual({ ok: false, reason: 'This class changed while you were marking. Reopen it and mark again. Nothing was saved.' });
    const gone = await assistantSave(rpc(() => ({ data: null, error: { message: 'Class unavailable', code: '42501' } })), fresh, { a: 'present', b: 'late' }); expect(gone).toEqual({ ok: false, reason: 'Your access to this class has ended. Nothing was saved.' });
    const saved = await assistantSave(rpc(() => ({ data: null, error: { message: 'Attendance is already saved; ask the coach to correct it', code: '22023' } })), fresh, { a: 'present', b: 'late' }); expect(saved).toEqual({ ok: false, reason: 'Attendance is already saved. Ask the coach to correct it.' });
    const other = await assistantSave(rpc(() => err()), fresh, { a: 'present', b: 'late' }); expect(other.ok).toBe(false);
  });
  it('save refuses an unknown mark and a cancelled class without a call', async () => {
    const fn = vi.fn(() => ok(1)); expect((await assistantSave(rpc(fn), roster, { a: 'present', b: 'sick' as never })).ok).toBe(false); expect((await assistantSave(rpc(fn), { ...roster, status: 'cancelled' }, { a: 'present', b: 'late' })).ok).toBe(false); expect(fn).not.toHaveBeenCalled();
  });
  it('markAll fills every student without overwriting', () => { expect(markAll(roster, 'present')).toEqual({ a: 'present', b: 'present' }); });
});

describe('assistantAccess (ST-R8)', () => {
  const acc = { academy_id: A, academy_name: 'Fictional Studio', expires_at: '2027-01-01T00:00:00Z', batches: [{ id: B1, name: 'Art' }, { id: 1 }] };
  it('null means not an assistant; a grant parses; errors stay distinct from null', async () => {
    const { assistantAccess } = await import('../src/staff/rules');
    expect(await assistantAccess(rpc(() => ok(null)))).toEqual({ ok: true, access: null });
    expect(await assistantAccess(rpc(() => ok(acc)))).toEqual({ ok: true, access: { ...acc, batches: [{ id: B1, name: 'Art' }] } });
    expect((await assistantAccess(rpc(() => err()))).ok).toBe(false); expect((await assistantAccess(rpc(() => ok('x')))).ok).toBe(false); expect((await assistantAccess(null)).ok).toBe(false);
    expect((await assistantAccess({ rpc: async () => { throw new Error('x'); } })).ok).toBe(false);
  });
});

describe('isSaved (DEF-B1)', () => {
  it('a class counts as saved when its revision is above 0 or any student has a mark', async () => {
    const { isSaved } = await import('../src/staff/rules');
    const r: Roster = { id: 's', status: 'scheduled', revision: 0, context: 'c', students: [{ id: 'a', name: 'A', mark: null }] };
    expect(isSaved(r)).toBe(false); expect(isSaved({ ...r, revision: 1 })).toBe(true); expect(isSaved({ ...r, students: [{ id: 'a', name: 'A', mark: 'late' }] })).toBe(true);
  });
});
