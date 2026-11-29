import { supabase } from '../auth/client';
import type { PageState, PageValues, PublicPage } from './page';
type Mine = { eligible: boolean; status: 'off' | 'shared'; token: string | null; shared_at: string | null; values: PageValues };
export type MyPage = PageState & { eligible: boolean };
async function rpc<T>(name: string, args?: object): Promise<T> { if (!supabase) throw new Error('Client unavailable'); const r = await supabase.rpc(name, args); if (r.error) throw r.error; return r.data as T; }
const shape = (m: Mine): MyPage => ({ eligible: m.eligible, status: m.status, token: m.token, values: m.values });
export const loadMyPage = async () => shape(await rpc<Mine>('get_my_coach_page'));
export const savePage = async (v: PageValues) => shape(await rpc<Mine>('save_coach_page', { p_activity: v.activity.trim(), p_about: v.about.trim(), p_age_group: v.age_group.trim(), p_area: v.area.trim(), p_price_note: v.price_note.trim() }));
export const publishPage = async () => shape(await rpc<Mine>('publish_coach_page'));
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
