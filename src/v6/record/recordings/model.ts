// Recordings (V6.6-CHG-41): what the coach recorded or wrote with Record, newest first, in the words of the prototype's libRow and SC.rec1. Only the coach sees them (V6-R-85). Pure.
import type { CaptureMode, CaptureOut } from '../../../contracts/classReview';
import type { AppTextKey, Words } from '../../../library';
import { v6Date } from '../../../ui/v6/dates';
import { clock } from '../../memory/rules';
import type { CaptureData } from '../../outbox/capture';
import { kindName } from '../check/model';

export type Recording = Omit<CaptureOut, 'class_name' | 'starts_at' | 'created_at' | 'has_sound' | 'with_ai'> & { className: string | null; startsAt: string | null; at: string; hasSound: boolean; /** AI wrote a part of the words or points, and the coach checked them. */ withAi: boolean; /** On the server, only on this phone, or refused by the server later on. */ state: 'saved' | 'waiting' | 'refused'; hint: string };
export function listOf(rows: readonly CaptureOut[], queued: readonly (CaptureData & { state: 'waiting' | 'refused' })[]): Recording[] {
  const there = new Set(rows.map(r => r.id)), saved = rows.map(({ class_name, starts_at, created_at, has_sound, with_ai, ...r }): Recording => ({ ...r, className: class_name, startsAt: starts_at, at: created_at, hasSound: has_sound, withAi: with_ai, state: 'saved', hint: '' }));
  const here = queued.filter(q => !there.has(q.capture.id)).map(({ capture: c, shown, state, hint }): Recording => ({ id: c.id, revision: 0, session_id: c.session ?? null, batch_id: shown.batch, className: shown.className, startsAt: shown.startsAt, students: (c.students ?? []).map(id => ({ id, name: shown.children[id] ?? '' })), mode: c.mode, purpose: c.purpose, title: c.title, words: c.words ?? '', points: c.points ?? [], seconds: c.seconds ?? null, activity_key: c.activity_key ?? null, activity_name: c.activity_name ?? null, hasSound: !!c.has_sound, withAi: !!c.with_ai, from_file: !!c.from_file, share: null, at: shown.at, state, hint: hint ?? '' }));
  return [...here, ...saved].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
/** `rows` null: the server did not answer; `before`: what it said last time. `part`: only what waits on this phone, and that is said. null: there is nothing to show. */
export function shownNow(rows: readonly CaptureOut[] | null, queued: Parameters<typeof listOf>[1], before: readonly CaptureOut[] | null): { list: Recording[]; rows: readonly CaptureOut[] | null; part: boolean } | null {
  const known = rows ?? before; return !known && !queued.length ? null : { list: listOf(known ?? [], queued), rows: known, part: !known };
}
const ORDER: CaptureMode[] = ['audio', 'video', 'photo', 'file', 'text'];
/** What is left of a video whose sound was kept is a sound. */
export const shownKind = (r: Pick<Recording, 'mode' | 'hasSound'>): CaptureMode => (r.mode === 'video' && r.hasSound ? 'audio' : r.mode);
export const kindsIn = (list: readonly Recording[]): CaptureMode[] => ORDER.filter(m => list.some(r => shownKind(r) === m));
export const ICONS: Record<CaptureMode, string> = { audio: '🎙', video: '🎥', photo: '📷', file: '📄', text: '✎' };
export function lineOf(r: Recording, t: Words, timeZone: string): string {
  const left = r.state === 'waiting' ? t('recs.waits') : r.state === 'refused' ? t('recs.not-saved') : r.mode === 'text' ? '' : t(!r.hasSound ? 'recs.words-only' : r.mode === 'video' ? 'recs.sound-of-video' : 'recs.original-kept');
  return [`${kindName(shownKind(r), t)}${r.seconds ? ` ${clock(r.seconds)}` : ''}`, v6Date(r.at, { timeZone, year: false, weekday: false }), left].filter(Boolean).join(' · ');
}
export const place = (r: Recording, t: Words): string => (r.purpose === 'student' ? r.students.map(s => s.name).join(', ') : t(({ class: 'rec1.the-class', me: 'rec1.me', keep: 'rec1.not-linked', review: 'rec1.review' } as const)[r.purpose]));
export const original = (r: Recording): AppTextKey => (r.mode === 'text' ? 'rec1.written' : r.mode === 'video' ? (r.hasSound ? 'rec1.sound-kept' : 'rec1.video-gone') : r.mode === 'photo' ? 'rec1.photo-gone' : r.hasSound ? 'rec1.original-kept' : 'rec1.original-gone');
