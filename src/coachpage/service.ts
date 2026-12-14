import { supabase } from '../auth/client';
import { PAGE_FIELDS, type PageState, type PageValues, type PublicPage } from './page';
// W3.0 (8.12): guests read only the published snapshot. removed = fields the roster re-check cut from the public copy.
export type RemovedField = { field: keyof PageValues | string; reason: string };
type Mine = { eligible: boolean; status: 'off' | 'shared'; token: string | null; shared_at: string | null; values: PageValues; removed?: RemovedField[];
  published?: boolean | object | null; version?: number; field_errors?: Record<string, string> };
export type MyPage = PageState & { eligible: boolean; removed?: RemovedField[] };
async function rpc<T>(name: string, args?: object): Promise<T> { if (!supabase) throw new Error('Client unavailable'); const r = await supabase.rpc(name, args); if (r.error) throw r.error; return r.data as T; }
const shape = (m: Mine): MyPage => ({ eligible: m.eligible, status: m.status, token: m.token, values: m.values, ...(m.removed?.length ? { removed: m.removed } : {}) });
// The server refused to publish: nothing changed for guests; fieldErrors says which field failed and why.
export class PublishRefused extends Error { constructor(public fieldErrors: Record<string, string>) { super('Publish refused'); this.name = 'PublishRefused'; } }
const refused = (m: Mine) => m.published === false;
export const loadMyPage = async () => shape(await rpc<Mine>('get_my_coach_page'));
export const savePage = async (v: PageValues) => shape(await rpc<Mine>('save_coach_page', { p_activity: v.activity.trim(), p_about: v.about.trim(), p_age_group: v.age_group.trim(), p_area: v.area.trim(), p_price_note: v.price_note.trim() }));
export async function publishPage(): Promise<MyPage> { const m = await rpc<Mine>('publish_coach_page'); if (refused(m)) throw new PublishRefused(m.field_errors ?? {}); return shape(m); }
// MODULE-CONTRACTS module 21: publish is all-or-nothing.
export async function publish(): Promise<{ ok: true; version: number } | { ok: false; fieldErrors: Record<string, string> }> {
  const m = await rpc<Mine>('publish_coach_page'); return refused(m) ? { ok: false, fieldErrors: m.field_errors ?? {} } : { ok: true, version: m.version ?? 0 };
}
// A shared page: save the draft, then republish through the validated step, so the coach's one tap still updates what parents see.
export async function saveSharedPage(v: PageValues): Promise<MyPage> { await savePage(v); return publishPage(); }
export const removedFromPage = (removed: RemovedField[] | undefined) => (removed ?? []).map(r => `${PAGE_FIELDS.find(f => f.key === r.field)?.label ?? r.field}: ${r.reason}`);
export const unpublishPage = async () => shape(await rpc<Mine>('unpublish_coach_page'));
export const loadSharedPage = (token: string) => rpc<PublicPage | null>('get_shared_coach_page', { p_token: token });
// Names of the coach's own children (RLS limits this to their academy). A failure must block publishing: never assume "no names".
export async function loadChildNames(): Promise<string[]> {
  if (!supabase) throw new Error('Client unavailable');
  const names: string[] = [];
  for (let offset = 0; ; offset += 500) {
    const r = await supabase.from('students').select('name').order('id').range(offset, offset + 499);
    if (r.error) throw r.error;
    names.push(...(r.data ?? []).map(x => String(x.name)));
    if ((r.data?.length ?? 0) < 500) return names;
  }
}
export const sharedUrl = (token: string) => `${globalThis.location?.origin ?? ''}/c/${token}`;
