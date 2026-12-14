// W3.1 page v2 (8.02, 8.05, 8.06, 8.07, 8.09, 8.13, 8.14, 10.12; D-V4P-03 readable slug, D-V4P-13 coach photo). Pure rules, no Supabase.
// Client mirror of coach_private.page_field_errors over flatten_v2 and the coach_pages slug check (supabase/candidates/202612141829_coach_page_v2_a.sql). The server decides.
import type { AccentKey } from '../curriculum';
import type { PageValues, PublicPage } from './page';
import { PUBLIC_TEXT_MESSAGES, crossFieldContact, learnerTokens, validatePublic } from './validate';

export type TeachingMode = 'online' | 'offline' | 'home';
export type ContactChannel = 'whatsapp' | 'call';
export type Programme = { name: string; outcomes: string[] };
export type PageV2Values = { slug: string; experience: string; qualifications: string; philosophy: string;
  teaching_modes: readonly TeachingMode[]; programmes: Programme[]; contact_channels: readonly ContactChannel[] };
// 8.07 / 8.13: one published timing row. Live from the coach's upcoming classes of batches ticked "show on page"; never a child count.
export type PageTiming = { label: string; day: string; time: string; minutes: number; seats: number | null };
export type PublicPageV2 = PublicPage & Omit<PageV2Values, 'slug'> & { slug: string | null; photo_url: string | null; theme_key: AccentKey | null; pack: string; timings: PageTiming[] };

export const TEACHING_MODES: TeachingMode[] = ['online', 'offline', 'home'];
export const CONTACT_CHANNELS: ContactChannel[] = ['whatsapp', 'call'];
export const MODE_LABELS: Record<TeachingMode, string> = { online: 'Online classes', offline: 'Classes at my place', home: 'Home tutoring' };
export const CHANNEL_LABELS: Record<ContactChannel, string> = { whatsapp: 'WhatsApp', call: 'Phone call' };
export const emptyV2 = (): PageV2Values => ({ slug: '', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [] });

// D-V4P-03: lower-case letters and digits in words joined by single hyphens, 3 to 40 characters. A 64-character token can never be a slug.
export const SLUG_SHAPE = /^(?=.{3,40}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const RESERVED_SLUGS = ['admin', 'api', 'app', 'auth', 'c', 'coach', 'coaches', 'help', 'login', 'logout', 'new', 'page', 'parent', 'parents', 'settings', 'signup', 'support', 'www'];
export const SLUG_MESSAGES = { shape: 'Use 3 to 40 lower-case letters or digits, with single hyphens between words.', taken: 'That link name is taken. Try another.' };
const words = (slug: string) => slug.replace(/-/g, ' ');
export function slugError(slug: string, roster: string[]): string | null {
  if (!slug) return null;
  if (!SLUG_SHAPE.test(slug)) return SLUG_MESSAGES.shape;
  if (RESERVED_SLUGS.includes(slug)) return SLUG_MESSAGES.taken;
  return validatePublic(words(slug), { learnerTokens: learnerTokens(roster), coachIdentity: '' })?.message ?? null;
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
  for (const [k, text] of Object.entries(flat)) if (!e[k] && k !== 'slug') { const r = validatePublic(text, { learnerTokens: tokens, coachIdentity: '' }); if (r) e[k] = r.message; }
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

// /c/<64-character token> (unlisted) or /c/<slug> (D-V4P-03).
export type PageRef = { kind: 'token' | 'slug'; ref: string };
export function refFromPath(path: string): PageRef | null {
  const m = /^\/c\/([A-Za-z0-9-]+)\/?$/.exec(path); if (!m) return null;
  if (/^[A-Za-z0-9]{64}$/.test(m[1])) return { kind: 'token', ref: m[1] };
  const slug = m[1].toLowerCase(); return SLUG_SHAPE.test(slug) ? { kind: 'slug', ref: slug } : null;
}

// 8.14 / D-V4P-03: only a published page reached by its slug may be indexed; the token link is unlisted, and an unavailable page is never indexed.
export type PageHead = { title: string; description: string; robots: 'index,follow' | 'noindex,nofollow'; og: Record<string, string> };
export function pageHead(p: PublicPageV2 | null, kind: PageRef['kind']): PageHead {
  if (!p) return { title: 'Coach page', description: '', robots: 'noindex,nofollow', og: {} };
  const title = [p.coach_name, p.activity].filter(Boolean).join(' · ');
  const description = `${p.activity} for ages ${p.age_group} in ${p.area}.`;
  return { title, description, robots: kind === 'slug' && p.slug ? 'index,follow' : 'noindex,nofollow', og: { 'og:title': title, 'og:description': description, 'og:type': 'website' } };
}
