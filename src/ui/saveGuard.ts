import { useEffect } from 'react';
import { shipped } from '../library';
// V2-14: leaving a screen while a save is running used to say "Please wait for the save to finish." twice (the inline line and the notice card)
// and a busy flag that never cleared locked every tab. One message, shown once, and the busy flag always releases.
export const SAVE_WAIT_MESSAGE = shipped('shell.wait-for-save');
export const BUSY_RELEASE_MS = 20000;
// The inline line repeats the notice card; it is skipped for this one message so the guest of the screen reads it once.
export const showInlineNotice = (notice: string) => !!notice && notice !== SAVE_WAIT_MESSAGE;
// A save that has not reported back within BUSY_RELEASE_MS no longer blocks navigation (the write itself is not cancelled).
export function useBusyRelease(busy: boolean, release: () => void, ms = BUSY_RELEASE_MS) {
  useEffect(() => { if (!busy) return; const t = setTimeout(release, ms); return () => clearTimeout(t); }, [busy, ms]);
}
