// Names again, and class words for guests: supabase/candidates/202612231997_v6_names_and_class_words.sql on a DISPOSABLE in-memory database. Fictional names only. V6-R-26, AGENTS.md A8, P280, P125 24 Dec 2026.
// With 202612231998_v6_names_begin.sql (a word that starts with the name) on top; NAMES3_RED=1 leaves that one out.
// NAMES2_RED=1 runs it without either file, to show what the database answers today. WRITE_CLASS_WORDS=1 writes the word list of the app into the file.
import { readFileSync, writeFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CLASS_PAIRS, CLASS_WORDS, plainClassName } from '../src/shared/classWords';
import { ENDINGS, ORDINARY, PLAIN_ENGLISH, TAILS, WEEKDAYS, classNameForFamilies, namesAChild } from '../src/shared/childNames';
import { CASES, LEFT_CASES } from './child-names-cases';
import { GUEST_CLASS_BESIDE_CHILDREN, GUEST_CLASS_NAMES } from './class-words-cases';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const RED = process.env.NAMES2_RED === '1', FILE = '202612231997_v6_names_and_class_words', NEXT = '202612231998_v6_names_begin', RED3 = process.env.NAMES3_RED === '1';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, parent, academy, shown, hidden, mira, left, family, child, link] = [1, 2, 11, 31, 32, 21, 22, 51, 52, 81].map(id);
let db: PGlite, token = '';
if (process.env.WRITE_CLASS_WORDS === '1') for (const file of [FILE, NEXT]) { const f = `supabase/candidates/${file}.sql`; let sql = readFileSync(f, 'utf8'); for (const [tag, list] of [['words', CLASS_WORDS.join(' ')], ['pairs', CLASS_PAIRS.join(',')], ['endings', ENDINGS.join(' ')], ['days', WEEKDAYS.join(' ')], ['tails', TAILS.join(' ')], ['ordinary', ORDINARY.join(' ')], ['english', PLAIN_ENGLISH.join(' ')]]) sql = sql.replace(new RegExp(`\\$${tag}\\$[^$]*\\$${tag}\\$`), () => `$${tag}$${list}$${tag}$`); writeFileSync(f, sql); }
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
    '202612231000_content_library', '202612231300_v6_profile', '202612171200_staff_coach_access', '202612231920_v6_owner_review', '202612231930_v6_child_names', '202612231940_v6_private_words', '202612231960_v6_class_names_for_families', '202612231970_v6_plan_names', '202612232120_v6_parent_page', '202612232160_v6_guest_page_only_shown', '202612231991_v6_one_name_rule']) await run(f);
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
  if (!RED) for (const file of RED3 ? [FILE, FILE] : [FILE, FILE, NEXT, NEXT]) { await db.exec('reset role'); await run(file); } // twice: re-runnable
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
  await as(owner); const mine = await one('select public.v6_page_extra()');
  return [...page.timings.map((t: { label: string }) => t.label), ...list.map(b => b.name), ...byRef.map(b => b.name), ...mine.classes.map((c: { name: string }) => c.name)] as string[];
};
describe('a guest reads a class name only when it is made of class words', () => {
  it.each(['अदितीचा वर्ग', 'Anne-Marie class', 'Xylo batch'])('"%s" is a class group on every door, with no child of that name at the academy', async title => { await called(title); expect(await onThePage()).toEqual(Array(4).fill('Class group')); });
  it.each(['Weekend batch', 'Drawing 5 to 7 yrs', 'सोमवार की कक्षा'])('"%s" keeps its name', async title => { await called(title); expect(await onThePage()).toEqual(Array(4).fill(title)); });
  // Not with a child called Clay: then the page itself goes off, because it teaches clay modelling.
  it.each(GUEST_CLASS_BESIDE_CHILDREN.filter(c => c[1].length && !c[1][0].startsWith('Clay ')))('"%s" beside %j, one of them there and one left: %s', async (title, names, yes) => {
    for (const [i, n] of names.entries()) await root(`insert into public.students(id,academy_id,name,archived_at) values ('${id(300 + i)}','${academy}','${n}',${i === names.length - 1 ? 'now()' : 'null'})`); await called(title); expect(await onThePage()).toEqual(Array(4).fill(yes ? title : 'Class group'));
  });
  it('the coach keeps the name', async () => { await called('Xylo batch'); await as(owner); expect(await one('select name from public.batches where id=$1', [shown])).toBe('Xylo batch'); });
  it('a phone number made of allowed numbers is still not shown', async () => { await called('Class 98 76 54 32 10'); expect(await onThePage()).toEqual(Array(4).fill('Class group')); });
});
it.skipIf(RED)('the list and the rule for class names are the same in the app', async () => {
  await root(''); expect(await one<string[]>('select coach_private.class_words()')).toEqual(CLASS_WORDS); expect(await one<string[]>('select coach_private.class_pairs()')).toEqual(CLASS_PAIRS); expect(await one<string[]>('select coach_private.name_endings()')).toEqual(ENDINGS); expect(await one<string[]>('select coach_private.name_weekdays()')).toEqual(WEEKDAYS);
  if (!RED3) for (const [f, list] of [['name_tails', TAILS], ['ordinary_words', ORDINARY], ['plain_english', PLAIN_ENGLISH]] as const) expect(await one<string[]>(`select coach_private.${f}()`)).toEqual(list);
  const names = GUEST_CLASS_NAMES.map(c => c[0]), said = (await db.query<{ k: boolean }>('select coach_private.plain_class_name(t) k from unnest($1::text[]) with ordinality u(t, i) order by i', [names])).rows.map(r => r.k);
  expect(said).toEqual(names.map(plainClassName));
});
describe('one name in its normal spellings', () => {
  it('every case is judged as the app judges it', async () => {
    await root(''); const wrong: string[] = [];
    for (const [text, kids, own, yes] of CASES) if (await one<boolean>('select coach_private.text_names_child($1,$2::text[],$3)', [text, kids, own ?? null]) !== yes) wrong.push(`${text} | ${kids}`);
    expect(wrong).toEqual([]);
  });
  it('a child who has left: only a word with a capital', async () => {
    await root(''); const wrong: string[] = [];
    for (const [text, kids, yes] of LEFT_CASES) if (await one<boolean>('select coach_private.text_names_child($1,$2::text[],null)', [text, kids.map(k => `\u0002${k}`)]) !== yes) wrong.push(`${text} | ${kids}`);
    expect(wrong).toEqual([]);
  });
  // MIXES=2000 for the long run; 500 keep the whole suite inside its 12 minutes.
  it.skipIf(RED)('mixes of names, accents, scripts and marks, with children who have left', async () => {
    await root(''); let seed = 7; const pick = <T>(a: readonly T[]) => a[(seed = (seed * 1103515245 + 12345) % 2147483648) % a.length];
    const names = ['Sai Ram', 'Mary Ann', 'Annemarie', 'अदिति', 'ऋषि', 'ज़ोया', 'അരുൺ', 'ईशा', 'ईशान', 'ઈશા', 'ઈશાન', 'रिया', 'సీతా', 'రియా', 'రియాన్', 'सई', 'यश', 'परी', 'राज', 'सीते', 'साईं', 'ॲलिस', 'ધ્રુવ', 'મણી', 'Sairam', 'Joy Paint', 'فاطمہ', 'علی رضا', 'דוד', '王小明', 'ნინო', 'मनन', 'दिनकर', 'राजन', 'रवि', 'सीता', 'Goodwin', 'ઓમ', 'ওম', 'ਓਮ', 'രവി', 'Om', 'S. Anand', 'Zoë', 'Mira S', 'Mira K', 'José Rao', 'An', 'Will', 'मीरा', 'मी', 'आरव', 'आरवी', 'मीरा S', 'राम', 'கபீர்', 'ஆரவ்', 'ஆரவி', 'Anne-Marie', 'May', 'Sat Rao', 'કબીર', 'Aarav Dev', 'Dev', 'Dev Rao', 'Rao Dev', 'मीरा देव', 'देव', 'Riya Class 4', 'New Batch', 'Mira Will', 'மீரா', 'Li-Wei', 'O’Neil', 'D’Souza A', 'Нина', 'Μαρία', 'فاطمة', 'İpek', 'Straße', 'A B C'], bits = [...names, 'Sairam', 'maryann', 'Anne-Marie', 'अदितीचा', 'ऋषीला', 'जोया', 'അരുണിന്റെ', 'ईशाने', 'ઈશાને', 'ઈશાનને', 'రియాను', 'सईसाठी', 'यशसाठी', 'सीतेसोबत', 'परीक्षा', 'राजा', 'राज्य', 'राजसाठी', 'साई', 'अॅलिस', 'ધ્રુવે', 'sai', 'ram', 'good', 'joy', 'paint', 'roses', 'मन', 'नहीं', 'दिन', 'राज', 'रविवारी', 'रविवार', 'सीतेने', 'सीते', 'good', 'win', 'Good', 'ઓમને', 'ওমের', 'ਓਮਨੂੰ', 'Ka\u034fbir', 'साई', 'रामने', 'علی', 'رضا', 'om', 'ANAND', 'zoe', 'was', 'will', 'an', 'में', 'मीराने', 'आरवको', 'मीराच्या', 'रामाला', 'मीठा', 'கபீரின்', 'ஆரவிக்கு', 'ஆரவ்வுக்கு', 'Annemarie', 'Wed 5 May', 'Sat, 3 Jan', 'may', '-', 'Anne - Marie', 'आर\u200dव', 'the', 'his', 'Mira’s', "Om's", 'Oms', 'A.b.c', 'mira', '😀', 'jose', 'Neil', 'souza'], ends = [' ', ' ', ' ', ', ', '. ', '.', ' - ', ' & ', '; ', '। ', '-', '\n', '\u00a0', '/', '\u200b '];
    const mixes = Array.from({ length: Number(process.env.MIXES ?? 500) }, () => ({ text: pick(['', '', '', 'Class update: ', 'Holiday: ', ' Reminder:']) + Array.from({ length: 1 + (seed % 5) }, () => pick(bits) + pick(ends)).join(''), names: [pick(names), pick(names), pick(names)], left: [seed % 3 === 0, seed % 5 === 0, seed % 2 === 0], own: pick([null, ...names]) })), differ: string[] = [];
    const sql = (await db.query<{ k: boolean }>(`select coach_private.text_names_child(x->>'text', array(select jsonb_array_elements_text(x->'names')), x->>'own') k from jsonb_array_elements($1::jsonb) with ordinality u(x,i) order by i`, [JSON.stringify(mixes.map(m => ({ ...m, names: m.names.map((n, i) => (m.left[i] ? `\u0002${n}` : n)) })))])).rows.map(r => r.k);
    mixes.forEach((m, i) => { if (namesAChild(m.text, m.names.map((name, i) => ({ name, left: m.left[i] })), m.own) !== sql[i]) differ.push(JSON.stringify({ ...m, sql: sql[i] })); });
    expect(differ).toEqual([]);
  });
  it.each([['अदिति', 'अदितीचा वर्ग'], ['ज़ोया', 'जोया की कक्षा'], ['Annemarie', 'Anne-Marie class'], ['Mary Ann', 'Maryann group'], ['अरुण', 'Clay for अरुण'], ['सई', 'सईचं घर'], ['સીતા', 'સીતેનું ઘર']])('child %s: families do not read "%s"', async (name, title) => {
    await kid(name); await called(title); await root(''); expect(await one('select coach_private.class_name_for_families($1,$2)', [academy, title])).toBe('Your class'); expect(classNameForFamilies(title, [name])).toBe('your class');
  });
});
describe('a child who has left, at the doors', () => {
  const say = async (t: string) => { await as(owner); return says(() => db.query('select public.post_batch_announcement($1,$2)', [shown, t])); };
  it('"a joy to teach" and "paint roses" may be written; the name may not', async () => {
    await kid('Joy Paint', true); expect([await say('This class is a joy to teach.'), await say('We paint roses on Friday.')]).toEqual(['', '']); expect(await say('Joy left us her brushes.')).toMatch(/cannot name a child/);
  });
  it('for a child who is there, a small letter counts as before', async () => { await kid('Kabir'); expect(await say('kabir and all, bring aprons.')).toMatch(/cannot name a child/); });
  it('the name in a script without capitals counts, in a class name too', async () => { await kid('فاطمہ', true); expect(await say('فاطمہ نے گایا')).toMatch(/cannot name a child/); await root(''); expect(await one('select coach_private.class_name_for_families($1,$2)', [academy, 'فاطمہ کی کلاس'])).toBe('Your class'); });
  it('the name in another script counts', async () => { await kid('कबीर', true); expect(await say('कबीरकी कक्षा')).toMatch(/cannot name a child/); expect(namesAChild('कबीरकी कक्षा', [{ name: 'कबीर', left: true }])).toBe(true); });
});
it.skipIf(RED || RED3)('a long Hindi message to an academy of Hindi names is judged well inside the 8 seconds a call may take', async () => {
  await root(''); const said = 'आज हमने मिट्टी से छोटे कटोरे बनाए और रंग भरे '.repeat(15), kids = Array.from({ length: 400 }, (_, i) => ['कबीर', 'मीरा', 'आरव', 'रवि', 'सीता', 'अनु', 'हर्ष', 'बादल'][i % 8] + 'कखगघचछजझ'[i % 7] + 'टठडढणतथदध'[i % 9]), at = Date.now();
  expect(await one('select coach_private.names_beyond($1,$2::text[],$3::text[])', [said, kids, ['ओम', 'जय']])).toBe(false); const took = Date.now() - at; console.log('150 Hindi words, 400 children, two families, ms:', took); expect(took).toBeLessThan(4000);
});
it('is quick with 500 children and 30 classes on the page; the helpers are private', async () => {
  await root(`set session_replication_role = replica; insert into public.students(academy_id,name) select '${academy}','Fictional' || g || ' Surname' || g from generate_series(1,500) g; insert into public.batches(academy_id,name,show_on_page) select '${academy}',case when g = 7 then 'Fictional7 and friends' else 'Batch ' || g end, true from generate_series(1,30) g;
    insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) select b.academy_id,b.id,now()+interval '1 day'+(d||' hours')::interval,now()+interval '1 day'+((d+1)||' hours')::interval from public.batches b, generate_series(1,8) d where b.show_on_page; set session_replication_role = origin;`);
  await as(null); const took: Record<string, number> = {};
  if (RED) { const at = Date.now(); await root(''); await db.query(`select coach_private.class_name_for_families('${academy}', name) from public.batches`); console.log('30 family names, before, ms:', Date.now() - at); await as(null); }
  for (const f of ['public_coach_page_v2', 'get_shared_page_batches', 'get_page_batches_by_ref']) { const at = Date.now(); expect(JSON.stringify(await one(`select public.${f}($1)`, [token]))).not.toMatch(/Fictional7/); took[f] = Date.now() - at; }
  console.log('500 children, ms:', JSON.stringify(took)); if (RED) return;
  expect(Math.max(...Object.values(took))).toBeLessThan(4000);
  await root(''); const long = 'We shaped small bowls and painted them with care today. '.repeat(18); let at = Date.now();
  expect(await one(`select coach_private.text_names_child($1, coach_private.child_names('${academy}'))`, [long])).toBe(false); const message = Date.now() - at; at = Date.now();
  await db.query(`select coach_private.class_name_for_families('${academy}', name) from (select name from public.batches limit 5) b`); console.log('a message of 1,000 letters, ms:', message, '5 class names for families, ms:', Date.now() - at); expect(message).toBeLessThan(3000);
  for (const u of [null, owner]) { await as(u); for (const q of [`coach_private.child_names('${academy}')`, 'coach_private.class_words()', 'coach_private.class_pairs()', ...(RED3 ? [] : ['coach_private.ordinary_words()', `coach_private.name_form('x','y')`, `coach_private.name_low_runs('{}')`]), 'coach_private.name_weekdays()', `coach_private.name_tidy('x')`, `coach_private.name_caseless('x')`, `coach_private.name_capital('x')`, `coach_private.plain_class_name('x')`, `coach_private.page_class_names('${owner}')`, `coach_private.name_canon('x')`, `coach_private.name_shut('x')`]) expect(await says(() => db.query(`select ${q}`)), q).toMatch(/permission denied/); }
});
