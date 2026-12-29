// One Save of Check and choose (V6-R-76, 77). The sound goes to this phone first, because it cannot be got back later; then the words to the server, or to the outbox. Refused: the sound is taken out again and everything stays on the screen. Pure.
import type { AppTextKey } from '../../../library';
import type { CaptureData, CaptureSaved } from '../../outbox/capture';
import type { OnePhone } from '../store/store';

/** What lane D's store on the phone does (src/v6/record/store), and the save itself. */
export type SoundStore = {
  /** Rejects when the phone will not keep it. */ keepSound: (id: string, sound: Blob, about: { seconds: number | null; name?: string }) => Promise<void>; soundOf: (id: string) => Promise<Blob | null>; removeSound: (id: string) => Promise<void>;
};
/** One coach's own part of lane D's store. */
export const soundsOf = (phone: Pick<OnePhone, 'keep' | 'sound' | 'remove'>): SoundStore => ({ keepSound: (id, sound, { seconds, name }) => phone.keep(id, sound, seconds ?? 0, name), soundOf: async id => (await phone.sound(id))?.blob ?? null, removeSound: id => phone.remove(id) });
/** 'kept': no connection, the words go by themselves later. */
export type Saved = { how: 'saved'; state: CaptureSaved['state'] } | { how: 'kept' };
/** What became of the words that waited, while the page is still open. */
export type Later = Extract<Saved, { how: 'saved' }> | { how: 'refused'; hint: string };
export type SaveIO = Pick<SoundStore, 'keepSound' | 'removeSound'> & { /** Throws the server's refusal. */ save: (data: CaptureData) => Promise<Saved> };

/** The words for each refusal of save_capture (CLASS_REVIEW_HINTS). */
export const refusedAs = (hint: string): AppTextKey => (hint === 'agreement' ? 'check.not-saved-agreement' : hint === 'child' ? 'check.not-saved-child' : 'check.not-saved');
/** `who`: the child whose parent has not agreed, as the server names it. */
export type Problem = { problem: AppTextKey; who?: string };
export async function saveCheck(data: CaptureData, sound: Blob | null, io: SaveIO, name?: string): Promise<Saved | Problem> {
  const { id, has_sound, seconds, mode } = data.capture;
  if (has_sound) { if (!sound) return { problem: mode === 'video' ? 'check.not-stored-sound' : 'check.not-stored' }; try { await io.keepSound(id, sound, { seconds: seconds ?? null, ...(name && { name }) }); } catch { return { problem: mode === 'video' ? 'check.not-stored-sound' : 'check.not-stored' }; } }
  try { return await io.save(data); } catch (e) { const { hint, details } = (e ?? {}) as { hint?: unknown; details?: unknown }; if (has_sound && hint !== 'different') /* `different`: this recording is saved already, for example from another tab, and the sound is its own */ await io.removeSound(id).catch(() => undefined); return { problem: refusedAs(String(hint ?? '')), ...(hint === 'agreement' && !!details && { who: String(details) }) }; }
}
