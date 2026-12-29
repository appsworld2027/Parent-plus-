// V6.5 section 5.2: the picture of a shared link is the coach's own character, or the avatar without a gender (V6-R-46), chosen from ready-made files (scripts/build-link-pictures.mjs). Pure. Read by api/coach-head.ts and by the public page, which keeps what that wrote.
import files from './data/link-pictures.json';
import { characterFor } from './media';
import type { Picture } from './types';

/** `extra`: the answer of v6_page_extra, unchecked. Only its subject, gender and avatar are read. A subject not known or not drawn: null, and the present picture stands. */
export function linkPicture(extra: unknown): string | null {
  const { subject, gender, look } = (extra && typeof extra === 'object' ? extra : {}) as Record<string, unknown>;
  if (typeof subject !== 'string') return null;
  const list = files as Picture[], who = characterFor(list, subject, gender === 'M' ? 'M' : 'F', 'link');
  if (!who || gender === 'F' || gender === 'M') return who?.files[0]?.path ?? null;
  // The avatar the app shows inside (src/ui/v6/look.tsx): the one the coach picked, else the neutral one. The database says 'avatar:n1', the page 'n1'.
  const chosen = (look && typeof look === 'object' ? look as { avatar?: unknown } : {}).avatar, face = (id: string) => list.find(p => p.id === `link/avatar-${id}`);
  return (face(String(chosen).replace(/^avatar:/, '')) ?? face('n1'))?.files[0]?.path ?? null;
}
