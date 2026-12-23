// V6 publishes library wording only (V6-R-43, V6-R-44), so old text from the earlier editor must never block it, and a child is still never named
// (candidate 202612232010, disposable database only). Fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, academy] = [1, 11].map(id);
const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4'];
const REST = ['202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c',
  '202612141840_coach_faq', '202612141875_page_daily_stats', '202612151910_faq_by_ref', '202612151911_page_event_by_ref', '202612160300_photo_guard', '202612160800_ensure_coach_page_draft'];
const S2 = ['202612160910_fb16_s2_a', '202612160911_fb16_s2_b', '202612160912_fb16_s2_c'];
const PAGE = ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', ''];
const NEW = '202612232010_v6_publish_leaves_old_text_out';
let db: PGlite;
const file = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
const admin = () => db.exec('reset role');
const asCoach = () => db.exec(`reset role; set request.jwt.claim.sub = '${coach}'; set role authenticated;`);
const publish = async () => { await asCoach(); return (await one('select public.publish_coach_page() r')).r; };
const snapshot = async () => { await admin(); return one('select activity, about, age_group, area, slug, experience, qualifications, philosophy, programmes from public.coach_page_snapshots where user_id = $1', [coach]); };
const save = async (v2: Record<string, unknown>, v1 = ['Drawing', 'A gentle art programme that builds hand skills and confidence.', '', '', '']) => {
  await asCoach(); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', v1);
  await db.query('select public.save_coach_page_v2($1::jsonb)', [JSON.stringify({ slug: 'fictional-studio', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], ...v2 })]);
};

beforeAll(async () => {
  db = await supabaseDatabase(); await admin();
  for (const f of BASE) await db.exec(file(f));
  await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [coach, 'c@example.test']);
  await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Art}',3,'draft')`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, coach]);
  for (const f of [...REST, ...S2, NEW, NEW]) await db.exec(file(f));   // the new one twice: re-runnable
}, 180000);
afterAll(async () => { await db?.close(); });

describe('publishing with old text that names a child who joined later', () => {
  it('publishes, leaves those parts out, keeps the rest, and leaves what the coach typed stored', async () => {
    await save({ experience: 'Zebulon won a prize in my class.', qualifications: 'Diploma in fine arts.', programmes: [{ name: 'Zebulon group', outcomes: ['Line work'] }, { name: 'Colour club', outcomes: ['Mixing paint'] }] });
    await admin(); await db.query("insert into public.students(academy_id,name,age_years) values ($1,'Zebulon',6)", [academy]);
    const r = await publish(); expect(r.published, JSON.stringify(r)).toBe(true);
    expect(await snapshot()).toMatchObject({ experience: '', qualifications: 'Diploma in fine arts.', programmes: [{ name: 'Colour club', outcomes: ['Mixing paint'] }], slug: 'fictional-studio' });
    expect((await one('select experience from public.coach_pages where user_id = $1', [coach])).experience).toBe('Zebulon won a prize in my class.');
    expect(JSON.stringify(await snapshot())).not.toContain('Zebulon');
  });
  it('a page address that names a child is left out, so the page is reached by its link', async () => {
    await save({ slug: 'xavier-studio' });
    await admin(); await db.query("insert into public.students(academy_id,name,age_years) values ($1,'Xavier',7)", [academy]);
    expect((await publish()).published).toBe(true);
    expect((await snapshot()).slug).toBeNull();
  });
  it('a child named in the page’s own words is still refused', async () => {
    await save({}, ['Drawing', 'Classes where Quillon learns to draw with care and patience.', '', '', '']);
    await admin(); await db.query("insert into public.students(academy_id,name,age_years) values ($1,'Quillon',8)", [academy]);
    const r = await publish(); expect(r.published).toBe(false); expect(Object.keys(r.field_errors)).toEqual(['about']);
  });
});
