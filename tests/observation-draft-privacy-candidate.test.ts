// P116 item 4 (C9): an unrecorded observation draft is readable only by its author. Recorded observations are unchanged.
// Validates supabase/candidates/202612070310_observation_draft_author_only.sql on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, staff, stranger, academy, foreign, batch, foreignBatch, child] = [1, 2, 3, 11, 12, 31, 32, 21].map(id);
const [ownDraft, staffDraft, staffRecorded, foreignDraft] = [61, 62, 63, 64].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const ids = async (sql: string) => ((await db.query(sql)).rows as { id: string }[]).map(r => r.id).sort();

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612070310_observation_draft_author_only.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o@example.test'], [staff, 's@example.test'], [stranger, 'x@example.test']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, e]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, stranger]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$4,'Fictional Other')`, [batch, academy, foreignBatch, foreign]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Ria')`, [child, academy]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2000-01-01')`, [academy, child, batch]);
  // Seeded as the database owner (as the save functions do). staffDraft and staffRecorded were written by another member of the academy.
  const obs = `insert into public.observations(id,academy_id,author_id,batch_id,status,note,audience,revision,recorded_at) values ($1,$2,$3,$4,$5,$6,'student',$7,$8)`;
  await db.query(obs, [ownDraft, academy, owner, batch, 'draft', 'Fictional owner draft', 1, null]);
  await db.query(obs, [staffDraft, academy, staff, batch, 'draft', 'Fictional staff draft', 1, null]);
  await db.query(obs, [staffRecorded, academy, staff, batch, 'recorded', 'Fictional staff recorded', 2, new Date().toISOString()]);
  await db.query(obs, [foreignDraft, foreign, stranger, foreignBatch, 'draft', 'Fictional foreign draft', 1, null]);
  for (const o of [ownDraft, staffDraft, staffRecorded]) await db.query(`insert into public.observation_recipients(observation_id,academy_id,batch_id,student_id) values ($1,$2,$3,$4)`, [o, academy, batch, child]);
  const ver = `insert into public.observation_versions(observation_id,academy_id,revision,note,status,audience,recipient_ids,author_id) values ($1,$2,$3,$4,$5,'student',array[$6]::uuid[],$7)`;
  await db.query(ver, [staffDraft, academy, 1, 'Fictional staff draft', 'draft', child, staff]);
  await db.query(ver, [staffRecorded, academy, 1, 'Fictional early draft', 'draft', child, staff]);
  await db.query(ver, [staffRecorded, academy, 2, 'Fictional staff recorded', 'recorded', child, staff]);
  await db.query(ver, [ownDraft, academy, 1, 'Fictional owner draft', 'draft', child, owner]);
});
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('observation drafts are private to their author', () => {
  it('the owner does not see another member\'s unrecorded draft', async () => {
    await as(owner);
    expect(await ids('select id from public.observations')).toEqual([ownDraft, staffRecorded].sort());
  });
  it('the owner does not see that draft\'s recipients or version history', async () => {
    await as(owner);
    expect(await ids('select observation_id as id from public.observation_recipients')).toEqual([ownDraft, staffRecorded].sort());
    expect(await ids(`select observation_id as id from public.observation_versions where observation_id='${staffDraft}'`)).toEqual([]);
  });
  it('a recorded observation is unchanged: its full history stays readable, including its early draft revision', async () => {
    await as(owner);
    expect((await db.query(`select revision from public.observation_versions where observation_id='${staffRecorded}' order by revision`)).rows).toEqual([{ revision: 1 }, { revision: 2 }]);
  });
  it('the owner still sees their own draft and its history', async () => {
    await as(owner);
    expect((await db.query(`select note from public.observations where id='${ownDraft}'`)).rows).toEqual([{ note: 'Fictional owner draft' }]);
    expect((await db.query(`select revision from public.observation_versions where observation_id='${ownDraft}'`)).rows).toHaveLength(1);
  });
  it('fails closed: a stranger and an anonymous caller see nothing of this academy', async () => {
    await as(stranger);
    expect(await ids('select id from public.observations')).toEqual([foreignDraft]);
    expect(await ids('select observation_id as id from public.observation_versions')).toEqual([]);
    await db.exec(`reset role; set request.jwt.claim.sub=''; set role authenticated;`);
    expect(await ids('select id from public.observations')).toEqual([]);
  });
  it('the policies are restrictive, so a later permissive read policy cannot re-open drafts', async () => {
    await db.exec('reset role');
    const p = (await db.query(`select tablename, permissive from pg_policies where policyname = 'draft_author_only' order by tablename`)).rows;
    expect(p).toEqual([{ tablename: 'observation_recipients', permissive: 'RESTRICTIVE' }, { tablename: 'observation_versions', permissive: 'RESTRICTIVE' }, { tablename: 'observations', permissive: 'RESTRICTIVE' }]);
  });
  it('a future permissive academy-wide read cannot expose another author\'s draft', async () => {
    await db.exec(`reset role; create policy p116_probe on public.observations for select to authenticated using (true)`);
    await as(stranger);
    expect(await ids(`select id from public.observations where academy_id='${academy}'`)).toEqual([staffRecorded]);
  });
});
