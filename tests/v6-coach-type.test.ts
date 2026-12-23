// V6-R-36, QA-DEF-13351: coach type is worked out, never asked, and an owner can correct it in Settings.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { OWNER_KINDS, kindOf, loadKind, toStore, workedOut } from '../src/v6/growth/kind';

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
  it('choosing the worked-out type clears the correction, so it keeps following the academy', () => { expect(toStore('academy_owner', true)).toBeNull(); expect(toStore('independent', true)).toBe('independent'); expect(toStore('independent', false)).toBeNull(); expect(OWNER_KINDS).toEqual(['independent', 'home_tutor', 'part_time', 'academy_owner']); });
  it('reads both; staff need no read; a failure is a failure, never a guess', async () => {
    expect(await loadKind('u', 'a', 'Owner', client(people('owner', 'coach'), saved()))).toEqual({ kind: 'academy_owner', worked: 'academy_owner', staff: true });
    expect(await loadKind('u', 'a', 'Owner', client(people('owner'), saved('part_time')))).toEqual({ kind: 'part_time', worked: 'independent', staff: false });
    const c = client(people(), saved()); expect((await loadKind('u', 'a', 'Coach', c)).kind).toBe('academy_coach'); expect(c.asked).toEqual([]);
    await expect(loadKind('u', 'a', 'Owner', client({ data: null, error: { code: 'x' } }, saved()))).rejects.toBeTruthy(); await expect(loadKind('u', 'a', 'Owner', client(people('owner'), { data: null, error: { code: 'x' } }))).rejects.toBeTruthy();
  });
});
