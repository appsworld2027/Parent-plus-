// What the identity screens say about a coach, from their own records only. Pure: no React, no network.
import { HIDDEN_CLASS_LABEL, slugError, type PageTiming, type TeachingMode } from '../../coachpage/pageV2';
import { validatePublic } from '../../coachpage/validate';
import { classNameForGuests } from '../../shared/childNames';
import { validatePage, type PageValues } from '../../coachpage/page';
import type { AssetSnapshot } from '../../creative';
import type { Library } from '../../library';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const dayAt = (d: string) => DAYS.indexOf(d);
const sorted = (timings: readonly PageTiming[]) => [...timings].sort((a, b) => dayAt(a.day) - dayAt(b.day) || a.time.localeCompare(b.time) || a.label.localeCompare(b.label));
export const daysOf = (timings: readonly PageTiming[]) => [...new Set(sorted(timings).map(x => x.day))];
export const dayList = (days: readonly string[]) => days.join(' · ');
/** "16:00" → "4 PM", "18:30" → "6:30 PM". */
export function clock(time: string) { const [h, m] = time.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`; }
export const hourList = (timings: readonly PageTiming[]) => [...new Set(timings.map(x => x.time))].sort().map(clock).join(' · ');
export const batchNames = (timings: readonly PageTiming[]) => [...new Set([...timings].sort((a, b) => a.time.localeCompare(b.time) || dayAt(a.day) - dayAt(b.day)).map(x => x.label))];
export function minutesOf(timings: readonly PageTiming[]): number | null {
  const count = new Map<number, number>(); for (const x of timings) count.set(x.minutes, (count.get(x.minutes) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
export const placeOf = (area: string) => area.split(',')[0].trim();
/** The word under the place, only as the coach said it: V6's "Studio" for their own place. null: they never said where they teach, so nobody is told (QA-DEF-13441). */
export const venueOf = (modes: readonly TeachingMode[]) => !modes.length ? null : modes.includes('offline') ? 'profprev.studio' : modes.includes('home') ? 'page.home' : 'page.online';
/** The page's address. Publishing leaves out one that names a child; a child who joined later may still be in it (often one with the coach's own first name), and then the other address of the same page is shared. */
export const linkOf = (origin: string, slug: string, token: string, names: string[] = []) => `${origin}/c/${slug && !slugError(slug, names) ? slug : token}`;

export type BatchRow = { id: string; name: string; archived_at: string | null };
export type SessionRow = { batch_id: string; starts_at: string; ends_at: string; status: string };
/** The same rule as coach_private.page_timings: give it the classes that will be on the page, and this is what parents will see. */
export function draftTimings(batches: readonly BatchRow[], sessions: readonly SessionRow[], timeZone: string, roster: readonly string[], now: Date): PageTiming[] {
  const on = batches.filter(b => !b.archived_at), live = new Map(on.map(b => [b.id, b.name]));
  const format = new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const out = new Map<string, PageTiming>(), from = now.getTime(), to = from + 14 * 86_400_000;
  for (const s of sessions) {
    const name = live.get(s.batch_id), start = Date.parse(s.starts_at);
    if (name === undefined || s.status !== 'scheduled' || start < from || start >= to) continue;
    const part = Object.fromEntries(format.formatToParts(start).map(p => [p.type, p.value]));
    const t = { label: validatePublic(name, { learnerTokens: [], coachIdentity: '' }) ? HIDDEN_CLASS_LABEL : classNameForGuests(name, roster), day: part.weekday, time: `${part.hour}:${part.minute}`, minutes: Math.round((Date.parse(s.ends_at) - start) / 60_000), seats: null, group: on.findIndex(b => b.id === s.batch_id) + 1 /* hidden names are all alike (QA-DEF-13546) */ };
    out.set(`${t.group}|${t.day}|${t.time}|${t.minutes}`, t);
  }
  return sorted([...out.values()]);
}

/** What the coach must be told about their public page: the database took something off it, or took the page off because of what they teach. Gone once they publish. A page the coach took off is no news. */
export const pageTrouble = (status: string | undefined, removed: readonly { field: string }[] | undefined): 'taken' | 'off' | null =>
  !removed?.length ? null : status === 'shared' ? 'taken' : removed.some(r => r.field === 'activity') ? 'off' : null;

export type AssetFacts = { coachName: string; /** The name on the page guests see. */ ownName?: string; activity: string; area: string; ageGroup: string; about: string; timings: readonly PageTiming[]; /** Only the brochure prints these: its screen's title and lines, and the page's fee note. */ title?: string; by?: string; fee?: string; gains?: string[]; glance?: string };
/** "Age 5 – 12 years · 3 days a week · 60 minutes", with only what is known. The brochure's line on the screen and in its file. */
export const glanceOf = (f: { age: string; daysAWeek: number; minutes: number | null }, t: Library['text']): string =>
  [f.age && t('brochure.age', { ages: f.age }), f.daysAWeek === 1 ? t('brochure.one-day') : f.daysAWeek && t('brochure.days', { n: f.daysAWeek }), f.minutes && t('brochure.minutes', { n: f.minutes })].filter(Boolean).join(' · ');
/** What the file engines read. No link means nothing is published, so they make nothing. */
export function assetSnapshot(f: AssetFacts, url: string | null): AssetSnapshot {
  return { status: url ? 'published' : 'draft', version: 1, url: url ?? '', coachName: f.coachName, ...(f.ownName && { ownName: f.ownName }), activity: f.activity, area: f.area, ageGroup: f.ageGroup, about: f.about, ...(f.gains && { gains: f.gains }), ...(f.glance && { glance: f.glance }), ...(f.title && { title: f.title, by: f.by ?? '' }), ...(f.fee && { feeText: f.fee }), roadmapThemes: [] /* each class has its own four weeks: no file speaks for all */,
    timings: [...new Set(sorted(f.timings).map(x => `${x.day} · ${clock(x.time)} · ${x.label}`))] };
}

/** The classes Publish adds: every one not yet on the page that the coach has not left off. Where the account cannot yet say what was
 * left off (candidate 202612232000 not applied), classes are added only while none is on the page, so nothing hidden comes back. */
export function addedOnPublish<T extends { show_on_page: boolean; page_left_off?: boolean; archived_at: string | null }>(batches: readonly T[], offPage: readonly T[]): readonly T[] {
  if (offPage.every(b => b.page_left_off !== undefined)) return offPage.filter(b => !b.page_left_off);
  return batches.some(b => b.show_on_page && !b.archived_at) ? [] : offPage;
}

/** The coach's own words that what is sent no longer carries. A blank that was filled is not one. */
export const replacedWords = (was: PageValues, sent: PageValues) => (Object.keys(was) as (keyof PageValues)[]).filter(k => was[k].trim() && sent[k] !== was[k]);

/** The page words Publish sends. No V6 screen changes these, so nothing here may block it (V6-R-43, V6-R-44): blank or unpublishable
 * words give way to the library's, and a detail that cannot be shown is left out (V6-R-37). A child is never named. */
export function publishable(was: PageValues, library: { activity: string; about: string }, names: string[]): PageValues {
  const bad = validatePage(was, names);
  const words = (k: 'activity' | 'about') => (!was[k].trim() || bad[k] ? library[k] : was[k]);
  const detail = (k: 'age_group' | 'area' | 'price_note') => (bad[k] ? '' : was[k]);
  return { activity: words('activity'), about: words('about'), age_group: detail('age_group'), area: detail('area'), price_note: detail('price_note') };
}

export type Correction = Pick<PageValues, 'age_group' | 'area' | 'price_note'>;
/** The three facts the coach may correct, over the words Publish would send. Unlike publishable, what cannot be shown is named back to them. */
export function corrected(was: PageValues, library: { activity: string; about: string }, names: string[], edit: Correction): { values: PageValues } | { fields: (keyof Correction)[] } {
  const next = { ...was, age_group: edit.age_group.trim(), area: edit.area.trim(), price_note: edit.price_note.trim() }, bad = validatePage(next, names);
  const fields = (['age_group', 'area', 'price_note'] as const).filter(k => next[k] && bad[k]);
  return fields.length ? { fields } : { values: { ...publishable(next, library, names), age_group: next.age_group, area: next.area, price_note: next.price_note } };
}
/** Whether the panel calls a class shown: on the page, or going on it because it was not left off. */
export const shownOnPage = (b: { show_on_page: boolean; page_left_off?: boolean }, addedByPublish: boolean) =>
  b.show_on_page || b.page_left_off === false || (b.page_left_off === undefined && addedByPublish);
