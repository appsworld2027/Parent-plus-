// Lab.record: the only way to the microphone, for tabs a and b (tab.ts says what it promises). It wraps one take (take.ts) and sees to it that there is never a second one.
import { LAB_ERRORS, type LabError, type Recorder } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { DeviceStore } from '../store.ts';
import type { Lab } from '../tab.ts';
import { recorders as all } from './list.ts';
import { startTake, type Why } from './take.ts';

const SAYS: Record<Exclude<Why, 'stop'>, 'taken' | 'full-length' | 'left' | LabError> = { ended: 'taken', limit: 'full-length', left: 'left', full: 'NO_ROOM' };

/** `page`: where the Event 'leave' of a tab passes on its way (main.ts sends it when a tab is left, at sign-out and at pagehide). */
export function recordFor(lab: Lab, store: DeviceStore, { recorders = all, page = document as EventTarget }: { recorders?: readonly Recorder[]; page?: EventTarget } = {}): Lab['record'] {
  /** Ends the one that is open or still being asked for; it resolves when its microphone is back and its sound is stored. */ let leave: (() => Promise<unknown>) | null = null;
  // The event does not bubble, so it is caught on its way down.
  page.addEventListener('leave', () => { void leave?.(); }, true);
  return async (name, on) => {
    const wanted = name ?? lab.choice().recorder ?? 'standard', recorder = recorders.find(r => r.option.id === wanted); if (!recorder) return { ok: false, code: 'NOT_HERE' };
    // The newer wish wins: the older recording is ended and kept, and only then is the microphone asked for again.
    while (leave) await leave();
    /** Somebody pressed Stop, or threw it away. */ let pressed = false, dropped = false; const asking = new AbortController();
    let end: (() => unknown) = () => asking.abort(), free!: () => void; const gone = new Promise<void>(r => { free = r; }), mine = () => { end(); return gone; }; leave = mine;
    const close = () => { if (leave === mine) leave = null; free(); };
    let made: Awaited<ReturnType<typeof startTake>>;
    try {
      made = await startTake({ ...lab, store }, recorder, {
        level: on.level, hear: on.piece,
        over(row, why) {
          close(); if (dropped) return; if (row) lab.use({ recording: row.id });
          if (!pressed && why !== 'stop') on.ended(SAYS[why]); else if (why === 'full') lab.say(LAB_ERRORS.NO_ROOM.say);
        },
      }, asking.signal);
    } catch (e) { close(); throw e; }
    if (!made.ok) { close(); return made; }
    const { take } = made; end = () => take.stop('left');
    return { ok: true, id: take.id, recording: {
      asked: take.asked, on: take.on, pause: take.pause, resume: take.resume, seconds: take.seconds,
      async stop() { pressed = true; const row = await take.stop(); return { seconds: row?.quality?.seconds ?? 0, missing: row?.quality?.missing ?? 0 }; },
      cancel() { pressed = dropped = true; void take.stop().then(() => store.remove('recordings', take.id)).catch(e => console.error(e)); },
    } };
  };
}
