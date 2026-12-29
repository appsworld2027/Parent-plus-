// The unfinished review of the signed-in coach in each academy, with its sounds: in the phone's own store (src/v6/record/store), 24 hours from when it was begun, never in localStorage and never sent from here (10-V6.6-CHANGES 5).
// A copy stays in memory, so that Home and Feedback know it at once and a phone without the store still has it while the page is open.
import { useSyncExternalStore } from 'react';
import { onThisPhone } from '../record/store/here';
import { PhoneError, UNFINISHED_MS, type DraftSheet, type PhoneSound } from '../record/store/store';
import { seen } from '../shell/seen';
import type { ReviewDraft } from './draft';
import { rootOf } from './root';

export type KeptDraft = { owner: string; academy: string; draft: ReviewDraft; sounds: Map<string, Blob>; /** When it was begun. */ since: number };
type Data = { academy: string; draft: ReviewDraft; since?: number };
export type DraftStore = Pick<typeof onThisPhone, 'saveDraft' | 'dropDraft'> & { /** Throws when it could not be read. */ draft: (owner: string, sheet: DraftSheet) => Promise<{ data: unknown; sounds: PhoneSound[]; at: number } | null> };
/** One coach in one academy. A draft goes only when that very draft was saved or discarded: one the coach has not seen, because the phone's store answered late, is put aside as `older` and offered when the newer one is done. */
type Box = { owner: string; academy: string; kept: KeptDraft | null; older: KeptDraft | null; /** Saved or discarded here. */ gone: Set<string>; /** The store has answered. */ read: boolean; /** Another try is on its way. */ asks: boolean; /** The last write failed: the phone does not hold yet what this box holds. */ behind: boolean; turn: number; /** What lies in its two places on the phone, by root. */ there: { main: string; aside: string } };

const AGAIN_MS = 15_000;
export function createDrafts(store: DraftStore, now: () => number = Date.now) {
  const boxes = new Map<string, Box>(), listeners = new Set<() => void>(), tell = () => listeners.forEach(l => l()); let last = '', line: Promise<unknown> = Promise.resolve();
  const name = (owner: string, academy: string) => `${owner} ${academy}`, main = (b: Box): DraftSheet => `review ${b.academy}`, aside = (b: Box): DraftSheet => `review ${b.academy} aside`;
  const boxOf = (owner: string, academy: string): Box => { const who = name(owner, academy); let b = boxes.get(who); if (!b) boxes.set(who, b = { owner, academy, kept: null, older: null, gone: new Set(), read: false, asks: false, behind: false, turn: 0, there: { main: '', aside: '' } }); return b; };
  const stands = (b: Box) => boxes.get(name(b.owner, b.academy)) === b, alive = (k: KeptDraft | null) => (k && now() - k.since < UNFINISHED_MS ? k : null);
  const mine = (b: Box | undefined) => { if (!b) return null; b.older = alive(b.older); if (!alive(b.kept)) { b.kept = b.older; b.older = null; } return b.kept; };
  /** One after the other, so that a late write never brings back what was discarded. */
  const queue = <T,>(work: () => Promise<T>): Promise<T> => { const run = line.then(work, work); line = run.catch(() => undefined); return run; };
  /** What the phone holds, once. What is newer in memory stays in front. Throws when the store gives no answer: until it has answered nothing is written or deleted there, because an older review may lie in it (QA-DEF-15112). */
  const learn = async (b: Box) => {
    if (b.read) return; let got; try { got = [await store.draft(b.owner, main(b)), await store.draft(b.owner, aside(b))]; } catch (e) { again(b); throw e; } if (b.read || !stands(b)) return; b.read = true; mine(b);
    const [first, second] = got.map((g): KeptDraft | null => { const d = g?.data as Data | undefined; return g && d?.draft?.class ? { owner: b.owner, academy: b.academy, draft: d.draft, since: Math.min(g.at, d.since ?? g.at), sounds: new Map(g.sounds.map(s => [s.id, s.blob])) } : null; });
    b.there = { main: first ? rootOf(first.draft) : '', aside: second ? rootOf(second.draft) : '' };
    for (const k of [first, second]) if (k && alive(k) && !b.gone.has(rootOf(k.draft)) && ![b.kept, b.older].some(x => x && rootOf(x.draft) === rootOf(k.draft))) { if (!b.kept) b.kept = k; else b.older ??= k; } tell();
  };
  const put = (b: Box, sheet: DraftSheet, k: KeptDraft) => store.saveDraft(b.owner, sheet, { academy: b.academy, draft: k.draft, since: k.since } satisfies Data, k.draft.sounds.flatMap(s => { const blob = k.sounds.get(s.id); return blob ? [{ id: s.id, blob, seconds: s.seconds }] : []; }), k.since);
  /** Makes the phone hold what this box holds. The one put aside is written before its place is taken, and its place is emptied last, so that it is always somewhere. */
  const write = (b: Box) => { const at = ++b.turn; return queue(async () => { try { await fit(b, at); } catch (e) { if (!(e instanceof PhoneError) || e.why === 'failed' || e.why === 'full') { b.behind = true; again(b); } throw e; } }); };
  const fit = async (b: Box, at: number) => {
    if (!stands(b)) return; await learn(b); if (at !== b.turn || !stands(b)) return; /* something newer is behind it */ mine(b); /* what ran out meanwhile is not written */ const { kept, older, there } = b, root = kept ? rootOf(kept.draft) : '', old = older ? rootOf(older.draft) : '';
    if (older && old !== there.aside) { if (there.aside) await store.dropDraft(b.owner, aside(b)); await put(b, aside(b), older); there.aside = old; }
    if (!kept || root !== there.main) { await store.dropDraft(b.owner, main(b)); there.main = ''; } if (kept) { await put(b, main(b), kept); there.main = root; }
    if (!older && there.aside) { await store.dropDraft(b.owner, aside(b)); there.aside = ''; }
    b.behind = false;
  };
  /** The store may come back while nobody writes: what it holds is then offered by itself, and what could not be written or deleted is done, so that a saved review is not offered again after a reload. */
  const again = (b: Box) => { if (b.asks) return; b.asks = true; setTimeout(() => { b.asks = false; if (stands(b) && (!b.read || b.behind)) void (b.behind || b.kept || b.gone.size ? write(b) : queue(() => learn(b))).catch(() => undefined); }, AGAIN_MS); };
  return {
    /** False: this phone could not store it, and it lives only as long as the page is open. */
    keep(owner: string, academy: string, draft: ReviewDraft, sounds: ReadonlyMap<string, Blob>): Promise<boolean> {
      const b = boxOf(owner, academy), was = mine(b), root = rootOf(draft), same = !!was && rootOf(was.draft) === root; if (was && !same) b.older ??= was; b.gone.delete(root); last = name(owner, academy);
      b.kept = { owner, academy, draft, since: same ? was.since : now(), sounds: new Map(sounds) }; tell(); return write(b).then(() => true, () => false);
    },
    async load(owner: string, academy: string): Promise<KeptDraft | null> { if (!owner) return null; const b = boxOf(owner, academy); if (!mine(b) && !b.read) await queue(() => learn(b)).catch(() => undefined); if (!stands(b)) return null; if (mine(b)) last = name(owner, academy); return b.kept; },
    /** As far as it is known already. */ of: (owner: string, academy: string) => mine(boxes.get(name(owner, academy))),
    /** Whoever is signed in: at the tap on Continue, before the screen has read who it is. */ known: () => mine(boxes.get(last)),
    /** `root`: only this very draft (rootOf); without it, the one that is offered here. */
    discard(owner?: string, academy?: string, root?: string): Promise<void> {
      const here = boxes.get(last), who = owner ?? here?.owner, where = academy ?? (here?.owner === who ? here?.academy : undefined); if (!who || !where) return Promise.resolve();
      const b = boxOf(who, where), k = mine(b), out = root ?? (k ? rootOf(k.draft) : ''); if (out) b.gone.add(out); if (b.older && rootOf(b.older.draft) === out) b.older = null; if (k && rootOf(k.draft) === out) { b.kept = b.older; b.older = null; } tell(); return write(b).catch(() => undefined);
    },
    /** Signed out: the store is wiped by src/v6/outbox/signOut.ts. */ forget() { boxes.clear(); last = ''; tell(); },
    subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
  };
}
export const drafts = createDrafts({ saveDraft: onThisPhone.saveDraft, dropDraft: onThisPhone.dropDraft, draft: onThisPhone.readDraft });
seen.onForget(() => drafts.forget());
/** For Home and Feedback: the unfinished review, or null. `shell.review({ class, start: 'resume' })` goes on with it. */
export const useDraftReview = (owner: string, academy: string): ReviewDraft | null => useSyncExternalStore(l => { const stop = drafts.subscribe(l); void drafts.load(owner, academy); return stop; }, () => drafts.of(owner, academy)?.draft ?? null, () => null);
