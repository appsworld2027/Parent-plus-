// V6-SCR-03: the subjects V6 offers. Four big ones as chips, the rest behind "+ Other" (V6-R-10: a fixed table sends each to the nearest ready theme and course).
// `code` is what the profile stores ([a-z_]). Pure.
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
export const v6SubjectLabel = (code: string): string | null => OTHER.get(code)?.label ?? null;
/** The theme and course family of the coach's main (first) subject. */
export function v6Home(expertise: readonly string[]): V6Subject['home'] {
  const first = expertise[0] ?? '';
  return (V6_MAIN_SUBJECTS as readonly string[]).includes(first) ? first as V6Subject['home'] : OTHER.get(first)?.home ?? 'drawing';
}
/** V6-R-10: the course of a subject. These have a ready course of their own; every other one gets the nearest, by the same fixed table as the look. */
const OWN_COURSE: ReadonlySet<string> = new Set(['storytelling', 'music', 'chess', 'maths', 'dance', 'yoga', 'skating', 'martial_arts']);
export const v6Course = (code: string): string => (OWN_COURSE.has(code) ? code : OTHER.get(code)?.home ?? code);
/** Its course is not one of the four V6 draws, so their activity pictures would show something else (V6-R-07). */
export const ownCourse = (code: string): boolean => OWN_COURSE.has(code);
export function searchSubjects(query: string): readonly V6Subject[] {
  const q = query.trim().toLowerCase();
  return q ? V6_OTHER_SUBJECTS.filter(x => x.label.toLowerCase().includes(q)) : V6_OTHER_SUBJECTS;
}
/** V6 writes academy names with a curly apostrophe and always offers Academy and Studio. */
export const v6AcademyName = (name: string): string => name.replace(/'/g, '’').replace(/ Tuitions$/, ' Studio');
