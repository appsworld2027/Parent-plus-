// Which picture file to load. Pure. Picks the smallest file that is sharp enough for the space.
import type { Picture } from './types';

export function pictureUrl(list: readonly Picture[], id: string, widthOnScreen: number, density = 1, base = ''): string | null {
  const files = [...(list.find(p => p.id === id)?.files ?? [])].sort((a, b) => a.width - b.width);
  const file = files.find(f => f.width >= widthOnScreen * density) ?? files[files.length - 1];
  return file ? base + file.path : null;
}
// The coach character for a subject and the gender on the coach's profile ('F', 'M', 'female' or 'male'). Null when no gender is chosen or
// that character is not drawn: the caller shows the neutral illustrated avatar. 'scene' is the wide version of the same person, 'link' the picture of a shared link (link-pictures.json).
/** Subjects drawn under another name, as the prototype's own table has them (craft is an art, singing is music). */
const DRAWN_AS: Record<string, string> = { craft: 'arts', singing: 'music' };
export function characterFor(list: readonly Picture[], subject: string, gender?: string | null, kind: 'character' | 'scene' | 'link' = 'character'): Picture | null {
  const g = gender === 'F' ? 'female' : gender === 'M' ? 'male' : gender;
  return (g && list.find(p => p.kind === kind && p.subject === (DRAWN_AS[subject] ?? subject) && p.gender === g)) || null;
}
