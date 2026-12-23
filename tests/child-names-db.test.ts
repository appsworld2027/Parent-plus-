// The database's name check, on a DISPOSABLE in-memory database: supabase/candidates/202612231930_v6_child_names.sql (V6-R-26, AGENTS.md A8). Fictional names only.
// CHILD_NAMES_RED=1 runs it without the new candidate, to show today's functions let these through.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ENDINGS, SMALL_WORDS, namesAChild } from '../src/shared/childNames';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';
import { CASES } from './child-names-cases';

const RED = process.env.CHILD_NAMES_RED === '1';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, otherOwner, academy, foreign, batch] = [1, 2, 11, 12, 31].map(id), KIDS = ['Om', 'S. Anand', 'Zoë', 'Mira S', 'Kabir', 'Joy'], kid = (i: number) => id(100 + i);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const one = async <T>(q: string, p: unknown[] = []) => (await db.query<Record<string, T>>(q, p)).rows.map(r => Object.values(r)[0]);
const fails = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
let key = 500;
const announce = (text: string) => fails('select * from public.send_batch_announcement($1,$2,$3)', [batch, text, id(key++)]);
/** A saved note, put there as it was before this check existed, then queued by the owner through the real function. */
const queue = async (text: string, kids: number[], audience = 'student') => {
  const o = id(key++); await db.exec('reset role');
  await db.query(`insert into public.observations(id,academy_id,batch_id,audience,status,note,revision,recorded_at,author_id) values ($1,$2,$3,$4,'recorded',$5,1,now(),$6)`, [o, academy, batch, audience, text, owner]);
  for (const k of kids) await db.query('insert into public.observation_recipients(observation_id,academy_id,batch_id,student_id) values ($1,$2,$3,$4)', [o, academy, batch, kid(k)]);
  await as(owner); return fails('select public.queue_parent_feedback($1,$2,1,$2,$3::uuid[],$4::uuid[])', [academy, o, kids.map(kid), []]);
};
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  await db.exec(cand('202612051610_observation_other_child_guard'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening',
    '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent',
    '202612020010_enrolment_pause_resume', '202612051320_announcement_delivery', '202612051510_staff_roles_matrix', '202612051810_attendance_no_double_save', '202612051850_announcement_preview_once', '202612051860_announcement_send_rate_limit', '202612061000_child_cards', '202612061200_child_cards_withdraw_on_change', '202612061900_announcement_post_fails_closed', '202612062300_attendance_class_day_guard', '202612070320_staff_coach_read', '202612070600_staff_coach_attendance_writes', '202612070610_staff_coach_announcements',
    ...l5Candidates().filter(f => !f.startsWith('202612141827_')), ...(RED ? [] : ['202612231930_v6_child_names', '202612231930_v6_child_names'])]) await db.exec(cand(f)); // twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [otherOwner, 'x']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Mira and Kabir')`, [batch, academy]);
  for (const [i, n] of KIDS.entries()) { await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [kid(i), academy, n]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, kid(i), batch]); }
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Tara')`, [id(200), foreign]);
}, 90_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('the real sending functions', () => {
  it.each(['Om was brilliant', 'Anand did well', 'Zoe drew a cat', 'Class update: Mira and Kabir on Mon is cancelled.', 'KABIR was kind', 'joy was brilliant'])('a class message "%s" is refused, and the refusal does not say the name', async text => {
    await as(owner); const r = await announce(text); expect(r).toMatch(/^22023 /); expect(r).not.toMatch(/\b(om|anand|zo[eë]|mira|kabir|joy)\b/i);
    await db.exec('reset role'); expect(await one('select 1 from public.batch_announcements')).toEqual([]);
  });
  it('the older announcement function is covered too', async () => { await as(owner); expect(await fails('select public.post_batch_announcement($1,$2)', [batch, 'Om was brilliant'])).toMatch(/^22023 /); });
  it('a class message without a name goes; another academy’s child is no reason to refuse', async () => { await as(owner); expect(await announce('Class update: your class on Mon is cancelled.')).toBe(''); expect(await announce('Tara Hall is open')).toBe(''); });
  it.each([['Mira S danced with Om', 3], ['Mira S helped Anand', 3], ['Zoe sang with Kabir', 2], ['Zoe’s friend is Anand', 2]])('feedback "%s" for one child is not queued to that family', async (text, k) => {
    const r = await queue(text, [k]); expect(r).toMatch(/^22023 /); expect(r).not.toMatch(/\b(om|anand|kabir)\b/i); await db.exec('reset role'); expect(await one('select 1 from public.parent_feedback_handoffs')).toEqual([]);
  });
  it('their own name is theirs to read, with or without its accent', async () => { expect(await queue('Zoe sang well', [2])).toBe(''); expect(await queue('Anand’s drawing is lovely', [1])).toBe(''); expect(await queue('S. Anand held the pose', [1])).toBe(''); });
  it('feedback for the whole group names nobody, not even one of them', async () => { expect(await queue('Om was brilliant', [0, 1, 2], 'batch')).toMatch(/^22023 /); expect(await queue('We mixed two colours', [0, 1, 2], 'batch')).toBe(''); await db.exec('reset role'); expect(await one('select 1 from public.parent_feedback_handoffs')).toHaveLength(3); });
  it('saving the note is refused the same way', async () => { await as(owner); const save = (text: string) => fails(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],$5,'recorded')`, [academy, id(key++), batch, kid(3), text]); const r = await save('Mira S danced with Om'); expect(r).toMatch(/^22023 /); expect(r).not.toMatch(/\bom\b/i); expect(await save('Mira S danced')).toBe(''); });
});
describe('what the app itself writes', () => {
  const child = (n: string, archived = false) => db.query(`insert into public.students(id,academy_id,name,archived_at) values ($1,$2,$3,${archived ? 'now()' : 'null'})`, [id(key++), academy, n]);
  it('a date in a notice is not the child called May; May herself is still found', async () => {
    await db.exec('reset role'); await child('May'); await child('Wed Rao'); await as(owner);
    for (const text of ['Class update: Beginners on Wed 5 May at 16:00 is cancelled.', 'Class update: Beginners moved from Wed, 5 May at 16:00 to Wed, 12 May at 16:00.', 'Holiday: no Art class on Wed 5 May.']) expect(await announce(text), text).toBe('');
    expect(await announce('May drew a cat on Wed 5 May')).toMatch(/^22023 /);
  });
  it('a child who has left is not counted', async () => { await db.exec('reset role'); await child('Tara Hall', true); await as(owner); expect(await announce('Tara Hall is open')).toBe(''); });
  const card = (body: string, idea = '', k = 3) => fails('select public.approve_child_card($1,$2,$3,$4,$5,$6)', [academy, kid(k), '2026-05', `sig${key++}`, idea, body]);
  const head = 'Fictional A — May 2026 progress for Mira S', whole = (note: string) => `${head}\nClasses: attended 3 of 4, missed 1.\n\nFrom the coach:\n• 5 May: ${note}\n\n— Your coach`;
  it.each([['a note', () => card(whole('Mira S danced with Om'))], ['the idea', () => card(whole('Mira S danced'), 'Draw with Kabir')], ['a card changed later', async () => { await card(whole('Mira S danced')); return card(whole('Mira S danced with Anand')); }], ['a first line that is not the app’s', () => card(`${head} and Om\nClasses: attended 3 of 4.`)]])('the month card is refused when %s names another child', async (_, ask) => { await as(owner); const r = await ask(); expect(r).toMatch(/^22023 /); expect(r).not.toMatch(/\b(om|kabir|anand)\b/i); });
  it('the card’s own first line and dates are nobody’s name, whatever the academy and the month are called', async () => { await db.exec('reset role'); await child('May'); await child('Fictional Rao'); await as(owner); expect(await card(whole('Mira S danced'), 'Draw a house')).toBe(''); expect(await card(whole('Mira S danced with May'))).toMatch(/^22023 /); });
  it('the other child is found when their first name is this child’s last name, on the real queue', async () => { await db.exec('reset role'); await child('Dev'); await db.query(`update public.students set name='Kabir Dev' where id=$1`, [kid(4)]); expect(await queue('Dev helped Kabir today', [4])).toMatch(/^22023 /); expect(await queue('Kabir Dev held the pose', [4])).toBe(''); });
  it('two rows of one request are each checked when the feedback is for one child', async () => {
    expect(await queue('Mira S danced', [3])).toBe(''); await db.exec('reset role');
    expect(await fails(`insert into public.parent_feedback_handoffs(request_id,academy_id,observation_id,observation_revision,student_id,media_ids,snapshot,reviewed_by) select request_id,academy_id,observation_id,observation_revision,$1,media_ids,snapshot,reviewed_by from public.parent_feedback_handoffs`, [kid(0)])).toMatch(/^22023 /);
  });
});
describe.skipIf(RED)('the same rule as the app', () => {
  it('one corpus, one answer', async () => { for (const [text, names, own, named] of CASES) expect((await one<boolean>('select coach_private.text_names_child($1,$2::text[],$3)', [text, names, own]))[0], `${text} | ${names} | ${own}`).toBe(named); });
  it('the same small words', async () => { expect((await one<string[]>('select coach_private.small_words()'))[0]).toEqual([...SMALL_WORDS]); expect((await one<string[]>('select coach_private.name_endings()'))[0]).toEqual([...ENDINGS]); });
  it('1,500 mixes of names, accents, scripts and marks', async () => {
    let seed = 7; const pick = <T>(a: readonly T[]) => a[(seed = (seed * 1103515245 + 12345) % 2147483648) % a.length];
    const names = ['Om', 'S. Anand', 'Zoë', 'Mira S', 'Mira K', 'José Rao', 'An', 'Will', 'मीरा', 'मी', 'आरव', 'आरवी', 'मीरा S', 'राम', 'கபீர்', 'ஆரவ்', 'ஆரவி', 'Anne-Marie', 'May', 'Sat Rao', 'કબીર', 'Aarav Dev', 'Dev', 'Dev Rao', 'Rao Dev', 'मीरा देव', 'देव', 'Riya Class 4', 'New Batch', 'Mira Will', 'மீரா', 'Li-Wei', 'O’Neil', 'D’Souza A', 'Нина', 'Μαρία', 'فاطمة', 'İpek', 'Straße', 'A B C'], bits = [...names, 'om', 'ANAND', 'zoe', 'was', 'will', 'an', 'में', 'मीराने', 'आरवको', 'मीराच्या', 'रामाला', 'मीठा', 'கபீரின்', 'ஆரவிக்கு', 'ஆரவ்வுக்கு', 'Annemarie', 'Wed 5 May', 'Sat, 3 Jan', 'may', '-', 'Anne - Marie', 'आर\u200dव', 'the', 'his', 'Mira’s', "Om's", 'Oms', 'A.b.c', 'mira', '😀', 'jose', 'Neil', 'souza'], ends = [' ', ' ', ' ', ', ', '. ', '.', ' - ', ' & ', '; ', '। ', '-', '\n', '\u00a0', '/', '\u200b '];
    const mixes = Array.from({ length: 1500 }, () => ({ text: pick(['', '', '', 'Class update: ', 'Holiday: ', ' Reminder:']) + Array.from({ length: 1 + (seed % 5) }, () => pick(bits) + pick(ends)).join(''), names: [pick(names), pick(names), pick(names)], own: pick([null, ...names]) })), differ: string[] = [];
    const sql = await one<boolean>(`select coach_private.text_names_child(x->>'text', array(select jsonb_array_elements_text(x->'names')), x->>'own') from jsonb_array_elements($1::jsonb) with ordinality u(x,i) order by i`, [JSON.stringify(mixes)]);
    mixes.forEach((m, i) => { if (namesAChild(m.text, m.names, m.own) !== sql[i]) differ.push(JSON.stringify({ ...m, sql: sql[i] })); });
    expect(differ).toEqual([]);
  });
  it('nobody outside the database can call it, and it is quick with 500 children', async () => {
    await as(owner); expect(await fails(`select coach_private.text_names_child('a','{b}')`)).toMatch(/^42501 /); await db.exec('reset role');
    const at = Date.now(); await one(`select coach_private.text_names_child($1, array(select 'Fictional' || g || ' Surname' || g from generate_series(1,500) g))`, ['We worked on balance today and everyone tried hard. '.repeat(9)]); expect(Date.now() - at).toBeLessThan(3000);
    const again = Date.now(); await one(`select coach_private.text_names_child($1, array(select 'कल्पित' || chr(2325 + g % 30) || g || ' नाम' || g from generate_series(1,500) g))`, ['हमने आज संतुलन पर काम किया। '.repeat(9)]); expect(Date.now() - again).toBeLessThan(3000);
  });
});
