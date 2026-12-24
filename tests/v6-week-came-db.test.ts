// V6-PER-03: how a coach's week came in is kept in their own record, so the app knows a coach who brought a timetable (supabase/candidates/202612250000_v6_week_came.sql). Disposable in-memory database, fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { supabaseDatabase } from './support/supabaseDatabase';
import { rememberWeekWay } from '../src/v6/week/came';

const [owner, other] = [1, 2].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`), sql = readFileSync('supabase/candidates/202612250000_v6_week_came.sql', 'utf8');
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : `set request.jwt.claim.sub=''; set role anon;`}`);
const call = async (way: unknown) => { try { await db.query('select public.v6_week_came($1)', [way]); return 'ok'; } catch (e) { return (e as { code: string }).code; } };
const prefs = async (u: string) => { await db.exec('reset role'); return (await db.query<{ prefs: object }>('select prefs from public.coach_persona where user_id = $1', [u])).rows[0]?.prefs; };
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec(readFileSync('supabase/candidates/202612131800_coach_persona.sql', 'utf8')); await db.exec(sql); await db.exec(sql); // a second run changes nothing
  await db.exec('reset role'); await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('v6_week_came', () => {
  it('writes only the caller’s own record and leaves everything else in it', async () => {
    await as(owner); await db.query('select public.coach_persona_save($1)', [JSON.stringify({ declaredCoachType: 'home_tutor' })]); expect(await call('photo')).toBe('ok');
    expect(await prefs(owner)).toEqual({ coachType: 'home_tutor', weekFrom: 'photo' }); expect(await prefs(other)).toBeUndefined();
  });
  it('makes the record where there is none; the newest way counts; saving something else later keeps it', async () => {
    await as(other); expect(await call('voice')).toBe('ok'); expect(await call('text')).toBe('ok'); await db.query('select public.coach_persona_save($1)', [JSON.stringify({ lastSeenAt: '2026-12-25T04:00:00Z' })]);
    expect(await prefs(other)).toEqual({ weekFrom: 'text', lastSeenAt: '2026-12-25T04:00:00Z' });
  });
  it.each(['fax', '', null, '<b>photo</b>'])('refuses %j', async way => { await as(owner); expect(await call(way)).toBe('22023'); expect(await prefs(owner)).toMatchObject({ weekFrom: 'photo' }); });
  it('a visitor may not call it', async () => { await as(null); expect(await call('photo')).toBe('42501'); });
});
describe('the app’s call', () => {
  it('sends the way once and never waits, throws or says anything when it fails', async () => {
    const rpc = vi.fn(async () => ({ error: null })); expect(rememberWeekWay('photo', { rpc })).toBeUndefined(); expect(rpc).toHaveBeenCalledExactlyOnceWith('v6_week_came', { p_way: 'photo' });
    for (const broken of [{ rpc: () => { throw new Error('offline'); } }, { rpc: () => Promise.reject(new Error('refused')) }, { rpc: () => new Promise(() => undefined) }, null]) expect(() => rememberWeekWay('text', broken as never)).not.toThrow();
    await new Promise(r => setTimeout(r, 0)); // a rejection nobody caught would fail this run
  });
});
