// P266 on #778: supabase/candidates/202612232170_v6_guest_photo_closed.sql on a DISPOSABLE in-memory database (PGlite). Fictional data only.
// The parent page shows no photo, so nobody but the coach can list or open one in storage.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [coach, other, academy] = [1, 2, 11].map(id), FILE = '202612232170_v6_guest_photo_closed';
const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators',
  '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4'];
const REST = ['202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c', '202612160300_photo_guard'];
let db: PGlite, folder = '';
const sql = (f: string) => db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
const seen = async (u: string | null) => { await as(u); const r = (await db.query<{ name: string }>("select name from storage.objects where bucket_id = 'coach-photos' order by name")).rows.map(x => x.name.split('/')[1]); await db.exec('reset role'); return r; };
const policies = async () => (await db.query<{ p: string }>("select tablename || ':' || policyname p from pg_policies where schemaname = 'storage' order by 1")).rows.map(r => r.p);

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role'); for (const f of BASE) await sql(f);
  for (const [u, e] of [[coach, 'c'], [other, 'o']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, coach]);
  for (const f of REST) { await db.exec('reset role'); await sql(f); }
  await as(coach); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', '']); await db.query('select public.publish_coach_page()');
  await db.exec('reset role'); folder = (await db.query<{ k: string }>('select photo_key::text k from public.coach_pages where user_id = $1', [coach])).rows[0].k;
  await as(coach); await db.query('select public.set_coach_page_photo($1,true)', [`${folder}/pic1.jpg`]); await db.query('select public.publish_coach_page()');
  await db.exec('reset role'); await db.query("insert into storage.objects(bucket_id,name) values ('coach-photos',$1),('coach-photos',$2)", [`${folder}/pic1.jpg`, `${folder}/draft.jpg`]);
}, 180_000);

it('before: a visitor and any other coach list the photo of a shared page; after: only the coach sees their photos, and still adds and removes them', async () => {
  expect(await seen(null)).toEqual(['pic1.jpg']); expect(await seen(other)).toEqual(['pic1.jpg']); const before = await policies();
  await sql(FILE); await sql(FILE); await db.exec('reset role');
  expect(await seen(null)).toEqual([]); expect(await seen(other)).toEqual([]); expect(await seen(coach)).toEqual(['draft.jpg', 'pic1.jpg']);
  expect(await policies()).toEqual(before.filter(p => p !== 'objects:coach_photos_read')); // no other storage rule is touched
  await as(coach); await db.query("insert into storage.objects(bucket_id,name) values ('coach-photos',$1)", [`${folder}/new.jpg`]); await db.query("delete from storage.objects where name = $1", [`${folder}/draft.jpg`]); expect(await seen(coach)).toEqual(['new.jpg', 'pic1.jpg']);
  await as(other); await expect(db.query("insert into storage.objects(bucket_id,name) values ('coach-photos',$1)", [`${folder}/theirs.jpg`])).rejects.toMatchObject({ code: '42501' }); await db.exec('reset role');
});
