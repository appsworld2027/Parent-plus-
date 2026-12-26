// W3.1 page v2 (8.02, 8.05, 8.06, 8.07, 8.09, 8.13, 8.14, 10.12; D-V4P-03 readable slug, D-V4P-13 coach photo). Pure rules, no Supabase.
// Client mirror of coach_private.page_field_errors over flatten_v2 and the coach_pages slug check (supabase/candidates/202612141829_coach_page_v2_a.sql). The server decides.
import type { AccentKey } from '../curriculum';
import { shipped, type AppTextKey, type Words } from '../library';
import type { PageValues, PublicPage } from './page';
import { PUBLIC_TEXT_MESSAGES, crossFieldContact, learnerTokens, nameKey, validatePublic } from './validate';

export type TeachingMode = 'online' | 'offline' | 'home';
export type ContactChannel = 'whatsapp' | 'call';
export type Programme = { name: string; outcomes: string[] };
export type PageV2Values = { slug: string; experience: string; qualifications: string; philosophy: string;
  teaching_modes: readonly TeachingMode[]; programmes: Programme[]; contact_channels: readonly ContactChannel[] };
// 8.07 / 8.13: one published timing row. Live from the coach's upcoming classes of batches ticked "show on page"; never a child count.
export type PageTiming = { label: string; day: string; time: string; minutes: number; seats: number | null; /** Which class of the page it is: 1, 2, 3. Not said by an older server. */ group?: number };
export type PublicPageV2 = PublicPage & Omit<PageV2Values, 'slug'> & { slug: string | null; photo_url: string | null; theme_key: AccentKey | null; pack: string; timings: PageTiming[] };

/** What guests read instead of a class name that would name a child (coach_private.page_timings). */
export const HIDDEN_CLASS_LABEL = 'Class group';
export const TEACHING_MODES: TeachingMode[] = ['online', 'offline', 'home'];
export const CONTACT_CHANNELS: ContactChannel[] = ['whatsapp', 'call'];
const MODES: Record<TeachingMode, AppTextKey> = { online: 'par_faq.mode-online', offline: 'par_faq.mode-offline', home: 'page.home' };
/** How a coach teaches, as parents read it; `t`: the screen's own words. */
export const modeLabel = (m: TeachingMode, t: Words = shipped): string => t(MODES[m]);
export const MODE_LABELS: Record<TeachingMode, string> = { online: modeLabel('online'), offline: modeLabel('offline'), home: modeLabel('home') };
export const CHANNEL_LABELS: Record<ContactChannel, string> = { whatsapp: 'WhatsApp', call: 'Phone call' };
export const emptyV2 = (): PageV2Values => ({ slug: '', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [] });

// D-V4P-03: lower-case letters and digits in words joined by single hyphens, 3 to 40 characters. A 64-character token can never be a slug.
export const SLUG_SHAPE = /^(?=.{3,40}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const RESERVED_SLUGS = ['admin', 'api', 'app', 'auth', 'c', 'coach', 'coaches', 'draft', 'draft-preview', 'help', 'login', 'logout', 'new', 'page', 'parent', 'parents', 'preview', 'settings', 'signup', 'support', 'www'];
export const SLUG_MESSAGES = { shape: 'Use 3 to 40 lower-case letters or digits, with single hyphens between words.', taken: 'That link name is taken. Try another.' };
const words = (slug: string) => slug.replace(/-/g, ' ');
// P137 M2: a slug can fuse a child's name ("meerajo", "dsouza") or spell it with digits ("kab1r", "aar4v"). Keys per roster name: each name
// part, each word with its hyphens and apostrophes removed, and the whole name joined (ASCII letters and digits only; a slug has nothing else).
// Every run of consecutive slug segments, with 0 1 3 4 5 7 read as o i e a s t and an optional possessive "s", is compared with the keys.
// Mirror: coach_private.slug_names_learner (supabase/candidates/202612141829_coach_page_v2_a.sql).
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't' };
export function slugNameKeys(roster: string[]): Set<string> {
  const keys = new Set<string>();
  for (const name of roster) {
    const k = nameKey(String(name ?? ''));
    for (const w of k.split(/\s+/)) keys.add(w.replace(/[^a-z0-9]/g, ''));
    for (const p of k.split(/[^a-z0-9]+/)) keys.add(p);
    keys.add(k.replace(/[^a-z0-9]/g, ''));
  }
  return new Set([...keys].filter(x => x.length >= 2));
}
export function slugNamesLearner(slug: string, roster: string[]): boolean {
  if (!slug) return false;
  const keys = slugNameKeys(roster);
  // Two readings: digits as look-alike letters ("kab1r"), and digits as separators ("kabir2015", "riya7").
  for (const segs of [slug.replace(/[013457]/g, d => LEET[d]).split('-'), slug.split(/[-0-9]+/).filter(Boolean)])
    for (let i = 0; i < segs.length; i++) { let w = ''; for (let j = i; j < segs.length; j++) { w += segs[j]; if (keys.has(w) || (w.endsWith('s') && keys.has(w.slice(0, -1)))) return true; } }
  return false;
}
export function slugError(slug: string, roster: string[]): string | null {
  if (!slug) return null;
  if (!SLUG_SHAPE.test(slug)) return SLUG_MESSAGES.shape;
  if (RESERVED_SLUGS.includes(slug)) return SLUG_MESSAGES.taken;
  if (slugNamesLearner(slug, roster)) return PUBLIC_TEXT_MESSAGES.child;
  return validatePublic(words(slug), { learnerTokens: learnerTokens(roster), learnerNames: roster, coachIdentity: '' })?.message ?? null;
}

const LIMITS = { experience: 300, qualifications: 300, philosophy: 400, name: 60, outcome: 80, programmes: 6, outcomes: 5 };
// Every public text of v2, one key per field (programmes.<i>.name, programmes.<i>.outcomes.<j>); the slug is read as words.
export function flattenV2(v: PageV2Values): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of ['experience', 'qualifications', 'philosophy'] as const) if (v[k].trim()) out[k] = v[k].trim();
  if (v.slug) out.slug = words(v.slug);
  v.programmes.forEach((p, i) => { out[`programmes.${i}.name`] = p.name.trim(); p.outcomes.forEach((o, j) => { out[`programmes.${i}.outcomes.${j}`] = o.trim(); }); });
  return out;
}
export function validatePageV2(v: PageV2Values, roster: string[], v1?: PageValues): Record<string, string> {
  const e: Record<string, string> = {}, tokens = learnerTokens(roster);
  for (const k of ['experience', 'qualifications', 'philosophy'] as const) if (v[k].trim().length > LIMITS[k]) e[k] = `Keep this to ${LIMITS[k]} characters.`;
  const slug = slugError(v.slug, roster); if (slug) e.slug = slug;
  if (v.teaching_modes.some(m => !TEACHING_MODES.includes(m))) e.teaching_modes = 'Choose online, at your place or home tutoring.';
  if (v.contact_channels.some(c => !CONTACT_CHANNELS.includes(c))) e.contact_channels = 'Choose WhatsApp or phone call.';
  if (v.programmes.length > LIMITS.programmes) e.programmes = `Show at most ${LIMITS.programmes} programmes.`;
  v.programmes.forEach((p, i) => {
    const n = p.name.trim(); if (n.length < 1 || n.length > LIMITS.name) e[`programmes.${i}.name`] = `Programme name: enter 1 to ${LIMITS.name} characters.`;
    if (p.outcomes.length > LIMITS.outcomes) e[`programmes.${i}.outcomes`] = `List at most ${LIMITS.outcomes} things learners take away.`;
    p.outcomes.forEach((o, j) => { const t = o.trim(); if (t.length < 1 || t.length > LIMITS.outcome) e[`programmes.${i}.outcomes.${j}`] = `Enter 1 to ${LIMITS.outcome} characters.`; });
  });
  const flat = flattenV2(v);
  for (const [k, text] of Object.entries(flat)) if (!e[k] && k !== 'slug') { const r = validatePublic(text, { learnerTokens: tokens, learnerNames: roster, coachIdentity: '' }); if (r) e[k] = r.message; }
  const cross = crossFieldContact({ ...(v1 ?? {}), ...flat });
  for (const k of cross) if (k in flat && !e[k]) e[k] = PUBLIC_TEXT_MESSAGES.contact;
  return e;
}

// 8.05: an empty optional field hides its section. The in-app request is always offered; extra channels only when the coach enabled them (10.12).
export type PageSection = 'about' | 'experience' | 'programmes' | 'timings' | 'mode' | 'request' | 'channels';
export function pageSections(p: PublicPageV2): PageSection[] {
  const out: PageSection[] = ['about'];
  if (p.experience || p.qualifications || p.philosophy) out.push('experience');
  if (p.programmes.length) out.push('programmes');
  if (p.timings.length) out.push('timings');
  if (p.teaching_modes.length) out.push('mode');
  out.push('request');
  if (p.contact_channels.length) out.push('channels');
  return out;
}

/** The page's address. Publishing leaves out one that names a child; a child who joined later may still be in it (often one with the coach's own first name), and then the other address of the same page is shared. */
/** `own`: the one address the server says was made from the coach's own name. It stays when a child of that name joins later (founder, 26 Dec 2026, "Keep link working"); only the look at the children's names is left out for it, every other rule holds. The app never guesses it. */
export const addressError = (slug: string, names: string[], own?: string | null) => slugError(slug, own && own === slug ? [] : names);
export const hasAddress = (slug: string | null | undefined, names: string[] = [], own?: string | null) => !!slug && !addressError(slug, names, own);
export const linkOf = (origin: string, slug: string, token: string, names: string[] = [], own?: string | null) => `${origin}/c/${hasAddress(slug, names, own) ? slug : token}`;

// /c/<64-character token> (unlisted) or /c/<slug> (D-V4P-03).
export type PageRef = { kind: 'token' | 'slug'; ref: string };
export function refFromPath(path: string): PageRef | null {
  const m = /^\/c\/([A-Za-z0-9-]+)\/?$/.exec(path); if (!m) return null;
  if (/^[A-Za-z0-9]{64}$/.test(m[1])) return { kind: 'token', ref: m[1] };
  const slug = m[1].toLowerCase(); return SLUG_SHAPE.test(slug) ? { kind: 'slug', ref: slug } : null;
}

// 8.14 / D-V4P-03: only a published page reached by its slug may be indexed; the token link is unlisted, and an unavailable page is never indexed.
export type PageHead = { title: string; description: string; robots: 'index,follow' | 'noindex,nofollow'; og: Record<string, string> };
// P163: the preview image is one fixed illustration shipped with the web export (public/og-coach-page.png); never the coach photo (signed URLs expire).
export const OG_IMAGE_PATH = '/og-coach-page.png';
const MAX_TITLE = 120, MAX_DESC = 300;
export const cleanLine = (s: string, max = MAX_TITLE) => s.replace(/[\u0000-\u001f\u007f\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
/** The words of a shared link. One place for api/coach-head.ts and for the page once it is open, so that they always agree; what the page leaves out is left out here. */
export function headWords(p: Pick<PublicPageV2, 'coach_name' | 'activity' | 'age_group' | 'area'>): { title: string; description: string; alt: string } {
  const name = cleanLine(p.coach_name ?? ''), age = cleanLine(p.age_group ?? ''), area = cleanLine(p.area ?? '');
  return { title: cleanLine([name, p.activity].filter(Boolean).join(' · ')), description: cleanLine(`${p.activity}${age && ` for ages ${age}`}${area && ` in ${area}`}.`, MAX_DESC), alt: cleanLine(name ? `${p.activity} by ${name}` : p.activity) };
}
/** `picture`: a path of our own files (src/library/link.ts); without one the present picture. */
export function pageHead(p: PublicPageV2 | null, kind: PageRef['kind'], origin?: string, picture: string = OG_IMAGE_PATH): PageHead {
  if (!p) return { title: 'Coach page', description: '', robots: 'noindex,nofollow', og: {} };
  const { title, description, alt } = headWords(p);
  return { title, description, robots: kind === 'slug' && p.slug ? 'index,follow' : 'noindex,nofollow', og: { 'og:title': title, 'og:description': description, 'og:type': 'website',
    ...(origin ? { 'og:image': `${origin}${picture}`, 'og:image:alt': alt, 'twitter:image': `${origin}${picture}`, 'twitter:title': title, 'twitter:description': description, 'twitter:card': 'summary_large_image' } : {}),
    ...(origin && kind === 'slug' && p.slug ? { 'og:url': `${origin}/c/${p.slug}` } : {}) } };
}
