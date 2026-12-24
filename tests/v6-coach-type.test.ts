// V6-R-36, QA-DEF-13351: coach type is worked out, never asked, and an owner can correct it in Settings.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { KIND_WORDS, OWNER_KINDS, choicesFor, kindOf, loadKind, toStore, workedOut } from '../src/v6/growth/kind';

const client = (members: unknown, row: unknown) => { const asked: string[] = [], q: any = new Proxy({}, { get: (_, k) => k === 'then' ? (ok: any) => Promise.resolve(row).then(ok) : () => q });
  return { asked, from: (n: string) => { asked.push(n); return q; }, rpc: async (n: string) => { asked.push(n); return members as { data: unknown; error: null }; } }; };
const people = (...roles: string[]) => ({ data: roles.map(role => ({ name: 'Fictional', role, subject: null })), error: null }), saved = (coachType?: string) => ({ data: { prefs: coachType ? { coachType } : {} }, error: null });
describe('coach type', () => {
  it('is worked out from the role and whether others teach there', () => {
    expect([workedOut('Owner', false), workedOut('Owner', true), workedOut('Admin', true), workedOut('Coach', true)]).toEqual(['independent', 'academy_owner', 'academy_admin', 'academy_coach']);
  });
  it('an owner’s correction wins; it never changes what somebody is in another person’s academy', () => {
    expect(kindOf('Owner', true, 'home_tutor')).toBe('home_tutor'); expect(kindOf('Owner', true, null)).toBe('academy_owner'); expect(kindOf('Owner', false, 'academy_coach')).toBe('independent');
    expect(kindOf('Coach', true, 'academy_owner')).toBe('academy_coach'); expect(kindOf('Admin', true, 'independent')).toBe('academy_admin');
  });
  it('says what Today worked out from the week, by name; a stage a coach passes through is not a name (V6-R-36)', () => {
    for (const guess of ['home_tutor', 'part_time', 'multi_batch', 'full_time', 'multi_location'] as const) { expect(workedOut('Owner', false, guess)).toBe(guess); expect(KIND_WORDS[guess]).toMatch(/^menu\./); expect(kindOf('Owner', false, null, guess)).toBe(guess); expect(kindOf('Owner', false, 'independent', guess)).toBe('independent'); expect(workedOut('Owner', true, guess)).toBe('academy_owner'); expect(workedOut('Admin', false, guess)).toBe('academy_admin'); }
    for (const guess of ['new_no_students', 'existing_timetable', 'returning', 'academy_owner', 'invited', null] as const) expect(workedOut('Owner', false, guess)).toBe('independent');
  });
  it('an owner chooses among V6’s four, and what was worked out, so the way back is always there', () => { expect(choicesFor('independent')).toEqual([...OWNER_KINDS]); expect(choicesFor('part_time')).toEqual([...OWNER_KINDS]); expect(choicesFor('multi_batch')).toEqual([...OWNER_KINDS, 'multi_batch']); });
  it('choosing the worked-out type clears the correction, so it keeps following the facts', () => { expect(toStore('academy_owner', 'academy_owner')).toBeNull(); expect(toStore('independent', 'academy_owner')).toBe('independent'); expect(toStore('independent', 'independent')).toBeNull(); expect(toStore('independent', 'part_time')).toBe('independent'); expect(toStore('multi_batch', 'multi_batch')).toBeNull(); expect(OWNER_KINDS).toEqual(['independent', 'home_tutor', 'part_time', 'academy_owner']); });
  it('reads both; staff need no read; a failure is a failure, never a guess', async () => {
    expect(await loadKind('u', 'a', 'Owner', client(people('owner', 'coach'), saved()))).toEqual({ kind: 'academy_owner', worked: 'academy_owner', staff: true });
    expect(await loadKind('u', 'a', 'Owner', client(people('owner'), saved('part_time')))).toEqual({ kind: 'part_time', worked: 'independent', staff: false });
    expect(await loadKind('u', 'a', 'Owner', client(people('owner'), saved('independent')), 'full_time')).toEqual({ kind: 'independent', worked: 'full_time', staff: false });
    const c = client(people(), saved()); expect((await loadKind('u', 'a', 'Coach', c)).kind).toBe('academy_coach'); expect(c.asked).toEqual([]);
    await expect(loadKind('u', 'a', 'Owner', client({ data: null, error: { code: 'x' } }, saved()))).rejects.toBeTruthy(); await expect(loadKind('u', 'a', 'Owner', client(people('owner'), { data: null, error: { code: 'x' } }))).rejects.toBeTruthy();
  });
});
