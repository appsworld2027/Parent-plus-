// The feedback being written, kept while the coach goes to the preview and back. In memory only: words about a child are not left on the phone.
import { emptyForm, type Form } from './model';
import type { PendingDraft } from '../../voice/service';

export type Written = { form: Form; /** The child the form was opened for, so opening it for another starts afresh. */ openedFor: string; /** The message the owner gave back, which these words replace. */ replaces?: string; /** One id for one wording. */ sendId?: { id: string; words: string }; voice?: { draft: PendingDraft; transcript: string; /** Item id to child id, where the coach settled an unclear name. */ settled: Record<string, string> } };
let owner = '';
const kept = new Map<string, Written>();
const key = (academy: string, batch: string) => `${academy} ${batch}`;
/** Another account on this phone never sees them. */
const mine = (user: string) => { if (user !== owner) { kept.clear(); owner = user; } };
export function written(user: string, academy: string, batch: string, openFor = ''): Written {
  mine(user); const now = kept.get(key(academy, batch));
  if (now && (!openFor || now.openedFor === openFor)) return now;
  const fresh = { form: emptyForm(openFor), openedFor: openFor }; kept.set(key(academy, batch), fresh); return fresh;
}
export function keep(user: string, academy: string, batch: string, next: Written) { mine(user); kept.set(key(academy, batch), next); }
export function forget(user: string, academy: string, batch: string) { mine(user); kept.delete(key(academy, batch)); }
