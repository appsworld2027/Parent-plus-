// The writes Today can make. Each goes through an existing service and its checks; this file only chooses what to send.
import { supabase } from '../../auth/client';
import { Left, always } from '../../ui/v6/still';
import { tooManyLetters } from '../../shared/noteLimit';
import { NOTHING_KNOWN, notChecked, type Spellings } from '../../shared/ownSpelling';
import type { Words } from '../../library';
import { NameUnanswered, namesInNote, approvalProblem, approveVoiceDraft, type ClassKid, type ReviewClient } from '../../voice/service';
import { namesInSaved, sendSaved, type SavedNote } from '../students/ownerReview';
import type { DraftRows } from './model';

/** `message`: the service's own words for what stopped it, or null for the screen's own line. `partly`: an earlier draft had already gone. */
export type SendAllResult = { ok: true; sent: number; /** Whose families it went to. */ children: string[] } | { ok: false; review: true } | /** The coach left before the first one went: nothing was sent. */ { ok: false; left: true } | { ok: false; message: string | null; partly?: true };
/** "Approve and send all". Anything that must be looked at first sends nothing and opens the review instead (V6-R-24). */
export async function sendAll(input: { academyId: string; drafts: DraftRows[]; /** What coaches saved for the owner. */ saved?: SavedNote[]; kids: Record<string, ClassKid[]>; /** All children of the academy: a note may name none of the others. */ everyone: { id: string; name: string; left?: boolean }[]; /** Only the academy owner sends to families; anyone else reviews and saves for the owner (lane W5's rule). */ owner: boolean; /** How children's names are written, as Review knows it. Left out or unread: a message in other letters than a name is not sent, only Review can say that it could not be checked (QA-DEF-13780). */ spellings?: Spellings; client?: ReviewClient; /** The words of this phone in that draft have gone: they wait no longer. */ gone?: (draft: string) => void; /** The screen's own words. */ t?: Words; /** Is the coach still there? Once the first message has gone, the rest follows. */ still?: () => boolean }): Promise<SendAllResult> {
  const waiting = input.drafts.filter(d => d.items.length && !d.harm), saved = input.saved ?? [], pausedIn = (n: SavedNote) => (input.kids[n.batch] ?? []).filter(k => k.paused).map(k => k.id);
  if (!input.owner || !(waiting.length + saved.length) || waiting.some(d => !d.batchId || d.items.some(i => !i.sendable))) return { ok: false, review: true };
  const ready = waiting.map(d => ({ d, items: d.items.map(i => ({ id: i.id, studentId: i.studentId, text: i.text, scope: i.scope, decision: 'approve' as const, flag: null })), batchStudents: input.kids[d.batchId] ?? [] }));
  // A word that may be a child's name is asked about, and only the review can ask (V6-R-27).
  if (ready.some(r => r.items.some(i => { const found = namesInNote(i, input.everyone); return !found.certain && found.ask.length > 0; }))) return { ok: false, review: true };
  // The same for a coach's message, and for one whose child has left or whose class is all paused: the review says so.
  if (saved.some(n => { const found = namesInSaved(n, input.everyone), away = pausedIn(n); return found.certain || found.ask.length > 0 || (n.oneChild ? !input.everyone.some(k => k.id === n.kids[0] && !k.left) : n.kids.every(k => away.includes(k))); })) return { ok: false, review: true };
  // Two things only Review says before Approve: how much too long a message is, and whose names could not be checked in its letters. Where it has neither to say, the message goes: else the button never sent and nobody said why (P284).
  const spelt = input.spellings ?? NOTHING_KNOWN;
  const unsaid = (text: string, child: string | null) => tooManyLetters(text) > 0 || (notChecked(text, input.everyone.filter(k => !k.left && k.id !== child), spelt).length > 0);
  if (ready.some(r => r.items.some(i => unsaid(i.text, i.studentId))) || saved.some(n => unsaid(n.text, n.oneChild ? n.kids[0] : null))) return { ok: false, review: true };
  // Every draft is checked before any is sent: a refusal half way would leave some families told and others not.
  for (const r of ready) {
    const problem = approvalProblem(r.items, r.batchStudents, { everyone: input.everyone, t: input.t });
    if (problem) return { ok: false, message: problem };
  }
  let sent = 0, ours = true; const still = () => sent > 0 || (input.still ?? always)(); const reached: string[] = [];
  try {
    for (const { d, items, batchStudents } of ready) {
      const done = await approveVoiceDraft({ academy: input.academyId, batch: d.batchId, draftId: d.here ? null : d.draftId, items, batchStudents, everyone: input.everyone, ordinary: {}, t: input.t, still }, input.client);
      sent += done.approved.length; if (d.here) input.gone?.(d.draftId);
    }
    ours = false; for (const n of saved) { reached.push(...await sendSaved(input.academyId, n, input.everyone, input.client, pausedIn(n), [], still)); sent++; }
  } catch (e) {
    if (e instanceof Left) return { ok: false, left: true };
    if (!sent && e instanceof NameUnanswered && !e.partly) return { ok: false, review: true };
    // After an earlier draft has gone, the service's "nothing was sent" would be untrue.
    return sent > 0 ? { ok: false, partly: true, message: null } : { ok: false, message: (ours && (e as Error).message) || null };
  }
  const children = ready.flatMap(r => r.items.flatMap(i => (i.scope === 'batch' ? r.batchStudents.filter(k => !k.paused).map(k => k.id) : i.studentId ? [i.studentId] : [])));
  return { ok: true, sent, children: [...new Set([...children, ...reached])] };
}

type Rpc = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export async function endClass(sessionId: string, client: Rpc | null = supabase as unknown as Rpc | null): Promise<{ ok: boolean }> {
  try {
    const r = await client!.rpc('end_class', { target_session: sessionId });
    if (!r.error) return { ok: true };
  } catch { /* offline: told below */ }
  return { ok: false };
}
