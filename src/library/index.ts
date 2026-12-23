// Content library: the only door to app words, looks and pictures. Screens call this and hold no copy, colour or picture path of their own.
// Data ships inside the app (instant, works offline). Founders' picks may arrive later as a small release; the shipped release is the fallback.
import app from './data/copy/app.en.json';
import tones from './data/copy/tones.en.json';
import anyCopy from './data/copy/themes/any.en.json';
import look from './data/look.json';
import media from './data/media.json';
import live from './data/live.json';
import { fill, themeText, toneText } from './copy';
import { resolveLook } from './look';
import { characterFor, pictureUrl } from './media';
import type { CoachLook, LookData, Picture, Release, ThemeCopy, ThemeSlot, ToneCopy, Vars } from './types';

export type AppTextKey = keyof typeof app;
export const SHIPPED_RELEASE = live as Release;
export const LOOK = look as LookData;
export const PICTURES = media as Picture[];

// Only the taught subject's words are loaded; other subjects never reach that phone.
const LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  drawing: () => import('./data/copy/themes/drawing.en.json'), phonetics: () => import('./data/copy/themes/phonetics.en.json'),
  gymnastics: () => import('./data/copy/themes/gymnastics.en.json'), football: () => import('./data/copy/themes/football.en.json'),
};
export async function loadThemeCopy(subject: string): Promise<ThemeCopy> {
  const base = anyCopy as ThemeCopy;
  if (!Object.hasOwn(LOADERS, subject)) return base;
  try { return { ...base, ...((await LOADERS[subject]()).default as ThemeCopy) }; } catch { return base; }
}

export type Library = ReturnType<typeof createLibrary>;
export function createLibrary(input: { subject: string; subjectName: string; saved?: CoachLook; themeCopy?: ThemeCopy; release?: Release | null; pictureBase?: string }) {
  const release = input.release ?? SHIPPED_RELEASE, sets = input.themeCopy ?? (anyCopy as ThemeCopy);
  const current = resolveLook(LOOK, input.subject, input.saved), known = LOOK.themes.some(t => t.subject === input.subject);
  const base: Vars = { subject: input.subjectName };
  return {
    look: current,
    text: (key: AppTextKey, vars?: Vars) => fill(app[key], { ...base, ...vars }),
    toneText: (slot: string, vars?: Vars) => toneText(tones as ToneCopy, slot, current.tone, release, { ...base, ...vars }),
    themeText: (slot: ThemeSlot, vars?: Vars) => themeText(sets, slot, known ? current.theme.id : 'any', current.tone, release, { ...base, ...vars }),
    picture: (id: string, widthOnScreen: number, density?: number) => pictureUrl(PICTURES, id, widthOnScreen, density, input.pictureBase),
    character: (gender?: string | null, kind?: 'character' | 'scene') => characterFor(PICTURES, input.subject, gender, kind),
  };
}
export { parseRelease } from './copy';
export type { CoachLook, LibrarySubject, Picture, Release, ThemeCopy, ThemeSlot, Tone } from './types';
