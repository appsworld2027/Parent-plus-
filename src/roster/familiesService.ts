import { supabase } from '../auth/client';
import { loadStaffBatches } from '../staff/staffBatches';
import type { BatchMembership, FamilyRow } from './families';
// One call: also ends access for children who left and counts held updates (database rules, S-14 and S-41). Counts only, no child content.
export async function loadFamilies(academy: string): Promise<FamilyRow[]> {
  if (!supabase) throw new Error('Unavailable');
  const result = await supabase.rpc('get_coach_families', { target_academy: academy });
  if (result.error) throw result.error;
  return (result.data ?? []) as FamilyRow[];
}
export function familiesFailure(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';
  return ['PGRST202', 'PGRST205', '42P01'].includes(code)
    ? 'The Families list is not enabled on the shared database yet. Your records are unchanged.'
    : 'The Families list could not be loaded. Check your connection and try again.';
}

import { updatesFromHandoffs, type PreviewUpdate } from './families';
// Coach-side read of the updates already delivered for one child (rule: the academy owner policy on the handoffs table).
export async function loadDeliveredUpdates(academy: string, student: string): Promise<PreviewUpdate[]> {
  if (!supabase) throw new Error('Unavailable');
  const r = await supabase.from('parent_feedback_handoffs').select('id,state,reviewed_at,snapshot').eq('academy_id', academy).eq('student_id', student).eq('state', 'available_to_parent').order('reviewed_at', { ascending: false }).limit(100);
  if (r.error) throw r.error;
  return updatesFromHandoffs((r.data ?? []) as never);
}
export async function disconnectFamily(linkId: string): Promise<void> {
  if (!supabase) throw new Error('Unavailable');
  const r = await supabase.rpc('disconnect_parent_link', { target_link: linkId });
  if (r.error) throw r.error;
}
// Best effort: tells the newly connected parent once (content-free push; server checks ownership and that updates were delivered).
export async function notifyConnected(linkId: string): Promise<void> {
  if (!supabase || !linkId) return;
  try { await supabase.functions.invoke('notify-batch', { body: { action: 'connected', link_id: linkId } }); } catch { /* the in-app update is already available */ }
}
// Batches and current enrolments for the per-batch rows (owner reads, row security). No child content beyond ids.
export async function loadBatchMembership(academy: string): Promise<BatchMembership> {
  if (!supabase) throw new Error('Unavailable');
  // P121: a Coach reads names through staff_batch_list (assigned, live batches; a refusal throws); owner and admin keep the table read.
  const coach = await loadStaffBatches(academy);
  const [b, e] = await Promise.all([
    coach ? Promise.resolve({ data: coach, error: null }) : supabase.from('batches').select('id,name,archived_at').eq('academy_id', academy).is('archived_at', null).order('name').limit(1000),
    supabase.from('enrolments').select('student_id,batch_id,ends_on').eq('academy_id', academy).limit(5000),
  ]);
  if (b.error) throw b.error; if (e.error) throw e.error;
  const today = new Date().toISOString().slice(0, 10);
  return { batches: ((b.data ?? []) as { id: string; name: string; archived_at: string | null }[]).filter(x => !x.archived_at).map(x => ({ id: x.id, name: x.name })),
    enrolments: ((e.data ?? []) as { student_id: string; batch_id: string; ends_on: string | null }[]).filter(x => !x.ends_on || x.ends_on >= today).map(x => ({ student_id: x.student_id, batch_id: x.batch_id })) };
}
