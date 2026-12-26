// 8.14 server-side head (docs/engineering/coach-v4plus/SEO-HEAD.md). Pure functions only; the Vercel function in api/coach-head.ts calls them.
// Input is the PUBLISHED snapshot from the guest RPC public_coach_page_v2 and nothing else. Only five public fields are ever read:
// coach_name, activity, age_group, area (and published). No photo, contact, price, about text, child data or token reaches the head.
// `picture` is a path of our own files (src/library/link.ts); both kinds are 1200 x 630.
// Every failure returns null; the caller then serves the site default with the present picture (defaultHead), and nothing about the coach (fail closed).
import { OG_IMAGE_PATH, type PageRef } from './pageV2';

export type HeadSnapshot = { coach_name: string; activity: string; age_group: string; area: string };
// D-V4P-03 decided by the founder on 14 Dec (readable address, may be indexed; published snapshot only). QA-DEF-6311 (17 Dec): the server head now says
// index,follow for a slug page, matching the client head (pageV2 headFor). A token link stays noindex for good (also by X-Robots-Tag in vercel.json).
export const SERVER_HEAD_INDEXING = true;

const MAX_TITLE = 120, MAX_DESC = 300;
export const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const clean = (s: string, max: number) => s.replace(/[\u0000-\u001f\u007f\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// https only; host characters only (no quotes, spaces or paths), so the origin is safe inside an attribute even before escaping.
export const isSafeOrigin = (o: string) => /^https:\/\/[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?$/i.test(o);

export function parsePublishedSnapshot(raw: unknown): HeadSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (r.published === false) return null;
  const { coach_name, activity, age_group, area } = r;
  // A V6 page may have no area and no age group (V6-R-37), and a V6 coach has no name in the earlier profile.
  if ([coach_name, age_group, area].some(x => x != null && typeof x !== 'string') || typeof activity !== 'string' || !clean(activity, MAX_TITLE)) return null;
  const text = (x: unknown) => (typeof x === 'string' ? clean(x, MAX_TITLE) : '');
  return { coach_name: text(coach_name), activity, age_group: text(age_group), area: text(area) };
}

// robots: only a slug page is indexable (D-V4P-03 decided; the token link is unlisted for good).
export const robotsFor = (kind: PageRef['kind'], indexing: boolean = SERVER_HEAD_INDEXING) => (indexing && kind === 'slug' ? 'index,follow' : 'noindex,nofollow');

// Trusted origins: never taken from a request header. Entries are bare hosts or https:// origins (http:// is refused).
// Sources: SERVER_HEAD_ORIGINS (comma separated) plus the host names Vercel itself sets for this deployment.
export function trustedOrigins(env: Record<string, string | undefined>): string[] {
  const out: string[] = [];
  for (const raw of [...(env.SERVER_HEAD_ORIGINS ?? '').split(','), env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL]) {
    const t = (raw ?? '').trim().toLowerCase().replace(/\/+$/, ''); if (!t || /^http:/.test(t)) continue;
    const o = t.startsWith('https://') ? t : `https://${t}`;
    if (isSafeOrigin(o) && !out.includes(o)) out.push(o);
  }
  return out;
}

const meta = (attr: 'name' | 'property', k: string, v: string) => `<meta ${attr}="${k}" content="${escapeAttr(v)}">`;
const pictureTags = (origin: string, picture: string) => [meta('property', 'og:image', `${origin}${picture}`), meta('property', 'og:image:width', '1200'), meta('property', 'og:image:height', '630'),
  meta('name', 'twitter:card', 'summary_large_image'), meta('name', 'twitter:image', `${origin}${picture}`)];
/** No page to tell of (closed, unknown, or it could not be read): the present picture, and not a word about any coach. */
export const defaultHead = (origin: string): string => (isSafeOrigin(origin) ? pictureTags(origin, OG_IMAGE_PATH).join('') : '');

export function buildServerHead(p: HeadSnapshot | null, origin: string, kind: PageRef['kind'], indexing: boolean = SERVER_HEAD_INDEXING, picture: string = OG_IMAGE_PATH): string | null {
  if (!p || !isSafeOrigin(origin)) return null;
  const title = clean([p.coach_name, p.activity].filter(Boolean).join(' · '), MAX_TITLE);
  const description = clean(`${p.activity}${p.age_group && ` for ages ${p.age_group}`}${p.area && ` in ${p.area}`}.`, MAX_DESC);
  const alt = clean(p.coach_name ? `${p.activity} by ${p.coach_name}` : p.activity, MAX_TITLE);
  if (!title) return null;
  return [`<title>${escapeAttr(title)}</title>`, meta('name', 'robots', robotsFor(kind, indexing)), meta('name', 'description', description),
    meta('property', 'og:title', title), meta('property', 'og:description', description), meta('property', 'og:type', 'website'),
    ...pictureTags(origin, picture), meta('property', 'og:image:alt', alt), meta('name', 'twitter:title', title), meta('name', 'twitter:description', description)].join('');
}

const STRIP = /<title\b[^>]*>[\s\S]*?<\/title>|<meta\b[^>]*\b(?:name|property)\s*=\s*["'](?:description|robots|og:[^"']*|twitter:[^"']*)["'][^>]*>/gi;
/** Adds tags to the default page and leaves the rest as it is. */
export const addToHead = (html: string, tags: string): string => html.replace(/<\/head>/i, () => `${tags}</head>`);
export function injectHead(html: string, head: string | null): string {
  if (!head || !/<\/head>/i.test(html)) return html;
  return html.replace(STRIP, '').replace(/<\/head>/i, () => `${head}</head>`);
}
