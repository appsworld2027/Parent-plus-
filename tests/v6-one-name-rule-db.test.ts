// One list of children and one rule for families and guests: supabase/candidates/202612231991_v6_one_name_rule.sql on a DISPOSABLE in-memory database. Fictional names only. V6-R-26, AGENTS.md A8, P280 on 804c7b4f6.
// RULE_RED=1 runs it without the file, to show what the database answers today.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { learnerTokens, validatePublic } from '../src/coachpage/validate';
import { supabaseDatabase } from './support/supabaseDatabase';
import { ALLOWED, BLOCKED, PROTOTYPE_ALLOW, PROTOTYPE_BLOCK, ROSTER } from './v4plus/coachpage-cases';
import { l5Candidates } from './v4plus/coachpage-candidates';

const RED = process.env.RULE_RED === '1', FILE = '202612231991_v6_one_name_rule';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, parent, academy, shown, hidden, mira, left, family, child, link] = [1, 2, 11, 31, 32, 21, 22, 51, 52, 81].map(id);
let db: PGlite, token = '';
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8'), mig = (f: string) => readFileSync(`supabase/migrations/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const root = async (q: string) => { await db.exec('reset role'); await db.exec(q); };
const one = async <T = any>(q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0] as T;
const says = async (go: () => Promise<unknown>) => { await db.exec('savepoint v'); try { await go(); return ''; } catch (e) { return (e as Error).message; } finally { await db.exec('rollback to savepoint v'); } };
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['20261117090944_parent_attendance_read', '202611270023_parent_quick_signals', '202611280031_student_safety_notes', '202612051200_families_held_left', '202612051610_observation_other_child_guard']) await db.exec(mig(f));
  const run = async (f: string) => { try { await db.exec(cand(f)); } catch (e) { throw new Error(`${f}: ${(e as Error).message}`); } };
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290035_trial_requests', '202611290040_coach_page', '202611290050_security_hardening',
    '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300070_trial_enrolment', '202611300073_followups', '202611300078_visitor_requests', '202611300079_staff_assistant_attendance', '202611300074_parent_messages', '202612010002_parent_messages_inbox', '202612010003_trial_guards', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent',
    '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612051500_trial_seat_holds', '202612051510_staff_roles_matrix', '202612051540_trial_fixes', '202612051550_class_page_child_names', '202612061000_child_cards', '202612061300_trial_last_seat', '202612061410_visitor_request_dedupe', '202612061530_visitor_v4', '202612070320_staff_coach_read', '202612070330_staff_admin_read',
    '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c', '202612141830_coach_persona_name_check', '202612141831_coach_persona_own_name', '202612141840_coach_faq', '202612141860_teaching_path_curriculum_version', '202612141875_page_daily_stats',
    '202612151910_faq_by_ref', '202612151911_page_event_by_ref', '202612160300_photo_guard', '202612160800_ensure_coach_page_draft', '202612160910_fb16_s2_a', '202612160911_fb16_s2_b', '202612160912_fb16_s2_c', '202612161010_fb16_spaces', '202612161020_fb16_links_invites', '202612161050_fb16_page_venue', '202612161100_fb16_s3_coach_profile', '202612171000_fb16_ux_profile_extras',
    '202612231000_content_library', '202612231300_v6_profile', '202612171200_staff_coach_access', '202612231920_v6_owner_review', '202612231930_v6_child_names', '202612231940_v6_private_words', '202612231960_v6_class_names_for_families', '202612231970_v6_plan_names', '202612232120_v6_parent_page', '202612232160_v6_guest_page_only_shown']) await run(f);
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [parent, 'p']]) { await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]); await db.query(`insert into public.profiles(id,display_name) values ($1,'Fictional Coach') on conflict do nothing`, [u]); }
  await db.exec(`insert into public.academies(id,owner_id,name) values ('${academy}','${owner}','Fictional Art House');
    insert into public.students(id,academy_id,name) values ('${mira}','${academy}','Mira'); insert into public.batches(id,academy_id,name) values ('${shown}','${academy}','Beginners'),('${hidden}','${academy}','Quiet group');
    update public.batches set show_on_page=true where id='${shown}';
    insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ('${academy}','${mira}','${shown}','2020-01-01');
    insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) values ('${academy}','${shown}',now()+interval '1 day',now()+interval '25 hours'),('${academy}','${hidden}',now()+interval '1 day',now()+interval '25 hours');
    insert into public.parent_families(id,owner_id,parent_name,name) values ('${family}','${parent}','Fictional Parent','Fam'); insert into public.family_children(id,family_id,name) values ('${child}','${family}','Mira');
    set session_replication_role = replica;
    insert into public.parent_connection_requests(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,status,link_id,invite_id,parent_name,child_name) values ('${id(91)}','${academy}','${mira}','${family}','${child}','${parent}','p@example.test','approved','${link}','${id(92)}','Fictional Parent','Mira');
    insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ('${link}','${academy}','${mira}','${family}','${child}','${parent}','p@example.test',now(),'${owner}','${id(91)}');
    set session_replication_role = origin;`);
  await as(owner); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', '']);
  const p = await one('select public.publish_coach_page()'); expect(p.published, JSON.stringify(p)).not.toBe(false);
  if (!RED) for (let i = 0; i < 2; i++) { await db.exec('reset role'); await run(FILE); } // twice: re-runnable
  await db.exec('reset role'); token = await one('select token from public.coach_pages where user_id=$1', [owner]);
}, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const kid = (name: string, archived = false) => root(`insert into public.students(id,academy_id,name,archived_at) values ('${left}','${academy}','${name.replaceAll("'", "''")}',${archived ? 'now()' : 'null'})`);
const called = (name: string) => root(`update public.batches set name='${name}' where id='${shown}'`);
/** Every class name a guest, and the coach's own preview of the page, is given. */
const onThePage = async () => {
  await as(null); const page = await one('select public.public_coach_page_v2($1)', [token]), list = await one<{ name: string }[]>('select public.get_shared_page_batches($1)', [token]), byRef = await one<{ name: string }[]>('select public.get_page_batches_by_ref($1)', [token]);
  expect(page?.activity).toBe('Clay modelling'); // the page itself stays
  await as(owner); const mine = await one('select public.v6_page_extra()');
  return [page.timings.map((t: { label: string }) => t.label), list.map(b => b.name), byRef.map(b => b.name), mine.classes.map((c: { name: string }) => c.name)];
};
describe('a guest on the public page', () => {
  it.each([['कबीर', 'कबीरकी कक्षा'], ['मीरा', 'मीराचा वर्ग'], ['Anne-Marie Roy', 'Annemarie group'], ['Kabir', 'Kabir and friends'], ['Zoë', 'Zoe’s table']])('child %s: the class "%s" is a class group', async (name, title) => { await kid(name); await called(title); expect(await onThePage()).toEqual([['Class group'], ['Class group'], ['Class group'], ['Class group']]); });
  it('also when the child has left', async () => { await kid('कबीर', true); await called('कबीरकी कक्षा'); expect((await onThePage()).flat()).toEqual(Array(4).fill('Class group')); });
  it('two texts that are fine apart, or wrong apart, are judged as they are apart', async () => {
    await db.exec('reset role'); if (RED) return; const clean = (t: string[]) => one<string[]>('select coach_private.clean_texts($1, coach_private.roster_tokens($2))', [t, ['Anne-Marie Roy', 'Mira']]);
    expect(await clean(['Up to', '25 students', 'Art', 'Mira’s group', 'Call 98765', '43210', 'Anne', 'Clay'])).toEqual(['Up to', 'Art', 'Call 98765', '43210', 'Clay']); expect(await clean([])).toEqual([]);
  });
  it('an ordinary class keeps its name; a class the coach left off the page is not told at all', async () => { expect(await onThePage()).toEqual([['Beginners'], ['Beginners'], ['Beginners'], ['Beginners']]); });
});
describe('text on the page and in the FAQ', () => {
  const publish = async (about: string) => { await as(owner); return says(async () => { await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Clay modelling', about, '4 to 7', 'Fictional Area', '']); const p = await one('select public.publish_coach_page()'); if (p.field_errors && Object.keys(p.field_errors).length) throw new Error(JSON.stringify(p.field_errors)); }); };
  it.each([['कबीर', 'कबीरकी पहली कक्षा में मिट्टी से खेलते हैं।'], ['Anne-Marie Roy', 'Gentle clay classes, as Annemarie loves them.']])('%s is not published', async (name, about) => { await kid(name); expect(await publish(about)).toMatch(/Do not name children/); });
  it('ordinary text is', async () => { await kid('Anne-Marie Roy'); expect(await publish('Gentle clay classes for small hands every weekend.')).toBe(''); });
  it('a published field is taken down when a child of that name is added; the page stays', async () => {
    expect(await publish('ok text for the page about clay every weekend')).toBe('');
    await root(`update public.coach_page_snapshots set experience='मीराचा वर्ग शिकवते' where user_id='${owner}'`); await kid('मीरा');
    await as(null); const page = await one('select public.public_coach_page_v2($1)', [token]); expect(page.experience).toBe(''); expect(page.activity).toBe('Clay modelling');
  });
  it('a name for the coach: their own is allowed, a child’s is not', async () => {
    await root(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ('${owner}','Mira Dev','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'draft') on conflict (user_id) do update set name='Mira Dev'`); await kid('Anne-Marie Roy');
    const call = async (name: string) => { await as(owner); return says(() => db.query(`insert into public.coach_persona(user_id,display_name) values ($1,$2) on conflict (user_id) do update set display_name=excluded.display_name`, [owner, name])); };
    expect([await call('Mira'), await call('Dev'), await call('Mira Dev')]).toEqual(['', '', '']); expect(await call('Annemarie')).toMatch(/Do not name children/);
  });
});
describe('a child who has left is not named to families', () => {
  beforeEach(() => kid('Kabir Shah', true));
  it('a message to a class', async () => { await as(owner); expect(await says(() => db.query('select public.post_batch_announcement($1,$2)', [shown, 'Bring what Kabir made.']))).toMatch(/cannot name a child/); expect(await says(() => db.query('select public.post_batch_announcement($1,$2)', [shown, 'Bring your aprons.']))).toBe(''); });
  it('feedback for one child, and for the group', async () => {
    const note = (kind: string, text: string) => says(async () => { await as(owner); await db.query('select public.save_observation($1,$2,0,$3,null,$4,$5::uuid[],$6,$7)', [academy, id(61), shown, kind, [mira], text, 'recorded']); });
    expect(await note('student', 'Mira worked well with Kabir.')).toMatch(/names another child/); expect(await note('batch', 'We finished what Kabir began.')).toMatch(/cannot name a child/); expect(await note('student', 'Mira worked well today.')).toBe('');
  });
  it('a step of a teaching plan', async () => {
    const step = (name: string) => says(() => root(`insert into public.batch_teaching_paths(academy_id,batch_id,version,stages,created_by) values ('${academy}','${shown}',1,'[{"name":"${name}"}]'::jsonb,'${owner}')`));
    expect(await step('Kabir’s bowl')).toMatch(/The plan names a child/); expect(await step('A small bowl')).toBe('');
  });
  it('a private message', async () => { const say = (t: string) => says(async () => { await as(owner); await db.query('select public.send_family_message($1,$2)', [link, t]); }); expect(await say('Mira misses Kabir.')).toMatch(/names another child/); expect(await say('Mira had a good day.')).toBe(''); });
});
it.skipIf(RED)('nothing the older rule refused is let through, and the app says the same', async () => {
  await db.exec('reset role'); const texts = [...BLOCKED, ...ALLOWED, ...PROTOTYPE_BLOCK, ...PROTOTYPE_ALLOW].map(x => (Array.isArray(x) ? String(x[0]) : typeof x === 'string' ? x : String((x as { text?: string }).text)));
  const server = (await db.query<{ k: string | null }>(`select coach_private.public_text_error(t, coach_private.roster_tokens($2::text[]))->>'kind' k from unnest($1::text[]) with ordinality u(t, i) order by i`, [texts, ROSTER])).rows.map(r => r.k);
  const older = texts.map(t => validatePublic(t, { learnerTokens: learnerTokens(ROSTER), coachIdentity: '' })?.kind ?? null), app = texts.map(t => validatePublic(t, { learnerTokens: learnerTokens(ROSTER), learnerNames: ROSTER, coachIdentity: '' })?.kind ?? null);
  expect(server).toEqual(app); expect(texts.filter((_, i) => older[i] && !server[i])).toEqual([]); expect(texts.filter((_, i) => !older[i] && server[i]), 'refused only by the new rule').toEqual([]);
});
it.skipIf(RED)('is quick with 500 children and 30 classes on the page; the helpers are private', async () => {
  await root(`set session_replication_role = replica; insert into public.students(academy_id,name) select '${academy}','Fictional' || g || ' Surname' || g from generate_series(1,500) g; insert into public.batches(academy_id,name,show_on_page) select '${academy}','Class number ' || g, true from generate_series(1,30) g;
    insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) select b.academy_id,b.id,now()+interval '1 day'+(d||' hours')::interval,now()+interval '1 day'+((d+1)||' hours')::interval from public.batches b, generate_series(1,8) d where b.show_on_page; set session_replication_role = origin; update public.batches set name='Fictional7 and friends' where name='Class number 7'`);
  await as(null); const at = Date.now(); const page = await one('select public.public_coach_page_v2($1)', [token]), took = Date.now() - at; expect(new Set(page.timings.map((x: { label: string }) => x.label)).has('Class group')).toBe(true); expect(JSON.stringify(page)).not.toMatch(/Fictional7/); expect(took).toBeLessThan(15000);
  for (const u of [null, owner]) { await as(u); expect(await says(() => db.query(`select coach_private.child_names('${academy}')`))).toMatch(/permission denied/); }
});
