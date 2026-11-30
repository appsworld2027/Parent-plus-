// Validates supabase/candidates/202611300072_venue_reschedule.sql on a DISPOSABLE in-memory database only (VR-01..06).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id);
const [academy, otherAcademy, batch, session] = [11, 12, 31, 41].map(id);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const note = (v: string, r: string, b = batch) => ok(`select public.save_venue_note('${b}','${v}','${r}')`);
const move = (start: string, end: string, room = 'Studio 1') => ok(`select public.save_class_session('${academy}','${session}','${batch}','${start}','${end}','${room}','scheduled')`);

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611300072_venue_reschedule.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch')`, [batch, academy]);
});

describe('venue notes', () => {
  it('VR-01 save, replace, and clear by saving both blank', async () => {
    await as(coach); expect(await note('Fictional Hall', 'Rent paid monthly')).toBe(true);
    expect((await rows('select venue, rent_note from public.batch_venue_notes'))[0]).toEqual({ venue: 'Fictional Hall', rent_note: 'Rent paid monthly' });
    expect(await note('Fictional Hall 2', '')).toBe(true); expect((await rows('select venue, rent_note from public.batch_venue_notes'))[0]).toEqual({ venue: 'Fictional Hall 2', rent_note: '' });
    expect(await note('  ', '  ')).toBe(true); expect((await rows('select * from public.batch_venue_notes')).length).toBe(0);
  });
  it('VR-02 over-long text refused; boundary 200 and 300 accepted', async () => {
    await as(coach); expect(await note('x'.repeat(201), '')).toBe(false); expect(await note('', 'y'.repeat(301))).toBe(false);
    expect(await note('x'.repeat(200), 'y'.repeat(300))).toBe(true);
  });
  it('VR-03 parent, other coach and anon cannot read or write; direct writes refused', async () => {
    for (const u of [parent, otherCoach]) { await as(u); expect((await rows('select * from public.batch_venue_notes')).length).toBe(0); expect(await note('Hacked', '')).toBe(false); }
    await as(coach); expect(await ok(`insert into public.batch_venue_notes(academy_id,batch_id,venue,rent_note) values ('${academy}','${batch}','x','y')`)).toBe(false); expect(await ok(`update public.batch_venue_notes set venue='z'`)).toBe(false);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await note('x', '')).toBe(false);
  });
  it('VR-02 an archived batch cannot be changed', async () => {
    await db.exec(`reset role; update public.batches set archived_at = now() where id = '${batch}'`); await as(coach); expect(await note('Late', '')).toBe(false);
    await db.exec(`reset role; update public.batches set archived_at = null where id = '${batch}'`);
  });
});
describe('reschedule history', () => {
  it('VR-04 moving start/end records old and new once with who; room-only and status-only changes record nothing', async () => {
    await as(coach); expect(await move('2026-12-05T10:30:00Z', '2026-12-05T11:30:00Z')).toBe(true);
    expect((await rows('select count(*)::int n from public.class_reschedules'))[0].n).toBe(0); // first creation is not a reschedule
    expect(await move('2026-12-05T10:30:00Z', '2026-12-05T11:30:00Z', 'Studio 2')).toBe(true); expect((await rows('select count(*)::int n from public.class_reschedules'))[0].n).toBe(0);
    expect(await move('2026-12-06T10:30:00Z', '2026-12-06T11:30:00Z')).toBe(true);
    const r = (await rows(`select old_starts_at::text o, new_starts_at::text n, changed_by from public.class_reschedules`)); expect(r).toHaveLength(1);
    expect(r[0].o).toContain('2026-12-05'); expect(r[0].n).toContain('2026-12-06'); expect(r[0].changed_by).toBe(coach);
    expect(await move('2026-12-06T10:30:00Z', '2026-12-06T12:00:00Z')).toBe(true); expect((await rows('select count(*)::int n from public.class_reschedules'))[0].n).toBe(2);
  });
  it('VR-06 owner reads; parent, other coach refused; no insert/update/delete from the app', async () => {
    await as(coach); expect((await rows('select * from public.class_reschedules')).length).toBe(2);
    expect(await ok(`delete from public.class_reschedules`)).toBe(false); expect(await ok(`update public.class_reschedules set note='x'`)).toBe(false);
    expect(await ok(`insert into public.class_reschedules(academy_id,session_id,batch_id,old_starts_at,old_ends_at,new_starts_at,new_ends_at) values ('${academy}','${session}','${batch}',now(),now(),now(),now())`)).toBe(false);
    for (const u of [parent, otherCoach]) { await as(u); expect((await rows('select * from public.class_reschedules')).length).toBe(0); }
  });
});
