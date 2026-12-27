// What the AI answered, before anyone sees it: only real days, real hours and short names, each class once. What does not hold is dropped, never put right by guessing (the one exception: an hour before six that nobody called morning is the afternoon's, and marked); an end at midnight, which the app cannot keep, is left out and the class stays.
import { listen } from './names.ts';
import { evidence } from './said.ts';
export const WAYS = ['voice', 'photo', 'text'] as const, DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const, MARKS = ['name', 'days', 'time'] as const;
export type Way = (typeof WAYS)[number];
type Day = (typeof DAYS)[number]; type Mark = (typeof MARKS)[number];
/** One class as week-read answers it. Null or an empty list: the coach did not say it. `worked_out`: what the AI had to conclude. */
export type ReadClass = { name: string | null; days: Day[]; start: string | null; end: string | null; place: string | null; worked_out: Mark[] };
const MOST = 30, NAME_MAX = 100, PLACE_MAX = 60;

const HOUR = /^(?:[01]\d|2[0-3]):[0-5]\d$/, CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;
const text = (v: unknown, max: number): string | null | undefined => { if (v === null || v === undefined) return null; if (typeof v !== 'string') return undefined; const t = v.trim(); return t.length > max || CONTROL.test(t) ? undefined : t || null; };
const hour = (v: unknown): string | null | undefined => (v === null || v === undefined ? null : typeof v === 'string' && HOUR.test(v) ? v : undefined);
const listOf = <T extends string>(v: unknown, all: readonly T[]): T[] | undefined => (Array.isArray(v) && v.every(x => (all as readonly unknown[]).includes(x)) ? all.filter(x => v.includes(x)) : undefined);
/** "Riya’s home in Kothrud", "my student Riya home", "the home of Riya", "the house of Riya" (but not "House of Dance"): wherever it stands, before "home" may be a child's name, so only "Home" is kept (QA-DEF-15017). Ordinary words before "home" are no name, and an "old age home" is nobody's; "house", "flat" and "place" without an apostrophe are names of buildings. The same line stands in src/v6/week/week.ts. */
export const SOMEONES_HOME = /['’]s?\s+(?:home|house|flat|place|apartment|residence|bungalow|villa)(?!\p{L})|(?<!\p{L})(?:homes?|flats?)\s+of\s|(?<!\p{L})(?:houses?|places?|apartments?|residence|bungalow|villa)\s+of\s+(?!(?:the\s+|fine\s+|performing\s+)?(?:dance|dancing|music|arts?|craft|crafts|yoga|chess|learning|knowledge|books|sports?|fitness|martial|colou?rs|worship|prayer|god)(?!\p{L}))|(?<!\S)(?!(?:my|our|your|his|her|their|the|a|an|own|old|new|second|small|big|tutor|teacher|coach|student|students|parent|child|kid|friend|family)\s)\S+\s+(?:\S+\s+)*?(?<!(?<!\S)(?:age|aged|care|nursing|rest|retirement|children|kids|boys|girls|senior|seniors|citizens|community|society|club|foster)\s+)home(?!\p{L})/iu;
const A_HOME = /(?<!\p{L})(?:homes?|houses?|flat|place|apartment|residence|bungalow|villa|ghar)(?!\p{L})|घर|होम/iu;

const later = (t: string) => `${Number(t.slice(0, 2)) + 12}${t.slice(2)}`;

/** Null: the answer has not the form that was asked for. */
export function checkClasses(answer: unknown, words: string): ReadClass[] | null {
  const list = (answer as { classes?: unknown } | null)?.classes; if (!Array.isArray(list)) return null;
  const out: ReadClass[] = [], cut = new Set<ReadClass>(), seen = new Set<string>(), heard = listen(words), plain = evidence(heard);
  for (const v of list) {
    if (out.length === MOST) break; if (!v || typeof v !== 'object') continue;
    const c = v as Record<string, unknown>, said = text(c.name, NAME_MAX), where = text(c.place, PLACE_MAX), given = hour(c.start), last = c.end === '24:00' || c.end === '00:00' ? null : hour(c.end), night = !!given && given < '06:00' && plain.bare(given), start = night ? later(given) : given, until = night && last && last < '12:00' ? later(last) : last, all = listOf(c.days, DAYS), marks = listOf(c.worked_out, MARKS);
    if (said === undefined || where === undefined || start === undefined || until === undefined || !all || !marks || (start && until && until <= start)) continue;
    // A name or place the coach did not give is taken away; of a name said in part, the said part stays. The day and hour stay: the coach sees a class to complete, not one that is missing without a word.
    // A child's name that the coach did say ("Mira's class") passes this check: only the rules for the AI speak against it, and the coach sees it before anything is saved.
    const name = !said ? null : heard.find(said).length ? said : heard.part(said), place = !where ? null : SOMEONES_HOME.test(where) || /^home$/i.test(where) ? (A_HOME.test(words) ? 'Home' : null) : heard.find(where).length ? where : null; // before "home" may stand a child's name
    const key = (d: string) => `${d}|${start}|${name?.normalize('NFKC').toLowerCase()}`, days = all.filter(d => !seen.has(key(d)));
    if ((!name && !all.length && !start) || (all.length ? !days.length : seen.has(key('')))) continue;
    for (const d of days.length ? days : ['']) seen.add(key(d));
    const one: ReadClass = { name, days, start, end: start ? until : null, place, worked_out: marks }; out.push(one); if (name !== said) cut.add(one);
  }
  // What the words do not plainly say of this class is marked here, whatever the AI says (V6-R-58), and never put right without a word; an end nobody said is taken away; a class of which nothing was said, no name, no day and no hour, is none.
  // The AI's own mark on days stays; on a name it goes when the name was said just so, beside this class, and stands on this class alone. On an hour it is not needed.
  const own = plain.of(out), once = (c: ReadClass) => out.filter(o => o.name === c.name).length === 1;
  out.forEach((c, i) => {
    const p = own[i], ai = c.worked_out; if (!p.end) c.end = null;
    c.worked_out = MARKS.filter(m => (m === 'name' ? !!c.name && (cut.has(c) || !p.near || !heard.exact(c.name) || (ai.includes(m) && !once(c))) : m === 'days' ? c.days.length > 0 && (ai.includes(m) || !p.days) : !!c.start && !p.hour));
  });
  return out.filter((_, i) => own[i].said);
}
