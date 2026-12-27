// S-40 Assistant screen: the UI offers first-time attendance and nothing else (fees, messages, corrections, other batches). Static and rule oracles plus RPC-wrapper behaviour. Fictional data.
// Oracle: 05-scenarios.md S-40 and prototype v4 `attview` note "Only the coach can correct attendance (decision D-15)" / `staff`. The database enforces the same limits (db/classday/S-40).
import { describe, expect, it } from 'vitest';
import { readText } from '../../helpers';
import { ALREADY_SAVED, assistantSave, createInvite, isSaved, type Roster } from '../../../../src/staff/rules';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const roster = (revision: number, marks: ('present' | null)[]): Roster => ({ id: 'c1', status: 'scheduled', revision, context: 'ctx', students: marks.map((m, i) => ({ id: `s${i}`, name: `Fictional Child ${i}`, mark: m })) });

describe('S-40 assistant screens and wrappers', () => {
  it('S-40 U1 the assistant screens import no fees, messages, announcements, corrections, roster-management or class-edit modules', () => {
    for (const f of ['src/staff/AssistantAttendance.tsx', 'src/staff/AssistantGate.tsx']) {
      const imports = strip(readText(f)).split('\n').filter(l => l.startsWith('import ')).join('\n');
      expect(imports, f).not.toMatch(/fees|messages|announce|checkins|followups|reports|trials|classshare|history|AttendanceCorrection|correctAttendance|roster\//i);
    }
  });
  it('S-40 U2 every database function the staff module calls is an assistant function (name contains "assistant"); no fee, message, announcement, correction or table access', () => {
    const rules = strip(readText('src/staff/rules.ts')), screens = strip(readText('src/staff/AssistantAttendance.tsx')) + strip(readText('src/staff/AssistantGate.tsx'));
    const rpcs = [...rules.matchAll(/rpc\(\s*'([a-z_]+)'/g)].map(m => m[1]);
    expect(rpcs.length).toBeGreaterThan(3);
    for (const r of rpcs) expect(r, r).toMatch(/assistant/);
    expect(rules + screens).not.toMatch(/\.from\('/);
    expect(screens).not.toMatch(/rpc\(\s*'(?!assistant)/);
  });
  it('S-40 U3 a class that already has marks or a revision is "already saved": the assistant is told to ask the coach, not offered a correction', () => {
    expect(isSaved(roster(0, [null, null]))).toBe(false); expect(isSaved(roster(1, [null]))).toBe(true); expect(isSaved(roster(0, ['present', null]))).toBe(true);
    expect(ALREADY_SAVED).toBe('Attendance is already saved. Ask the coach to correct it.');
  });
  it('S-40 U4 a saved class is refused on the device before any call (ALREADY_SAVED, zero requests); an unsaved class sends exactly one request and a database refusal is a plain failure', async () => {
    let calls = 0; const c = { rpc: async () => { calls++; return { data: null, error: { message: 'x', code: '22023' } }; } };
    expect(await assistantSave(c, roster(1, ['present']), { s0: 'absent' })).toEqual({ ok: false, reason: ALREADY_SAVED }); expect(calls).toBe(0);
    const fresh = await assistantSave(c, roster(0, [null]), { s0: 'present' }); expect(fresh.ok).toBe(false); expect(calls).toBe(1);
  });
  it('S-40 U5 inviting an assistant needs 1 to 50 batches and 1 to 365 days, and never takes an e-mail address (OD-8)', async () => {
    const calls: unknown[] = [], c = { rpc: async (n: string, a?: Record<string, unknown>) => { calls.push([n, a]); return { data: { id: 'i', token: 'ab'.repeat(32), expires_at: '2026-12-30T00:00:00Z' }, error: null }; } };
    for (const [batches, days] of [[[], 90], [['b1'], 0], [['b1'], 366], [Array.from({ length: 51 }, (_, i) => `b${i}`), 30]] as const) expect((await createInvite(c, 'a', { batches: [...batches], days })).ok, `${batches.length}|${days}`).toBe(false);
    expect(calls).toEqual([]);
    expect((await createInvite(c, 'a', { batches: ['b1'], days: 90 })).ok).toBe(true);
    expect(calls).toEqual([['create_assistant_invite', { target_academy: 'a', batch_ids: ['b1'], valid_days: 90 }]]);
  });
});
