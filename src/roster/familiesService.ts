import { supabase } from '../auth/client';
import type { FamilyRow } from './families';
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
