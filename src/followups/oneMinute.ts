// V4 S-18 one-minute class: pure rules. Suggests 3 children noticed longest ago (absent never), refuses a note that names another child, and models the scripted run for the 60 second budget.
import { mentionsOtherChild } from '../reports/monthlyReport';
import { pickSpotlight, type Spotlight } from '../today/spotlight';

export const ONE_MINUTE_BUDGET_SEC = 60;
export const SECONDS = { topic: 3, pick: 4, note: 10, save: 2 } as const;
export type Candidate = { id: string; name: string; classes: string[] };
// Absent children cannot be noticed: they are removed before ranking, so they are neither suggested nor counted.
export function suggestChildren(candidates: Candidate[], lastNotes: Map<string, string>, absent: Set<string>, timezone: string, now: Date = new Date(), limit = 3): Spotlight {
  return pickSpotlight(candidates.filter(c => !absent.has(c.id)), lastNotes, timezone, now, limit);
}
export function checkOneMinuteNote(note: string, self: string, others: string[]): string | null {
  if (!note.trim()) return 'Write a note first.';
  return mentionsOtherChild(note, others, self) ? 'This note names another child. Write it without any other child\'s name.' : null;
}
export type OneMinuteStep = { kind: 'topic'; id: string } | { kind: 'pick'; child: string } | { kind: 'note'; child: string; text: string } | { kind: 'save' };
export type OneMinuteRun = { saved: boolean; seconds: number; taps: number; error: string | null };
// Replays a coach's script. Saving never reports success when it is refused (absent child picked, or nothing chosen).
export function runOneMinute(steps: OneMinuteStep[], eligible: string[], absent: Set<string>): OneMinuteRun {
  let seconds = 0, taps = 0, topics = 0; const picked = new Set<string>();
  for (const s of steps) {
    taps++; seconds += s.kind === 'topic' ? SECONDS.topic : s.kind === 'pick' ? SECONDS.pick : s.kind === 'note' ? SECONDS.note : SECONDS.save;
    if (s.kind === 'topic') topics++;
    else if (s.kind === 'pick') { if (absent.has(s.child)) { picked.add(s.child); } else if (eligible.includes(s.child)) picked.add(s.child); }
    else if (s.kind === 'save') {
      const gone = [...picked].find(c => absent.has(c) || !eligible.includes(c));
      if (gone) return { saved: false, seconds, taps, error: 'An absent child cannot be noticed. Remove them and save again.' };
      if (!topics && !picked.size) return { saved: false, seconds, taps, error: 'Choose a topic or a child first.' };
      return { saved: seconds < ONE_MINUTE_BUDGET_SEC, seconds, taps, error: seconds < ONE_MINUTE_BUDGET_SEC ? null : 'Over one minute.' };
    }
  }
  return { saved: false, seconds, taps, error: 'Not saved yet.' };
}
