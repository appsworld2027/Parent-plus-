// The writes Today can make. Each goes through an existing service and its checks; this file only chooses what to send.
import { supabase } from '../../auth/client';
import type { Words } from '../../library';
import { NameUnanswered, namesInNote, approvalProblem, approveVoiceDraft, type ClassKid, type ReviewClient } from '../../voice/service';
import { NOTHING_KNOWN, notChecked, type Spellings } from '../../shared/ownSpelling';
import { newestSpellings } from '../names/known';
import type { DraftRows } from './model';

/** `message`: the service's own words for what stopped it, or null for the screen's own line. `partly`: an earlier draft had already gone. */
export type SendAllResult = { ok: true; sent: number; /** Whose families it went to. */ children: string[] } | { ok: false; review: true } | { ok: false; message: string | null; partly?: true };
/** "Approve and send all". Anything that must be looked at first sends nothing and opens the review instead (V6-R-24). */
export async function sendAll(input: { academyId: string; drafts: DraftRows[]; kids: Record<string, ClassKid[]>; /** All children of the academy: a note may name none of the others. */ everyone: { id: string; name: string; left?: boolean }[]; /** Only the academy owner sends to families; anyone else reviews and saves for the owner (lane W5's rule). */ owner: boolean; client?: ReviewClient; /** The screen's own words. */ t?: Words; /** How the coach writes the names; read when left out. */ spellings?: () => Promise<Spellings | null> }): Promise<SendAllResult> {
  const waiting = input.drafts.filter(d => d.items.length);
  if (!input.owner || !waiting.length || waiting.some(d => !d.batchId || d.items.some(i => !i.sendable))) return { ok: false, review: true };
  const ready = waiting.map(d => ({ d, items: d.items.map(i => ({ id: i.id, studentId: i.studentId, text: i.text, scope: i.scope, decision: 'approve' as const, flag: null })), batchStudents: input.kids[d.batchId] ?? [] }));
  // A name that could not be checked in the coach's language is said beside the message, and only the review says it (QA-DEF-13758).
  const spelt = await (input.spellings ?? (() => newestSpellings(input.academyId)))(), here = input.everyone.filter(k => !k.left);
  if (spelt && spelt !== NOTHING_KNOWN && ready.some(r => r.items.some(i => notChecked(i.text, here.filter(k => i.scope === 'batch' || k.id !== i.studentId), spelt).length > 0))) return { ok: false, review: true };
  // A word that may be a child's name is asked about, and only the review can ask (V6-R-27).
  if (ready.some(r => r.items.some(i => { const found = namesInNote(i, input.everyone); return !found.certain && found.ask.length > 0; }))) return { ok: false, review: true };
  // Every draft is checked before any is sent: a refusal half way would leave some families told and others not.
  for (const r of ready) {
    const problem = approvalProblem(r.items, r.batchStudents, { everyone: input.everyone, t: input.t });
    if (problem) return { ok: false, message: problem };
  }
  let sent = 0;
  try {
    for (const { d, items, batchStudents } of ready) {
      const done = await approveVoiceDraft({ academy: input.academyId, batch: d.batchId, draftId: d.draftId, items, batchStudents, everyone: input.everyone, ordinary: {}, t: input.t }, input.client);
      sent += done.approved.length;
    }
  } catch (e) {
    if (!sent && e instanceof NameUnanswered && !e.partly) return { ok: false, review: true };
    // After an earlier draft has gone, the service's "nothing was sent" would be untrue.
    return sent > 0 ? { ok: false, partly: true, message: null } : { ok: false, message: (e as Error).message || null };
  }
  const children = ready.flatMap(r => r.items.flatMap(i => (i.scope === 'batch' ? r.batchStudents.filter(k => !k.paused).map(k => k.id) : i.studentId ? [i.studentId] : [])));
  return { ok: true, sent, children: [...new Set(children)] };
}

type Rpc = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export async function endClass(sessionId: string, client: Rpc | null = supabase as unknown as Rpc | null): Promise<{ ok: boolean }> {
  try {
    const r = await client!.rpc('end_class', { target_session: sessionId });
    if (!r.error) return { ok: true };
  } catch { /* offline: told below */ }
  return { ok: false };
}
