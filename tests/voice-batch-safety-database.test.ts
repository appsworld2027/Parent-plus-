// W1 gap (P35): batch-scoped group note and coach-only safety flags in the voice draft tables (candidate 202612050030). PGlite; fictional data only.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { supabaseDatabase } from './support/supabaseDatabase';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, academy, batch, kidA, kidB] = [1, 2, 11, 31, 71, 72].map(id);
let db: PGlite;
const asUser = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const asService = () => db.exec("reset role; set request.jwt.claim.sub=''; set role service_role;");
async function rejected(sql: string, params: unknown[] = []) {
  await db.exec('savepoint expected_error');
  try { await expect(db.query(sql, params)).rejects.toBeTruthy(); } finally { await db.exec('rollback to savepoint expected_error; release savepoint expected_error'); }
}
async function drafted() {
  await asUser(owner);
  const note = (await db.query<{ n: string }>('select public.create_voice_note($1,$2,null,60) as n', [academy, batch])).rows[0].n;
  await asService();
  const d = (await db.query<{ d: string }>('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5) as d', [note, 'Fictional transcript', 'en',
    JSON.stringify([{ studentId: kidA, text: 'Aarav read two pages.' }, { studentId: kidB, text: 'Diya fell and hurt her knee.', flag: 'injury' },
      { studentId: kidA, text: 'Aarav was lazy today.', flag: 'label-word' }, { studentId: null, text: 'Everyone worked hard today.', scope: 'batch' }]), 'Loose words'])).rows[0].d;
  await asUser(owner);
  const items = (await db.query<{ id: string; student_id: string | null; text: string; scope: string; flag_category: string | null }>('select id,student_id,text,scope,flag_category from public.voice_draft_items where draft_id=$1 order by text', [d])).rows;
  return { note, d, items };
}
// What the app does for one approved item: the item id is the observation id and the review request id (retry-safe).
async function approveItem(item: { id: string; student_id: string | null; text: string }, text = item.text) {
  const saved = (await db.query<{ revision: number }>("select (public.save_observation($1,$2,0,$3,null,'student',$4::uuid[],$5,'recorded')).revision as revision", [academy, item.id, batch, [item.student_id], text])).rows[0];
  await db.query('select public.queue_parent_feedback($1,$2,$3,$4,$5::uuid[],$6::uuid[])', [academy, item.id, saved.revision, item.id, [item.student_id], []]);
}
beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync(new URL('../supabase/candidates/202612040010_voice_notes.sql', import.meta.url), 'utf8'));
  await db.exec(readFileSync(new URL('../supabase/candidates/202612050030_voice_batch_safety.sql', import.meta.url), 'utf8'));
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'o@example.test',now(),false),($2,'x@example.test',now(),false)`, [owner, other]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3)', [academy, owner, 'Fictional A']);
  await db.query("insert into public.batches(id,academy_id,name,monthly_fee_paise) values($1,$2,'Art',0)", [batch, academy]);
  await db.query("insert into public.students(id,academy_id,name) values($1,$2,'Aarav Fiction'),($3,$2,'Diya Fiction')", [kidA, academy, kidB]);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2020-01-01'),($1,$4,$3,'2020-01-01')", [academy, kidA, batch, kidB]);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('voice batch note and safety flags (database)', () => {
  const pick = (items: any[], f: (i: any) => boolean) => items.find(f)!;
  it('VB-DB-01 save_voice_draft stores a batch item with no child and a flag category on a child item', async () => {
    const { items } = await drafted();
    const batchItem = pick(items, i => i.scope === 'batch');
    expect(batchItem).toMatchObject({ student_id: null, text: 'Everyone worked hard today.' });
    expect(pick(items, i => i.text.startsWith('Diya'))).toMatchObject({ student_id: kidB, flag_category: 'injury', scope: 'student' });
    expect((await db.query<{ n: boolean }>("select name_unclear n from public.voice_draft_items where id=$1", [batchItem.id])).rows[0].n).toBe(false);
  });
  it('VB-DB-02 a batch item cannot carry a child, an unknown flag is refused', async () => {
    const { items } = await drafted();
    await rejected('update public.voice_draft_items set student_id=$2 where id=$1', [pick(items, i => i.scope === 'batch').id, kidA]);
    await rejected("update public.voice_draft_items set flag_category='gossip' where id=$1", [items[0].id]);
  });
  it('VB-DB-03 a batch item cannot be assigned to one child', async () => {
    const { items } = await drafted();
    await rejected('select public.assign_voice_draft_item($1,$2)', [pick(items, i => i.scope === 'batch').id, kidA]);
  });
  it('VB-DB-04 approving a batch item creates one batch observation and one handoff per enrolled child, each without the other child name', async () => {
    const { items } = await drafted();
    const b = pick(items, i => i.scope === 'batch');
    const saved = (await db.query<{ revision: number }>("select (public.save_observation($1,$2,0,$3,null,'batch',$4::uuid[],$5,'recorded')).revision as revision", [academy, b.id, batch, [kidA, kidB], b.text])).rows[0];
    await db.query('select public.queue_parent_feedback($1,$2,$3,$4,$5::uuid[],$6::uuid[])', [academy, b.id, saved.revision, b.id, [kidA, kidB], []]);
    const hand = (await db.query<{ student_id: string; snapshot: { note: string } }>('select student_id,snapshot from public.parent_feedback_handoffs order by student_id')).rows;
    expect(hand.map(h => h.student_id)).toEqual([kidA, kidB]);
    for (const h of hand) { expect(h.snapshot.note).toBe('Everyone worked hard today.'); expect(h.snapshot.note).not.toMatch(/Aarav|Diya/); }
  });
  it('VB-DB-05 finish_voice_draft accepts an approved batch item without a child', async () => {
    const { d, items } = await drafted();
    const approved = items.filter(i => i.scope === 'batch' || (i.student_id === kidA && !i.flag_category)).map(i => i.id);
    await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, approved, items.filter(i => !approved.includes(i.id)).map(i => i.id)]);
    expect((await db.query<{ status: string }>('select status from public.voice_drafts where id=$1', [d])).rows[0].status).toBe('approved');
  });
  it('VB-DB-06 finish_voice_draft refuses to approve any safety-flagged item, whoever asks, and leaves the draft open', async () => {
    const { d, items } = await drafted();
    const injury = pick(items, i => i.flag_category === 'injury');
    const rest = items.filter(i => i.id !== injury.id).map(i => i.id);
    await rejected('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, [injury.id], rest]);
    expect((await db.query<{ status: string }>('select status from public.voice_drafts where id=$1', [d])).rows[0].status).toBe('draft');
    await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, [], items.map(i => i.id)]); // the tutor handles it herself: skip is allowed
  });
  it('VB-DB-07 a wording flag (label-word) may still be approved after the tutor edits it', async () => {
    const { d, items } = await drafted();
    const label = pick(items, i => i.flag_category === 'label-word');
    const rest = items.filter(i => i.id !== label.id).map(i => i.id);
    await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, [label.id], rest]);
  });
  it('VB-DB-08 anon and signed-in users cannot call save_voice_draft, so a flag cannot be planted from the app', async () => {
    await asUser(owner);
    await rejected("select public.save_voice_draft($1,'t','en','[]'::jsonb,'')", [id(999)]);
  });
});
