// Content library: the only door to app words, looks and pictures. Screens call this and hold no copy, colour or picture path of their own.
// Data ships inside the app (instant, works offline). Founders publish wording from the Admin page (public/admin); it arrives as a release and the shipped lines are the fallback.
import type shared from './data/copy/app.en.json';
import type shellCopy from './data/copy/lanes/shell.en.json';
import type lookCopy from './data/copy/lanes/look.en.json';
import type weekCopy from './data/copy/lanes/week.en.json';
import type invitedCopy from './data/copy/lanes/invited.en.json';
import type todayCopy from './data/copy/lanes/today.en.json';
import type classesCopy from './data/copy/lanes/classes.en.json';
import type studentsCopy from './data/copy/lanes/students.en.json';
import type identityCopy from './data/copy/lanes/identity.en.json';
import type growthCopy from './data/copy/lanes/growth.en.json';
import type parentCopy from './data/copy/lanes/parent.en.json';
import type moreACopy from './data/copy/lanes/more-a.en.json';
import type moreBCopy from './data/copy/lanes/more-b.en.json';
import type outboxCopy from './data/copy/lanes/outbox.en.json';
import type helpCopy from './data/copy/lanes/help.en.json';
import type recordCopy from './data/copy/lanes/record.en.json';
import type checkCopy from './data/copy/lanes/check.en.json';
import type reviewCopy from './data/copy/lanes/review.en.json';
import type pictureCopy from './data/copy/lanes/picture.en.json';
import type historyCopy from './data/copy/lanes/history.en.json';
import tones from './data/copy/tones.en.json';
import anyCopy from './data/copy/themes/any.en.json';
import courseHeadlines from './data/copy/courses.en.json'; // the courses' own first lines, one for each tone; tests/v6-course-headlines.test.ts keeps them the same
import look from './data/look.json';
import media from './data/media.json';
import specialisations from './data/specialisations.json';
import { words } from '../words/here';
import { TONES, appId, fill, live, themeText, toneText } from './copy';
import { resolveLook } from './look';
import { characterFor, pictureUrl } from './media';
import type { CoachLook, LookData, Picture, Release, ThemeCopy, ThemeSlot, ToneCopy, Vars } from './types';

export { linkPicture } from './link';
/** Every line of the app. The lines themselves are in src/words: the few of the first screens at once, all of them with the app. */
export type AppTextKey = keyof typeof shared | keyof typeof shellCopy | keyof typeof lookCopy | keyof typeof weekCopy | keyof typeof invitedCopy | keyof typeof todayCopy | keyof typeof classesCopy | keyof typeof studentsCopy | keyof typeof identityCopy | keyof typeof growthCopy | keyof typeof parentCopy | keyof typeof moreACopy | keyof typeof moreBCopy | keyof typeof outboxCopy | keyof typeof helpCopy | keyof typeof recordCopy | keyof typeof checkCopy | keyof typeof reviewCopy | keyof typeof pictureCopy | keyof typeof historyCopy;
export const LOOK = look as LookData;
export const PICTURES = media as Picture[];
/** What a coach specialises in (V6-R-35). The course reads the id (src/curriculum); the look reads only `theme`, a suggestion until the coach chooses one. */
export const SPECIALISATIONS = specialisations as readonly { id: string; subject: string; theme: string | null }[];

// Only the taught subject's words are loaded; other subjects never reach that phone.
const LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  drawing: () => import('./data/copy/themes/drawing.en.json'), phonetics: () => import('./data/copy/themes/phonetics.en.json'),
  gymnastics: () => import('./data/copy/themes/gymnastics.en.json'), football: () => import('./data/copy/themes/football.en.json'),
};
const arrived = new Map<string, ThemeCopy>();
/** The subject's words when they are here already, so a screen that opens now is right from its first frame. A file that failed is not kept: the next screen asks again. */
export const themeCopyNow = (subject: string): ThemeCopy | undefined => arrived.get(subject);
export async function loadThemeCopy(subject: string): Promise<ThemeCopy> {
  const base = anyCopy as ThemeCopy;
  if (!Object.hasOwn(LOADERS, subject)) return base;
  try { const set = { ...base, ...((await LOADERS[subject]()).default as ThemeCopy) }; arrived.set(subject, set); return set; } catch { return base; }
}

/** The words of the 13 coach types (06-CONTENT-LIBRARY section 9), fetched when first needed. */
export const loadCoachTypeWords = () => import('./coachTypes').then(m => m.ENTRIES);

export type Library = ReturnType<typeof createLibrary>;
/** lookSubject: the nearest subject with its own look (V6-R-10); left out, the subject itself. */
export function createLibrary(input: { subject: string; subjectName: string; lookSubject?: string; specialisation?: string; saved?: CoachLook; themeCopy?: ThemeCopy; release?: Release | null; pictureBase?: string }) {
  const release = input.release ?? null, sets = input.themeCopy ?? (anyCopy as ThemeCopy);
  const suggested = SPECIALISATIONS.find(s => s.id === input.specialisation && s.subject === input.subject)?.theme;
  const current = resolveLook(LOOK, input.lookSubject ?? input.subject, { ...input.saved, theme: input.saved?.theme ?? suggested }), known = LOOK.themes.some(t => t.subject === input.subject);
  const base: Vars = { subject: input.subjectName }, own = Object.hasOwn(courseHeadlines, input.subject) ? (courseHeadlines as Record<string, string[]>)[input.subject] : undefined;
  return {
    look: current, release,
    text: (key: AppTextKey, vars?: Vars) => fill(live(release, appId(key), words[key]), { ...base, ...vars }),
    toneText: (slot: string, vars?: Vars) => toneText(tones as ToneCopy, slot, current.tone, release, { ...base, ...vars }),
    themeText: (slot: ThemeSlot, vars?: Vars) => (slot === 'page.headline' && !known && own?.[TONES.indexOf(current.tone)]) || themeText(sets, slot, known ? current.theme.id : 'any', current.tone, release, { ...base, ...vars }),
    picture: (id: string, widthOnScreen: number, density?: number) => pictureUrl(PICTURES, id, widthOnScreen, density, input.pictureBase),
    character: (gender?: string | null, kind?: 'character' | 'scene') => characterFor(PICTURES, input.subject, gender, kind),
  };
}
/** How an earlier service takes its words: a V6 screen passes its own `t`, so wording the founders published is used. */
export type Words = (key: AppTextKey, vars?: Vars) => string;
/** Left out: the wording shipped with the app, for the earlier screens and wherever no release is at hand. */
export const shipped: Words = createLibrary({ subject: 'drawing', subjectName: 'Drawing' }).text;
/** A line that leaves the app: names and notes stand in it exactly as typed (`text` tidies double spaces). */
export const exact = (t: Words, key: AppTextKey, vars: Vars) => t(key, Object.fromEntries(Object.keys(vars).map(k => [k, `{${k}}`]))).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
export { parseRelease, subjectInLine } from './copy';
export { refreshRelease, savedRelease } from './release';
export type { ReleaseReader, ReleaseStore } from './release';
export type { CoachLook, LibrarySubject, Picture, Release, ThemeCopy, ThemeSlot, Tone } from './types';
