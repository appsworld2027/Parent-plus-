// Plays the recording of the transcript on the desk. The sound is read before anybody taps, because a phone plays only at the moment of the tap.
import type { Lab } from '../tab.ts';

export interface Player { element: HTMLAudioElement; /** Reads the sound of this recording; null: none. */ load(recording: string | null): void; state(): 'none' | 'loading' | 'ready' | 'gone'; seconds(): number; /** From here on; with `to`, only that moment, unless it is playing already. */ play(from?: number, to?: number): void; pause(): void; seek(at: number): void; rate(r: number): void }
/** `tick`: the place has changed, or it began or stopped. */
export function player(lab: Lab, host: HTMLElement, tick: () => void): Player {
  const element = document.createElement('audio'); element.preload = 'auto'; let of: string | null = null, url = '', state: ReturnType<Player['state']> = 'none', until: number | null = null, frame = 0;
  const watch = () => {
    cancelAnimationFrame(frame); if (element.paused) return;
    // Another tab of the page is open: silence, so that a new recording does not hold the old one.
    if (!host.getClientRects().length || (until !== null && element.currentTime >= until)) element.pause(); else frame = requestAnimationFrame(watch); tick();
  };
  element.addEventListener('play', watch); for (const e of ['pause', 'ended', 'seeked', 'loadedmetadata']) element.addEventListener(e, () => { if (e === 'pause') until = null; tick(); }); element.addEventListener('error', () => { if (url) { state = 'gone'; tick(); } });
  // Another tab, Sign out, or the page is put away: at once, for no further picture may be drawn there.
  host.addEventListener('leave', () => element.pause());
  return {
    element, state: () => state, seconds: () => (Number.isFinite(element.duration) ? element.duration : 0),
    load(recording) {
      if (recording === of) return; of = recording; element.pause(); element.removeAttribute('src'); if (url) URL.revokeObjectURL(url); url = ''; until = null; state = recording === null ? 'none' : 'loading'; if (recording === null) return;
      lab.store.sound(recording).then(bytes => { if (of !== recording) return; if (bytes.length <= 44) { state = 'gone'; tick(); return; /* a WAV without a single sample */ } const rate = element.playbackRate; url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'audio/wav' })); element.src = url; element.playbackRate = rate; state = 'ready'; tick(); }, () => { if (of === recording) { state = 'gone'; tick(); } });
    },
    play(from, to) { if (state !== 'ready') return; const was = !element.paused && until === null; if (from !== undefined) element.currentTime = from; until = to === undefined || was ? null : to; element.play().catch(() => tick()); },
    pause: () => element.pause(), seek(at) { until = null; element.currentTime = at; }, rate(r) { element.defaultPlaybackRate = r; element.playbackRate = r; },
  };
}
