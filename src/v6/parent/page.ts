// What the parent page may say: the coach's own facts, or nothing (V6-R-31, V6-R-44). Pure.
import { calledFrom } from '../shell/called';
import { classNameForGuests } from '../../shared/childNames';
import type { LookCoach } from '../../ui/v6/look';
import { answer, besides, matchIntent, safeFact, type Intent } from '../../faq';
import { emptyV2, type PageRef, type PublicPageV2 } from '../../coachpage/pageV2';
import { faqFactsFromPage } from '../../coachpage/pageFacts';
import type { PageValues } from '../../coachpage/page';
import type { CoachLook, Library } from '../../library';
import { DAYS, nameKey, timeLabel, type Day, type Sitting } from '../week/week';
import { dayText } from '../week/text';

export type PageClass = { name: string; day: Day; time: string; /** Which class it is, as a number: hidden names are all alike. */ group?: number };
export type Extra = { name: string; /** The server's word on `name`: the coach's own answer to "What kids and parents call you" (candidate 202612252800). Not said by an older server. */ own?: boolean; subject: string; gender: string; look: CoachLook; classes: PageClass[] };
/** `ref`: where an enquiry goes; null while a coach looks at their own page, so nothing can be sent. */
export type ParentPage = Extra & { /** The coach's own details as they were read, nothing filled in from the page: the picture of the shared link goes by them alone, as on the server. */ read?: Extra; /** The coach's own answer to "What kids and parents call you"; '' without one. */ called?: string; ref: PageRef | null; address: string; page: PublicPageV2; answers: Partial<Record<string, string>> | null };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const line = (x: unknown) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 100) : '');
const groupOf = (x: unknown) => (Number.isInteger(x) && Number(x) > 0 ? { group: Number(x) } : {});
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Answer of v6_page_extra (candidate 202612232120), read by shape. null: not available, so the page keeps to what public_coach_page_v2 gives. */
export function readExtra(d: unknown): Extra | null {
  if (!isObj(d)) return null;
  const look = isObj(d.look) ? d.look : {}, id = (k: string) => (typeof look[k] === 'string' ? (look[k] as string).split(':')[1] : undefined);
  return { name: line(d.name), ...(typeof d.called === 'boolean' && { own: d.called }), subject: line(d.subject), gender: d.gender === 'F' || d.gender === 'M' ? d.gender : '',
    look: { theme: id('theme'), palette: id('palette'), avatar: id('avatar'), tone: id('tone'), font: id('font'), textSize: id('size') } as CoachLook,
    classes: (Array.isArray(d.classes) ? d.classes : []).filter(isObj).filter(c => line(c.name) && Number.isInteger(c.day) && DAYS[Number(c.day) - 1] && TIME.test(String(c.time))).map(c => ({ name: line(c.name), day: DAYS[Number(c.day) - 1], time: String(c.time), ...groupOf(c.group) })) };
}
/** A visitor's page never carries the coach's full name, so there an older server leaves only the name itself to go by: several words are taken as they stand. */
const ownAnswer = (extra: Extra | null, full: string): string => (!extra?.name ? '' : extra.own !== undefined ? (extra.own ? extra.name : '') : full ? calledFrom(extra.name, full) : extra.name.includes(' ') ? extra.name : '');
export function assemble(page: PublicPageV2, extra: Extra | null, rest: Pick<ParentPage, 'ref' | 'address' | 'answers'>): ParentPage {
  const shown = page.timings.filter(t => (DAYS as readonly string[]).includes(t.day) && TIME.test(t.time)).map(t => ({ name: t.label, day: t.day as Day, time: t.time, ...groupOf(t.group) }));
  return { ...rest, ...(extra && { read: extra }), page, name: extra?.name || line(page.coach_name), called: ownAnswer(extra, line(page.coach_name)), subject: extra?.subject || page.pack || '', gender: extra?.gender ?? '', look: extra?.look ?? {}, classes: extra?.classes.length ? extra.classes : shown };
}
/** A page the coach has not published, as parents would see it: without what was typed in the earlier editor, which no guest gets (V6-R-44, QA-DEF-14400). */
export const draftPage = (v1: PageValues, v2: Partial<PublicPageV2>, name: string): PublicPageV2 => { const { slug, ...empty } = emptyV2(); return { ...empty, coach_name: name, ...v1, ...v2, experience: '', qualifications: '', slug: v2.slug || slug || null, photo_url: null, theme_key: null, pack: '', timings: [] }; };

/** The page while it is being set up: the coach's week and facts, nothing saved and nothing that can send. */
export function pageFromWeek({ week, facts, coach, address }: { week: readonly Sitting[]; facts: { area?: string; age_group?: string }; coach: LookCoach; address: string }): ParentPage {
  const names = [...new Set(week.map(s => nameKey(s.name)))], page = draftPage({ activity: '', about: '', age_group: facts.age_group ?? '', area: facts.area ?? '', price_note: '' }, {}, coach.name);
  return { page, ref: null, address, answers: null, name: coach.name, called: coach.called, subject: coach.subject, gender: coach.gender ?? '', look: {}, classes: week.map(s => ({ name: classNameForGuests(s.name, []), day: s.day, time: s.start, group: names.indexOf(nameKey(s.name)) + 1 })) };
}
export type PageRow = { name: string; time: string; days: Day[] };
/** The classes as parents read them, and what "3 batches" counts: one per class and time, the earliest first (CHG-25, CHG-30). */
export function pageRows(p: ParentPage): PageRow[] {
  const rows = new Map<string, PageRow>();
  for (const c of p.classes) { const key = `${c.group ?? ''}|${c.name}|${c.time}`, row = rows.get(key) ?? { name: c.name, time: c.time, days: [] }; if (!row.days.includes(c.day)) row.days.push(c.day); rows.set(key, row); }
  return [...rows.values()].map(r => ({ ...r, days: DAYS.filter(d => r.days.includes(d)) })).sort((a, b) => a.time.localeCompare(b.time));
}
export const pageDays = (p: ParentPage): Day[] => DAYS.filter(d => p.classes.some(c => c.day === d));
export const classNames = (p: ParentPage): string[] => [...new Set(p.classes.map(c => c.name))];
/** V6 shows the first part of the place ("Indiranagar" of "Indiranagar, Bengaluru"). */
export const place = (area: string) => safeFact(area.split(/[·,]/)[0]);

/** Always the coach's to answer; a claim about safety or a trial is never made for the coach. */
const NEVER: readonly (Intent | null)[] = [null, 'safety', 'join', 'contact', 'change', 'learn'];
/** Told by their own words, not by a turn of phrase as experience and class size are. */
const WHOLE: readonly Intent[] = ['time', 'where', 'age', 'fees', 'seats', 'mode', 'bring', 'duration'];
export type Said = { text: string; known: boolean };
export function answerFor(question: string, p: ParentPage, lib: Library): Said {
  const intent = matchIntent(question), ask: Said = { text: lib.text('profprev.coach-will-answer'), known: false }, say = (text: string): Said => ({ text, known: true });
  if (/\b(trials?|demos?|try|free)\b/i.test(question)) return ask;
  // One word of a fact inside another question is no answer to it (QA-DEF-13610); the coach's own place and classes may be named.
  if (intent && WHOLE.includes(intent) && besides(question, intent as Exclude<Intent, 'size'>, `${p.page.area} ${p.page.activity} ${classNames(p).join(' ')}`).length) return ask;
  if (intent === 'time') {
    // Days with the same times share a line; a day is never given another day's time.
    const lines = new Map<string, string[]>();
    for (const d of pageDays(p)) { const times = [...new Set(p.classes.filter(c => c.day === d).map(c => c.time))].sort().map(timeLabel).join(', '); lines.set(times, [...(lines.get(times) ?? []), dayText(lib, d)]); }
    const all = [...lines].map(([times, days]) => ({ times, days: days.join(', ') }));
    return !all.length ? ask : say(all.length === 1 ? lib.text('profprev.classes-run', all[0]) : lib.text('par_faq.classes-run-each', { each: all.map(x => lib.text('par_faq.days-at-times', x)).join('; ') }));
  }
  if (intent === 'where') { const area = safeFact(p.page.area); return area ? say(lib.text('profprev.classes-are-at', { area })) : ask; }
  if (intent === 'age') { const age = safeFact(p.page.age_group); return age ? say(lib.text('profprev.planned-for-ages', { age })) : ask; }
  if (NEVER.includes(intent)) return ask;
  const a = answer(intent, faqFactsFromPage(p.page, p.answers, lib.text), lib.text);
  return a.missing || a.route ? ask : say(a.text);
}
