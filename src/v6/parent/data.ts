// Reads the page behind a link for a guest, and a coach's own page for the preview. The database decides what is published.
import { supabase } from '../../auth/client';
import { loadMyPageV2 } from '../../coachpage/editorService';
import type { PageRef } from '../../coachpage/pageV2';
import { loadChildNames, loadFaqByRef, loadPublicPageV2 } from '../../coachpage/service';
import { loadThemeCopy, type Release, type ReleaseReader } from '../../library';
import { linkOf } from '../identity/facts';
import { assemble, draftPage, readExtra, type Extra, type ParentPage } from './page';

async function loadExtra(ref: string | null): Promise<Extra | null> {
  if (!supabase) return null;
  try { const r = await supabase.rpc('v6_page_extra', { p_ref: ref }); return r.error ? null : readExtra(r.data); } catch { return null; }
}
/** How long a page waits for its subject's words. After that it opens with the neutral ones: a parent always gets the page. */
const WORDS_MS = 5000;
/** The page once its subject's words are here, so its headline never changes in front of a parent. Words that cannot be loaded hold nothing up. */
async function withWords(page: ParentPage): Promise<ParentPage> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([loadThemeCopy(page.subject), new Promise(done => { timer = setTimeout(done, WORDS_MS); })]); clearTimeout(timer);
  return page;
}
const host = () => globalThis.location?.host ?? '';
/** null: unknown, switched off or never published; all look the same to a guest. A failed request throws. */
export async function loadGuestPage(ref: PageRef): Promise<ParentPage | null> {
  const [page, extra, answers] = await Promise.all([loadPublicPageV2(ref), loadExtra(ref.ref), loadFaqByRef(ref)]);
  return page && withWords(assemble(page, extra, { ref, address: `${host()}/c/${ref.ref}`, answers }));
}
/** The coach's own page as parents see it; the draft while it is not published. Never something that can send. null: no page yet. */
export async function loadOwnPage(): Promise<ParentPage | null> {
  const mine = await loadMyPageV2(), shared = mine.status === 'shared' && mine.token ? { kind: 'token', ref: mine.token } as const : null;
  if (shared) {
    const live = await loadGuestPage(shared);
    const names = live && await loadChildNames().catch(() => null); // not known: the address that can name nobody
    if (live) return { ...live, ref: null, address: linkOf(host(), names ? live.page.slug ?? '' : '', shared.ref, names ?? [], mine.ownAddress) };
  }
  if (!mine.v1.activity.trim()) return null;
  const extra = await loadExtra(null), v = mine.v2;
  const page = draftPage(mine.v1, { slug: v.slug, experience: v.experience, qualifications: v.qualifications, philosophy: v.philosophy, teaching_modes: v.teaching_modes, programmes: v.programmes, contact_channels: v.contact_channels }, extra?.name ?? '');
  return withWords(assemble(page, extra, { ref: null, address: v.slug ? `${host()}/c/${v.slug}` : host(), answers: null }));
}
/** Founders' newest wording for a guest. The signed-in app reads it in the shell; that reader needs an account. */
export const guestWording: ReleaseReader = {
  newestVersion: async () => { const r = await supabase!.from('library_release').select('version').order('version', { ascending: false }).limit(1).maybeSingle(); if (r.error) throw r.error; return (r.data as { version: number } | null)?.version ?? null; },
  read: async version => { const r = await supabase!.from('library_release').select('version,copy').eq('version', version).maybeSingle(); if (r.error) throw r.error; return r.data; },
};
export type { Release };
/** After an enquiry was turned away: has the coach switched the page off? false when it cannot be read. */
export const pageClosed = async (ref: PageRef): Promise<boolean> => { try { return (await loadPublicPageV2(ref)) === null; } catch { return false; } };
