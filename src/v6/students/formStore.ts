// The feedback being written, kept while the coach goes to the preview and back, and on this phone so a reload does not lose it (QA-DEF-13304).
// It holds words about a child: for one coach in one academy, removed when it is sent, when either changes and at every sign-out (SO-01). A voice note and what was heard are never kept.
// Nothing is sent from here: a message leaves only by the coach's own Approve and send.
import type { StorageDriver } from '../../auth/storage';
import type { PendingDraft } from '../../voice/service';
import { emptyForm, type Form, type Suggested } from './model';
import type { First } from './send';

export const FORMS_KEY = 'parentplus.feedback-forms.v1';
export type Written = { form: Form; /** What the empty fields showed when Preview was pressed: the message is made of exactly that. */ offered?: Suggested; /** The child the form was opened for, so opening it for another starts afresh. */ openedFor: string; /** The message the owner gave back, which these words replace. */ replaces?: string; /** The class date whose review gave the first words, and those words (fromReview.ts). */ from?: { review: string; text: string }; /** What was approved last (numberFor in send.ts). */ sendId?: First; voice?: { draft: PendingDraft; transcript: string; /** Item id to child id, where the coach settled an unclear name. */ settled: Record<string, string> } };
type Kept = { owner: string; academy: string; forms: Record<string, Written> };
/** Anything a coach would miss: more than who it is for and how it is written. */
export const worth = ({ form: f }: Written) => !!(f.skills.length || f.conf || f.eff || f.topic !== undefined || f.next !== undefined || f.home !== undefined || f.milestone || f.text);
const isWritten = (v: unknown): v is Written => { const f = (v as Written | null)?.form; return !!f && ['mode', 'who', 'conf', 'eff', 'milestone', 'text'].every(k => typeof f[k as 'text'] === 'string') && Array.isArray(f.skills) && Object.values((v as Written).offered ?? {}).every(x => typeof x === 'string'); };

export function createForms(store: StorageDriver) {
  let owner = '', academy = '', queue: Promise<unknown> = Promise.resolve(); const forms = new Map<string, Written>();
  const next = <T,>(work: () => Promise<T>): Promise<T> => { const run = queue.then(work); queue = run.catch(() => undefined); return run; };
  /** Another account or academy on this phone never sees them. */
  const mine = (user: string, place: string) => { if (user !== owner || place !== academy) { forms.clear(); owner = user; academy = place; } };
  const write = () => void next(async () => {
    const keep = [...forms].filter(([, w]) => worth(w)).map(([batch, w]) => [batch, { ...w, voice: undefined }] as const);
    if (keep.length) await store.setItem(FORMS_KEY, JSON.stringify({ owner, academy, forms: Object.fromEntries(keep) } satisfies Kept)); else await store.removeItem(FORMS_KEY);
  }).catch(() => undefined); // no room on the phone: it is still in memory
  return {
    /** Once per opening of the screen, before the first form is shown. */
    restore: (user: string, place: string) => { mine(user, place); return next(async () => {
      const raw = await store.getItem(FORMS_KEY); if (!raw) return; let kept: Partial<Kept> = {}; try { kept = JSON.parse(raw) as Kept; } catch { /* damaged: removed below */ }
      if (kept?.owner !== user || kept.academy !== place) { await store.removeItem(FORMS_KEY); return; }
      if (user === owner && place === academy) for (const [batch, w] of Object.entries(kept.forms ?? {})) if (isWritten(w) && !forms.has(batch)) forms.set(batch, w);
    }).catch(() => undefined); },
    written(user: string, place: string, batch: string, openFor = ''): Written {
      mine(user, place); const now = forms.get(batch);
      if (now && (!openFor || now.openedFor === openFor)) return now;
      const fresh = { form: emptyForm(openFor), openedFor: openFor }; forms.set(batch, fresh); return fresh;
    },
    keep(user: string, place: string, batch: string, w: Written) { mine(user, place); forms.set(batch, w); write(); },
    forget(user: string, place: string, batch: string) { mine(user, place); forms.delete(batch); write(); },
    any: () => next(async () => (await store.getItem(FORMS_KEY)) !== null),
    wipe: () => { forms.clear(); owner = ''; academy = ''; return next(() => store.removeItem(FORMS_KEY)); },
    settled: () => next(async () => undefined),
  };
}
