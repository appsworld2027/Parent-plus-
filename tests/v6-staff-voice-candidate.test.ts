// An invited coach speaks their feedback: supabase/candidates/202612252100_v6_staff_voice.sql, on a DISPOSABLE in-memory database. Fictional data only. QA-DEF-14206, V6-R-24, V6-R-26, A8.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, second, otherOwner] = [1, 2, 3, 4].map(id), [academy, foreign, batchA, batchB] = [11, 12, 31, 32].map(id), [ria, dev] = [21, 22].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; set request.jwt.claim.sub=''; set role anon;`);
const service = () => db.exec(`reset role; set request.jwt.claim.sub=''; set role service_role;`);
const one = async <T = any>(q: string, p: unknown[] = []) => (await db.query<T>(q, p)).rows[0];
const code = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return String((e as { code?: string }).code); } };
const count = async (t: string) => Number((await one(`select count(*) n from public.${t}`)).n), all = async () => [await count('voice_notes'), await count('voice_drafts'), await count('voice_draft_items')];
const CREATE = 'select public.create_voice_note($1,$2,null,20) id', speak = async (who: string, batch = batchA) => { await as(who); return (await one(CREATE, [academy, batch])).id as string; };
/** What the Edge Function does with the words. */
const drafted = async (note: string, items: object[]) => { await service(); const d = (await one('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5) id', [note, 'Fictional words', 'en', JSON.stringify(items), ''])).id as string; await db.exec('reset role'); return { d, items: (await db.query<{ id: string }>('select id from public.voice_draft_items where draft_id=$1 order by text', [d])).rows.map(r => r.id) }; };
const FINISH = 'select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', arr = (a: string[]) => `{${a.join()}}`;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612231920_v6_owner_review', '202612040010_voice_notes', '202612050030_voice_batch_safety', '202612050040_voice_retention', '202612050042_voice_no_direct_storage_delete']) await db.exec(cand(f));
  if (process.env.BEFORE !== '1') for (let i = 0; i < 2; i++) await db.exec(cand('202612252100_v6_staff_voice')); // twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [second, 's'], [otherOwner, 'x']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess')`, [batchA, academy, batchB]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Ria'),($3,$2,'Fictional Dev')`, [ria, academy, dev]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01'),($1,$4,$5,'2020-01-01')`, [academy, ria, batchA, dev, batchB]);
  await as(owner); for (const e of ['c', 's']) await db.query(`select public.grant_staff_role($1,$2,'coach',array[$3]::uuid[])`, [academy, `${e}@example.test`, batchA]);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
afterAll(async () => { await db?.close(); });

describe('who may speak', () => {
  it('an invited coach for their own class, not for another class or another academy', async () => {
    const note = await speak(coach); expect(await one('select created_by, batch_id from public.voice_notes where id=$1', [note])).toEqual({ created_by: coach, batch_id: batchA });
    expect(await code(CREATE, [academy, batchB])).toBe('42501'); expect(await code(CREATE, [foreign, batchA])).toBe('42501');
  });
  it('the owner for every class, as before', async () => { await speak(owner); await speak(owner, batchB); expect(await count('voice_notes')).toBe(2); });
  it('not another owner, a visitor, or a coach whose access has ended', async () => {
    await as(otherOwner); expect(await code(CREATE, [academy, batchA])).toBe('42501'); await as(null); expect(await code(CREATE, [academy, batchA])).toBe('42501');
    await db.exec(`reset role; update public.academy_staff set revoked_at=now() where user_id='${coach}'`); await as(coach); expect(await code(CREATE, [academy, batchA])).toBe('42501');
  });
});
describe('whose a recording is', () => {
  const path = (n: string) => `${academy}/${n}.audio`, allowed = async (n: string) => (await one('select coach_private.voice_path_allowed($1) ok', [path(n)])).ok;
  it('its speaker’s alone: not the owner’s, not another coach’s of the same class, not a stranger’s', async () => {
    const note = await speak(coach); expect(await allowed(note)).toBe(true);
    // Asked while the recording is still there: once it is read, its audio is closed to everyone, and the question would prove nothing.
    for (const who of [owner, second, otherOwner]) { await as(who); expect([who, await allowed(note)]).toEqual([who, false]); }
    const { d, items } = await drafted(note, [{ studentId: ria, text: 'Held her balance.' }]);
    await as(coach); expect(await all()).toEqual([1, 1, 1]);
    for (const who of [owner, second, otherOwner]) { await as(who); expect(await all()).toEqual([0, 0, 0]); expect(await allowed(note)).toBe(false);
      for (const [q, p] of [[FINISH, [d, arr(items), '{}']], ['select public.discard_voice_note($1)', [note]], ['select public.assign_voice_draft_item($1,$2)', [items[0], ria]]] as [string, unknown[]][]) expect(await code(q, p)).toBe('42501'); }
    await as(null); expect(await code('select count(*) from public.voice_drafts')).toBe('42501');
  });
  it('the owner’s is not the coach’s', async () => { const note = await speak(owner); expect(await allowed(note)).toBe(true); await as(coach); expect(await allowed(note)).toBe(false); await drafted(note, [{ studentId: ria, text: 'Held her balance.' }]); await as(owner); expect(await all()).toEqual([1, 1, 1]); await as(coach); expect(await all()).toEqual([0, 0, 0]); expect(await allowed(note)).toBe(false); });
  it('closed to its speaker when their access ends', async () => { const note = await speak(coach), other = await speak(coach); expect(await allowed(other)).toBe(true); const { d, items } = await drafted(note, [{ studentId: ria, text: 'Held her balance.' }]); await db.exec(`update public.academy_staff set revoked_at=now() where user_id='${coach}'`); await as(coach); expect(await allowed(other)).toBe(false); expect(await all()).toEqual([0, 0, 0]); expect(await code(FINISH, [d, arr(items), '{}'])).toBe('42501'); });
});
describe('from the words to the owner', () => {
  it('an unclear line goes to a child of that class only; then the saved message waits for the owner and no family has it', async () => {
    const note = await speak(coach), { d, items } = await drafted(note, [{ studentId: '', text: 'Tried hard.' }]); await as(coach);
    expect(await code('select public.assign_voice_draft_item($1,$2)', [items[0], dev])).toBe('42501'); expect(await code(FINISH, [d, arr(items), '{}'])).toBe('22023'); await db.query('select public.assign_voice_draft_item($1,$2)', [items[0], ria]);
    await db.query(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],'Tried hard.','recorded')`, [academy, items[0], batchA, ria]); await db.query('select public.v6_ask_owner($1)', [items[0]]); await db.query(FINISH, [d, arr(items), '{}']);
    expect(await one('select status from public.voice_drafts where id=$1', [d])).toEqual({ status: 'approved' }); await as(owner); expect(await one('select id, note from public.v6_waiting_for_owner($1)', [academy])).toEqual({ id: items[0], note: 'Tried hard.' });
    await db.exec('reset role'); expect(await count('parent_feedback_handoffs')).toBe(0);
  });
  it('a safety line can never be approved, by a coach either; closing without sending clears the draft', async () => {
    const note = await speak(coach), { d, items } = await drafted(note, [{ studentId: ria, text: 'Hurt her hand.', flag: 'injury' }]); await as(coach); expect(await code(FINISH, [d, arr(items), '{}'])).toBe('22023');
    await db.query('select public.discard_voice_note($1)', [note]); expect(await all()).toEqual([1, 0, 0]);
  });
});
it('the new functions are for signed-in people only, with an empty search path', async () => {
  await db.exec('reset role'); for (const f of ['coach_private.voice_note_mine(uuid)', 'coach_private.voice_draft_mine(uuid)', 'coach_private.voice_path_allowed(text)', 'public.create_voice_note(uuid,uuid,uuid,integer,text)', 'public.assign_voice_draft_item(uuid,uuid)', 'public.finish_voice_draft(uuid,uuid[],uuid[])', 'public.discard_voice_note(uuid)'])
    expect(await one(`select has_function_privilege('anon',$1,'execute') visitor, has_function_privilege('authenticated',$1,'execute') signed, p.proconfig::text conf from pg_proc p where p.oid=$1::regprocedure`, [f])).toEqual({ visitor: false, signed: true, conf: '{"search_path=\\"\\""}' });
});
