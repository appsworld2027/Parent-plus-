// W3.1 (8.02, 8.05, 8.06, 8.07, 8.09, 8.13, 10.12, 16.07; D-V4P-03 slug, D-V4P-13 coach photo): page v2 on a DISPOSABLE in-memory database
// (PGlite) only. Validates supabase/candidates/202612141829_coach_page_v2_a.sql and _b.sql on top of W3.0 (1825-1827) and the count rule (1828).
// NOT APPLIED to any hosted project. Fictional data only. Every new public field: saved to the draft, validated by publish (all-or-nothing,
// field errors), copied to the snapshot, re-checked on a roster change, read by public_coach_page_v2 from the snapshot only.
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { ROSTER } from './coachpage-cases';
import { l5Candidates } from './coachpage-candidates';
import { slugNamesLearner } from '../../src/coachpage/pageV2';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival, other] = [1, 2, 3].map(id);
const [academy, rivalAcademy, shown, hidden, rivalBatch] = [11, 12, 31, 32, 33].map(id);
const CHAIN = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4',
  '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c'];
const BASE_COUNT = 17; // the V4 chain plus the persona; the rest are W3.0 (sealed parts) and this lane's candidates
const v1 = ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', ''];
const V2 = { slug: 'fictional-clay', experience: 'Teaching clay since 2019', qualifications: 'BFA in sculpture', philosophy: 'Play first, skills follow.',
  teaching_modes: ['offline', 'home'], programmes: [{ name: 'Clay basics', outcomes: ['Pinch pots', 'Coil shapes'] }], contact_channels: ['whatsapp'] };
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
async function call(sql: string, args: unknown[] = []) { try { return { rows: (await db.query<any>(sql, args)).rows, error: '' }; } catch (e: any) { return { rows: [], error: `${e.code ?? ''} ${e.message}` }; } }
const save = (u: string, v: object = V2) => as(u).then(() => call('select public.save_coach_page_v2($1::jsonb) p', [JSON.stringify(v)]));
const publish = async (u: string) => { await as(u); return (await one('select public.publish_coach_page() p')).p; };
const mine = async (u: string) => { await as(u); return (await one('select public.get_my_coach_page() p')).p; };
const guest = async (ref: string | null) => { await as(null); return (await one('select public.public_coach_page_v2($1) p', [ref])).p; };
const tokenOf = async (u: string) => { await db.exec('reset role'); return (await one('select token from public.coach_pages where user_id = $1', [u]))?.token ?? null; };
const session = (b: string, a: string, at: string, mins = 60, status = 'scheduled') =>
  db.query(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at,status) values ($1,$2,$3::timestamptz,$3::timestamptz + make_interval(mins => $4),$5)`, [a, b, at, mins, status]);
const soon = (days: number, hhmm: string) => { const d = new Date(Date.now() + days * 86400000); return `${d.toISOString().slice(0, 10)}T${hhmm}:00+05:30`; };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of CHAIN.slice(0, BASE_COUNT)) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [rival, 'r'], [other, 'o']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  for (const u of [coach, rival, other]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional R')`, [academy, coach, rivalAcademy, rival]);
  for (const [i, n] of ROSTER.entries()) await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [id(100 + i), academy, n]);
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$4,'Fictional Pots',4),($2,$4,'Fictional Hidden',4),($3,$5,'Rival Pots',4)`, [shown, hidden, rivalBatch, academy, rivalAcademy]);
  for (const s of ROSTER.slice(0, 3).map((_, i) => id(100 + i))) await db.query(`insert into public.enrolments(academy_id,student_id,batch_id) values ($1,$2,$3)`, [academy, s, shown]).catch(() => undefined);
  await db.query(`insert into public.coach_persona(user_id,theme_key,expertise) values ($1,'mint','{drawing}')`, [coach]);
  for (const f of CHAIN.slice(BASE_COUNT)) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  await as(coach); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', v1);
  await as(rival); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', v1);
}, 120000);
afterAll(async () => { await db?.close(); });

describe('8.05 / 8.06 / 8.09 / 10.12 v2 fields: draft only until publish', () => {
  it('saving v2 on an unpublished page writes the draft; nothing is public', async () => {
    expect((await save(coach)).error).toBe('');
    const m = await mine(coach); expect(m.v2).toMatchObject({ slug: 'fictional-clay', experience: V2.experience, teaching_modes: V2.teaching_modes, programmes: V2.programmes, contact_channels: ['whatsapp'] });
    expect(await guest('fictional-clay')).toBeNull();
  });
  it('publish copies v1 and v2 into the snapshot; guests read it by slug and by token, with theme and pack from the persona', async () => {
    const r = await publish(coach); expect(r).toMatchObject({ published: true, version: 1 });
    const g = await guest('fictional-clay');
    expect(g).toMatchObject({ coach_name: 'Fictional Coach', activity: v1[0], experience: V2.experience, qualifications: V2.qualifications, philosophy: V2.philosophy,
      teaching_modes: V2.teaching_modes, programmes: V2.programmes, contact_channels: ['whatsapp'], slug: 'fictional-clay', theme_key: 'mint', pack: 'drawing', photo_path: null });
    expect(await guest(r.token)).toEqual(g);
    // P137 LOW: the slug response never carries the unlisted token.
    expect(JSON.stringify(g)).not.toContain(r.token); expect(g).not.toHaveProperty('request_ref');
    expect(await guest('FICTIONAL-CLAY')).toEqual(g);
  });
  it('a later save does not reach guests until the next publish (8.13: text changes only on publish)', async () => {
    expect((await save(coach, { ...V2, experience: 'Teaching clay and paint since 2019' })).error).toBe('');
    expect((await guest('fictional-clay')).experience).toBe(V2.experience);
    expect((await mine(coach)).unpublished_changes).toBe(true);
    await publish(coach); expect((await guest('fictional-clay')).experience).toMatch(/paint/);
  });
  it('empty optional fields are stored as empty and returned empty (the page hides them)', async () => {
    expect((await save(coach, { ...V2, qualifications: '', philosophy: '' })).error).toBe(''); await publish(coach);
    expect(await guest('fictional-clay')).toMatchObject({ qualifications: '', philosophy: '' });
    await save(coach); await publish(coach);
  });
  it('structural limits are enforced by the database: unknown modes or channels, too many programmes or outcomes, long text', async () => {
    for (const bad of [{ teaching_modes: ['studio'] }, { contact_channels: ['email'] }, { programmes: Array.from({ length: 7 }, () => ({ name: 'Clay', outcomes: [] })) },
      { programmes: [{ name: 'Clay', outcomes: ['a', 'b', 'c', 'd', 'e', 'f'] }] }, { programmes: [{ name: '', outcomes: [] }] }, { experience: 'x'.repeat(301) }, { slug: 'Bad Slug' }, { slug: 'admin' }])
      expect((await save(coach, { ...V2, ...bad })).error).toMatch(/22023|23514/);
  });
});

describe('publish validates every v2 field, all-or-nothing, with field errors', () => {
  const refuse = async (patch: object) => { expect((await save(coach, { ...V2, ...patch })).error).toBe(''); const before = await guest('fictional-clay'); const r = await publish(coach);
    expect(r.published).toBe(false); expect(await guest('fictional-clay')).toEqual(before); await save(coach); return r.field_errors; };
  it('a child name in Experience', async () => expect(await refuse({ experience: 'Kabir started with me in 2019' })).toEqual({ experience: expect.stringMatching(/children/) }));
  it('a child name in one programme outcome marks only that outcome', async () =>
    expect(await refuse({ programmes: [{ name: 'Clay basics', outcomes: ['Pinch pots', 'Riya’s coil pot'] }] })).toEqual({ 'programmes.0.outcomes.1': expect.stringMatching(/children/) }));
  it('a bare count of learners in Qualifications (L9 count rule)', async () => expect(Object.keys(await refuse({ qualifications: '25 students learn with me' }))).toEqual(['qualifications']));
  it('a landmark in Philosophy', async () => expect(Object.keys(await refuse({ philosophy: 'We meet near the big temple' }))).toEqual(['philosophy']));
  it('a phone number cut across About (v1) and Experience (v2) marks both', async () => {
    await as(coach); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', [v1[0], 'Weekend clay classes, call 98765 for details please.', v1[2], v1[3], v1[4]]);
    const e = await refuse({ experience: '43210 after six' }); expect(Object.keys(e).sort()).toEqual(['about', 'experience']);
    await as(coach); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', v1);
  });
  it('a slug that names a child or carries contact details is refused at publish', async () => {
    expect(await refuse({ slug: 'kabir-clay' })).toEqual({ slug: expect.stringMatching(/children/) });
    expect(Object.keys(await refuse({ slug: 'insta-clay' }))).toEqual(['slug']);
  });
});

describe('D-V4P-03 slug: unique, served only while published', () => {
  it('another coach cannot take a slug already used (draft or published)', async () => {
    const r = await save(rival, { ...V2, slug: 'fictional-clay' }); expect(r.error).toMatch(/23505/);
    expect((await save(rival, { ...V2, slug: 'rival-clay' })).error).toBe('');
  });
  it('an unpublished coach page is never served by slug, and drafts are never served', async () => {
    expect(await guest('rival-clay')).toBeNull();
    await publish(rival); expect((await guest('rival-clay')).slug).toBe('rival-clay');
    await as(rival); await db.query('select public.unpublish_coach_page()'); expect(await guest('rival-clay')).toBeNull();
  });
  it('changing the slug moves the link only on publish; the old slug then stops working', async () => {
    await save(coach, { ...V2, slug: 'fictional-clay-2' }); expect(await guest('fictional-clay-2')).toBeNull(); expect(await guest('fictional-clay')).not.toBeNull();
    await publish(coach); expect(await guest('fictional-clay-2')).not.toBeNull(); expect(await guest('fictional-clay')).toBeNull();
    await save(coach); await publish(coach);
  });
  it('unknown, malformed and null refs return null', async () => { for (const r of [null, '', 'nope-nope', 'a'.repeat(64), '../x', "x' or 1=1"]) expect(await guest(r)).toBeNull(); });
});

describe('8.07 / 8.13 timings: live from batches ticked "show on page"; no child counts; seats only if entered', () => {
  it('no batch is on the page until the coach ticks it', async () => {
    await db.exec('reset role'); await session(shown, academy, soon(2, '10:00')); await session(hidden, academy, soon(3, '11:00'));
    expect((await guest('fictional-clay')).timings).toEqual([]);
  });
  it('a ticked batch shows its upcoming days and times without republishing; seats appear only when the coach enters them', async () => {
    await as(coach); await db.query('select public.set_batch_on_page($1,true,null)', [shown]);
    const t = (await guest('fictional-clay')).timings; expect(t).toHaveLength(1);
    expect(t[0]).toEqual({ label: 'Fictional Pots', day: expect.stringMatching(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/), time: '10:00', minutes: 60, seats: null });
    await as(coach); await db.query('select public.set_batch_on_page($1,true,2)', [shown]); expect((await guest('fictional-clay')).timings[0].seats).toBe(2);
    await db.exec('reset role'); await session(shown, academy, soon(4, '17:30'), 45);
    expect((await guest('fictional-clay')).timings.map((x: any) => x.time).sort()).toEqual(['10:00', '17:30']);
  });
  it('cancelled and past classes are not timings; the payload never carries enrolment or child counts', async () => {
    await db.exec('reset role'); await session(shown, academy, soon(5, '08:00'), 60, 'cancelled'); await session(shown, academy, soon(-3, '07:00'));
    const g = await guest('fictional-clay'); expect(g.timings.map((x: any) => x.time)).not.toContain('08:00'); expect(g.timings.map((x: any) => x.time)).not.toContain('07:00');
    expect(JSON.stringify(g)).not.toMatch(/enrol|count|capacity|student|Aarav|Kabir|Riya/i);
  });
  it('a batch label that names a child is shown as "Class group"', async () => {
    await db.exec('reset role'); await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$2,'Kabir and friends',4)`, [id(34), academy]);
    await session(id(34), academy, soon(6, '16:15')); await as(coach); await db.query('select public.set_batch_on_page($1,true,null)', [id(34)]);
    const t = (await guest('fictional-clay')).timings; expect(t.find((x: any) => x.time === '16:15').label).toBe('Class group'); expect(JSON.stringify(t)).not.toMatch(/Kabir/);
    await as(coach); await db.query('select public.set_batch_on_page($1,false,null)', [id(34)]);
  });
  it('only the batch owner can tick a batch; seats must be 0 to 99', async () => {
    await as(rival); expect((await call('select public.set_batch_on_page($1,true,null)', [shown])).error).toMatch(/42501/);
    await as(coach); expect((await call('select public.set_batch_on_page($1,true,100)', [shown])).error).toMatch(/22023|23514/);
    await as(coach); await db.query('select public.set_batch_on_page($1,false,null)', [shown]); expect((await guest('fictional-clay')).timings).toEqual([]);
    await as(coach); await db.query('select public.set_batch_on_page($1,true,null)', [shown]);
  });
});

describe('D-V4P-13 coach photo: needs the no-children confirmation; published only through the snapshot', () => {
  const folder = async () => (await mine(coach)).photo_folder as string;
  it('P137 M1: the photo folder is an opaque id, not the auth user id', async () => {
    const f = await folder(); expect(f).toMatch(/^[0-9a-f-]{36}$/); expect(f).not.toBe(coach);
  });
  it('refused without the confirmation, outside the coach\'s own opaque folder, or in the auth-id folder', async () => {
    const path = `${await folder()}/photo-1.jpg`;
    await as(coach); expect((await call('select public.set_coach_page_photo($1,false)', [path])).error).toMatch(/22023/);
    await as(coach); expect((await call('select public.set_coach_page_photo($1,true)', [`${coach}/photo.jpg`])).error).toMatch(/22023/);
    const rivalFolder = (await mine(rival)).photo_folder;
    await as(coach); expect((await call('select public.set_coach_page_photo($1,true)', [`${rivalFolder}/photo.jpg`])).error).toMatch(/22023/);
    await as(coach); expect((await call('select public.set_coach_page_photo($1,true)', [`${await folder()}/../x.jpg`])).error).toMatch(/22023/);
  });
  it('with the confirmation it is saved to the draft and reaches guests on publish; clearing it removes it on the next publish', async () => {
    const path = `${await folder()}/photo-1.jpg`;
    await as(coach); await db.query('select public.set_coach_page_photo($1,true)', [path]);
    expect((await guest('fictional-clay')).photo_path).toBeNull(); await publish(coach); expect((await guest('fictional-clay')).photo_path).toBe(path);
    await as(coach); await db.query('select public.set_coach_page_photo(null,false)'); await publish(coach); expect((await guest('fictional-clay')).photo_path).toBeNull();
  });
  it('P137 M1: the bucket is private; guests can read a photo object only while it is the published photo of a shared page', async () => {
    await db.exec('reset role'); expect((await one(`select public from storage.buckets where id = 'coach-photos'`)).public).toBe(false);
    const f = await folder(), live = `${f}/live.jpg`, draft = `${f}/draft.jpg`;
    await db.exec('reset role'); await db.query(`insert into storage.objects(bucket_id,name) values ('coach-photos',$1),('coach-photos',$2)`, [live, draft]);
    const seen = async () => { await as(null); return (await db.query<any>(`select name from storage.objects where bucket_id = 'coach-photos' order by name`)).rows.map(r => r.name); };
    expect(await seen()).toEqual([]);
    await as(coach); await db.query('select public.set_coach_page_photo($1,true)', [live]); expect(await seen()).toEqual([]); // draft only
    await publish(coach); expect(await seen()).toEqual([live]);
    await as(coach); await db.query('select public.unpublish_coach_page()'); expect(await seen()).toEqual([]);
    await as(coach); await db.query('select public.set_coach_page_photo(null,false)'); await publish(coach);
  });
  it('P137 M1: a coach can write only into their own opaque folder', async () => {
    const f = await folder(), other = (await mine(rival)).photo_folder;
    await as(coach); expect((await call(`insert into storage.objects(bucket_id,name) values ('coach-photos',$1)`, [`${f}/mine.jpg`])).error).toBe('');
    await as(coach); expect((await call(`insert into storage.objects(bucket_id,name) values ('coach-photos',$1)`, [`${other}/theirs.jpg`])).error).toMatch(/42501/);
    await as(coach); expect((await call(`insert into storage.objects(bucket_id,name) values ('coach-photos',$1)`, [`${coach}/uid.jpg`])).error).toMatch(/42501/);
  });
});

describe('P137 LOW: the request form works by slug without exposing the token', () => {
  it('batches and a request go through the ref (slug or token); unknown refs get nothing', async () => {
    await as(null); expect(Array.isArray((await one(`select public.get_page_batches_by_ref('fictional-clay') b`)).b)).toBe(true);
    await as(null); expect((await one(`select public.get_page_batches_by_ref('nope-nope') b`)).b).toEqual([]);
    await as(null); const r = await call(`select public.submit_visitor_request_by_ref('fictional-clay','Fictional Child','9876543210','') ok`);
    expect(r.error).toBe(''); expect(r.rows[0].ok).toBe(true);
    await as(null); expect((await call(`select public.submit_visitor_request_by_ref('nope-nope','Fictional Child','9876543210','') ok`)).rows[0]?.ok ?? false).toBe(false);
  });
});

describe('P137 M2: fused or look-alike child names in the slug', () => {
  it('each is refused at publish with the children message (server)', async () => {
    for (const slug of ['meerajo-art', 'dsouza-art', 'kab1r', 'aar4v-clay', 'kabirs-pots']) {
      expect((await save(coach, { ...V2, slug })).error).toBe(''); const r = await publish(coach);
      expect(r.published, slug).toBe(false); expect(r.field_errors.slug, slug).toMatch(/children/);
    }
    await save(coach); await publish(coach);
  });
  it('server and client agree on every slug in the corpus', async () => {
    const corpus = ['kabir2015', 'art-kabir2015', '2015kabir', 'riya7', 'meerajo-art', 'dsouza-art', 'meera-jo', 'kab1r', 'aar4v-clay', 'kabirs-pots', 'r1ya', 'k4b1r-art', 'meerajodsouza', 'kabirdas-poems', 'riyaz-art', 'clay-for-kids', 'art-2026', 'fictional-clay', 'sharma-art', 'jo', 'jo-art'];
    await db.exec('reset role');
    const srv = (await db.query<any>(`select coach_private.slug_names_learner(s, $2::text[]) v from unnest($1::text[]) with ordinality u(s, i) order by i`, [corpus, ROSTER])).rows.map(r => r.v);
    expect(srv).toEqual(corpus.map(s => slugNamesLearner(s, ROSTER)));
  });
});

describe('16.07 / 16.09 whitelist only: grants, RLS, search_path', () => {
  it('anon reads only through public_coach_page_v2; tables stay closed', async () => {
    await as(null); for (const t of ['coach_pages', 'coach_page_snapshots', 'batches', 'class_sessions']) expect((await call(`select * from public.${t}`)).error).toMatch(/42501/);
    for (const f of ['save_coach_page_v2(\'{}\'::jsonb)', `set_batch_on_page('${shown}',true,null)`, 'set_coach_page_photo(null,false)']) expect((await call(`select public.${f}`)).error).toMatch(/42501/);
  });
  it('P137 LOW: anon cannot execute any coach_private function this lane adds', async () => {
    await db.exec('reset role');
    for (const f of ['coach_private.page_timings(uuid)', 'coach_private.flatten_v2(text,text,text,text,jsonb)', 'coach_private.slug_names_learner(text,text[])', 'coach_private.learner_names(uuid)', 'coach_private.page_token_for_ref(text)'])
      expect((await one(`select has_function_privilege('anon', $1, 'execute') x`, [f])).x, f).toBe(false);
  });
  it('P137 LOW: 1829 a and b apply again without error and the page still reads', async () => {
    await db.exec('reset role'); for (const f of ['202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
    await db.exec('reset role'); expect((await guest('fictional-clay')).activity).toBe(v1[0]);
  });
  it('another coach cannot read this coach\'s draft v2', async () => { const m = await mine(other); expect(JSON.stringify(m)).not.toMatch(/fictional-clay|BFA/); });
  it('every new SECURITY DEFINER function pins search_path and is not executable by public', async () => {
    await db.exec('reset role');
    const rows = (await db.query<any>(`select p.proname, p.proconfig, has_function_privilege('public', p.oid, 'execute') pub from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where p.prosecdef and p.proname in ('save_coach_page_v2','set_batch_on_page','set_coach_page_photo','public_coach_page_v2','page_v2_values','page_timings','recheck_published_page','publish_coach_page')`)).rows;
    expect(rows.length).toBeGreaterThanOrEqual(7); for (const r of rows) { expect(r.proconfig).toEqual(['search_path=""']); expect(r.pub).toBe(false); }
  });
});

describe('roster re-check covers every v2 field', () => {
  it('a learner added later who is named in a published outcome, Experience or the slug is removed from the public copy and listed', async () => {
    await save(coach, { ...V2, slug: 'zara-clay', experience: 'Zara helped me start in 2019', programmes: [{ name: 'Clay basics', outcomes: ['Pinch pots', 'Zara’s pot'] }] });
    expect((await publish(coach)).published).toBe(true);
    await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Zara Nayak')`, [id(150), academy]);
    expect(await guest('zara-clay')).toBeNull();
    const g = await guest(await tokenOf(coach));
    expect(g.experience).toBe(''); expect(g.programmes).toEqual([{ name: 'Clay basics', outcomes: ['Pinch pots'] }]); expect(g.slug).toBeNull(); expect(JSON.stringify(g)).not.toMatch(/Zara/);
    expect((await mine(coach)).removed.map((r: any) => r.field).sort()).toEqual(['experience', 'programmes.0.outcomes.1', 'slug']);
  });
});

describe('P137 LOW: every guest path requires status shared, even if a snapshot row survives', () => {
  it('with the drop-snapshot trigger disabled, an off page with a snapshot serves nothing: page, batches, request, photo', async () => {
    await save(coach); await publish(coach); await db.exec('reset role');
    const f = (await mine(coach)).photo_folder, photo = `${f}/pinned.jpg`;
    await as(coach); await db.query('select public.set_coach_page_photo($1,true)', [photo]); await publish(coach);
    await db.exec('reset role'); await db.query(`insert into storage.objects(bucket_id,name) values ('coach-photos',$1)`, [photo]);
    await db.exec('alter table public.coach_pages disable trigger drop_snapshot_when_off');
    try {
      await db.query(`update public.coach_pages set status = 'off', token = null, shared_at = null where user_id = $1`, [coach]);
      expect((await one('select count(*)::int n from public.coach_page_snapshots where user_id = $1', [coach])).n).toBe(1);
      expect(await guest('fictional-clay')).toBeNull();
      await as(null); expect((await one(`select public.get_page_batches_by_ref('fictional-clay') b`)).b).toEqual([]);
      await as(null); expect((await one(`select public.submit_visitor_request_by_ref('fictional-clay','Fictional Child','9876543210','') ok`)).ok).toBe(false);
      await as(null); expect((await db.query<any>(`select name from storage.objects where bucket_id = 'coach-photos' and name = $1`, [photo])).rows).toEqual([]);
    } finally { await db.exec('reset role'); await db.exec('alter table public.coach_pages enable trigger drop_snapshot_when_off'); }
  });
});
