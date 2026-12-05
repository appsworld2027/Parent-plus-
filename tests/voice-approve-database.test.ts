// W1-T7 database half: a drafted voice note is approved per child through the existing save_observation + queue_parent_feedback,
// then finish_voice_draft closes the draft. Disposable in-memory Postgres (PGlite); fictional data only.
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
    JSON.stringify([{ studentId: kidA, text: 'Aarav read two pages.' }, { studentId: kidB, text: 'Diya drew a map.' }]), 'Loose words'])).rows[0].d;
  await asUser(owner);
  const items = (await db.query<{ id: string; student_id: string | null; text: string }>('select id,student_id,text from public.voice_draft_items where draft_id=$1 order by text', [d])).rows;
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

describe('voice approve database', () => {
  it('VA-DB-01 approving creates one recorded observation per child with only that child as recipient and one handoff each', async () => {
    const { items } = await drafted();
    const mine = items.filter(i => i.student_id);
    for (const i of mine) await approveItem(i);
    const rec = (await db.query<{ observation_id: string; student_id: string }>('select observation_id,student_id from public.observation_recipients order by student_id')).rows;
    expect(rec).toHaveLength(2);
    expect(new Set(rec.map(r => r.observation_id)).size).toBe(2);
    const hand = (await db.query<{ student_id: string; snapshot: { note: string } }>('select student_id,snapshot from public.parent_feedback_handoffs order by student_id')).rows;
    expect(hand.map(h => h.student_id)).toEqual([kidA, kidB]);
    expect(hand.find(h => h.student_id === kidA)!.snapshot.note).not.toContain('Diya');
  });
  it('VA-DB-02 approving twice is idempotent: no second observation, no second handoff', async () => {
    const { items } = await drafted();
    const a = items.find(i => i.student_id === kidA)!;
    await approveItem(a); await approveItem(a);
    expect(Number((await db.query<{ c: string }>('select count(*) c from public.observations')).rows[0].c)).toBe(1);
    expect(Number((await db.query<{ c: string }>('select count(*) c from public.parent_feedback_handoffs')).rows[0].c)).toBe(1);
  });
  it('VA-DB-03 an edited text is what the parent snapshot carries', async () => {
    const { items } = await drafted();
    await approveItem(items.find(i => i.student_id === kidA)!, 'Aarav read two pages and asked a question.');
    expect((await db.query<{ snapshot: { note: string } }>('select snapshot from public.parent_feedback_handoffs')).rows[0].snapshot.note).toBe('Aarav read two pages and asked a question.');
  });
  it('VA-DB-04 finish_voice_draft marks approved and skipped items and closes the draft and note', async () => {
    const { note, d, items } = await drafted();
    const approved = items.filter(i => i.student_id).map(i => i.id); const skipped = items.filter(i => !i.student_id).map(i => i.id);
    await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, approved, skipped]);
    const st = (await db.query<{ status: string; n: number }>('select status,count(*)::int n from public.voice_draft_items group by status order by status')).rows;
    expect(st).toEqual([{ status: 'approved', n: 2 }, { status: 'skipped', n: 1 }]);
    expect((await db.query<{ status: string }>('select status from public.voice_drafts where id=$1', [d])).rows[0].status).toBe('approved');
    expect((await db.query<{ state: string }>('select state from public.voice_notes where id=$1', [note])).rows[0].state).toBe('approved');
    await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, approved, skipped]); // second call: no error, same result
  });
  it('VA-DB-05 finish_voice_draft refuses to leave an item undecided, an item of another draft, an unassigned child as approved, and other coaches', async () => {
    const { d, items } = await drafted();
    const assigned = items.filter(i => i.student_id).map(i => i.id); const loose = items.find(i => !i.student_id)!.id;
    await rejected('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, assigned, []]);          // loose item undecided
    await rejected('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, [...assigned, loose], []]); // approved without a child
    await rejected('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, assigned, [loose, id(999)]]); // unknown item
    await asUser(other);
    await rejected('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, assigned, [loose]]);
    await asUser(owner);
    expect((await db.query<{ status: string }>('select status from public.voice_drafts where id=$1', [d])).rows[0].status).toBe('draft');
  });
  it('VA-DB-06 a discarded note leaves no draft and cannot be finished', async () => {
    const { note, d } = await drafted();
    await db.query('select public.discard_voice_note($1)', [note]);
    await rejected('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, [], []]);
  });
  it('VA-DB-07 assigning an unassigned item to a child of the batch lets the draft be approved, and the saved item carries that child', async () => {
    const { d, items } = await drafted();
    const loose = items.find(i => !i.student_id)!;
    await db.query('select public.assign_voice_draft_item($1,$2)', [loose.id, kidA]);
    const row = (await db.query<{ student_id: string; name_unclear: boolean }>('select student_id,name_unclear from public.voice_draft_items where id=$1', [loose.id])).rows[0];
    expect(row).toEqual({ student_id: kidA, name_unclear: false });
    await approveItem({ ...loose, student_id: kidA });
    await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, items.map(i => i.id), []]);
    expect((await db.query<{ status: string }>('select status from public.voice_drafts where id=$1', [d])).rows[0].status).toBe('approved');
  });
  it('VA-DB-08 assigning is refused for a child outside the batch, another coach, an approved draft, or an unknown item', async () => {
    await db.query("insert into public.students(id,academy_id,name) values($1,$2,'Outside Fiction')", [id(80), academy]);   // not enrolled in this batch
    const { d, items } = await drafted();
    const loose = items.find(i => !i.student_id)!;
    await rejected('select public.assign_voice_draft_item($1,$2)', [loose.id, id(80)]);
    await rejected('select public.assign_voice_draft_item($1,$2)', [id(999), kidA]);
    await asUser(other);
    await rejected('select public.assign_voice_draft_item($1,$2)', [loose.id, kidA]);
    await asUser(owner);
    const all = items.filter(i => i.student_id).map(i => i.id);
    await db.query('select public.finish_voice_draft($1,$2::uuid[],$3::uuid[])', [d, all, [loose.id]]);
    await rejected('select public.assign_voice_draft_item($1,$2)', [loose.id, kidA]);
  });
});
