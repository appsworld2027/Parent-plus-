// @vitest-environment happy-dom
// 07-V6.4-CHANGES section 8, line 3: from the coach's words to the record of the setup, none of the words is left in a table, on the device or in the output. The real functions, on a disposable in-memory database; the AI is an answer written here. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
vi.mock('expo-secure-store', () => ({}));
import { createWeekReadHandler, quotaAnswer } from '../supabase/functions/week-read/handler';
import { createGroqReader } from '../supabase/functions/week-read/reader';
import { draftsToSittings, readWords, type ReadWay } from '../src/v6/week/reading';
import { recordSetup, setupItems, type SetupClient } from '../src/v6/week/setupRecord';
import { supabaseDatabase } from './support/supabaseDatabase';

const [owner, academy, batch] = [1, 11, 21].map(n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`);
const WORDS = 'Fictional Kabir comes to Beginners on Monday at 4 pm at Zebrapur, his mother is on 90000 12345, remember the marigold', TOLD = /kabir|zebrapur|90000|12345|marigold|mother/i;
let db: PGlite;
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  // The two set-form helpers of 202612070500 and 202612070510, without the policies of other tables.
  await db.exec(`create function coach_private.owned_academy_ids() returns setof uuid language sql stable security definer set search_path='' as $$ select a.id from public.academies a where coach_private.owns_academy(a.id) $$;
    create function coach_private.staff_admin_academy_ids() returns setof uuid language sql stable security definer set search_path='' as $$ select s.academy_id from public.academy_staff s where s.user_id=auth.uid() and s.role='admin' and s.revoked_at is null $$`);
  for (const f of ['202612231500_week_voice_limit', '202612254000_v6_class_setups', '202612254010_v6_week_read_limit']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role'); await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [owner, 'o@example.test']);
  await db.query('insert into public.academies(id,owner_id,name) values ($1,$2,$3)', [academy, owner, 'Fictional Art House']);
}, 120_000);
afterAll(async () => { await db?.close(); });

/** Every row of every table, as text. */
async function everything(): Promise<string> {
  await db.exec('reset role'); const tables = (await db.query<{ t: string }>(`select format('%I.%I', schemaname, tablename) t from pg_tables where schemaname not in ('pg_catalog','information_schema')`)).rows; expect(tables.length).toBeGreaterThan(20);
  let all = ''; for (const { t } of tables) for (const r of (await db.query<{ r: string }>(`select x::text r from ${t} x`)).rows) all += `${t} ${r.r}\n`; return all;
}
const client: SetupClient = {
  auth: { getSession: async () => ({ data: { session: { user: { id: owner } } } }) },
  rpc: async (_fn, a) => { await db.exec(`set request.jwt.claim.sub='${owner}'; set role authenticated`); try { await db.query('select public.record_class_setup($1,$2,$3,$4::jsonb)', [a.p_id, a.p_academy, a.p_way, JSON.stringify(a.p_items)]); return { error: null, status: 200 }; } catch (e) { return { error: e as { code: string }, status: 400 }; } finally { await db.exec('reset role'); } },
};
const AI = { choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ classes: [{ name: 'Beginners', days: ['Mon'], start: '16:00', end: null, place: 'Zebrapur', worked_out: [] }] }) } }] };

it.each<[string, ReadWay, () => Promise<Response>]>([['read by AI', 'voice', async () => new Response(JSON.stringify(AI))], ['the AI at fault', 'photo', async () => new Response(WORDS, { status: 500 })], ['the AI’s answer unusable', 'text', async () => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: WORDS } }] }))]])('%s: only the class the coach confirmed, the date and the way are left', async (_what, way, provider) => {
  const spies = [...(['log', 'info', 'warn', 'error', 'debug'] as const).map(k => vi.spyOn(console, k)), vi.spyOn(process.stdout, 'write'), vi.spyOn(process.stderr, 'write')];
  const handler = createWeekReadHandler({ on: true, reader: createGroqReader('k', provider as typeof fetch), verifyUser: async () => ({ id: owner }), ownsAcademy: async () => true,
    reserveQuota: async (a, u) => { await db.exec('set role service_role'); try { await db.query('select public.reserve_week_read($1,$2)', [a, u]); return quotaAnswer(true, ''); } finally { await db.exec('reset role'); } } });
  const read = await readWords(academy, way, WORDS, { ask: async (a, w, words) => { const r = await handler(new Request('https://f.test', { method: 'POST', headers: { Authorization: 'Bearer t' }, body: JSON.stringify({ academy: a, way: w, words }) })); const body = await r.json(); if (!r.ok) throw new Error(body.code); return body; } });
  expect(read.by).toBe(way === 'voice' ? 'ai' : 'rules'); expect(read.classes.length).toBeGreaterThan(0);
  expect(await everything()).not.toMatch(TOLD); expect(await everything()).not.toMatch(/beginners/i); // read, not yet confirmed: nothing at all
  // The coach keeps the class and its hour; saving is saveWeek's own work (tests/v6-week-save.test.ts), here its two rows.
  const week = draftsToSittings(read.classes.slice(0, 1).map(d => ({ ...d, name: 'Beginners', days: ['Mon' as const], start: '16:00', place: null })))!;
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Beginners') on conflict do nothing`, [batch, academy]); await db.query(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) values ($1,$2,'2026-12-28T10:30:00Z','2026-12-28T11:30:00Z') on conflict do nothing`, [academy, batch]);
  await recordSetup({ user: owner, academy, way, items: setupItems(week, [{ id: batch, name: 'Beginners', archived_at: null }]) }, client);
  const all = await everything(); expect(all).not.toMatch(TOLD); expect(all.split('\n').filter(l => /beginners/i.test(l)).map(l => l.split(' ')[0])).toEqual(['public.batches']);
  expect((await db.query('select way, classes, sessions from public.class_setups')).rows).toEqual([{ way, classes: 1, sessions: 1 }]); expect(all).toMatch(/public\.week_read_uses/);
  expect([sessionStorage.length, localStorage.length]).toEqual([0, 0]); for (const s of spies) { expect(s).not.toHaveBeenCalled(); s.mockRestore(); }
  await db.query('delete from public.class_setups'); await db.query('delete from public.class_sessions'); await db.query('delete from public.batches');
});
