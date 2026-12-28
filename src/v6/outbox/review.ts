// A class review in the outbox (10-V6.6-CHANGES 4.7). One review for a coach and a class date: the server says so, and a save that is not built on the newest one is refused, never written over.
// Words may wait here, a sound never. Nothing of it reaches a parent.
import type { ClassReviewIn, NoteLineIn, NoteSkillIn, ReflectionIn } from '../../contracts/classReview';
import { staleCode } from '../../auth/requestBudget';
import { refusalOf, type Item, type NewItem } from './outbox';

export type ReviewData = {
  review: ClassReviewIn; lines: NoteLineIn[]; skills: NoteSkillIn[]; reflections: ReflectionIn[]; /** The saved revision the coach was looking at; 0: none yet. */ base: number; /** The server refused it: its own short reason (CLASS_REVIEW_HINTS). */ hint?: string;
  /** For the screens while it waits: the class, and the names of the children in it. */ shown: { batch: string; className: string; startsAt: string; endsAt: string; children: Record<string, string> };
};
/** Why it was refused, in the app's words. */
export const refusedReview = (hint?: string) => (hint === 'changed' || hint === undefined ? 'review.refused-message' : hint === 'deleted' ? 'review.refused-deleted' : hint === 'child' ? 'review.refused-child' : 'review.refused-other') as 'review.refused-message';
/** `save` throws the server's refusal with its code and hint. `read`: this coach's own review of that class as it is now. */
export type ReviewIO = { save: (data: ReviewData, revision: number) => Promise<{ id: string; revision: number }>; read: (session: string) => Promise<{ id: string; revision: number; lines: string[] } | null> };

export const reviewItem = ({ owner, academy, ...data }: { owner: string; academy: string } & ReviewData): NewItem<ReviewData> => ({ kind: 'review', key: data.review.session, owner, academy, data });
/** More for a review that still waits on this phone: one save, with the first one's id and what it stands on. */
export function joinReviews(first: ReviewData, more: ReviewData): ReviewData {
  const gone = new Set([...(first.review.removed ?? []), ...(more.review.removed ?? [])]), newer = new Set([...more.lines, ...more.reflections].map(l => l.id)), stays = (l: { id: string }) => !gone.has(l.id) && !newer.has(l.id);
  const lines = [...first.lines.filter(stays), ...more.lines.filter(l => !gone.has(l.id))], there = new Set(lines.map(l => l.id));
  return {
    review: { ...first.review, seconds: (first.review.seconds ?? 0) + (more.review.seconds ?? 0) || null, aim: more.review.aim ?? first.review.aim ?? null, pace: more.review.pace ?? first.review.pace ?? null, ...(gone.size && { removed: [...gone] }) }, base: first.base, lines,
    skills: [...first.skills.filter(s => !newer.has(s.note)), ...more.skills].filter(s => there.has(s.note)), reflections: [...first.reflections.filter(stays), ...more.reflections.filter(l => !gone.has(l.id))],
    shown: { ...more.shown, children: { ...first.shown.children, ...more.shown.children } },
  };
}
const idsOf = (d: ReviewData) => [...d.lines, ...d.reflections].map(l => l.id);
/** A refusal keeps the server's reason with the words, so that the coach is told the right one. */
export const createReviewSender = (io: ReviewIO) => { const send = sendReview(io); return async (item: Item<ReviewData>) => { try { return await send(item); } catch (e) { if (refusalOf(e)) (e as { left?: ReviewData }).left = { ...item.data, hint: String((e as { hint?: unknown }).hint ?? '') }; throw e; } }; };
const sendReview = (io: ReviewIO) => async ({ data, before }: Item<ReviewData>) => {
  try { return await io.save(data, data.base); } catch (e) {
    const { code, hint } = e as { code?: string; hint?: string }; if (!staleCode(code) || hint !== 'changed' || !before.length) throw e;
    // Changed: by an earlier save of this very phone, whose answer was lost? Then ours goes on from there.
    const now = await io.read(data.review.session), notes = (d: ReviewData) => d.lines.map(l => l.id);
    const ours = !!now && now.id === data.review.id && before.some(b => b.review.id === now.id && now.revision === b.base + 1 && (b.base === 0 || notes(b).length > 0) && notes(b).every(l => now.lines.includes(l)));
    if (!ours) throw e; return io.save(data, now.revision);
  }
};
export const emptyReview = (d: ReviewData): boolean => !idsOf(d).length && !d.review.aim && !d.review.pace;
