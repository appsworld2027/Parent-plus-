// V7 S-27 T9 database leg: the child card (prototype v4 V.card, state model "Child card") on a DISPOSABLE in-memory database (PGlite).
// Never a live project. Fictional data only. Covers: owner approves and withdraws; parents read approved cards of their own linked child only;
// another academy, a stranger, an unlinked parent and anon see nothing; no direct writes; promise wording and empty cards refused (fail closed).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { promiseIn } from '../src/teachingpath/promise';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, stranger, otherCoach, oldParent] = [1, 2, 3, 4, 5].map(id);
const [academy, otherAcademy, student, sibling, family, child, oldFamily, oldChild] = [11, 12, 21, 22, 51, 52, 53, 54].map(id);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
const rows = async (sql: string, args: unknown[] = []) => (await db.query(sql, args)).rows as Record<string, any>[];
async function call(sql: string, args: unknown[] = []) { try { await db.query(sql, args); return ''; } catch (e: any) { return `${e.code ?? ''}:${e.message ?? e}`; } }
const approve = (a: string, s: string, sig = 'sig-aaaaaaaa', idea = '', text = 'Came to 3 of 4 recorded classes.', month = '2026-11') =>
  call('select public.approve_child_card($1,$2,$3,$4,$5,$6)', [a, s, month, sig, idea, text]);
const withdraw = (a: string, s: string, month = '2026-11') => call('select public.withdraw_child_card($1,$2,$3)', [a, s, month]);
const cards = () => rows('select student_id, month, status, signature, idea from public.child_cards order by student_id');

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290034_teaching_path.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612061000_child_cards.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [stranger, 's'], [otherCoach, 'o'], [oldParent, 'q']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$3,'Aarav Test'),($2,$3,'Meera Test')`, [student, sibling, academy]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family'),($3,$4,'Old Parent','Old Family')`, [family, parent, oldFamily, oldParent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Aarav'),($3,$4,'Meera')`, [child, family, oldChild, oldFamily]);
  await db.exec('set session_replication_role = replica');
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id,active) values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7,true),($1,$8,$9,$10,$11,'q@example.test',now(),$6,$12,false)`,
    [academy, student, family, child, parent, coach, id(61), sibling, oldFamily, oldChild, oldParent, id(62)]);
  await db.exec('set session_replication_role = origin');
});

describe('S-27 T9 child_cards (database leg)', () => {
  it('nothing is visible to anyone before the coach approves', async () => {
    for (const u of [coach, parent, stranger, otherCoach]) { await as(u); expect((await cards()).length, u).toBe(0); }
  });
  it('the owner approves a card: stored with student, month, status approved, signature and idea', async () => {
    await as(coach);
    expect(await approve(academy, student, 'sig-aaaaaaaa', 'Roll playdough snakes together and make a spiral.')).toBe('');
    expect(await cards()).toEqual([{ student_id: student, month: '2026-11', status: 'approved', signature: 'sig-aaaaaaaa', idea: 'Roll playdough snakes together and make a spiral.' }]);
  });
  it('approving again with the same signature is a no-op (a retry after a lost reply keeps one row)', async () => {
    await as(coach); expect(await approve(academy, student, 'sig-aaaaaaaa', 'Roll playdough snakes together and make a spiral.')).toBe('');
    expect((await cards()).length).toBe(1);
  });
  it('the linked parent reads the approved card of their own child only', async () => {
    await as(parent);
    const r = await rows('select student_id, status, card_text from public.child_cards');
    expect(r).toEqual([{ student_id: student, status: 'approved', card_text: 'Came to 3 of 4 recorded classes.' }]);
  });
  it('a stranger, the other academy coach and a parent whose link ended see nothing', async () => {
    await as(coach); expect(await approve(academy, sibling, 'sig-bbbbbbbb')).toBe('');
    for (const u of [stranger, otherCoach, oldParent]) { await as(u); expect((await cards()).length, u).toBe(0); }
    await as(parent); expect((await cards()).map(c => c.student_id)).toEqual([student]);
  });
  it('another academy coach, a parent and a stranger cannot approve or withdraw (42501) and nothing changes', async () => {
    for (const u of [otherCoach, parent, stranger]) {
      await as(u);
      expect((await approve(academy, student, 'sig-zzzzzzzz')).startsWith('42501'), u).toBe(true);
      expect((await withdraw(academy, student)).startsWith('42501'), u).toBe(true);
    }
    await as(coach); expect((await cards()).find(c => c.student_id === student)?.signature).toBe('sig-aaaaaaaa');
  });
  it('a child of another academy cannot be carried on this academy card (42501)', async () => {
    await as(otherCoach); expect((await approve(otherAcademy, student, 'sig-cccccccc')).startsWith('42501')).toBe(true);
  });
  it('no direct insert, update or delete for signed-in users; anon cannot call the functions', async () => {
    await as(coach);
    expect(await call(`insert into public.child_cards(academy_id,student_id,month,status,signature,card_text,approved_by) values ($1,$2,'2026-10','approved','sig-dddddddd','x',$3)`, [academy, student, coach])).toMatch(/^42501/);
    expect(await call(`update public.child_cards set status = 'approved'`)).toMatch(/^42501/);
    expect(await call(`delete from public.child_cards`)).toMatch(/^42501/);
    await db.exec('reset role; set role anon;');
    expect(await approve(academy, student)).toMatch(/^42501/);
    expect(await call('select * from public.child_cards')).toMatch(/^42501/);
  });
  it('an idea that reads as a promise is refused (22023) and stored nowhere', async () => {
    await as(coach);
    expect(await approve(academy, student, 'sig-eeeeeeee', 'Will be fluent by June', 'Came to 3 of 4 recorded classes.', '2026-10')).toMatch(/^22023/);
    expect((await cards()).filter(c => c.month === '2026-10')).toEqual([]);
  });
  it('an empty card is refused with "There is nothing recorded to share yet."', async () => {
    await as(coach);
    const r = await approve(academy, student, 'sig-ffffffff', '', '   ', '2026-09');
    expect(r).toMatch(/^22023/); expect(r).toContain('There is nothing recorded to share yet.');
  });
  it('a bad month or a missing signature is refused (22023)', async () => {
    await as(coach);
    expect(await approve(academy, student, 'sig-gggggggg', '', 'x', '2026-13')).toMatch(/^22023/);
    expect(await approve(academy, student, '', '', 'x', '2026-08')).toMatch(/^22023/);
  });
  it('records changed: the coach withdraws; the parent no longer sees it and the owner sees it as withdrawn', async () => {
    await as(coach); expect(await withdraw(academy, student)).toBe('');
    expect((await cards()).find(c => c.student_id === student)?.status).toBe('withdrawn');
    await as(parent); expect((await cards()).length).toBe(0);
  });
  it('withdrawing a card that does not exist is a quiet no-op for the owner', async () => {
    await as(coach); expect(await withdraw(academy, student, '2025-01')).toBe('');
  });
  it('re-approving after a change stores the new signature on the same row and the parent sees it again', async () => {
    await as(coach); expect(await approve(academy, student, 'sig-hhhhhhhh')).toBe('');
    const mine = (await cards()).filter(c => c.student_id === student);
    expect(mine).toEqual([{ student_id: student, month: '2026-11', status: 'approved', signature: 'sig-hhhhhhhh', idea: '' }]);
    await as(parent); expect((await cards()).length).toBe(1);
  });
});

describe('S-06 promise guard: database and app agree', () => {
  const samples = ['will master by age 6', 'will be fluent by June', 'Guaranteed result', 'Best in the class', 'better than the other children', '100% sure',
    'pakka seekh jayega', 'वह ज़रूर सीख जाएगा', 'Making friends with clay', 'Rolls a coil', 'Pinch pots', 'First 1-3 months', 'Joins two pieces with a little water',
    'Says letter sounds', 'Mix two paints and name the new colour.', 'Will try the wheel next week'];
  it('text_reads_as_promise matches promiseIn on every sample', async () => {
    await db.exec('reset role');
    for (const s of samples) {
      const [r] = await rows('select public.text_reads_as_promise($1) as p', [s]);
      expect(r.p, s).toBe(promiseIn([s]) !== null);
    }
  });
});
