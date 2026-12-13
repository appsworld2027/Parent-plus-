// Requirement 11.01: the next class is the earliest scheduled (not cancelled, not completed) class that has not started.
import type { ClassSession } from '../classes/model';

export function nextSession<T extends Pick<ClassSession, 'starts_at' | 'status'>>(sessions: T[], now: Date): T | null {
  const t = now.getTime();
  let best: T | null = null;
  for (const s of sessions) {
    if (s.status !== 'scheduled') continue;
    const at = Date.parse(s.starts_at);
    if (!(at > t)) continue;
    if (!best || at < Date.parse(best.starts_at)) best = s;
  }
  return best;
}
