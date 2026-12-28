// The two questions Fill in the notes asks (src/contracts/reviewAi.ts), and the still pictures it takes from the video on the phone. Called only by notes.ts, after the coach's tap. Nothing is kept or logged here.
import { Platform } from 'react-native';
import { supabase } from '../../../auth/client';
import { APP_WAITS_MS, LIMITS, REVIEW_FUNCTIONS, type MomentAnswer, type WordsAnswer } from '../../../contracts/reviewAi';
import type { NotesIO, Still } from './notes';

/** Answers, or throws with the server's `code`. */
async function ask<T>(name: string, form: FormData, wait: number, signal: AbortSignal): Promise<T> {
  if (!supabase) throw Object.assign(new Error('Client unavailable'), { code: 'UNAVAILABLE' });
  const { data, error } = await supabase.functions.invoke(name, { body: form, signal, timeout: wait });
  if (error) { const said = await (error as { context?: { json?: () => Promise<{ code?: string }> } }).context?.json?.().catch(() => null); throw Object.assign(new Error('No answer'), { code: said?.code ?? 'BUSY' }); }
  return data as T;
}
const words: NotesIO['words'] = (a, signal) => { const f = new FormData(); f.append('academy', a.academy); f.append('audio', a.sound, 'sound'); f.append('moment', JSON.stringify(a.moment)); return ask<WordsAnswer>(REVIEW_FUNCTIONS.words, f, APP_WAITS_MS.words, signal); };
const notes: NotesIO['notes'] = (a, signal) => { const f = new FormData(); f.append('request', JSON.stringify(a.request)); a.pictures.forEach((p, i) => f.append('picture', p, `${i}.jpg`)); return ask<MomentAnswer>(REVIEW_FUNCTIONS.moment, f, APP_WAITS_MS.moment, signal); };

/** Resolves on `name`; a video that does not get there in time cannot be read. */
const event = (v: HTMLVideoElement, name: string, ms: number) => new Promise<void>((ok, no) => { const end = (done: () => void) => () => { clearTimeout(timer); v.removeEventListener(name, good); v.removeEventListener('error', bad); done(); }, good = end(ok), bad = end(() => no(new Error('video'))), timer = setTimeout(bad, ms); v.addEventListener(name, good); v.addEventListener('error', bad); });
/** Drawn again on the phone: no larger than allowed, and without the place and time a file can hold. */
export const stills: NotesIO['stills'] = async (uri, at, signal) => {
  if (Platform.OS !== 'web' || typeof document === 'undefined') throw new Error('video');
  const v = document.createElement('video'), out: Still[] = []; v.muted = true; v.playsInline = true; v.preload = 'auto'; const ready = event(v, 'loadeddata', 8000); v.src = uri;
  try {
    await ready; if (!Number.isFinite(v.duration)) { const there = event(v, 'seeked', 8000); v.currentTime = 1e7; await there; } // a recording just made does not know how long it is
    const small = Math.min(1, LIMITS.pictureSide / Math.max(v.videoWidth, v.videoHeight, 1)), c = document.createElement('canvas'); c.width = Math.max(1, Math.floor(v.videoWidth * small)); c.height = Math.max(1, Math.floor(v.videoHeight * small));
    for (const second of at) {
      if (signal.aborted) return []; const to = Math.min(second, Math.max(0, (Number.isFinite(v.duration) ? v.duration : second) - 0.1)); if (Math.abs(v.currentTime - to) > 0.01) { const there = event(v, 'seeked', 6000); v.currentTime = to; await there; }
      c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height); for (const quality of [0.8, 0.6, 0.4]) { const blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/jpeg', quality)); if (blob && blob.size <= LIMITS.pictureBytes) { out.push({ at: second, blob }); break; } }
    }
    c.width = c.height = 0; return out;
  } finally { v.removeAttribute('src'); v.load(); }
};
export const notesIO: NotesIO = { stills, words, notes };
