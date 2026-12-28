// A class review in the outbox (10-V6.6-CHANGES 4.7). One review for a coach and a class date: the server says so, and a save that is not built on the newest one is refused, never written over.
// Words may wait here, a sound never. Nothing of it reaches a parent.
import { CLASS_REVIEW_LIMITS, type Aim, type ClassReviewIn, type NoteLineIn, type NoteSkillIn, type Pace, type ReflectionIn } from '../../contracts/classReview';
import { staleCode } from '../../auth/requestBudget';
import type { Item, NewItem } from './outbox';

export type ReviewData = {
  review: ClassReviewIn; lines: NoteLineIn[]; skills: NoteSkillIn[]; reflections: ReflectionIn[]; /** The saved revision the coach was looking at; 0: none yet. */ base: number;
  /** For the screens while it waits: the class, and the names of the children in it. */ shown: { batch: string; className: string; startsAt: string; endsAt: string; children: Record<string, string> };
};
/** Why it was refused, in the app's words: the hint of the refusal. */
export const refusedReview = (why?: string | null) => (why === 'changed' ? 'review.refused-message' : why === 'deleted' ? 'review.refused-deleted' : why === 'child' ? 'review.refused-child' : 'review.refused-other') as 'review.refused-message';
/** `save` throws the server's refusal with its code and hint. `read`: this coach's own review of that class as it is now. */
export type SavedNow = { id: string; revision: number; aim: Aim | null; pace: Pace | null; /** Ids of its lines, those of My teaching too. */ lines: string[] };
export type ReviewIO = { save: (data: ReviewData, revision: number) => Promise<{ id: string; revision: number }>; read: (session: string) => Promise<SavedNow | null> };

export const reviewItem = ({ owner, academy, ...data }: { owner: string; academy: string } & ReviewData): NewItem<ReviewData> => ({ kind: 'review', key: data.review.session, owner, academy, data });
/** More for a review that is still on this phone: one save, with the first one's id and what it stands on. `refused`: another review was there first, and `more` was made on that one. */
export function joinReviews(first: ReviewData, more: ReviewData, refused = false): ReviewData {
  const on = refused ? more : first;
  const gone = new Set([...(first.review.removed ?? []), ...(more.review.removed ?? [])]), newer = new Set([...more.lines, ...more.reflections].map(l => l.id)), stays = (l: { id: string }) => !gone.has(l.id) && !newer.has(l.id);
  const lines = [...first.lines.filter(stays), ...more.lines.filter(l => !gone.has(l.id))], there = new Set(lines.map(l => l.id));
  return {
    review: { ...on.review, seconds: (first.review.seconds ?? 0) + (more.review.seconds ?? 0) || null, aim: more.review.aim ?? first.review.aim ?? null, pace: more.review.pace ?? first.review.pace ?? null, ...(gone.size && { removed: [...gone] }) }, base: on.base, lines,
    skills: [...first.skills.filter(s => !newer.has(s.note)), ...more.skills].filter(s => there.has(s.note)), reflections: [...first.reflections.filter(stays), ...more.reflections.filter(l => !gone.has(l.id))],
    shown: { ...more.shown, children: { ...first.shown.children, ...more.shown.children } },
  };
}
const idsOf = (d: ReviewData) => [...d.lines, ...d.reflections].map(l => l.id);
/** One request holds only so much: the rest follows, on the revision the one before it made. */
function requestsOf(d: ReviewData): ReviewData[] {
  const { linesPerRequest: L, reflectionsPerRequest: R } = CLASS_REVIEW_LIMITS, n = Math.max(1, Math.ceil(d.lines.length / L), Math.ceil(d.reflections.length / R)); if (n === 1) return [d];
  return Array.from({ length: n }, (_, i) => { const lines = d.lines.slice(i * L, (i + 1) * L), ids = new Set(lines.map(l => l.id)); return { ...d, lines, skills: d.skills.filter(s => ids.has(s.note)), reflections: d.reflections.slice(i * R, (i + 1) * R) }; });
}
/** The review as it is now came from an earlier try of this very phone, whose answer was lost. */
function isOurs(now: SavedNow | null, data: ReviewData, tries: readonly ReviewData[]): now is SavedNow {
  if (!now || now.id !== data.review.id || !tries.length || now.revision > data.base + tries.reduce((n, d) => n + requestsOf(d).length, 0)) return false;
  const there = new Set(now.lines); // the id of a first review was made here; on a saved one another phone may have been the one
  return tries.some(d => d.review.id === now.id && (d.base === 0 || (idsOf(d).length ? idsOf(d).every(i => there.has(i)) : (d.review.aim ?? null) === now.aim && (d.review.pace ?? null) === now.pace)));
}
const NOT_THERE = ['42883', 'PGRST202'];
export const createReviewSender = (io: ReviewIO) => async ({ data, before, tried }: Item<ReviewData>) => {
  const tries = tried ? [...before, data] : before; let revision = data.base;
  for (const request of requestsOf(data)) {
    try { revision = (await io.save(request, revision)).revision; } catch (e) {
      const { code, hint } = e as { code?: string; hint?: string }; if (code && NOT_THERE.includes(code)) throw new Error('This server has no class reviews yet'); // it waits, as without an answer
      if (!staleCode(code) || hint !== 'changed') throw e;
      const now = await io.read(data.review.session); if (!isOurs(now, data, tries)) throw e; revision = (await io.save(request, now.revision)).revision;
    }
  }
};
export const emptyReview = (d: ReviewData): boolean => !idsOf(d).length && !d.review.aim && !d.review.pace;
