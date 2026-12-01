// Independent support triage on a disposable database with fictional accounts.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherParent, otherCoach, support, assistant] = [1, 2, 3, 4, 5, 6].map(id);
const [academy, otherAcademy, stuA, stuB, stuC, famA, famB, childA, childB, childC, linkA, linkB, linkC] = [11, 12, 21, 22, 23, 51, 52, 61, 62, 63, 71, 72, 73].map(id);
let db: PGlite;
let report: string;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
async function ok(sql: string) {
  await db.exec('savepoint attempt');
  try {
    await db.query(sql);
    return true;
  } catch {
    await db.exec('rollback to savepoint attempt');
    return false;
  } finally {
    await db.exec('release savepoint attempt');
  }
}
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const file of ['202611270022_verified_email_gate.sql','202611290034_coach_plus_p5.sql','202611300074_parent_messages.sql','202611300079_staff_assistant_attendance.sql']) {
    await db.exec(readFileSync('supabase/candidates/'+file, 'utf8'));
  }
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherParent, 'q'], [otherCoach, 'o'], [support, 'support'], [assistant, 'assistant']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  for (const [s, n] of [[stuA, 'A'], [stuB, 'B'], [stuC, 'C']]) await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [s, academy, `Fictional ${n}`]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fam A'),($3,$4,'Other Parent','Fam B')`, [famA, parent, famB, otherParent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Child A'),($3,$4,'Child B'),($5,$4,'Child C')`, [childA, famA, childB, famB, childC]);
  await db.exec('alter table public.parent_coach_links drop constraint if exists parent_link_approval_required'); // disposable fixture only
  await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id) values ($1,$2,$3,$4,$5,$6),($7,$2,$8,$9,$10,$11)`, [linkA, academy, stuA, famA, childA, parent, linkB, stuB, famB, childB, otherParent]);
  // a mismatched link: the parent_user_id is `parent` but the family belongs to `otherParent`; neither may use it
  await db.query(`insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id) values ($1,$2,$3,$4,$5,$6)`, [linkC, academy, stuC, famB, childC, parent]);
  await as(parent);
  await db.query("select public.report_family_thread($1,'Fictional concern')", [linkA]);
  await as(coach);
  await db.query("select public.report_family_thread($1,'Fictional coach report')", [linkA]);
  await db.exec('reset role');
  report = (await db.query<{id:string}>("select id from public.family_thread_reports where reporter='parent'")).rows[0].id;
  await db.exec(readFileSync('supabase/candidates/202612010001_independent_support_triage.sql', 'utf8'));
  await db.query('insert into coach_private.parent_support_operators (user_id) values ($1),($2),($3)', [support, coach, assistant]);
  await db.query("insert into public.academy_assistants (academy_id,user_id,granted_by,expires_at) values ($1,$2,$3,now()+interval '1 day')", [academy, assistant, coach]);
});
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('independent support triage', () => {
  it('exposes previously stored parent reports to support only, with no participant identifiers', async () => {
    for (const u of [coach, parent, otherParent, otherCoach, assistant]) {
      await as(u);
      expect(await ok('select * from public.family_thread_reports')).toBe(false);
      if (u === coach || u === assistant) {
        expect(await rows('select * from public.list_parent_support_reports()')).toHaveLength(0);
      } else {
        expect(await ok('select * from public.list_parent_support_reports()')).toBe(false);
      }
    }
    await as(support);
    const queue = await rows('select * from public.list_parent_support_reports()');
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({ academy_name: 'Fictional A', reason: 'Fictional concern', state: 'open' });
    expect(Object.keys(queue[0]).sort()).toEqual(['academy_name', 'created_at', 'reason', 'report_id', 'state']);
  });
  it('allows support to triage the report once per state change and audits the actors', async () => {
    await as(coach);
    expect(await ok(`select public.advance_parent_support_report('${report}', 'in_review')`)).toBe(false);
    await as(support);
    expect(await ok(`select public.advance_parent_support_report('${report}', 'resolved')`)).toBe(false);
    expect(await ok(`select public.advance_parent_support_report('${report}', 'in_review')`)).toBe(true);
    expect(await ok(`select public.advance_parent_support_report('${report}', 'in_review')`)).toBe(true);
    expect(await ok(`select public.advance_parent_support_report('${report}', 'resolved')`)).toBe(true);
    expect(await rows('select * from public.list_parent_support_reports()')).toHaveLength(0);
    expect(await ok('select * from coach_private.parent_support_events')).toBe(false);
    await db.exec('reset role');
    const events = await rows('select actor_id, state from coach_private.parent_support_events');
    expect(events.map(e => e.actor_id)).toEqual([support, support]);
    expect(events.map(e => e.state).sort()).toEqual(['in_review', 'resolved']);
  });
  it('unverified operators cannot read or act, and a mismatched link cannot be reported by either parent', async () => {
    await db.query('update auth.users set email_confirmed_at=null where id=$1', [support]);
    await as(support);
    expect(await ok('select * from public.list_parent_support_reports()')).toBe(false);
    expect(await ok(`select public.advance_parent_support_report('${report}','in_review')`)).toBe(false);
    for (const u of [parent, otherParent]) {
      await as(u);
      expect(await ok(`select public.report_family_thread('${linkC}','Fictional concern')`)).toBe(false);
    }
  });
  it('revocation prevents access and direct anonymous calls fail', async () => {
    await db.exec('reset role');
    await db.query('delete from coach_private.parent_support_operators where user_id=$1', [support]);
    await as(support);
    expect(await ok('select * from public.list_parent_support_reports()')).toBe(false);
    await db.exec('reset role; set role anon;');
    expect(await ok('select * from public.list_parent_support_reports()')).toBe(false);
  });
});
