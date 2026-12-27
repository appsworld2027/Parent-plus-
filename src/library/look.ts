// Turns a coach's saved ids into a full look. Pure. An unknown, retired or wrong-subject id falls back to the subject's default, never an error.
import type { CoachLook, LibraryPalette, LibraryTheme, LookData, Tone } from './types';
import { asTone } from './copy';

export type ResolvedLook = { theme: LibraryTheme; palette: LibraryPalette; avatar: string; tone: Tone; font: LookData['fonts'][number]; textScale: number;
  roadmapBand: { from: string; to: string; text: string }; outfit: string };

export function resolveLook(data: LookData, subject: string, saved: CoachLook = {}): ResolvedLook {
  const home = data.themes.some(t => t.subject === subject) ? subject : data.fallback.theme.split('.')[0];
  const pick = <T extends { id: string; subject: string; default: boolean }>(list: T[], id: string | null | undefined): T => {
    const own = list.filter(x => x.subject === home);
    return own.find(x => x.id === id) ?? own.find(x => x.default) ?? own[0];
  };
  return {
    theme: pick(data.themes, saved.theme), palette: pick(data.palettes, saved.palette),
    avatar: (data.avatars.find(a => a.id === saved.avatar) ?? data.avatars.find(a => a.default)!).id,
    tone: asTone(saved.tone),
    font: data.fonts.find(f => f.id === saved.font) ?? data.fonts.find(f => f.default)!,
    textScale: data.textSizes.find(s => s.id === 'M')!.scale, // one size since V6.5 (V6-R-72); the phone's own setting still enlarges it
    roadmapBand: data.roadmapBand[home], outfit: data.avatarOutfit[home],
  };
}
