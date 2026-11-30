// Validates supabase/candidates/202611300074_parent_messages.sql on a DISPOSABLE in-memory database only (MS-01..09).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherParent, otherCoach] = [1, 2, 3, 4].map(id);
const [academy, otherAcademy, stuA, stuB, stuC, famA, famB, childA, childB, childC, linkA, linkB, linkC] = [11, 12, 21, 22, 23, 51, 52, 61, 62, 63, 71, 72, 73].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const send = (link: string, body = 'Hello from Fictional') => ok(`select public.send_family_message('${link}','${body}')`);
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec(readFileSync('supabase/candidates/202611300074_parent_messages.sql', 'utf8')); await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherParent, 'q'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  for (const [s, n] of [[stuA, 'A'], [stuB, 'B'], [stuC, 'C']]) await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [s, academy, `Fictional ${n}`]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fam A'),($3,$4,'Other Parent','Fam B')`, [famA, parent, famB, otherParent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Child A'),($3,$4,'Child B'),($5,$4,'Child C')`, [childA, famA, childB, famB, childC]);
  await db.exec('alter table public.parent_coach_links drop constraint if exists parent_link_approval_required'); // disposable fixture only
  await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id) values ($1,$2,$3,$4,$5,$6),($7,$2,$8,$9,$10,$11)`, [linkA, academy, stuA, famA, childA, parent, linkB, stuB, famB, childB, otherParent]);
  // a mismatched link: the parent_user_id is `parent` but the family belongs to `otherParent`; neither may use it
  await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id) values ($1,$2,$3,$4,$5,$6)`, [linkC, academy, stuC, famB, childC, parent]);
});
describe('parent messages candidate', () => {
  it('MS-01/03 coach and parent send; the server sets the sender; order is by time', async () => {
    await as(coach); expect(await send(linkA, 'Coach says hi')).toBe(true); await as(parent); expect(await send(linkA, 'Parent says hi')).toBe(true);
    await as(coach); const r = await rows(`select sender, body from public.family_messages where link_id='${linkA}' order by created_at, id`); expect(r.map(x => x.sender)).toEqual(['coach', 'parent']);
  });
  it('MS-02 blank and over-long refused; 1000 accepted', async () => { await as(coach); expect(await send(linkA, '   ')).toBe(false); expect(await send(linkA, 'x'.repeat(1001))).toBe(false); expect(await send(linkA, 'x'.repeat(1000))).toBe(true); });
  it('MS-03 other parent, other coach and anon cannot read or send on this link; threads do not mix', async () => {
    for (const u of [otherParent, otherCoach]) { await as(u); expect((await rows(`select * from public.family_messages where link_id='${linkA}'`)).length).toBe(0); expect(await send(linkA)).toBe(false); }
    await as(otherParent); expect(await send(linkB, 'Other family')).toBe(true); expect((await rows('select * from public.family_messages')).every(r => r.link_id === linkB)).toBe(true);
    await as(parent); expect((await rows('select * from public.family_messages')).every(r => r.link_id === linkA)).toBe(true);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await send(linkA)).toBe(false);
  });
  it('MS-03 direct table writes refused', async () => { await as(parent); expect(await ok(`insert into public.family_messages(link_id,academy_id,sender,sender_user,body) values ('${linkA}','${academy}','coach','${coach}','forged')`)).toBe(false); await as(coach); expect(await ok(`update public.family_messages set body='x'`)).toBe(false); expect(await ok(`delete from public.family_messages`)).toBe(false); });
  it('MS-05 block stops both sides; only the blocker unblocks', async () => {
    await as(parent); expect(await ok(`select public.block_family_thread('${linkA}')`)).toBe(true);
    expect(await send(linkA)).toBe(false); await as(coach); expect(await send(linkA)).toBe(false); expect(await ok(`select public.unblock_family_thread('${linkA}')`)).toBe(false);
    expect((await rows(`select blocked_by from public.family_thread_states where link_id='${linkA}'`))[0].blocked_by).toBe('parent');
    await as(parent); expect(await ok(`select public.unblock_family_thread('${linkA}')`)).toBe(true); expect(await send(linkA)).toBe(true);
  });
  it('MS-06 report works for both sides; the other side cannot read reports', async () => {
    await as(coach); expect(await ok(`select public.report_family_thread('${linkA}','   ')`)).toBe(false); expect(await ok(`select public.report_family_thread('${linkA}','${'x'.repeat(301)}')`)).toBe(false); expect(await ok(`select public.report_family_thread('${linkA}','Rude message')`)).toBe(true);
    await as(parent); expect(await ok(`select public.report_family_thread('${linkA}','Pressure to pay')`)).toBe(true);
    for (const u of [coach, parent, otherParent]) { await as(u); expect(await ok(`select * from public.family_thread_reports`)).toBe(false); }
    await as(otherParent); expect(await ok(`select public.report_family_thread('${linkA}','spam')`)).toBe(false);
  });
  it('MS-04 an inactive link refuses new messages but history stays readable', async () => {
    await db.exec(`reset role; update public.parent_coach_links set active=false where id='${linkA}'`);
    await as(coach); expect(await send(linkA)).toBe(false); expect((await rows(`select * from public.family_messages where link_id='${linkA}'`)).length).toBeGreaterThan(0);
    await as(parent); expect(await send(linkA)).toBe(false); expect((await rows(`select * from public.family_messages where link_id='${linkA}'`)).length).toBeGreaterThan(0);
    await db.exec(`reset role; update public.parent_coach_links set active=true where id='${linkA}'`);
  });
  it('MS-09 the 61st message in an hour from one side is refused', async () => {
    await db.exec(`reset role; delete from public.family_messages where link_id='${linkB}'`); await db.exec(`insert into public.family_messages(link_id,academy_id,sender,sender_user,body) select '${linkB}','${academy}','parent','${otherParent}','m'||g from generate_series(1,60) g`);
    await as(otherParent); expect(await send(linkB, 'sixty-one')).toBe(false); await as(coach); expect(await send(linkB, 'coach still can')).toBe(true);
  });
  it('MS-03 review fix: a link whose parent_user_id and family owner differ is usable by neither parent', async () => {
    for (const u of [parent, otherParent]) { await as(u); expect(await send(linkC)).toBe(false); }
    await as(coach); expect(await send(linkC)).toBe(true);
  });
  it('MS-05 review fix: blocking a thread the other side already blocked is refused, not silently ignored; blocking again by the same side is fine', async () => {
    await as(otherParent); expect(await ok(`select public.block_family_thread('${linkB}')`)).toBe(true); expect(await ok(`select public.block_family_thread('${linkB}')`)).toBe(true);
    await as(coach); expect(await ok(`select public.block_family_thread('${linkB}')`)).toBe(false);
    await as(otherParent); expect(await ok(`select public.unblock_family_thread('${linkB}')`)).toBe(true);
  });
  it('MS-06 review fix: at most 10 reports per hour per side per thread', async () => {
    await as(coach); let okCount = 0; for (let i = 0; i < 12; i++) if (await ok(`select public.report_family_thread('${linkB}','spam ${i}')`)) okCount++; expect(okCount).toBe(10);
  });
});
