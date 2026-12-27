// supabase/candidates/202612231940_v6_private_words.sql and 202612231950_v6_rename_student.sql on a DISPOSABLE in-memory database. Fictional names only. V6-R-24 to 26, AGENTS.md A8, QA-DEF-13385.
// PRIVATE_WORDS_RED=1 runs it without the first file, to show what today's functions let through.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const RED = process.env.PRIVATE_WORDS_RED === '1';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, admin, parent, elsewhere, academy, other, batchA, batchB] = [1, 2, 3, 4, 5, 11, 12, 31, 32].map(id), [mira, om, ria, zoya, far] = [21, 22, 23, 24, 25].map(id), [note, link] = [71, 81].map(id), [famA, childA, childB] = [51, 61, 62].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const fails = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  await db.exec(cand('202612051610_observation_other_child_guard'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening',
    '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300074_parent_messages', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010001_independent_support_triage', '202612010002_parent_messages_inbox',
    '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612020010_enrolment_pause_resume', '202612051320_announcement_delivery', '202612051510_staff_roles_matrix', '202612051810_attendance_no_double_save', '202612051850_announcement_preview_once', '202612051860_announcement_send_rate_limit',
    '202612061000_child_cards', '202612061200_child_cards_withdraw_on_change', '202612061900_announcement_post_fails_closed', '202612062300_attendance_class_day_guard', '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612070600_staff_coach_attendance_writes', '202612070610_staff_coach_announcements',
    ...l5Candidates().filter(f => !f.startsWith('202612141827_')), '202612170300_student_name_guard', '202612171200_staff_coach_access', '202612231920_v6_owner_review', '202612231930_v6_child_names', ...(RED ? [] : ['202612231940_v6_private_words', '202612231940_v6_private_words']), '202612231950_v6_rename_student', '202612231950_v6_rename_student']) await db.exec(cand(f)); // twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [admin, 'a'], [parent, 'p'], [elsewhere, 'e']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Om Art House'),($3,$4,'Fictional B')`, [academy, owner, other, elsewhere]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Clay'),($3,$2,'Chess')`, [batchA, academy, batchB]);
  for (const [s, a, n] of [[mira, academy, 'Mira S'], [om, academy, 'Om'], [ria, academy, 'Ria'], [zoya, academy, 'Zoya'], [far, other, 'Tara']]) await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [s, a, n]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ($1,$2,$3,'2020-01-01',null),($1,$4,$3,'2020-01-01','2020-02-01'),($1,$5,$6,'2020-01-01',null)`, [academy, mira, batchA, ria, zoya, batchB]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fam')`, [famA, parent]); await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Mira'),($3,$2,'Ria')`, [childA, famA, childB]);
  await db.exec('alter table public.parent_coach_links drop constraint if exists parent_link_approval_required');
  await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id) values ($1,$2,$3,$4,$5,$6),($7,$2,$8,$4,$9,$6)`, [link, academy, mira, famA, childA, parent, id(82), ria, childB]);
  await as(owner); for (const [e, r] of [['c', 'coach'], ['a', 'admin']]) await db.query(`select public.grant_staff_role($1,$2,$3,array[$4]::uuid[])`, [academy, `${e}@example.test`, r, batchA]);
  await db.exec('reset role');
}, 90_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('the private conversation', () => {
  const say = (text: string) => fails('select public.send_family_message($1,$2)', [link, text]);
  it('the coach cannot name another family’s child; the refusal does not say the name', async () => { await as(owner); for (const text of ['Mira sat with Zoya today', 'OM was kind']) { const r = await say(text); expect(r).toMatch(/^22023 This message names another child/); expect(r).not.toMatch(/\b(zoya|om)\b/i); } });
  it('their own child, and a brother or sister linked to the same parent, may be named', async () => { await as(owner); expect(await say('Mira did well, and Ria can come on Friday')).toBe(''); });
  it('each of the parent’s children may be named by first name, although other families have a child of that name (review of #777)', async () => {
    await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name) values ($1,$3,'Ria K'),($2,$3,'Mira Rao')`, [id(26), id(27), academy]); await as(owner);
    for (const text of ['Mira did well, and Ria can come on Friday', 'Ria danced well today', 'Mira S danced well']) expect(await say(text), text).toBe('');
    for (const text of ['Ria K came too', 'Mira Rao came too', 'Mira danced with Zoya and Ria']) expect(await say(text), text).toMatch(/^22023 /);
  });
  it('a last name one of them shares does not hide another child’s first name', async () => {
    await db.exec('reset role'); await db.query(`update public.students set name='Mira Dev' where id=$1`, [mira]); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Dev')`, [id(26), academy]); await as(owner);
    expect(await say('Dev helped Mira')).toMatch(/^22023 /); expect(await say('Mira Dev and Ria danced')).toBe('');
  });
  it('the short way and the full rule never differ: 300 random texts, lists and pairs of brothers and sisters', async () => {
    await db.exec('reset role'); let seed = 11; const pick = <T>(l: readonly T[]) => l[(seed = (seed * 1103515245 + 12345) % 2147483648) % l.length];
    const names = ['Om', 'S. Anand', 'Zoë', 'Mira S', 'Mira Dev', 'Dev', 'Ria K', 'Ria', 'Will', 'मीरा', 'आरवी', 'आरव', 'Anne-Marie', 'S K', 'Riya Class 4', 'कबीर देव'], bits = [...names, 'mira', 'Ria’s', 'Annemarie', 'मीराने', 'O m k', 'zoe', 'Anands', 'will', 'and', 'played with', 'Class update:'];
    const all = Array.from({ length: 300 }, () => ({ text: Array.from({ length: 1 + (seed % 6) }, () => pick(bits)).join(pick([' ', ', ', ' '])), others: [pick(names), pick(names), pick(names)], owns: [pick(names), pick(names)] }));
    const wrong = await rows(`select x from jsonb_array_elements('${JSON.stringify(all).replace(/'/g, "''")}'::jsonb) x, lateral (select array(select jsonb_array_elements_text(x->'others')) o, array(select jsonb_array_elements_text(x->'owns')) w) l
      where coach_private.names_beyond(x->>'text', o, w) is distinct from exists (select 1 from unnest(o) one where (select bool_and(coach_private.text_names_child(x->>'text', array[one], own)) from unnest(w) own))`);
    expect(wrong).toEqual([]);
  });
  it('is quick with 500 children', async () => {
    await db.exec('reset role'); await db.query(`insert into public.students(academy_id,name) select $1, 'Fictional' || g || ' Surname' || g from generate_series(1,500) g`, [academy]); await db.query(`insert into public.students(academy_id,name) values ($1,'Ria K'),($1,'Mira Rao')`, [academy]); await as(owner);
    const at = Date.now(); expect(await say('Mira did well, and Ria can come on Friday. '.repeat(20))).toBe(''); expect(Date.now() - at).toBeLessThan(5000);
  });
  it('a check-in may begin with the academy’s own name', async () => { await as(owner); expect(await say('Om Art House\nHi, Mira S was marked absent.')).toBe(''); expect(await say('Om Art House\nHi, Om was marked absent.')).toMatch(/^22023 /); });
  it('what a parent writes is never stopped', async () => { await as(parent); expect(await say('Can Mira sit with Zoya and Om?')).toBe(''); });
});
describe('a message given back is not sent (QA-DEF-13385)', () => {
  const queue = `select public.queue_parent_feedback('${academy}','${note}',1,'${note}',array['${mira}']::uuid[],'{}'::uuid[])`;
  beforeEach(async () => { await as(coach); await db.query(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],'Tried hard.','recorded')`, [academy, note, batchA, mira]); await db.query('select public.v6_ask_owner($1)', [note]); });
  it('from a second phone, before and after the coach has read it', async () => {
    await as(owner); await db.query('select public.v6_give_back($1)', [note]); expect(await fails(queue)).toMatch(/^P0409 /);
    await as(coach); expect(await rows(`select id from public.v6_given_back('${academy}')`)).toHaveLength(1); await db.query('select public.v6_give_back_seen($1)', [note]);
    await as(owner); expect(await fails(queue)).toMatch(/^P0409 /); await db.exec('reset role'); expect(await rows('select 1 from public.parent_feedback_handoffs')).toEqual([]);
  });
  it('one that still waits is sent, and then cannot be given back', async () => { await as(owner); expect(await fails(queue)).toBe(''); expect(await fails('select public.v6_give_back($1)', [note])).toMatch(/^P0409 /); });
});
describe('correcting a child’s name', () => {
  const rename = (s: string, was: string, to: string | null) => fails('select public.v6_rename_student($1,$2,$3)', [s, was, to]), nameOf = async (s: string) => { await db.exec('reset role'); return (await rows(`select name from public.students where id='${s}'`))[0].name; };
  it('the owner, and a coach of a class the child is in now', async () => { await as(coach); expect(await rename(mira, 'Mira S', '  Mira   Shah ')).toBe(''); expect(await nameOf(mira)).toBe('Mira Shah'); await as(owner); expect(await rename(zoya, 'Zoya', 'Zoya K')).toBe(''); expect(await nameOf(zoya)).toBe('Zoya K'); });
  it.each([['a coach, for a child of another class', coach, zoya, 'Zoya'], ['a coach, for a child who left the class', coach, ria, 'Ria'], ['an administrator', admin, mira, 'Mira S'], ['another academy', elsewhere, mira, 'Mira S'], ['the parent', parent, mira, 'Mira S'], ['the owner, for another academy’s child', owner, far, 'Tara']])('not %s', async (_, who, s, was) => { await as(who); expect(await rename(s, was, 'X Y')).toMatch(/^42501 /); expect(await nameOf(s)).toBe(was); });
  it('not a visitor', async () => { await as(null); expect(await rename(mira, 'Mira S', 'X')).toMatch(/^42501 /); });
  it('a name changed meanwhile is not overwritten; a repeated save is fine', async () => { await as(owner); expect(await rename(mira, 'Mira', 'Mira Shah')).toMatch(/^P0409 /); expect(await rename(mira, 'Mira S', 'Mira Shah')).toBe(''); expect(await rename(mira, 'Mira S', 'Mira Shah')).toBe(''); });
  it('an empty, missing or endless name is refused', async () => { await as(owner); for (const to of ['  ', null, 'x'.repeat(101)]) expect(await rename(mira, 'Mira S', to)).toMatch(/^22023 /); });
  it('only the name changes, and what a parent already received keeps its words', async () => {
    await as(owner); await db.query(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],'Mira S tried hard.','recorded')`, [academy, note, batchA, mira]); await db.query('select public.queue_parent_feedback($1,$2,1,$2,array[$3]::uuid[],$4::uuid[])', [academy, note, mira, []]);
    await db.exec('reset role'); const all = `select to_jsonb(s) - 'name' v from public.students s where id='${mira}'`, got = 'select snapshot from public.parent_feedback_handoffs', before = [await rows(all), await rows(got)]; await as(owner); expect(await rename(mira, 'Mira S', 'Mira Shah')).toBe(''); await db.exec('reset role'); expect([await rows(all), await rows(got)]).toEqual(before);
  });
});
