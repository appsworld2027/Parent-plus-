import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, it } from 'vitest';
// S-14 connect-time push: only the linked parent's browsers, only when delivered updates exist, once per hour, service role only.
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [academy, student, parent, other, link, otherLink] = [1, 2, 3, 4, 5, 6].map(id);
let db: PGlite;
const targets = async (l: string) => (await db.query<{ endpoint: string }>('select endpoint from public.connect_push_targets($1)', [l])).rows.map(r => r.endpoint);
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create table public.parent_coach_links(id uuid primary key, academy_id uuid, student_id uuid, parent_user_id uuid, active boolean not null default true);
    create table public.parent_feedback_handoffs(id serial primary key, academy_id uuid, student_id uuid, state text);
    create table public.push_subscriptions(endpoint text primary key, p256dh text, auth text, user_id uuid);`);
  await db.exec(readFileSync('supabase/migrations/202612051201_connect_push.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/202612051201_connect_push.sql', 'utf8')); // idempotent
  await db.query('insert into public.parent_coach_links values ($1,$2,$3,$4,true),($5,$2,$3,$6,true)', [link, academy, student, parent, otherLink, other]);
  await db.query("insert into public.push_subscriptions values ('https://fcm.googleapis.com/a','k','a',$1),('https://fcm.googleapis.com/b','k','a',$2)", [parent, other]);
}, 30000);
afterAll(async () => { await db?.close(); });
it('FM-13 nothing to push when no update was delivered (held or expired only)', async () => {
  await db.query("insert into public.parent_feedback_handoffs(academy_id,student_id,state) values ($1,$2,'expired'),($1,$2,'awaiting_parent_link')", [academy, student]);
  expect(await targets(link)).toEqual([]);
});
it('FM-13 a delivered update gives the linked parent browsers only, and stamps the link', async () => {
  await db.query("insert into public.parent_feedback_handoffs(academy_id,student_id,state) values ($1,$2,'available_to_parent')", [academy, student]);
  expect(await targets(link)).toEqual(['https://fcm.googleapis.com/a']);
  expect((await db.query<{ t: string | null }>('select connect_push_at::text as t from public.parent_coach_links where id=$1', [link])).rows[0].t).not.toBeNull();
});
it('FM-13 a second call within the hour sends nothing (no repeat push)', async () => { expect(await targets(link)).toEqual([]); });
it('FM-13 an ended link or unknown link sends nothing', async () => {
  await db.query('update public.parent_coach_links set active=false where id=$1', [otherLink]);
  expect(await targets(otherLink)).toEqual([]); expect(await targets(id(99))).toEqual([]);
});
it('FM-13 only the service role may call it', async () => {
  for (const role of ['anon', 'authenticated']) {
    await db.exec(`set role ${role}`);
    await expect(db.query('select * from public.connect_push_targets($1)', [link])).rejects.toMatchObject({ message: expect.stringMatching(/permission denied/i) });
    await db.exec('reset role');
  }
});
