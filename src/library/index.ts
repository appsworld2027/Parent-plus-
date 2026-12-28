// Content library: the only door to app words, looks and pictures. Screens call this and hold no copy, colour or picture path of their own.
// Data ships inside the app (instant, works offline). Founders publish wording from the Admin page (public/admin); it arrives as a release and the shipped lines are the fallback.
import shared from './data/copy/app.en.json';
import shellCopy from './data/copy/lanes/shell.en.json';
import lookCopy from './data/copy/lanes/look.en.json';
import weekCopy from './data/copy/lanes/week.en.json';
import invitedCopy from './data/copy/lanes/invited.en.json';
import todayCopy from './data/copy/lanes/today.en.json';
import classesCopy from './data/copy/lanes/classes.en.json';
import studentsCopy from './data/copy/lanes/students.en.json';
import identityCopy from './data/copy/lanes/identity.en.json';
import growthCopy from './data/copy/lanes/growth.en.json';
import parentCopy from './data/copy/lanes/parent.en.json';
import moreACopy from './data/copy/lanes/more-a.en.json';
import moreBCopy from './data/copy/lanes/more-b.en.json';
import outboxCopy from './data/copy/lanes/outbox.en.json';
import helpCopy from './data/copy/lanes/help.en.json';
import recordCopy from './data/copy/lanes/record.en.json';
import checkCopy from './data/copy/lanes/check.en.json';
import reviewCopy from './data/copy/lanes/review.en.json';
import pictureCopy from './data/copy/lanes/picture.en.json';
import historyCopy from './data/copy/lanes/history.en.json';
import tones from './data/copy/tones.en.json';
import anyCopy from './data/copy/themes/any.en.json';
import courseHeadlines from './data/copy/courses.en.json'; // the courses' own first lines, one for each tone; tests/v6-course-headlines.test.ts keeps them the same
import look from './data/look.json';
import media from './data/media.json';
import specialisations from './data/specialisations.json';
import { TONES, appId, fill, live, themeText, toneText } from './copy';
import { resolveLook } from './look';
import { characterFor, pictureUrl } from './media';
import type { CoachLook, LookData, Picture, Release, ThemeCopy, ThemeSlot, ToneCopy, Vars } from './types';

// Shared wording first, then one file per lane so two lanes never edit the same file.
const app = { ...shared, ...shellCopy, ...lookCopy, ...weekCopy, ...invitedCopy, ...todayCopy, ...classesCopy, ...studentsCopy, ...identityCopy, ...growthCopy, ...parentCopy, ...moreACopy, ...moreBCopy, ...outboxCopy, ...helpCopy, ...recordCopy, ...checkCopy, ...reviewCopy, ...pictureCopy, ...historyCopy };
export { linkPicture } from './link';
export type AppTextKey = keyof typeof app;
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
    text: (key: AppTextKey, vars?: Vars) => fill(live(release, appId(key), app[key]), { ...base, ...vars }),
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
