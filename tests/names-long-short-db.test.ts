// "Reehan" in a text for Mira's parent, beside a Rehan: the database itself asks, on every way to a parent, also when the app on the phone missed it (QA-DEF-15162; V6-R-27, AGENTS.md A8).
// supabase/candidates/202612291000_v66_names_long_short.sql on a DISPOSABLE in-memory database. Fictional names only. LONG_RED=1 runs it without that file.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { academy, hidden, link, mira, namesDatabase, owner, parent, shown } from './support/namesDatabase';
import { academy as house, id as v66Id, mira as v66Mira, miraLink, owner as v66Owner, parent as v66Parent, s2, v66World } from './v66-database';

const FILE = '202612291000_v66_names_long_short', RED = process.env.LONG_RED === '1', sql = () => readFileSync(`supabase/candidates/${FILE}.sql`, 'utf8');
const BEFORE = ['202612070600_staff_coach_attendance_writes', '202612231950_v6_rename_student', '202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands', '202612253500_v6_names_shared', '202612253600_v6_own_name_endings', '202612253700_v6_names_particles', '202612254300_v6_few_questions', '202612232010_v6_publish_leaves_old_text_out', '202612232140_v6_enquiry_limits', '202612252400_v6_old_text_answers_nobody', '202612252800_v6_page_called', '202612254100_v6_page_address', '202612254120_v6_page_own_name_stays', '202612254400_v6_question_openings', '202612254410_v6_fewer_patterns', '202612254450_v6_guesses_counted'];
let db: PGlite, key = 30000;
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
beforeAll(async () => { ({ db } = await namesDatabase([...BEFORE, ...(RED ? [] : [FILE, FILE])])); }, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const one = async (q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0];
const fails = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
const kid = async (name: string, batch = shown, home = academy) => { const k = id(key++); await db.exec('reset role'); await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [k, home, name]); if (home === academy) await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [home, k, batch]); return k; };
const check = async (said: string, others: string[], owns: string[] = []) => (await db.query<{ certain: boolean; ask: string[] }>('select certain, ask from coach_private.name_check($1,$2,$3)', [said, others, owns])).rows[0];
const ASKS = /^P0409 .*may be a child's name/;
const answer = (said: string, words: string[], to: string) => fails('select public.v6_ordinary_words($1,$2,$3::text[])', [to, said, words]);

describe('the rule: a vowel written long or short is one name, and only a question', () => {
  it.each([
    ['Reehan did well', ['Rehan Khan'], ['Reehan']], ['reehan did well', ['Rehan Khan'], ['reehan']], ['REEHAN did well', ['Rehan'], ['REEHAN']], ['Reehaan did well', ['Rehan'], ['Reehaan']], ['Rehan did well', ['Reehan Khan'], ['Rehan']],
    ["Reehan's turn", ['Rehan'], ['Reehan']], ['Reehanji sang', ['Rehan'], ['Reehanji']], ['Reehans turn', ['Rehan'], ['Reehans']], ['Ree\u200Bhan sang', ['Rehan'], ['Reehan']], ['Deev sang', ['Dev Rao'], ['Deev']], ['Mr Khaan sang', ['Rehan Khan'], ['Khaan']],
    ['Roohan sang', ['Rohan'], ['Roohan']], ['Neel sang', ['Neil'], ['Neel']], ['Eesha sang', ['Esha'], ['Eesha']], ['Well done, Reehan and Deev', ['Rehan', 'Dev'], ['Reehan', 'Deev']],
  ] as [string, string[], string[]][])('%s, beside %j: asked', async (said, others, ask) => { expect(await check(said, others)).toEqual({ certain: false, ask }); });
  it('a clear name stays refused', async () => { expect(await check('Rehan and Reehan sang', ['Rehan'])).toEqual({ certain: true, ask: [] }); });
  it.each([
    ['We have been there, keep to the beat', ['Ben Roy', 'Kep']], ['Meet me when they have seen it', ['Met Rao', 'Sen']], ['They met and get a jet, nor her heir', ['Meet', 'Geet', 'Jeet', 'Noor', 'Heer']], ['We need a good book and a room in school', ['Ned', 'God', 'Bok', 'Rom', 'Schol']],
    ['Pretend the shell will remain on the shelf', ['Preet', 'Sheel', 'Reema']], ['Rohan sang', ['Rehan']], ['Red paint', ['Reehan']],
  ] as [string, string[]][])('everyday words go: %s, beside %j', async (said, others) => { expect(await check(said, others)).toEqual({ certain: false, ask: [] }); });
  it('this child\u2019s own name in another spelling goes, but not when it explains less than the other child\u2019s', async () => {
    expect(await check('Reehan sang', ['Dev'], ['Rehan Khan'])).toEqual({ certain: false, ask: [] }); expect(await check('Reehanji sang', ['Reehana'], ['Rehan'])).toEqual({ certain: false, ask: [] });
    expect((await check('Reehan sang', ['Rehan'], ['Reha'])).ask).toEqual(['Reehan']); expect((await check('Reehan sang', ['Rehan Das'], ['Mira Shah'])).ask).toEqual(['Reehan']);
  });
  it('an archived child: only with a capital, as in the older rule', async () => { expect((await check('Reehan sang', ['\u0002Rehan'])).ask).toEqual(['Reehan']); expect((await check('reehan sang', ['\u0002Rehan'])).ask).toEqual([]); });
  it('what was asked about before is asked about still, each word once', async () => { expect((await check('Rehaan, Reehan and Kabeer', ['Rehan', 'Kabir'])).ask.sort()).toEqual(['Kabeer', 'Reehan', 'Rehaan']); });
});

describe('every way to a parent: stopped, no name in the answer, free after the coach\u2019s own answer for this text', () => {
  const text = 'We danced with Reehan', saved = (o: string, kind: string) => fails(`select public.save_observation($1,$2,0,$3,null,$4,array[$5]::uuid[],$6,'recorded')`, [academy, o, shown, kind, mira, text]);
  it('the private conversation', async () => {
    await kid('Rehan Khan'); await as(owner); const send = () => fails('select public.send_family_message($1,$2)', [link, text]), r = await send(); expect(r).toMatch(ASKS); expect(r).not.toMatch(/r+e+han/i);
    expect(await one('select public.v6_message_words_to_ask($1,$2)', [link, text])).toEqual(['Reehan']); expect(await answer(text, ['Reehan'], academy)).toBe(''); expect(await send()).toMatch(ASKS); expect(await answer(text, ['Reehan'], link)).toBe(''); expect(await send()).toBe('');
  });
  it('a message to a class, also with the older function', async () => {
    await kid('Rehan Khan'); await as(owner); const send = (t = text) => fails('select public.post_batch_announcement($1,$2)', [shown, t]), r = await send(); expect(r).toMatch(ASKS); expect(r).not.toMatch(/r+e+han/i);
    expect(await one('select public.v6_words_to_ask($1,null,$2)', [shown, text])).toEqual(['Reehan']); await answer(text, ['Reehan'], academy); expect(await send()).toBe(''); expect(await send(`${text} again`)).toMatch(ASKS);
  });
  it('a note and its feedback, for one child and for the class', async () => {
    await kid('Rehan Khan'); await as(owner); for (const [kind, to] of [['student', mira], ['batch', academy]]) {
      const o = id(key++), queue = () => fails('select public.queue_parent_feedback($1,$2,1,$2,array[$3]::uuid[],$4::uuid[])', [academy, o, mira, []]);
      expect(await saved(o, kind)).toMatch(ASKS); await answer(text, ['Reehan'], to); expect(await saved(o, kind)).toBe('');
      await db.exec('reset role; delete from coach_private.name_answers'); await as(owner); expect(await queue()).toMatch(ASKS); await answer(text, ['Reehan'], to); expect(await queue()).toBe('');
    }
  });
  it('a child\u2019s card', async () => {
    await kid('Rehan Khan'); await as(owner); await db.exec('reset role'); const approve = (idea: string) => fails(`insert into public.child_cards(academy_id,student_id,month,status,signature,idea,card_text,approved_by,approved_at) values ($1,$2,'2026-11','approved','s1',$3,'A good month',$4,now())`, [academy, mira, idea, owner]);
    const r = await approve(text); expect(r).toMatch(ASKS); expect(r).not.toMatch(/r+e+han/i); expect(await approve('Dance at home')).toBe('');
  });
  it('the answer does not open a clear name, nor count for another person', async () => {
    await kid('Rehan Khan'); await as(owner); await answer('Rehan ran', ['Rehan'], academy); expect(await fails('select public.post_batch_announcement($1,$2)', [shown, 'Rehan ran'])).toMatch(/^22023/);
    await as(parent); await answer(text, ['Reehan'], academy); await as(owner); expect(await fails('select public.post_batch_announcement($1,$2)', [shown, text])).toMatch(ASKS);
  });
  it('an invited coach: a child of a class they do not see is stopped too, and the answer names nobody', async () => {
    await kid('Rehan Khan', hidden); await as(owner); await db.query('select public.grant_staff_role($1,$2,$3,$4::uuid[])', [academy, 'p@example.test', 'coach', [shown]]); await as(parent);
    const o = id(key++), r = await saved(o, 'student'); expect(r).toMatch(ASKS); expect(r).not.toMatch(/r+e+han/i); await answer(text, ['Reehan'], mira); expect(await saved(o, 'student')).toBe('');
  });
  it('a child of another academy stops nothing and is not told', async () => {
    const far = id(key++); await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'far@example.test',now(),false)`, [far]); await db.query(`insert into public.academies(id,owner_id,name) values ($1,$1,'Second House')`, [far]); await kid('Rehan Khan', shown, far);
    await as(owner); expect(await one('select public.v6_words_to_ask($1,null,$2)', [shown, text])).toEqual([]); expect(await fails('select public.post_batch_announcement($1,$2)', [shown, text])).toBe('');
  });
});

describe('a picture for a parent', () => {
  it('the caption: stopped, then sent with the answer; an activity with such a word stays off the card', async () => {
    const w = await v66World(); try {
      // The live files of that database hold this file already, before the V6.6 functions: it runs again after them, as on the hosted project.
      if (!RED) { await w.root(); await w.db.exec(sql()); }
      await w.db.exec('begin'); const [capture, media, share] = [1, 2, 3].map(v66Id), text = 'Mixed green with Deev', bytes = 1234;
      await w.as(v66Parent); expect(await w.fn('parent_media_choices', { p_link: miraLink, p_photos: true, p_videos: true, p_sharing: true, p_ai_notes: false })).toBe(''); await w.as(v66Owner);
      await w.fn('save_capture', { p_capture: { id: capture, academy: house, session: s2, mode: 'photo', purpose: 'class', title: 'Green', words: 'Mixed green', activity_key: 'own:deevs game', activity_name: 'Deev\u2019s colour game', students: [v66Mira] }, p_lines: [], p_skills: [], p_reflections: [] });
      const path = await w.fn<string>('prepare_moment_picture', { p_capture: capture, p_media: media, p_student: v66Mira, p_bytes: bytes }); await w.call('insert into storage.objects(bucket_id, name, metadata) values ($1, $2, $3::jsonb)', ['parentplus-class-media', path, JSON.stringify({ mimetype: 'image/jpeg', size: bytes })]);
      const send = () => w.fn('share_moment_picture', { p_request: share, p_capture: capture, p_media: media, p_student: v66Mira, p_caption: text });
      expect(await send()).toBe('P0409:'); expect(await w.rows('select 1 from public.parent_feedback_handoffs')).toEqual([]);
      await w.call('select public.v6_ordinary_words($1,$2,$3::text[])', [v66Mira, text, ['Deev']]); expect(await send()).toMatchObject({ id: share, parents: 1 });
      expect(await w.rows(`select snapshot -> 'moment' -> 'activity' a, snapshot ->> 'note' n from public.parent_feedback_handoffs`)).toEqual([{ a: null, n: text }]);
    } finally { await w.db.close(); }
  }, 240_000);
});

describe('the file', () => {
  const list = () => db.query<{ f: string; h: string }>(`select p.oid::regprocedure::text f, md5(pg_get_functiondef(p.oid)) h from pg_proc p where pronamespace::regnamespace::text in ('coach_private', 'public') and prokind = 'f' order by 1`);
  it('nobody signed in or anonymous may call the new function, and it changes one function that was there', async () => {
    expect(await one(`select count(*)::int from information_schema.routine_privileges where routine_name = 'name_longs' and grantee in ('anon','authenticated','PUBLIC')`)).toBe(0); expect(await one(`select count(*)::int from pg_proc where proname = 'name_longs' and not prosecdef and proconfig::text like '%search_path=%'`)).toBe(1);
  });
  it('stops as a whole on a database that is not as tested', async () => {
    await db.exec("create or replace function coach_private.name_key(t text) returns text language sql immutable set search_path = '' as $$ select lower(t) $$"); const was = (await list()).rows; await db.exec('savepoint x'); await expect(db.exec(sql())).rejects.toThrow(/not as/); await db.exec('rollback to savepoint x'); expect((await list()).rows).toEqual(was);
  });
  it('the way back leaves the rule of 202612253700, and the file goes on again', async () => {
    const back = readFileSync(`supabase/candidates/${FILE}.down.txt`, 'utf8').replace(/^(begin|commit);$/gm, ''), now = (await list()).rows; await db.exec(back);
    expect(await one(`select md5(prosrc) from pg_proc where proname = 'name_check'`)).toBe('904d103ec418045827259655a4c2c4bb'); expect(await check('Reehan sang', ['Rehan'])).toEqual({ certain: false, ask: [] }); expect(await one(`select to_regprocedure('coach_private.name_longs(text[],text[],text[],text[])')::text`)).toBeNull();
    await db.exec(sql()); expect((await list()).rows).toEqual(now);
  });
});
