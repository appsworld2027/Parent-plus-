import { assertWithinPages } from '../shared/paging';
import { supabase } from '../auth/client';
import { PAGE_FIELDS, type PageState, type PageValues, type PublicPage } from './page';
import type { PageRef, PageV2Values, PublicPageV2 } from './pageV2';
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
    assertWithinPages(offset, 500, 'students');
    const r = await supabase.from('students').select('name').order('id').range(offset, offset + 499);
    if (r.error) throw r.error;
    names.push(...(r.data ?? []).map(x => String(x.name)));
    if ((r.data?.length ?? 0) < 500) return names;
  }
}
export const sharedUrl = (token: string) => `${globalThis.location?.origin ?? ''}/c/${token}`;
// W3.1 page v2 (supabase/candidates/202612141829_coach_page_v2_a.sql and _b.sql). Draft only; publish() above validates and copies every field.
export type PublicPageV2Payload = Omit<PublicPageV2, 'photo_url'> & { photo_path: string | null };
export const savePageV2 = async (v: PageV2Values) => rpc<Mine & { v2: PageV2Values }>('save_coach_page_v2', { p: v });
export const setBatchOnPage = (batch: string, show: boolean, seats: number | null) => rpc<void>('set_batch_on_page', { p_batch: batch, p_show: show, p_seats: seats });
// D-V4P-13: the coach's own photo; the server refuses it without the "no children in this photo" confirmation or outside the coach's opaque
// folder (get_my_coach_page.photo_folder, never the auth id). L9 owns the picker and strips EXIF/GPS (#489 preparePhoto) before calling
// uploadPagePhoto; the server cannot read image metadata, so that strip is the control (residual risk in #488).
export const setPagePhoto = (path: string | null, noChildren: boolean) => rpc<Mine>('set_coach_page_photo', { p_path: path, p_no_children: noChildren });
export type StrippedPhoto = { bytes: Uint8Array; mime: 'image/jpeg' | 'image/png' | 'image/webp'; ext: 'jpg' | 'png' | 'webp' };
export async function uploadPagePhoto(photo: StrippedPhoto, noChildren: boolean): Promise<Mine> {
  if (!supabase) throw new Error('Client unavailable');
  if (!noChildren) throw new Error('Confirm there are no children in this photo');
  const folder = (await rpc<{ photo_folder?: string }>('get_my_coach_page')).photo_folder;
  if (!folder) throw new Error('Save a page first');
  const path = `${folder}/${(globalThis.crypto?.randomUUID?.() ?? `${Date.now()}`).replace(/[^A-Za-z0-9_-]/g, '')}.${photo.ext}`;
  const up = await supabase.storage.from('coach-photos').upload(path, photo.bytes, { contentType: photo.mime, upsert: false });
  if (up.error) throw up.error;
  return setPagePhoto(path, true);
}
// P137 M1: the bucket is private; a guest gets a short-lived signed URL, which storage grants only for the published photo of a shared page.
export async function photoUrl(path: string | null): Promise<string | null> {
  if (!path || !supabase) return null;
  const r = await supabase.storage.from('coach-photos').createSignedUrl(path, 3600);
  return r.error ? null : r.data?.signedUrl ?? null;
}
export async function loadPublicPageV2(ref: PageRef): Promise<PublicPageV2 | null> {
  const p = await rpc<PublicPageV2Payload | null>('public_coach_page_v2', { p_ref: ref.ref });
  if (!p) return null;
  const { photo_path, ...rest } = p;
  return { ...rest, photo_url: await photoUrl(photo_path) };
}
// 10.04 / 10.08: the coach's published FAQ answers for a page ref (slug or token). Any failure gives null: the chips still answer from the page facts.
export async function loadFaqByRef(ref: PageRef): Promise<Partial<Record<string, string>> | null> {
  try { const d = await rpc<unknown>('get_shared_coach_faq_by_ref', { p_ref: ref.ref }); return d && typeof d === 'object' && !Array.isArray(d) ? d as Partial<Record<string, string>> : null; } catch { return null; }
}
