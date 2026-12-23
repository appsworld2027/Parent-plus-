// The writes Today can make. Each goes through an existing service and its checks; this file only chooses what to send.
import { supabase } from '../../auth/client';
import { approveVoiceDraft, type ReviewClient } from '../../voice/service';
import type { DraftRows } from './model';

export type SendAllResult = { ok: true; sent: number } | { ok: false; review: true } | { ok: false; message: string };
/** "Approve and send all". Anything that must be looked at first sends nothing and opens the review instead (V6-R-24). */
export async function sendAll(input: { academyId: string; drafts: DraftRows[]; kids: Record<string, { id: string; name: string }[]>; client?: ReviewClient }): Promise<SendAllResult> {
  const waiting = input.drafts.filter(d => d.items.length);
  if (!waiting.length || waiting.some(d => !d.batchId || d.items.some(i => !i.sendable))) return { ok: false, review: true };
  let sent = 0;
  try {
    for (const d of waiting) {
      const items = d.items.map(i => ({ id: i.id, studentId: i.studentId, text: i.text, scope: i.scope, decision: 'approve' as const, flag: null }));
      const done = await approveVoiceDraft({ academy: input.academyId, batch: d.batchId, draftId: d.draftId, items, batchStudents: input.kids[d.batchId] ?? [] }, input.client);
      sent += done.approved.length;
    }
  } catch (e) {
    return { ok: false, message: (e as Error).message || 'Could not send to parents. Try again.' };
  }
  return { ok: true, sent };
}

type Rpc = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export async function endClass(sessionId: string, client: Rpc | null = supabase as unknown as Rpc | null): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const r = await client!.rpc('end_class', { target_session: sessionId });
    if (!r.error) return { ok: true };
  } catch { /* offline: told below */ }
  return { ok: false, message: 'The class could not be ended. Try again.' };
}
