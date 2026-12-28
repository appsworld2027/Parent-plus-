// One recording of Record anything in the outbox (10-V6.6-CHANGES 4.7): the coach's words, never a picture, a sound, an address or what was said in a video. Its id is made on the phone and the request never changes, so an answer that was lost is asked for again and gives one recording.
import type { CaptureIn, NoteLineIn, NoteSkillIn, ReflectionIn } from '../../contracts/classReview';
import { refusalOf, type Item, type NewItem } from './outbox';

export type CaptureData = {
  capture: CaptureIn; lines: NoteLineIn[]; skills: NoteSkillIn[]; reflections: ReflectionIn[];
  /** For Recordings while it waits: the class, the names of the children in it, and when it was saved. */ shown: { batch: string | null; className: string | null; startsAt: string | null; children: Record<string, string>; at: string; /** Of a photo or video: the coach's words and title without what AI wrote, and the id they get when only they are kept. Made once, so that asking twice gives one. */ mine?: { id: string; words: string; title: string } };
  /** The server refused it: its own short reason (CLASS_REVIEW_HINTS). */ hint?: string;
};
export type CaptureSaved = { state: 'joined' | 'waiting' | 'alone' };
/** Each recording is its own thing: none takes the place of another. */
export const captureItem = ({ owner, academy, capture, lines, skills, reflections, shown }: { owner: string; academy: string } & CaptureData): NewItem<CaptureData> => ({ kind: 'capture', key: capture.id, owner, academy, data: { capture, lines, skills, reflections, shown } });
/** `saved`: told what became of it, for the screen that waits for it. A refusal keeps the server's reason with the words. */
export const createCaptureSender = (save: (data: CaptureData) => Promise<CaptureSaved>, saved?: (id: string, how: CaptureSaved) => void) => async ({ data }: Item<CaptureData>) => {
  try { const how = await save(data); saved?.(data.capture.id, how); } catch (e) { if (refusalOf(e)) (e as { left?: CaptureData }).left = { ...data, hint: String((e as { hint?: unknown }).hint ?? '') }; throw e; }
};
/** "Keep only my words", for a photo or video that was refused after it was gone: a new note with the words alone. What was seen in the picture, or heard in it, does not go along. */
export function onlyWords(d: CaptureData): CaptureData {
  const { mine } = d.shown, lines = d.lines.filter(l => !l.source.startsWith('ai_')), there = new Set(lines.map(l => l.id));
  return { capture: { ...d.capture, ...(mine ?? { words: '' }), mode: 'text', points: [], seconds: null, has_sound: false, from_file: false, with_ai: false }, lines, skills: d.skills.filter(s => there.has(s.note)), reflections: d.reflections.filter(r => !r.source.startsWith('ai_')), shown: d.shown };
}
/** Refused because a child was not in the class: the same recording for the coach alone, without the class and the child. */
export const withoutChild = ({ capture, shown }: CaptureData): CaptureData => ({ capture: { ...capture, session: null, students: [], purpose: 'keep', activity_key: null, activity_name: null }, lines: [], skills: [], reflections: [], shown: { ...shown, batch: null, className: null, startsAt: null, children: {} } });
