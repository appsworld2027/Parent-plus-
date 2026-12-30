// The recording and the transcript all tabs share, and what was chosen on this device so far. The meaning of each stands in tab.ts (Lab). Kept on this device only.
import type { Choice } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import type { KeptRecording, KeptTranscript, Lab } from './tab.ts';

const USE = 'voice-lab-use', CHOICE = 'voice-lab-choice', TEXTS = ['recorder', 'transcriber', 'feedback'] as const, OPEN = ['second', 'prompt'] as const;
export type Use = Pick<Lab, 'recording' | 'transcript' | 'use' | 'choose' | 'choice'> & { /** What stands in the store now. */ rows(recordings: readonly KeptRecording[], transcripts: readonly KeptTranscript[]): void; /** Good, final runs, the newest recording first, in it the first that came. */ list(): KeptTranscript[]; /** When its recording was made. */ madeAt(t: KeptTranscript): string; forget(): void };

export function createUse(keep: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): Use {
  const read = (place: string): Record<string, unknown> => { try { const j = JSON.parse(keep.getItem(place) ?? 'null'); return j && typeof j === 'object' ? j : {}; } catch { return {}; } };
  const write = (place: string, what: unknown) => { try { keep.setItem(place, JSON.stringify(what)); } catch { /* private window or no room: kept until the page closes */ } };
  const id = (x: unknown) => (typeof x === 'string' ? x : null), was = read(USE), chosen = read(CHOICE);
  let recordings: readonly KeptRecording[] = [], transcripts: readonly KeptTranscript[] = [], recordingId = id(was.recording), transcriptId = id(was.transcript), wish: Partial<Choice> = {};
  for (const k of TEXTS) if (typeof chosen[k] === 'string') wish[k] = chosen[k]; for (const k of OPEN) if (typeof chosen[k] === 'string' || chosen[k] === null) wish[k] = chosen[k];
  const newestFirst = (a: string, b: string) => b.localeCompare(a), good = () => transcripts.filter(t => t.result.ok && !t.live).sort((a, b) => a.at.localeCompare(b.at));
  const recording = () => recordings.find(r => r.id === recordingId) ?? recordings.filter(r => r.whole).sort((a, b) => newestFirst(a.at, b.at))[0] ?? null;
  const madeAt = (t: KeptTranscript) => recordings.find(r => r.id === t.recording)?.at ?? t.at;
  return {
    recording, transcript() { const r = recording(), own = r ? good().filter(t => t.recording === r.id) : []; return own.find(t => t.id === transcriptId) ?? own[0] ?? null; },
    rows(r, t) { recordings = r; transcripts = t; }, list: () => good().sort((a, b) => newestFirst(madeAt(a), madeAt(b))), madeAt,
    use(what) { if ('recording' in what) { recordingId = what.recording; transcriptId = null; } else { transcriptId = what.transcript; recordingId = transcripts.find(t => t.id === what.transcript)?.recording ?? recordingId; } write(USE, { recording: recordingId, transcript: transcriptId }); },
    choose(part) { wish = { ...wish, ...part }; write(CHOICE, wish); }, choice: () => ({ ...wish }),
    forget() { recordingId = transcriptId = null; wish = {}; for (const p of [USE, CHOICE]) try { keep.removeItem(p); } catch { /* nothing was kept */ } },
  };
}
