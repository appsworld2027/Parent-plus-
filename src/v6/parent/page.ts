// What the parent page may say: the coach's own facts, or nothing (V6-R-31, V6-R-44). Pure.
import { answer, matchIntent, safeFact, type Intent } from '../../faq';
import { emptyV2, type PageRef, type PublicPageV2 } from '../../coachpage/pageV2';
import { faqFactsFromPage } from '../../coachpage/pageFacts';
import type { PageValues } from '../../coachpage/page';
import type { CoachLook, Library } from '../../library';
import type { ExpertisePack } from '../../curriculum';
import { matchQuestion, questionsOf } from './courseAnswers';
import { DAYS, timeLabel, type Day } from '../week/week';
import { dayText } from '../week/text';

export type PageClass = { name: string; day: Day; time: string };
export type Extra = { name: string; subject: string; gender: string; look: CoachLook; classes: PageClass[] };
/** `ref`: where an enquiry goes; null while a coach looks at their own page, so nothing can be sent. */
export type ParentPage = Extra & { ref: PageRef | null; address: string; page: PublicPageV2; answers: Partial<Record<string, string>> | null };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const line = (x: unknown) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 100) : '');
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Answer of v6_page_extra (candidate 202612232120), read by shape. null: not available, so the page keeps to what public_coach_page_v2 gives. */
export function readExtra(d: unknown): Extra | null {
  if (!isObj(d)) return null;
  const look = isObj(d.look) ? d.look : {}, id = (k: string) => (typeof look[k] === 'string' ? (look[k] as string).split(':')[1] : undefined);
  return { name: line(d.name), subject: line(d.subject), gender: d.gender === 'F' || d.gender === 'M' ? d.gender : '',
    look: { theme: id('theme'), palette: id('palette'), avatar: id('avatar'), tone: id('tone'), font: id('font'), textSize: id('size') } as CoachLook,
    classes: (Array.isArray(d.classes) ? d.classes : []).filter(isObj).filter(c => line(c.name) && Number.isInteger(c.day) && DAYS[Number(c.day) - 1] && TIME.test(String(c.time))).map(c => ({ name: line(c.name), day: DAYS[Number(c.day) - 1], time: String(c.time) })) };
}
export function assemble(page: PublicPageV2, extra: Extra | null, rest: Pick<ParentPage, 'ref' | 'address' | 'answers'>): ParentPage {
  const shown = page.timings.filter(t => (DAYS as readonly string[]).includes(t.day) && TIME.test(t.time)).map(t => ({ name: t.label, day: t.day as Day, time: t.time }));
  return { ...rest, page, name: extra?.name || line(page.coach_name), subject: extra?.subject || page.pack || '', gender: extra?.gender ?? '', look: extra?.look ?? {}, classes: extra?.classes.length ? extra.classes : shown };
}
/** A page the coach has not published, as parents would see it. */
export const draftPage = (v1: PageValues, v2: Partial<PublicPageV2>, name: string): PublicPageV2 => { const { slug, ...empty } = emptyV2(); return { ...empty, coach_name: name, ...v1, ...v2, slug: v2.slug || slug || null, photo_url: null, theme_key: null, pack: '', timings: [] }; };

export const pageDays = (p: ParentPage): Day[] => DAYS.filter(d => p.classes.some(c => c.day === d));
export const classNames = (p: ParentPage): string[] => [...new Set(p.classes.map(c => c.name))];
/** V6 shows the first part of the place ("Indiranagar" of "Indiranagar, Bengaluru"). */
export const place = (area: string) => safeFact(area.split(/[·,]/)[0]);

/** Always the coach's to answer; a claim about safety or a trial is never made for the coach. */
const NEVER: readonly (Intent | null)[] = [null, 'safety', 'join', 'contact', 'change', 'learn'];
/** About this coach alone: no course can know it, so only a question the course asks in nearly the same words counts. */
const ABOUT_COACH: readonly (Intent | null)[] = ['time', 'where', 'fees', 'seats', 'size', 'mode', 'experience', 'qualification', 'join', 'contact', 'change'];
export type Said = { text: string; known: boolean; /** The words are the course's, not the coach's own. */ course?: true };
/** A course's answer says whose it is, so it is never read as this coach's promise. */
export const fromCourse = (course: ExpertisePack, text: string, t: Library['text']): string => course.code === 'general' ? t('par_faq.in-most-classes', { answer: text }) : t('par_faq.from-the-course', { subject: course.label, answer: text });
/** The coach's own facts first, then the course of the page's subject, else the coach. */
export function answerFor(question: string, p: ParentPage, lib: Library, course: ExpertisePack | null = null): Said {
  const own = ownAnswer(question, p, lib), intent = matchIntent(question); if (TRIAL.test(question)) return own;
  const same = course && matchQuestion(question, questionsOf(course)); if (!course || !same || (!same.exact && ABOUT_COACH.includes(intent))) return own;
  // The coach's own age and own words about what to bring stand, unless the course's question is about something else that only mentions them.
  if (own.known && (!same.exact || intent === 'bring' || (intent === 'age' && /^what age/i.test(same.title)))) return own;
  return { text: fromCourse(course, same.text, lib.text), known: true, course: true };
}
const TRIAL = /\b(trials?|demos?|try|free)\b/i;
function ownAnswer(question: string, p: ParentPage, lib: Library): Said {
  const intent = matchIntent(question), ask: Said = { text: lib.text('profprev.coach-will-answer'), known: false }, say = (text: string): Said => ({ text, known: true });
  if (TRIAL.test(question)) return ask;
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
