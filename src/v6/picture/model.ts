// A picture for a parent (10-V6.6-CHANGES.md 4.6, V6-R-87): the rules, without a screen or a server. The database asks all of it again before anything is sent (share_moment_picture).
import { CLASS_REVIEW_LIMITS, type MediaAgreementRow } from '../../contracts/classReview';
import { PLAIN_ENGLISH, SMALL_WORDS, classNameForFamilies, mayNameAChild, type Names } from '../../shared/childNames';
import { pictureLine } from '../../ui/v6/pictureLine';
import { namesInNote } from '../../voice/service';
import { flagsOf } from '../../../supabase/functions/voice-draft/splitByChild';

export type Child = { id: string; name: string; left?: boolean };
/** What the check step knows about the recording. */
export type MomentForShare = {
  /** The recording's id, as it goes to save_capture. */ id: string; mode: 'photo' | 'video'; academy: string; session: string | null; /** The class of that date: the server asks about a caption by it. */ batch: string | null; className: string; activity: string | null;
  /** Who can be seen, as the coach said. `nobody`: the coach said that no child can be seen. */ who: Child[]; nobody: boolean;
  words: string; /** The coach tapped "going well" for it and nothing that needs practice. */ good: boolean; points: { body: string; student?: string | null; /** Needs practice. */ work?: boolean; /** An idea, not something seen. */ idea?: boolean; /** Somebody got hurt or cried, and so on. */ safety?: boolean }[];
};
export type Facts = { /** Only the owner shares for now (V6-GAP-26). */ owner: boolean; /** Yes or no of each parent of this class date; null: not known, and then nothing is offered. */ agreements: Pick<MediaAgreementRow, 'student_id' | 'photos' | 'videos' | 'sharing'>[] | null; /** Children whose parent is connected; null: not known, the server decides. */ connected: string[] | null };
/** none: nothing is drawn. two: more than one child. ok: the switch. */
export type Standing = 'none' | 'two' | 'not-agreed' | 'not-connected' | 'ok';
export function standing(m: MomentForShare | null, { owner, agreements, connected }: Facts): Standing {
  if (!m || !owner || !['photo', 'video'].includes(m.mode) || !m.session || (!m.who.length && !m.nobody)) return 'none';
  if (m.who.length > 1) return 'two';
  if (!agreements) return 'none';
  const child = m.who[0];
  if (child) {
    const a = agreements.find(x => x.student_id === child.id); if (!a?.photos || !a.sharing || (m.mode === 'video' && !a.videos)) return 'not-agreed';
    return connected && !connected.includes(child.id) ? 'not-connected' : 'ok';
  }
  return connected && !agreements.some(a => connected.includes(a.student_id)) ? 'not-connected' : 'ok';
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';
const CAPTION = CLASS_REVIEW_LIMITS.caption, plain = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const cutCaption = (text: string) => [...text].slice(0, CAPTION).join('');
/** A name with its vowels written long or short is one name: Rehan and Reehan, Neil and Neel. */
const short = (word: string) => word.toLowerCase().replace(/ee|ei/g, 'e').replace(/([aiou])\1/g, '$1'), wordsOf = (text: string) => text.normalize('NFC').match(/[\p{L}\p{M}]{3,}/gu) ?? [];
/** Beside a Ben, a Ned or a Meet these are still everyday words. */
const EVERYDAY = new Set([...PLAIN_ENGLISH, ...SMALL_WORDS, ...'been being book deep feel feet food foot keen keep look meet met need needed root room school see seed seen set soon sun ten their took week'.split(' ')]);
/** The rule for messages lets such a spelling pass (QA-DEF-15162). Under a picture the coach is asked about it; the child who may be named is not another child. */
function longOrShort(text: string, everyone: readonly Child[], own?: Child): string[] {
  const parts = (kids: readonly Child[]) => new Set(kids.flatMap(k => wordsOf(k.name).map(short))), mine = parts(own ? [own] : []), theirs = parts(everyone.filter(k => k.id !== own?.id));
  return wordsOf(text).filter(w => theirs.has(short(w)) && !mine.has(short(w)) && !EVERYDAY.has(w.toLowerCase()));
}
/** Words of a caption that are a child's name, or may be one. The child in the picture may be named; for a whole class nobody may. */
export function captionNames(m: MomentForShare, caption: string, everyone: readonly Child[]): Names {
  const child = m.who[0], text = caption.trim(), found = namesInNote({ scope: child ? 'student' : 'batch', studentId: child?.id ?? null, text }, [...everyone]);
  return found.certain ? found : { ...found, ask: [...new Set([...found.ask, ...longOrShort(text, everyone, child)])] };
}
/** A good note about this child or the class, else the coach's own first sentence, when the coach said that it went well. Empty when nothing is known to be good: a sentence about a quarrel or a fee is never put forward. */
export function suggestCaption(m: MomentForShare, everyone: readonly Child[]): string {
  const child = m.who[0], point = m.points.find(p => !p.idea && !p.work && !p.safety && !flagsOf(p.body).length && (!p.student || p.student === child?.id));
  let text = point?.body ?? (m.good ? m.words : '').replace(/(^|\n)\d+:\d\d /g, '$1').split(/\n|(?<=[.!?])\s/)[0] ?? '';
  if (!point && flagsOf(text).length) return '';
  const own = child ? firstName(child.name).toLowerCase() : '';
  for (const other of everyone.filter(k => k.id !== child?.id)) for (const name of [other.name.trim(), firstName(other.name)]) if (name && name.toLowerCase() !== own) text = text.replace(new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${plain(name)}(?![\\p{L}\\p{M}\\p{N}])`, 'giu'), child ? 'a classmate' : 'a child');
  text = cutCaption(text.trim()); text = text.charAt(0).toUpperCase() + text.slice(1);
  const names = captionNames(m, text, everyone); return names.certain || names.ask.length ? '' : text;
}
/** The line over the caption, exactly as the parent's card will show it: what names another child is left out there too. */
export function preview(m: Pick<MomentForShare, 'className' | 'activity' | 'who'>, coach: string, everyone: readonly Child[]): string {
  const child = m.who[0]; return pictureLine(coach, classNameForFamilies(m.className, everyone), m.activity && !mayNameAChild(m.activity, everyone.filter(k => k.id !== child?.id), child?.name) ? m.activity : null);
}
