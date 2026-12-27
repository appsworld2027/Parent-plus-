// Onboarding v2 (addendum A2, A3, A9): academy-name engine and "Other" subject rules. Pure, no React. Not separately approved (AI-drafted from the brief).
// Default "{First name}'s {Subject} Classes" plus exactly two alternates. The subject word is identical in all three.
// Decisions (recorded in the lane report): academic subjects get Academy + Tuitions; every other subject gets Academy + Studio;
// more than 3 subjects gives "Coaching Classes" with alternates "Coaching Academy" and "Academy".

/** The one place the subject limit lives (A3). Every role. */
export const SUBJECT_LIMIT = 3;
export const ACADEMY_NAME_MAX = 60;
export const OTHER_SUBJECT_MIN_CHARS = 2;
export const OTHER_SUBJECT_MAX_CHARS = 30;

export const NAMING_CONFIG = {
  subjectLimit: SUBJECT_LIMIT,
  maxLength: ACADEMY_NAME_MAX,
  apostrophe: "'",
  fallbackOwner: 'My',
  genericSubject: 'Coaching',
  /** [default, first alternate, second alternate] suffixes. */
  suffixes: { academic: ['Classes', 'Academy', 'Tuitions'], other: ['Classes', 'Academy', 'Studio'] } as Record<'academic' | 'other', readonly [string, string, string]>,
  /** Per-subject suffix overrides, keyed by lower-case subject (empty today; the table is here so a subject can change without code). */
  suffixOverrides: {} as Record<string, readonly [string, string, string]>,
  /** Lower-case subject words treated as academic (school subjects). Used for pack labels and typed "Other" subjects. */
  academicSubjects: ['maths', 'math', 'mathematics', 'tuition', 'tuitions', 'phonetics', 'science', 'english', 'hindi', 'physics', 'chemistry', 'biology', 'social studies', 'evs', 'economics', 'accounts', 'computer science'] as readonly string[],
};

const CP = (s: string) => Array.from(s);
const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();
const key = (s: string) => collapse(s).toLocaleLowerCase();
const INITIAL = /^(?:\p{L}\.)+$/u;

/** First word of 2+ letters ("S. Kumar" gives "Kumar"), keeping only letters, marks, hyphen and apostrophe. '' when there is none. */
export function firstNameFor(fullName: string): string {
  for (const word of collapse(String(fullName ?? '')).split(' ')) {
    if (!word || INITIAL.test(word)) continue;
    const clean = word.replace(/[^\p{L}\p{M}'’-]/gu, '').replace(/^['’-]+|['’-]+$/g, '');
    if (CP(clean.replace(/[^\p{L}]/gu, '')).length >= 2) { const [f, ...rest] = CP(clean); return f.toLocaleUpperCase() + rest.join(''); }
  }
  return '';
}

const possessive = (n: string) => (n === NAMING_CONFIG.fallbackOwner ? n : /s$/i.test(n) ? `${n}${NAMING_CONFIG.apostrophe}` : `${n}${NAMING_CONFIG.apostrophe}s`);
const joinSubjects = (s: string[]) => (s.length === 1 ? s[0] : s.length === 2 ? `${s[0]} & ${s[1]}` : `${s.slice(0, -1).join(', ')} and ${s[s.length - 1]}`);
const isAcademic = (s: string) => NAMING_CONFIG.academicSubjects.includes(key(s));

export type AcademyNames = { default: string; alternates: [string, string]; all: [string, string, string]; subjectWord: string };

export function buildAcademyNames(i: { fullName: string; subjects: readonly string[] }): AcademyNames {
  const seen = new Set<string>(), subjects: string[] = [];
  for (const raw of i.subjects ?? []) { const s = collapse(String(raw ?? '')); if (s && !seen.has(key(s))) { seen.add(key(s)); subjects.push(s); } }
  const first = firstNameFor(i.fullName) || NAMING_CONFIG.fallbackOwner;
  const longest = (list: readonly string[]) => Math.max(...list.map(x => CP(x).length));
  const fits = (word: string, ends: readonly string[]) => NAMING_CONFIG.maxLength - CP(` ${word} `).length - longest(ends) - 3 >= 2; // 3 = possessive "'s"
  let generic = subjects.length === 0 || subjects.length > SUBJECT_LIMIT;
  let word = generic ? NAMING_CONFIG.genericSubject : joinSubjects(subjects);
  const table = !generic && subjects.length === 1 ? NAMING_CONFIG.suffixOverrides[key(subjects[0])] : undefined;
  const ends = table ?? NAMING_CONFIG.suffixes[!generic && subjects.every(isAcademic) ? 'academic' : 'other'];
  if (!generic && !fits(word, ends)) { generic = true; word = NAMING_CONFIG.genericSubject; } // subject words too long for 60 characters
  const makers: ((nm: string) => string)[] = generic
    ? [nm => `${possessive(nm)} ${word} Classes`, nm => `${possessive(nm)} ${word} Academy`, nm => `${possessive(nm)} Academy`]
    : ends.map(x => (nm: string) => `${possessive(nm)} ${word} ${x}`);
  // 60 characters is a hard limit: shorten only the owner part (same for all three names) until every name fits.
  let name = first;
  const tooLong = (nm: string) => makers.some(m => CP(collapse(m(nm))).length > NAMING_CONFIG.maxLength);
  while (name !== NAMING_CONFIG.fallbackOwner && tooLong(name)) { name = CP(name).slice(0, -1).join('').replace(/['’-]+$/, ''); if (CP(name).length < 2) name = NAMING_CONFIG.fallbackOwner; }
  const all = makers.map(m => collapse(m(name))) as [string, string, string];
  return { default: all[0], alternates: [all[1], all[2]], all, subjectWord: word };
}

export type OtherSubjectResult = { ok: true; value: string } | { ok: false; error: string };
const EMOJI = /[\p{Extended_Pictographic}\p{Emoji_Presentation}\u20e3\ufe0f]/u;
const ALLOWED = /^[\p{L}\p{M}\p{N} &'’.,()+/-]+$/u;
/** A typed "+ Other" subject: trimmed, single spaces, 2 to 30 characters, no emoji, at least one letter or digit, not a duplicate (any case). */
export function validateOtherSubject(raw: string, existing: readonly string[] = []): OtherSubjectResult {
  const v = collapse(typeof raw === 'string' ? raw : '');
  if (!v) return { ok: false, error: 'Type your subject.' };
  if (EMOJI.test(v)) return { ok: false, error: 'Use letters and numbers only, no emoji.' };
  if (!ALLOWED.test(v) || !/[\p{L}\p{N}]/u.test(v)) return { ok: false, error: 'Use letters and numbers only.' };
  const n = CP(v).length;
  if (n < OTHER_SUBJECT_MIN_CHARS) return { ok: false, error: `Use at least ${OTHER_SUBJECT_MIN_CHARS} characters.` };
  if (n > OTHER_SUBJECT_MAX_CHARS) return { ok: false, error: `Use ${OTHER_SUBJECT_MAX_CHARS} characters or fewer.` };
  if (existing.some(e => key(String(e ?? '')) === key(v))) return { ok: false, error: 'You already added that subject.' };
  return { ok: true, value: v };
}
