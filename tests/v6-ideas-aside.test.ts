// V6-R-38: an idea put aside twice is not offered again. supabase/candidates/202612231850_v6_ideas_aside.sql on a DISPOSABLE in-memory database; fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { loadIdeaHistory, saveIdeaState } from '../src/teaching';
import { actAs, pgliteClient, uid } from './v4plus/persona-pglite';

const [owner, other] = [1, 2].map(uid);
let db: PGlite;
let client: ReturnType<typeof pgliteClient>;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202612141810_coach_saved_items', '202612231850_v6_ideas_aside', '202612231850_v6_ideas_aside']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8')); // the last one twice: applying it again changes nothing
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
  client = pgliteClient(db);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('putting an idea aside', () => {
  const id = 'dr-lines-patterns', of = async () => (await loadIdeaHistory(client, owner)).history.find(h => h.id === id);
  it('counts once a day, and saving it later starts afresh', async () => {
    await actAs(db, owner); await saveIdeaState(client, id, 'not_relevant', '2026-12-10'); expect(await of()).toMatchObject({ state: 'not_relevant', times: 1 }); await saveIdeaState(client, id, 'not_relevant', '2026-12-10'); expect((await of())!.times).toBe(1);
    await saveIdeaState(client, id, 'not_relevant', '2026-12-20'); expect((await of())!.times).toBe(2); await saveIdeaState(client, id, 'saved', '2026-12-21'); expect(await of()).toMatchObject({ state: 'saved', times: 0, savedOn: '2026-12-21' });
  });
  it('other marks in between keep the count', async () => { await actAs(db, owner); await saveIdeaState(client, id, 'not_relevant', '2026-12-10'); await saveIdeaState(client, id, 'shown', '2026-12-25'); await saveIdeaState(client, id, 'not_relevant', '2026-12-26'); expect((await of())!.times).toBe(2); });
  it('is each coach’s own', async () => { await actAs(db, owner); await saveIdeaState(client, id, 'not_relevant', '2026-12-10'); await actAs(db, other); expect((await loadIdeaHistory(client, owner)).history).toEqual([]); });
  it('what was put aside before the count existed counts once', async () => {
    await db.exec(`reset role; insert into public.coach_saved_items(user_id,item_id,state,state_on,times_aside) values ('${owner}','${id}','not_relevant','2026-12-01',0)`); await db.exec(readFileSync('supabase/candidates/202612231850_v6_ideas_aside.sql', 'utf8')); await actAs(db, owner); expect((await of())!.times).toBe(1);
  });
});
it('a database without the count: the history is read as before', async () => {
  const asked: string[] = [], q = (columns: string) => { asked.push(columns); const r = columns.includes('times_aside') ? { data: null, error: { code: '42703' } } : { data: [{ item_id: 'x1', state: 'not_relevant', state_on: '2026-12-01', saved_on: null }], error: null }, b: Record<string, unknown> = {}; for (const k of ['eq', 'order']) b[k] = () => b; b.range = async () => r; return b; };
  expect(await loadIdeaHistory({ from: () => ({ select: q }) } as never, 'u')).toEqual({ ok: true, history: [{ id: 'x1', state: 'not_relevant', date: '2026-12-01' }] }); expect(asked).toHaveLength(2);
});
