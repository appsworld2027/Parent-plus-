// The unfinished review of the signed-in coach in each academy, with its sounds: in the phone's own store (src/v6/record/store.ts), 24 hours from when it was begun, never in localStorage and never sent from here (10-V6.6-CHANGES 5).
// A copy stays in memory, so that Home and Feedback know it at once and a phone without the store still has it while the page is open.
import { useSyncExternalStore } from 'react';
import { onThisPhone } from '../record/store/here';
import { UNFINISHED_MS, type DraftSheet, type PhoneSound } from '../record/store/store';
import { seen } from '../shell/seen';
import type { ReviewDraft } from './draft';

export type KeptDraft = { owner: string; academy: string; draft: ReviewDraft; sounds: Map<string, Blob>; /** When it was begun. */ since: number };
type Data = { academy: string; draft: ReviewDraft };
const sheetOf = (academy: string): DraftSheet => `review ${academy}`;
export type DraftStore = Pick<typeof onThisPhone, 'saveDraft' | 'dropDraft'> & { draft: (owner: string, sheet: DraftSheet) => Promise<{ data: unknown; sounds: PhoneSound[]; at: number } | null> };

export function createDrafts(store: DraftStore, now: () => number = Date.now) {
  let kept: KeptDraft | null = null, /** Whose store was read. */ read = '', turn = 0, line: Promise<unknown> = Promise.resolve(); const listeners = new Set<() => void>(), tell = () => listeners.forEach(l => l());
  /** One after the other, so that a late write never brings back what was discarded. */
  const queue = <T,>(work: () => Promise<T>): Promise<T> => { const run = line.then(work, work); line = run.catch(() => undefined); return run; };
  const now24 = () => { if (kept && now() - kept.since >= UNFINISHED_MS) kept = null; return kept; }, mine = (owner: string, academy: string) => { const k = now24(); return k && k.owner === owner && k.academy === academy ? k : null; };
  const load = async (owner: string, academy: string): Promise<KeptDraft | null> => {
    if (!owner) return null; const who = `${owner} ${academy}`; if (read !== who && !mine(owner, academy)) {
      const at = turn, got = await queue(() => store.draft(owner, sheetOf(academy))); if (at !== turn) return mine(owner, academy); read = who;
      const d = got?.data as Data | undefined; if (got && d?.draft?.class && !mine(owner, academy)) { kept = { owner, academy: d.academy, draft: d.draft, since: got.at, sounds: new Map(got.sounds.map(s => [s.id, s.blob])) }; tell(); }
    }
    return mine(owner, academy);
  };
  return {
    /** False: this phone could not store it, and it lives only as long as the page is open. */
    async keep(owner: string, academy: string, draft: ReviewDraft, sounds: ReadonlyMap<string, Blob>): Promise<boolean> {
      const same = now24()?.draft.id === draft.id && kept?.owner === owner && kept.academy === academy, at = ++turn; kept = { owner, academy, draft, since: same ? kept!.since : now(), sounds: new Map(sounds) }; read = `${owner} ${academy}`; tell();
      const parts = draft.sounds.flatMap(s => { const blob = sounds.get(s.id); return blob ? [{ id: s.id, blob, seconds: s.seconds }] : []; });
      return queue(async () => { if (at !== turn) return true; /* something newer is behind it */ if (!same) await store.dropDraft(owner, sheetOf(academy)); await store.saveDraft(owner, sheetOf(academy), { academy, draft } satisfies Data, parts); }).then(() => true, () => false);
    },
    load, /** As far as it is known already. */ of: (owner: string, academy: string) => mine(owner, academy),
    /** Whoever is signed in: at the tap on Continue, before the screen has read who it is. */ known: () => now24(),
/** The one of this academy; without it, the one that is known here. */
    discard(owner?: string, academy?: string): Promise<void> {
      const who = owner ?? kept?.owner, where = academy ?? (kept?.owner === who ? kept?.academy : undefined); turn++; if (kept && kept.owner === who && kept.academy === where) { kept = null; tell(); } if (!who || !where) return Promise.resolve();
      read = `${who} ${where}`; return queue(() => store.dropDraft(who, sheetOf(where))).catch(() => undefined);
    },
    /** Signed out: the store is wiped by src/v6/outbox/signOut.ts. */ forget() { turn++; read = ''; if (kept) { kept = null; tell(); } },
    subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
  };
}
export const drafts = createDrafts(onThisPhone);
seen.onForget(() => drafts.forget());
/** For Home and Feedback: the unfinished review, or null. `shell.review({ class, start: 'resume' })` goes on with it. */
export const useDraftReview = (owner: string, academy: string): ReviewDraft | null => useSyncExternalStore(l => { const stop = drafts.subscribe(l); void drafts.load(owner, academy); return stop; }, () => drafts.of(owner, academy)?.draft ?? null, () => null);
