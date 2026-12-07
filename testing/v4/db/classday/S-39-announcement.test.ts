// S-39 Announcements on a DISPOSABLE in-memory Postgres (PGlite). Never touches a hosted project. Fictional data only.
// Oracle: 05-scenarios.md S-39 (CP-H3): recipient count and unconnected children shown; send once; failed deliveries retried only for the failed.
// Prototype v4 `announce`: "<n> connected guardians", "<m> children have no connected parent and will not receive it. No family sees another.", "This announcement was already sent.", "Retry failed only".
// Seam proposed for the missing parts (spec): public.preview_batch_announcement(target_batch) -> (connected int, unconnected int); table public.announcement_deliveries(announcement_id, link_id, status); function public.retry_failed_announcement(target_announcement).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';
import { blocked } from '../../helpers';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, otherCoach, otherParent] = [1, 4, 3].map(id);
const [academy, otherAcademy, batch, otherBatch] = [11, 12, 31, 32].map(id);
const kids = Array.from({ length: 12 }, (_, i) => ({ stu: id(100 + i), fam: id(200 + i), child: id(300 + i), parent: id(400 + i), link: id(500 + i) })); // kids 0..8 connected, 9..11 not
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const rows = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows;
const ok = async (sql: string, args: unknown[] = []) => { try { await db.query(sql, args); return true; } catch { return false; } };
const post = (b: string, text: string) => ok('select public.post_batch_announcement($1,$2)', [b, text]);
const count = async (b = batch) => { await db.exec('reset role'); return Number((await rows<{ n: number }>('select count(*)::int n from public.batch_announcements where batch_id=$1', [b]))[0].n); };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611270026_class_announcements.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612051320_announcement_delivery.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612051850_announcement_preview_once.sql', 'utf8'));
  await db.exec('reset role');
  const users = [[coach, 'c'], [otherCoach, 'o'], [otherParent, 'q'], ...kids.slice(0, 9).map((k, i) => [k.parent, `p${i}`])] as [string, string][];
  for (const [u, e] of users) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio'),($3,$4,'Other Studio')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Clay Saturday'),($3,$2,'Clay Sunday')`, [batch, academy, otherBatch]);
  await db.exec('alter table public.parent_coach_links drop constraint if exists parent_link_approval_required'); // disposable fixture only
  for (const [i, k] of kids.entries()) {
    await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [k.stu, academy, `Fictional Child ${String(i + 1).padStart(2, '0')}`]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-30)`, [academy, k.stu, i === 11 ? otherBatch : batch]);
    if (i < 9) {
      await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Family')`, [k.fam, k.parent]);
      await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Child')`, [k.child, k.fam]);
      await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id) values ($1,$2,$3,$4,$5,$6)`, [k.link, academy, k.stu, k.fam, k.child, k.parent]);
    }
  }
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('S-39 announcements (database)', () => {
  it('S-39 T1 the owner coach posts to a batch; a coach of another academy cannot (42501) and nothing is stored', async () => {
    await as(coach); expect(await post(batch, 'Fictional: class starts at 5 pm sharp')).toBe(true);
    await as(otherCoach); expect(await post(batch, 'Intruder text')).toBe(false); expect(await count()).toBe(1);
  });
  it('S-39 T2 empty and 501-character texts are refused; exactly 500 is accepted', async () => {
    await as(coach); expect(await post(batch, '   ')).toBe(false); expect(await post(batch, 'x'.repeat(501))).toBe(false); expect(await post(batch, 'y'.repeat(500))).toBe(true);
  });
  it('S-39 T3 a connected parent sees the announcement only for their own child (no other child id), and a parent with no link sees nothing', async () => {
    await as(kids[0].parent); const mine = await rows<{ child_id: string; body: string }>('select child_id, body from public.get_parent_announcements()');
    expect(mine.length).toBeGreaterThanOrEqual(1); expect(new Set(mine.map(r => r.child_id))).toEqual(new Set([kids[0].child]));
    await as(otherParent); expect(await rows('select * from public.get_parent_announcements()')).toEqual([]);
  });
  it('S-39 T4 a parent whose child is in another batch does not receive this batch announcement', async () => {
    await db.exec('reset role'); await db.query('update public.enrolments set batch_id=$1 where student_id=$2', [otherBatch, kids[1].stu]);
    await as(kids[1].parent); expect((await rows<{ body: string }>('select body from public.get_parent_announcements()')).filter(r => r.body.startsWith('Fictional: class starts'))).toEqual([]);
    await db.exec('reset role'); await db.query('update public.enrolments set batch_id=$1 where student_id=$2', [batch, kids[1].stu]);
  });
  it('S-39 T5 parents cannot post announcements or read the coach table directly', async () => {
    await as(kids[0].parent); expect(await post(batch, 'Parent trying to post')).toBe(false); expect(await ok('select * from public.batch_announcements')).toBe(true);
    expect((await rows('select * from public.batch_announcements')).length).toBe(0);
  });

  it('S-39 T6 the same text sent twice to the same batch is stored once (send once): the second send is refused', async () => {
    await as(coach); const text = 'Fictional: hall closed on Saturday';
    const first = await post(batch, text); const second = await post(batch, text);
    await db.exec('reset role'); const n = Number((await rows<{ n: number }>('select count(*)::int n from public.batch_announcements where batch_id=$1 and body=$2', [batch, text]))[0].n);
    expect(first).toBe(true); expect(second, 'the second identical send was accepted').toBe(false); expect(n, 'stored copies of the same announcement').toBe(1);
  });
  it('S-39 T7 before sending, the coach sees the count: 12 children in the group, 9 connected, 3 not connected (preview_batch_announcement)', async () => {
    await db.exec('reset role'); await db.query('update public.enrolments set batch_id=$1 where student_id=$2', [batch, kids[11].stu]); // 12 children now in the Saturday batch
    await as(coach);
    const fn = await rows<{ proname: string }>(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname='preview_batch_announcement'`);
    expect(fn.length, 'no preview_batch_announcement(target_batch): recipient counts are not computed').toBe(1);
    const r = (await rows<{ connected: number; unconnected: number }>('select * from public.preview_batch_announcement($1)', [batch]))[0];
    expect(r).toMatchObject({ connected: 9, unconnected: 3 });
  });
  it('S-39 T8 deliveries are recorded per family so a retry sends only to the failed ones: announcement_deliveries and retry_failed_announcement exist', async () => {
    await db.exec('reset role');
    const t = await rows(`select 1 from information_schema.tables where table_schema='public' and table_name='announcement_deliveries'`);
    const f = await rows(`select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname='retry_failed_announcement'`);
    expect([t.length, f.length], 'no per-family delivery record or retry-failed function').toEqual([1, 1]);
  });
});
