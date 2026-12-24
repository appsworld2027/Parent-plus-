// What one class is about and how old its children are, worked out and never asked (P125's ruling, 23 Dec 2026). Pure.
import { classifyWith, normaliseText } from './classify';
import { ALL_PACK_CODES, PACK_MANIFESTS, type PackManifest } from './packs/manifests';
import type { AgeBand, Classification, PackCode } from './types';

const isCode = (v: unknown): v is PackCode => typeof v === 'string' && Object.prototype.hasOwnProperty.call(PACK_MANIFESTS, v);
// Subjects the app has no course for, whose names hold the name of one it has. They get the general course, not the neighbour's.
const NO_COURSE = ['table tennis', 'ice skating', 'figure skating', 'ice skates'];

/** Words that name a part of a subject and as often something else: a piece of clay, a science of numbers, the breathing of a swimmer. Alone they never move a class away from what its coach teaches (QA-DEF-13609). */
const ONLY_A_HINT = ['clay', 'clay modelling', 'clay modeling', 'strokes', 'crayon', 'illustration', 'shading', 'portrait', 'portraits', 'perspective', 'lettering', 'reading', 'reading readiness', 'spelling', 'sounds', 'alphabet', 'abc', 'blending', 'blends', 'blend', 'pronunciation', 'diction', 'conversation', 'public speaking', 'elocution', 'stories', 'story time', 'storytime', 'story club',
  'flexibility', 'balance beam', 'trampoline', 'freestyle', 'folk', 'contemporary', 'breathing', 'mindfulness', 'meditation', 'tactics', 'openings', 'puzzles', 'endgame', 'endgames', 'science', 'history', 'geography', 'biology', 'physics', 'chemistry', 'homework', 'homework help', 'homework support', 'coaching classes', 'musical', 'weaving', 'performance', 'keeper training', 'striker'];
const plainly = (name: string) => [...ONLY_A_HINT].sort((a, b) => b.length - a.length).reduce((n, w) => n.split(normaliseText(w)).join(' '), normaliseText(name));

export type ClassSubject = { code: PackCode; /** What decided it. */ by: 'confirmed' | 'class name' | 'main subject' | 'nothing'; specialisation?: string };
/** The subject of one class: the course confirmed for it, then its name, then the coach's main subject. A name that fits one of the coach's own subjects means that one, not a neighbour
 *  ("Sketching Juniors" of a sketching coach is sketching, not drawing). The code may be a subject whose course is not ready: loadPackResult then gives the general course. */
export function subjectOfClass(f: { confirmed?: string | null; className?: string | null; subjects: readonly string[] }): ClassSubject {
  if (isCode(f.confirmed)) return { code: f.confirmed, by: 'confirmed' };
  const name = f.className ?? '', said = normaliseText(name), all: PackManifest[] = Object.values(PACK_MANIFESTS), mine: PackCode[] = f.subjects.filter(isCode).filter(c => c !== 'general');
  if (NO_COURSE.some(x => said.includes(normaliseText(x)))) return { code: 'general', by: 'class name' };
  const own: Classification = classifyWith(all.filter(m => mine.includes(m.code)), name), told = mine.length ? plainly(name) : name, any: Classification = own.score ? own : [classifyWith(all.filter(m => ALL_PACK_CODES.includes(m.code)), told), classifyWith(all, told)].sort((a, b) => b.score - a.score)[0];
  if (any.score) return { code: any.code, by: 'class name', ...(any.specialisation ? { specialisation: any.specialisation } : {}) };
  return mine.length ? { code: mine[0], by: 'main subject' } : { code: 'general', by: 'nothing' };
}

// Below 3 the youngest content is still the most careful there is.
const bandOf = (age: number): AgeBand => (age < 6 ? '3-5' : age < 9 ? '6-8' : age < 13 ? '9-12' : '13+');
const YEARS = '(?:years?|yrs?|y ?o|year olds?)';
/** The youngest child a class name speaks of, or null. "Under 7" classes hold children two or three years younger, so the age taken is the careful one. */
export function youngestInName(name: string): number | null {
  const t = ` ${name.normalize('NFKC').toLowerCase().replace(/\b10 ?\+ ?2\b/g, 'grade 11').replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, ' ')} `; let m: RegExpExecArray | null;
  const age = (n: string) => (Number(n) >= 1 && Number(n) <= 19 ? Number(n) : null);
  if ((m = /\b(?:under|below|u)[ -]?(\d{1,2})s?\b(?! ?(?:am|pm|:))/.exec(t)) || (m = /\b(\d{1,2}) (?:and|&) under\b/.exec(t))) { const n = age(m[1]); return n === null ? null : Math.max(n <= 3 ? 1 : 3, n - 3); }
  if ((m = new RegExp(`\\bage[sd]?:? ?(\\d{1,2})\\b`).exec(t)) || (m = new RegExp(`\\b(\\d{1,2}) ?(?:-|to|\\+ ?-?) ?\\d{1,2} ?${YEARS}\\b`).exec(t)) || (m = new RegExp(`\\b(\\d{1,2}) ?\\+? ?${YEARS}\\b`).exec(t)) || (m = /\b(\d{1,2})\+/.exec(t))) return age(m[1]);
  if (/नर्सरी|के ?\.? ?जी|\b(?:toddlers?|tiny tots?|tots|pre-? ?school(?:ers?)?|play ?group|nursery|kindergarten|lkg|ukg|kg)\b/.test(t)) return 3;
  // "Kids 4-10", "Drawing 5-8": two or more apart and no am or pm is an age range; "5-6" is as likely an hour. So is any range beside a day or a time of day, or with nothing said beside it, unless children are named (QA-DEF-13605).
  const hours = !/\b(?:kids?|child(?:ren)?|boys?|girls?|juniors?|seniors?|little|ages?|aged|students?|learners?|years?|yrs?)\b|बच्च/.test(t) && (/\b(?:sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:days?)?\b|\b(?:wednes|satur)days?\b|\b(?:week ?(?:ends?|days?)|mornings?|evenings?|afternoons?|noon|nights?|daily|batch(?:es)?|slots?|times?|timings?|hours?)\b|वार|सुबह|शाम/.test(t) || !/\p{L}/u.test(t.replace(/\bto\b/g, '')));
  if (!hours && (m = /\b(\d{1,2}) ?(?:-|to) ?(\d{1,2})\b(?! ?(?:am|pm|a\.m|p\.m|:|-|\/))/.exec(t)) && Number(m[1]) >= 2 && Number(m[2]) - Number(m[1]) >= 2 && Number(m[2]) <= 18) return Number(m[1]);
  if (((m = /\b(?:class|grade|std|standard) ?(\d{1,2})\b/.exec(t)) || (m = /\b(\d{1,2})(?:st|nd|rd|th) (?:class|grade|std|standard)\b/.exec(t))) && Number(m[1]) >= 1 && Number(m[1]) <= 12) return Number(m[1]) + 5;
  if ((m = /\b(?:class|grade|std|standard) (x|xi|xii|ix|viii|vii|vi|v|iv|iii|ii|i)\b/.exec(t))) return ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'].indexOf(m[1]) + 6;
  if (/\bteen(?:s|agers?)?\b|\b(?:adults?|ladies|women|gents)\b/.test(t)) return 13;
  return null;
}
/** The age band to choose content for: from the class name, else from the children's ages when all are known. The youngest child counts, and a child younger than the name says counts too.
 *  undefined = not known, which means safe content only. */
export function agesOfClass(f: { className?: string | null; studentAges?: readonly (number | null | undefined)[] }): AgeBand | undefined {
  const known = (f.studentAges ?? []).filter((a): a is number => typeof a === 'number' && Number.isFinite(a) && a >= 0), all = !!f.studentAges?.length && known.length === f.studentAges.length;
  const named = youngestInName(f.className ?? ''), youngest = known.length ? Math.min(...known) : null;
  if (named !== null) return bandOf(youngest === null ? named : Math.min(named, youngest));
  return all ? bandOf(youngest!) : undefined;
}
