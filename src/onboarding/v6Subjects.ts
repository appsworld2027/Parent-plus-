// V6-SCR-03: the subjects V6 offers. Four big ones as chips, the rest behind "+ Other" (V6-R-10: a fixed table sends each to the nearest ready theme and course).
// `code` is what the profile stores ([a-z_]). Pure.
import { ALL_PACK_CODES, PACK_MANIFESTS } from '../curriculum';

export type V6Subject = { code: string; label: string; home: 'drawing' | 'phonetics' | 'gymnastics' | 'football' };
const s = (label: string, home: V6Subject['home'], code = label.toLowerCase().replace(/ /g, '_')): V6Subject => ({ code, label, home });
export const V6_OTHER_SUBJECTS: readonly V6Subject[] = [
  s('Painting', 'drawing'), s('Craft', 'drawing'), s('Calligraphy', 'drawing'), s('Sketching', 'drawing'),
  s('Spoken English', 'phonetics'), s('Hindi', 'phonetics'), s('Storytelling', 'phonetics'), s('Music', 'phonetics'), s('Singing', 'phonetics'), s('Chess', 'phonetics'), s('Maths', 'phonetics'),
  s('Dance', 'gymnastics'), s('Yoga', 'gymnastics'), s('Swimming', 'gymnastics'), s('Skating', 'gymnastics'), s('Martial arts', 'gymnastics'),
  s('Cricket', 'football'), s('Badminton', 'football'), s('Tennis', 'football'), s('Basketball', 'football'),
];
export const V6_MAIN_SUBJECTS = ['drawing', 'phonetics', 'gymnastics', 'football'] as const;
const OTHER = new Map(V6_OTHER_SUBJECTS.map(x => [x.code, x]));
const NAMED = new Map<string, string>(ALL_PACK_CODES.filter(c => c !== 'general' && !(V6_MAIN_SUBJECTS as readonly string[]).includes(c)).map(c => [c, PACK_MANIFESTS[c].label]));
/** The name of a subject that V6 or a course names (the earlier app also had handwriting and tuition). null: one of the four main ones, whose word is `shell.subject-<code>`, or no name at all. */
export const v6SubjectLabel = (code: string): string | null => OTHER.get(code)?.label ?? NAMED.get(code) ?? null;
/** The theme and course family of the coach's main (first) subject. */
export function v6Home(expertise: readonly string[]): V6Subject['home'] {
  const first = expertise[0] ?? '';
  return (V6_MAIN_SUBJECTS as readonly string[]).includes(first) ? first as V6Subject['home'] : OTHER.get(first)?.home ?? 'drawing';
}
// Every course that is registered, so a new course needs no second list. A held one stays in it: the course engine gives its coach the general course
// until a named person has published it (src/curriculum/loader.ts), so that is decided in one place.
const OWN_COURSE: ReadonlySet<string> = new Set(ALL_PACK_CODES);
/** The course of a subject: its own, or the general one until it has one. Only the look comes from the nearest subject, never the lessons (06-CONTENT-LIBRARY section 9). */
export const v6Course = (code: string): string => (OTHER.has(code) && !OWN_COURSE.has(code) ? 'general' : code);
/** V6 draws activity pictures for its four subjects only; under any other they would show something else (V6-R-07). */
export const drawnSubject = (code: string): boolean => (V6_MAIN_SUBJECTS as readonly string[]).includes(code);
export function searchSubjects(query: string): readonly V6Subject[] {
  const q = query.trim().toLowerCase();
  return q ? V6_OTHER_SUBJECTS.filter(x => x.label.toLowerCase().includes(q)) : V6_OTHER_SUBJECTS;
}
/** V6 writes academy names with a curly apostrophe and always offers Academy and Studio. */
export const v6AcademyName = (name: string): string => name.replace(/'/g, '’').replace(/ Tuitions$/, ' Studio');
