// Saved ideas service (W2.6; requirements 12.06 Save for later "My ideas", 12.08 Activity feedback). Reads and writes
// coach_saved_items (candidate 202612141810, owner-only RLS). Mapping only: the state rule is markIdea in tryThis.ts and
// the database applies the same rule. The caller passes the date (no clock here). Lists are paged 25 at a time.
import { IDEA_STATES, type IdeaHistory, type IdeaRecord, type IdeaState } from './tryThis';

type Res = { data: unknown; error: { message?: string } | null };
type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<Res> };
type ReadClient = { from: (table: string) => unknown };
type Builder = { select(c: string): Builder; eq(c: string, v: unknown): Builder; not(c: string, op: string, v: unknown): Builder;
  order(c: string, o?: { ascending?: boolean }): Builder; range(a: number, z: number): PromiseLike<Res> };
type Row = { item_id: string; state: IdeaState; state_on: string; saved_on: string | null; times_aside?: number };

export const SAVED_PAGE_SIZE = 25;
const HISTORY_PAGE = 500;
const HISTORY_MAX = 2000;
const ID = /^[a-z0-9][a-z0-9_.-]{0,79}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
// The API returns dates as 'YYYY-MM-DD'; some drivers return a Date at local midnight. Either way keep the calendar day.
const pad = (n: number) => String(n).padStart(2, '0');
const day = (v: unknown) => v instanceof Date ? `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}` : String(v ?? '').slice(0, 10);

export async function saveIdeaState(client: RpcLike, id: string, state: IdeaState, date: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!IDEA_STATES.includes(state)) return { ok: false, error: 'Unknown idea state.' };
  if (!ID.test(id)) return { ok: false, error: 'Unknown idea.' };
  if (!DAY.test(date)) return { ok: false, error: 'Unknown date.' };
  try {
    const r = await client.rpc('coach_saved_item_mark', { item: id, new_state: state, on_date: date });
    return r.error ? { ok: false, error: 'Could not save. Try again.' } : { ok: true };
  } catch { return { ok: false, error: 'Could not save. Try again.' }; }
}

const HISTORY_COLUMNS = 'item_id,state,state_on,saved_on';
// The whole history the Try This picker needs (latest state per idea), read in pages of 500 up to 2,000 ideas.
export async function loadIdeaHistory(client: ReadClient, userId: string): Promise<{ ok: boolean; history: IdeaHistory; error?: string }> {
  const history: IdeaHistory = [];
  try {
    for (let from = 0; from < HISTORY_MAX; from += HISTORY_PAGE) {
      const ask = (columns: string) => (client.from('coach_saved_items') as Builder).select(columns).eq('user_id', userId).order('item_id').range(from, from + HISTORY_PAGE - 1);
      let r = await ask(HISTORY_COLUMNS + ',times_aside'); if ((r.error as { code?: string } | null)?.code === '42703') r = await ask(HISTORY_COLUMNS); // the count came later (202612231850)
      if (r.error) return { ok: false, history: [], error: 'Could not load your ideas.' };
      const rows = (r.data ?? []) as Row[];
      for (const x of rows) {
        if (!IDEA_STATES.includes(x.state)) continue;
        const rec: IdeaRecord = { id: x.item_id, state: x.state, date: day(x.state_on), ...(x.saved_on ? { savedOn: day(x.saved_on) } : {}), ...(typeof x.times_aside === 'number' ? { times: x.times_aside } : {}) };
        history.push(rec);
      }
      if (rows.length < HISTORY_PAGE) break;
    }
    return { ok: true, history };
  } catch { return { ok: false, history: [], error: 'Could not load your ideas.' }; }
}

// 12.06 "My ideas": saved ideas, newest first, one page of 25. `more` says whether another page exists.
export async function loadSavedIdeas(client: ReadClient, userId: string, page: number): Promise<{ ok: boolean; ids: string[]; more: boolean; error?: string }> {
  const from = Math.max(0, Math.floor(page)) * SAVED_PAGE_SIZE;
  try {
    const r = await (client.from('coach_saved_items') as Builder).select('item_id,saved_on').eq('user_id', userId).not('saved_on', 'is', null)
      .order('saved_on', { ascending: false }).order('item_id').range(from, from + SAVED_PAGE_SIZE);
    if (r.error) return { ok: false, ids: [], more: false, error: 'Could not load your ideas.' };
    const rows = (r.data ?? []) as Pick<Row, 'item_id'>[];
    return { ok: true, ids: rows.slice(0, SAVED_PAGE_SIZE).map(x => x.item_id), more: rows.length > SAVED_PAGE_SIZE };
  } catch { return { ok: false, ids: [], more: false, error: 'Could not load your ideas.' }; }
}
