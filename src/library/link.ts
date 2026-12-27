// V6.5 section 5.2: the picture of a shared link is the coach's own character, chosen from ready-made files (scripts/build-link-pictures.mjs). Pure. Read by api/coach-head.ts and by the public page, which keeps what that wrote.
import files from './data/link-pictures.json';
import { characterFor } from './media';
import type { Picture } from './types';

/** `extra`: the answer of v6_page_extra, unchecked. Only its subject and gender are read. Not known or not drawn: null, and the present picture stands. */
export function linkPicture(extra: unknown): string | null {
  const { subject, gender } = (extra && typeof extra === 'object' ? extra : {}) as Record<string, unknown>;
  if (typeof subject !== 'string' || (gender !== 'F' && gender !== 'M')) return null;
  return characterFor(files as Picture[], subject, gender, 'link')?.files[0]?.path ?? null;
}
