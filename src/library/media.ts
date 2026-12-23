// Which picture file to load. Pure. Picks the smallest file that is sharp enough for the space.
import type { Picture } from './types';

export function pictureUrl(list: readonly Picture[], id: string, widthOnScreen: number, density = 1, base = ''): string | null {
  const files = [...(list.find(p => p.id === id)?.files ?? [])].sort((a, b) => a.width - b.width);
  const file = files.find(f => f.width >= widthOnScreen * density) ?? files[files.length - 1];
  return file ? base + file.path : null;
}
// The coach character for a subject. Null when that character has not been drawn: the caller shows the illustrated avatar (decision OD-1).
export function characterFor(list: readonly Picture[], subject: string, gender?: string | null): Picture | null {
  const all = list.filter(p => p.kind === 'character' && p.subject === subject);
  return (gender ? all.find(p => p.gender === gender) : all[0]) ?? null;
}
