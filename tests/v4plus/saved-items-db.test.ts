// W2.6 (requirements 12.06 Save for later "My ideas", 12.08 Activity feedback useful / tried / not relevant).
// Validates supabase/candidates/202612141810_coach_saved_items.sql and src/teaching/savedItemsService.ts end to end on a
// DISPOSABLE in-memory database only (never parentplus-dev). Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { loadIdeaHistory, loadSavedIdeas, saveIdeaState, SAVED_PAGE_SIZE } from '../../src/teaching/savedItemsService';
import { markIdea } from '../../src/teaching';
import { actAs, pgliteClient, uid } from './persona-pglite';

const [owner, other] = [1, 2].map(uid);
let db: PGlite;
let client: ReturnType<typeof pgliteClient>;

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612141810_coach_saved_items.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
  client = pgliteClient(db);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('coach_saved_items (12.06, 12.08)', () => {
  it('12.06: saving an idea puts it in "My ideas", newest first', async () => {
    await actAs(db, owner);
    expect(await saveIdeaState(client, 'dr-lines-patterns', 'saved', '2026-12-10')).toEqual({ ok: true });
    expect(await saveIdeaState(client, 'dr-colour-mixing', 'saved', '2026-12-12')).toEqual({ ok: true });
    expect(await loadSavedIdeas(client, owner, 0)).toEqual({ ok: true, ids: ['dr-colour-mixing', 'dr-lines-patterns'], more: false });
  });
  it('12.08: useful and tried keep the idea saved; not relevant removes it (same rule as markIdea)', async () => {
    await actAs(db, owner);
    await saveIdeaState(client, 'dr-lines-patterns', 'saved', '2026-12-10');
    await saveIdeaState(client, 'dr-lines-patterns', 'tried', '2026-12-11');
    await saveIdeaState(client, 'dr-colour-mixing', 'saved', '2026-12-10');
    await saveIdeaState(client, 'dr-colour-mixing', 'useful', '2026-12-12');
    await saveIdeaState(client, 'dr-story-scene', 'saved', '2026-12-10');
    await saveIdeaState(client, 'dr-story-scene', 'not_relevant', '2026-12-13');
    const history = await loadIdeaHistory(client, owner);
    const pure = [
      ['dr-lines-patterns', 'saved', '2026-12-10'], ['dr-lines-patterns', 'tried', '2026-12-11'], ['dr-colour-mixing', 'saved', '2026-12-10'],
      ['dr-colour-mixing', 'useful', '2026-12-12'], ['dr-story-scene', 'saved', '2026-12-10'], ['dr-story-scene', 'not_relevant', '2026-12-13'],
    ].reduce((h, [id, s, d]) => markIdea(h, id, s as never, d), [] as ReturnType<typeof markIdea>);
    const byId = (h: typeof pure) => [...h].sort((a, b) => a.id.localeCompare(b.id));
    expect(history.ok && byId(history.history)).toEqual(byId(pure));
    expect((await loadSavedIdeas(client, owner, 0)).ids).toEqual(['dr-colour-mixing', 'dr-lines-patterns']);
  });
  it('paginates "My ideas" 25 a page (ARCHITECTURE section 17)', async () => {
    await actAs(db, owner);
    expect(SAVED_PAGE_SIZE).toBe(25);
    for (let i = 0; i < 30; i++) await saveIdeaState(client, `dr-idea-${String(i).padStart(2, '0')}`, 'saved', `2026-11-${String(i % 28 + 1).padStart(2, '0')}`);
    const p0 = await loadSavedIdeas(client, owner, 0); const p1 = await loadSavedIdeas(client, owner, 1);
    expect(p0.ids).toHaveLength(25); expect(p0.more).toBe(true);
    expect(p1.ids).toHaveLength(5); expect(p1.more).toBe(false);
    expect(new Set([...p0.ids, ...p1.ids]).size).toBe(30);
  });
  it('refuses unknown states and malformed ids before any call (fail closed)', async () => {
    await actAs(db, owner);
    expect(await saveIdeaState(client, 'dr-lines-patterns', 'loved' as never, '2026-12-10')).toEqual({ ok: false, error: 'Unknown idea state.' });
    expect(await saveIdeaState(client, 'DROP TABLE', 'saved', '2026-12-10')).toEqual({ ok: false, error: 'Unknown idea.' });
    expect(await saveIdeaState(client, 'dr-lines-patterns', 'saved', '10/12/2026')).toEqual({ ok: false, error: 'Unknown date.' });
    expect((await loadIdeaHistory(client, owner)).history).toEqual([]);
  });
  it('the database itself refuses bad states and ids (direct calls)', async () => {
    await actAs(db, owner);
    const r = await client.rpc('coach_saved_item_mark', { item: 'dr-x', new_state: 'loved', on_date: '2026-12-10' });
    expect(r.error?.code).toBe('23514');
    const r2 = await client.rpc('coach_saved_item_mark', { item: 'Bad Id!', new_state: 'saved', on_date: '2026-12-10' });
    expect(r2.error?.code).toBe('23514');
  });
  it('another coach can neither read nor change my ideas; anon has no access', async () => {
    await actAs(db, owner); await saveIdeaState(client, 'dr-lines-patterns', 'saved', '2026-12-10');
    await actAs(db, other);
    expect((await loadIdeaHistory(client, owner)).history).toEqual([]);
    await saveIdeaState(client, 'dr-lines-patterns', 'not_relevant', '2026-12-11');
    await actAs(db, owner);
    expect((await loadSavedIdeas(client, owner, 0)).ids).toEqual(['dr-lines-patterns']);
    await actAs(db, null);
    expect(await saveIdeaState(client, 'dr-lines-patterns', 'saved', '2026-12-10')).toMatchObject({ ok: false });
    const read = await loadIdeaHistory(client, owner);
    expect(read).toMatchObject({ ok: false, history: [] });
  });
  it('a failed read returns ok:false with an empty history, never throws', async () => {
    const broken = { from: () => ({ select: () => ({ eq: () => ({ order: () => ({ range: () => Promise.resolve({ data: null, error: { message: 'offline' } }) }) }) }) }) };
    expect(await loadIdeaHistory(broken, owner)).toEqual({ ok: false, history: [], error: 'Could not load your ideas.' });
  });
});
