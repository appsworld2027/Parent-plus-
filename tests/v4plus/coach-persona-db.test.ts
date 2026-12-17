// V4P-W0-15 (requirements 16.01, 16.09): coach_persona is owner-only. Validates supabase/candidates/202612131800_coach_persona.sql
// on a DISPOSABLE in-memory database only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { isStampText } from '../../src/persona';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other] = [1, 2].map(id);
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
async function code(sql: string, args: unknown[] = []) { await db.exec('savepoint e'); try { await db.query(sql, args); await db.exec('release savepoint e'); return 'ok'; } catch (e: any) { await db.exec('rollback to savepoint e; release savepoint e'); return String(e.code); } }
const rows = async () => (await db.query<{ user_id: string; display_name: string }>('select user_id, display_name from public.coach_persona order by user_id')).rows;
const upsert = (user: string, name: string) => code(`insert into public.coach_persona(user_id, display_name, expertise) values ($1,$2,'{drawing}') on conflict (user_id) do update set display_name = excluded.display_name`, [user, name]);

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612131800_coach_persona.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('coach_persona (V4+ persona store)', () => {
  it('the owner creates, reads and updates only their own row', async () => {
    await as(owner);
    expect(await upsert(owner, 'Ananya')).toBe('ok');
    expect(await upsert(owner, 'Ananya R')).toBe('ok');
    expect(await rows()).toEqual([{ user_id: owner, display_name: 'Ananya R' }]);
  });
  it('another coach can neither read nor write it (fail closed)', async () => {
    await as(owner); await upsert(owner, 'Ananya');
    await as(other);
    expect(await rows()).toEqual([]);
    expect(await upsert(owner, 'Hijack')).toBe('42501');
    expect(await code(`update public.coach_persona set display_name='x' where user_id=$1`, [owner])).toBe('ok');
    await as(owner); expect((await rows())[0].display_name).toBe('Ananya');
  });
  it('anon has no access at all', async () => {
    await as(owner); await upsert(owner, 'Ananya');
    await as(null);
    expect(await code('select * from public.coach_persona')).toBe('42501');
    expect(await upsert(owner, 'x')).toBe('42501');
  });
  it('rejects unknown expertise codes, bad themes and over-long names', async () => {
    await as(owner);
    expect(await code(`insert into public.coach_persona(user_id, expertise) values ($1,'{hacking}')`, [owner])).toBe('23514');
    expect(await code(`insert into public.coach_persona(user_id, theme_key) values ($1,'neon')`, [owner])).toBe('23514');
    expect(await code(`insert into public.coach_persona(user_id, display_name) values ($1,$2)`, [owner, 'A'.repeat(41)])).toBe('23514');
  });
  it('limits stored preferences to 4 KB and keeps updated_at current (review notes)', async () => {
    await as(owner);
    expect(await code(`insert into public.coach_persona(user_id, prefs) values ($1, jsonb_build_object('x', repeat('a', 5000)))`, [owner])).toBe('23514');
    await upsert(owner, 'Ananya');
    await db.exec(`update public.coach_persona set updated_at = '2020-01-01' where user_id = '${owner}'`);
    await upsert(owner, 'Ananya R');
    const r = await db.query<{ fresh: boolean }>(`select updated_at > '2021-01-01' as fresh from public.coach_persona where user_id = $1`, [owner]);
    expect(r.rows[0].fresh).toBe(true);
  });
  it('the owner can delete their own row; deleting the auth user removes it', async () => {
    await as(owner); await upsert(owner, 'Ananya');
    expect(await code('delete from public.coach_persona where user_id=$1', [owner])).toBe('ok');
    expect(await rows()).toEqual([]);
    await upsert(owner, 'Ananya');
    await db.exec('reset role'); await db.query('delete from auth.users where id=$1', [owner]);
    expect(await rows()).toEqual([]);
  });
});

// W2.6 / W2.14 (requirements 16.01, 1.05, 1.10, 2.08, 2.10, 3.13): coach_persona_save stores only edited values, resets with
// null, keeps prefs keys it was not asked to change, and refuses anything it does not know (fail closed).
describe('coach_persona_save (W2.6 persona service RPC)', () => {
  const save = (patch: unknown) => code('select public.coach_persona_save(patch => $1::jsonb)', [JSON.stringify(patch)]);
  const row = async (u = owner) => (await db.query<{ display_name: string; avatar: unknown; theme_key: string | null; coach_type: string | null; prefs: Record<string, unknown> }>(
    'select display_name, avatar, theme_key, coach_type, prefs from public.coach_persona where user_id = $1', [u])).rows[0];
  it('creates the row on first save and stores each edited field (16.01)', async () => {
    await as(owner);
    expect(await save({ displayName: 'Ananya', avatar: { style: 'female', prop: 'palette' }, themeKey: 'rose', primary: 'drawing' })).toBe('ok');
    expect(await row()).toEqual({ display_name: 'Ananya', avatar: { style: 'female', prop: 'palette' }, theme_key: 'rose', coach_type: null, prefs: { primary: 'drawing' } });
  });
  it('null resets one field to suggested and leaves the others (1.10, 2.10)', async () => {
    await as(owner);
    await save({ displayName: 'Ananya', avatar: { style: 'female', prop: 'palette' }, themeKey: 'rose', primary: 'drawing' });
    expect(await save({ themeKey: null, avatar: null, primary: null })).toBe('ok');
    expect(await row()).toEqual({ display_name: 'Ananya', avatar: {}, theme_key: null, coach_type: null, prefs: {} });
  });
  it('stores each of the five declared coach types in prefs.coachType and keeps other prefs (W2.14, 1.05)', async () => {
    await as(owner);
    await db.exec(`reset role; insert into public.coach_persona(user_id, prefs) values ('${owner}', '{"space": true}')`); await as(owner);
    for (const t of ['independent', 'home_tutor', 'part_time', 'academy_owner', 'academy_coach']) {
      expect(await save({ declaredCoachType: t })).toBe('ok');
      expect((await row()).prefs).toEqual({ space: true, coachType: t });
    }
    expect(await save({ declaredCoachType: null })).toBe('ok');
    expect((await row()).prefs).toEqual({ space: true });
  });
  it('refuses an unknown coach type, also by a direct table write (check constraint)', async () => {
    await as(owner);
    expect(await save({ declaredCoachType: 'academy_employed' })).toBe('23514');
    expect(await code(`insert into public.coach_persona(user_id, prefs) values ($1, '{"coachType":"boss"}')`, [owner])).toBe('23514');
  });
  it('refuses unknown fields, bad avatars, bad subjects and bad dismissals (22023)', async () => {
    await as(owner);
    expect(await save({ isAdmin: true })).toBe('22023');
    expect(await save({ avatar: { style: 'robot', prop: 'brush' } })).toBe('22023');
    expect(await save({ avatar: { style: 'female', prop: '' } })).toBe('22023');
    expect(await save({ primary: 'hacking' })).toBe('22023');
    expect(await save({ dismissed: [{ card: 'nextClass2', until: '2026-12-21T00:00:00.000Z' }] })).toBe('22023');
    expect(await save({ dismissed: [{ card: 'tryThis', until: 'soon' }] })).toBe('22023');
    expect(await save({ dismissed: Array.from({ length: 21 }, () => ({ card: 'tryThis', until: '2026-12-21T00:00:00.000Z' })) })).toBe('22023');
    expect(await save([1])).toBe('22023');
    expect(await rows()).toEqual([]);
  });
  it('stores celebratedAt and lastSeenAt as ISO strings for L1 lifecycle (M1); refuses anything else', async () => {
    await as(owner);
    expect(await save({ celebratedAt: '2026-12-14T09:00:00.000Z', lastSeenAt: '2026-12-14T10:30:00.000Z' })).toBe('ok');
    expect((await row()).prefs).toEqual({ celebratedAt: '2026-12-14T09:00:00.000Z', lastSeenAt: '2026-12-14T10:30:00.000Z' });
    expect(await save({ lastSeenAt: null })).toBe('ok');
    expect((await row()).prefs).toEqual({ celebratedAt: '2026-12-14T09:00:00.000Z' });
    expect(await save({ celebratedAt: 1734167000 })).toBe('22023');
    expect(await save({ lastSeenAt: 'yesterday' })).toBe('22023');
    expect(await save({ lastSeenAt: '2026-12-14T10:30:00.000Z' + 'x'.repeat(10) })).toBe('22023');
  });
  it('P126 follow-up: a time must be a real, parseable timestamp, not just start like one (22023)', async () => {
    await as(owner);
    for (const bad of ['2026-12-14T09:00<script>', '9999-99-99T99:99', '2026-02-30T09:00:00Z', '2026-12-14T25:00:00Z', '2026-12-14T09:00:00.000Zjunk']) {
      expect(await save({ lastSeenAt: bad })).toBe('22023');
      expect(await save({ celebratedAt: bad })).toBe('22023');
      expect(await save({ dismissed: [{ card: 'tryThis', until: bad }] })).toBe('22023');
    }
    expect(await rows()).toEqual([]);
    expect(await save({ lastSeenAt: '2026-12-14T09:00:00+05:30', celebratedAt: '2026-12-14T09:00Z', dismissed: [{ card: 'tryThis', until: '2026-12-21T09:00:00.000Z' }] })).toBe('ok');
  });
  it('stores card dismissals in prefs.dismissed (3.13)', async () => {
    await as(owner);
    const dismissed = [{ card: 'tryThis', until: '2026-12-21T09:00:00.000Z' }, { card: 'page', until: '2027-01-13T09:00:00.000Z' }];
    expect(await save({ dismissed })).toBe('ok');
    expect((await row()).prefs).toEqual({ dismissed });
  });
  it('only ever writes the caller\'s own row; anon cannot call it (fail closed)', async () => {
    await as(owner); await save({ displayName: 'Ananya' });
    await as(other); expect(await save({ displayName: 'Other' })).toBe('ok');
    await db.exec('reset role');
    expect((await row(owner)).display_name).toBe('Ananya');
    expect((await row(other)).display_name).toBe('Other');
    await as(null); expect(await save({ displayName: 'x' })).toBe('42501');
  });
});

// P126 Low (#455 round 2): the database check and the client check must agree on every time, so a value the client sends
// is never refused by the server (or the other way round). Years 1970-2999, hours 00-23, minutes and seconds 00-59,
// zone Z or an offset of at most 15:59.
describe('stamp check: server and client agree (P126 #455)', () => {
  const cases: [string, boolean][] = [
    ['2026-12-14T09:00:00.000Z', true], ['2026-12-14T09:00Z', true], ['2026-12-14T09:00:00+05:30', true], ['2026-12-14T23:59:59-15:59', true],
    ['2024-02-29T00:00:00Z', true], ['1970-01-01T00:00:00Z', true],
    ['2026-12-14T24:00:00Z', false], ['2026-12-14T23:59:60Z', false], ['0050-01-01T00:00:00Z', false], ['2026-12-14T09:00:00+23:59', false],
    ['2026-12-14T09:00:00-16:00', false], ['2026-02-30T09:00:00Z', false], ['2026-12-14T09:00<script>', false], ['3000-01-01T00:00:00Z', false],
    ['2026-12-14T09:00:00', false], ['2026-12-14T09:60Z', false],
  ];
  it.each(cases)('%s → %s on both sides', async (stamp, expected) => {
    expect(isStampText(stamp)).toBe(expected);
    await db.exec('reset role');
    const r = await db.query<{ ok: boolean }>('select coach_private.persona_stamp_ok($1) as ok', [stamp]);
    expect(r.rows[0].ok).toBe(expected);
  });
});
