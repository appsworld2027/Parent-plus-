// W3.2 (8.10): load and save for the V4+ page editor, over the existing RPCs (get_my_coach_page, save_coach_page, save_coach_page_v2, publish_coach_page).
import { supabase } from '../auth/client';
import type { PageValues } from './page';
import { emptyV2, type PageV2Values } from './pageV2';
import { PublishRefused, photoUrl, savePage, savePageV2, setPagePhoto, uploadPagePhoto, type RemovedField, type StrippedPhoto } from './service';

export type MyPageV2 = { eligible: boolean; status: 'off' | 'shared'; token: string | null; v1: PageValues; v2: PageV2Values; photoFolder: string | null; photoPath: string | null; unpublishedChanges: boolean; removed: RemovedField[]; /** The published address, where the server says that it was made from the coach's own name; null otherwise and on an older server. */ ownAddress: string | null };
type Raw = { eligible: boolean; status: 'off' | 'shared'; token: string | null; values: PageValues; v2?: Partial<PageV2Values> & { photo_path?: string | null }; photo_folder?: string | null; unpublished_changes?: boolean; removed?: RemovedField[];
  published?: { slug?: string } | null; /** Candidate 202612254120: the server made the address from the coach's own name. Missing on an older server. */ address_made?: boolean };
async function rpc<T>(name: string, args?: object): Promise<T> { if (!supabase) throw new Error('Client unavailable'); const r = await supabase.rpc(name, args); if (r.error) throw r.error; return r.data as T; }
/** The one address the server vouches for: the published one, or the saved one while the page is off. Only the server's own yes counts. */
export function ownAddress(m: { status?: unknown; address_made?: unknown; published?: unknown; v2?: unknown } | null | undefined): string | null {
  const from = (m?.status === 'shared' ? m.published : m?.v2) as { slug?: unknown } | null | undefined; return m?.address_made === true && typeof from?.slug === 'string' && from.slug ? from.slug : null;
}
export async function loadMyPageV2(): Promise<MyPageV2> {
  const m = await rpc<Raw>('get_my_coach_page'), e = emptyV2(), v = m.v2 ?? {};
  return { eligible: m.eligible, status: m.status, token: m.token, v1: m.values, photoFolder: m.photo_folder ?? null, photoPath: m.v2?.photo_path ?? null, unpublishedChanges: !!m.unpublished_changes, removed: m.removed ?? [],
    ownAddress: ownAddress(m),
    v2: { slug: v.slug ?? e.slug, experience: v.experience ?? '', qualifications: v.qualifications ?? '', philosophy: v.philosophy ?? '', teaching_modes: v.teaching_modes ?? [], programmes: v.programmes ?? [], contact_channels: v.contact_channels ?? [] } };
}
// Draft first (v1, then v2). A shared page then republishes through the validated step; if the server refuses, the draft is kept and guests keep the last shared version.
export async function saveEditor(v1: PageValues, v2: PageV2Values, shared: boolean): Promise<MyPageV2> {
  await savePage(v1); await savePageV2(v2);
  if (shared) { const m = await rpc<{ published?: boolean | object | null; field_errors?: Record<string, string> }>('publish_coach_page'); if (m.published === false) throw new PublishRefused(m.field_errors ?? {}); }
  return loadMyPageV2();
}

// 8.08 / D-V4P-13: adapters for the photo picker (src/creative CoachPhotoPicker). Plain messages; nothing technical reaches the coach.
export type PhotoDone = { ok: true } | { ok: false; message: string };
export async function savePagePhoto(photo: StrippedPhoto, noChildren: boolean): Promise<PhotoDone> {
  try { await uploadPagePhoto(photo, noChildren); return { ok: true }; }
  catch (e) { return { ok: false, message: /Save a page first/i.test(String((e as Error)?.message)) ? 'Save your page first, then add a photo.' : 'Your photo was not saved. Try again.' }; }
}
export async function removePagePhoto(): Promise<PhotoDone> {
  try { await setPagePhoto(null, false); return { ok: true }; } catch { return { ok: false, message: 'Your photo was not removed. Try again.' }; }
}
// The coach reads their own folder (storage policy), so the preview shows the real photo; any failure keeps the illustration.
export const pagePhotoUrl = (path: string | null) => photoUrl(path);
// QA #525 item 4: the preview shows the name parents will see, which the public RPC reads from provider_profiles.name. null = unreadable (caller labels the preview name partial).
type NameRead = { from(t: string): { select(c: string): { eq(c: string, v: unknown): { maybeSingle(): PromiseLike<{ data: unknown; error: unknown }> } } } };
export async function loadProfileName(client: NameRead, userId: string): Promise<string | null> {
  try {
    const r = await client.from('provider_profiles').select('name').eq('user_id', userId).maybeSingle();
    const n = (r.data as { name?: unknown } | null)?.name;
    return !r.error && typeof n === 'string' && n.trim() ? n.trim() : null;
  } catch { return null; }
}
