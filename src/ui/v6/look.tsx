// The one theme service every V6 screen reads (V6-R-06, V6-R-34, V6-R-41): colours, font, text size, words, pictures and the coach's character.
// A screen calls useLook() and holds no colour, font or sentence of its own (tests/v6-own-nothing.test.ts).
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { LOOK, createLibrary, loadThemeCopy, themeCopyNow, type AppTextKey, type CoachLook, type Library, type Release, type ThemeCopy } from '../../library';
import { INK, type Ink } from './ink';

export type LookColours = Ink & { main: string; accent: string; glow: string; base: string; panelFrom: string; panelTo: string; activityFrom: string; activityTo: string; bandFrom: string; bandTo: string; bandText: string };
export type LookCoach = { name: string; /** "What kids and parents call you", only when the coach answered it: src/v6/shell/called.ts. */ called?: string; /** What the character is drawn for. */ subject: string; /** Every subject the coach teaches, the main one first. */ subjects?: readonly string[]; /** The nearest subject with its own themes (V6-R-10). */ home: string; subjectName: string; gender: string; /** An id from the library's list, when known (V6-R-35). */ specialisation?: string };
export type Look = {
  /** Words, looks and pictures. `t` is the short way to a line of app wording. */
  lib: Library; t: Library['text']; c: LookColours; coach: LookCoach;
  /** The saved ids, complete: what is chosen, or the default. */
  chosen: Required<{ [K in keyof CoachLook]: string }>;
  /** Only what the coach really chose; a preview for someone else fills in the rest for them. */
  saved: CoachLook;
  /** Changes the look at once and saves it. A new theme starts with its subject's first palette, as in V6. */
  change: (next: CoachLook) => void;
  /** Whose text size applies here; Body sets it, bars and titles stay at 1 as in V6. */
  scale: number;
};
export type LookInput = { coach: LookCoach; saved: CoachLook; release: Release | null; change: (next: CoachLook) => void };

export const nextChoice = (now: CoachLook, next: CoachLook): CoachLook => ({ ...now, ...(next.theme && next.theme !== now.theme && next.palette === undefined ? { palette: null } : {}), ...next });

/** Pictures are files on the app's own address; the installed app has to say which address. */
export const PICTURE_BASE = Platform.OS === 'web' ? '' : 'https://parent-plus-varcel.vercel.app';
export function buildLook({ coach, saved, release, change }: LookInput, themeCopy?: ThemeCopy): Look {
  const lib = createLibrary({ subject: coach.subject, lookSubject: coach.home, subjectName: coach.subjectName, specialisation: coach.specialisation, saved, release, themeCopy, pictureBase: PICTURE_BASE });
  const { theme, palette, roadmapBand: band, avatar, tone, font } = lib.look, { glow, base, panelFrom, panelTo, activityFrom, activityTo } = theme.colors;
  return {
    lib, t: (key: AppTextKey, vars) => lib.text(key, { name: coach.name, ...vars }), coach, saved, change, scale: 1,
    c: { ...INK, main: palette.main, accent: palette.accent, glow, base, panelFrom, panelTo, activityFrom, activityTo, bandFrom: band.from, bandTo: band.to, bandText: band.text },
    chosen: { theme: theme.id, palette: palette.id, avatar: saved.avatar && LOOK.avatars.some(a => a.id === saved.avatar) ? saved.avatar : coach.gender === 'M' ? 'm1' : coach.gender === 'F' ? 'f1' : 'n1', tone, font: font.id, textSize: LOOK.textSizes.find(s => s.scale === lib.look.textScale)!.id },
  };
}
/** Before a coach is known: drawing's glow (05-DECISIONS section 9), nobody's lessons. */
export const NOBODY: LookCoach = { name: '', subject: 'general', home: 'drawing', subjectName: '', gender: '' };
const Context = createContext<Look>(buildLook({ coach: NOBODY, saved: {}, release: null, change: () => undefined }));
export const useLook = (): Look => useContext(Context);
/** The screen's words as one function that never changes, for a hook that reads data: newly published wording is used from the next message on and starts no second read. */
export function useWords(): Look['t'] {
  const { t } = useLook(), now = useRef(t); now.current = t;
  return useCallback<Look['t']>((key, vars) => now.current(key, vars), []);
}

export function LookProvider({ children, ...input }: React.PropsWithChildren<LookInput>) {
  const { coach, saved, release, change } = input, [copy, setCopy] = useState<{ home: string; set: ThemeCopy }>();
  useEffect(() => { let live = true; void loadThemeCopy(coach.subject).then(set => { if (live) setCopy({ home: coach.subject, set }); }); return () => { live = false; }; }, [coach.subject]);
  const themeCopy = copy?.home === coach.subject ? copy.set : themeCopyNow(coach.subject);
  const look = useMemo(() => buildLook({ coach, saved, release, change }, themeCopy), [coach, saved, release, change, themeCopy]);
  return <Context.Provider value={look}>{children}</Context.Provider>;
}
/** Inside here text follows the coach's text size. */
export function TextSize({ children }: React.PropsWithChildren) {
  const look = useLook(), sized = useMemo(() => ({ ...look, scale: look.lib.look.textScale }), [look]);
  return <Context.Provider value={sized}>{children}</Context.Provider>;
}
/** The same screen in another look, saved nowhere: a preview of a theme, or setup before there is an account. */
export function LookPreview({ coach, saved, children }: React.PropsWithChildren<{ coach?: Partial<LookCoach>; saved?: CoachLook }>) {
  const now = useLook(), who = JSON.stringify({ ...now.coach, ...coach }), ids = JSON.stringify(nextChoice(now.saved, saved ?? {}));
  const stable = useMemo(() => ({ coach: JSON.parse(who) as LookCoach, saved: JSON.parse(ids) as CoachLook }), [who, ids]);
  const release = now.lib.release;
  return <LookProvider {...stable} release={release} change={now.change}>{children}</LookProvider>;
}
