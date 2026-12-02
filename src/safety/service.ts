import { supabase } from '../auth/client';
import { parseFlags } from './flags';
// List indicator (P-01): ids only. Owner sees all; an assistant sees only their current batches. Throws on failure; null means malformed.
export async function loadSafetyFlags(academy: string): Promise<Set<string> | null> {
  if (!supabase) throw new Error('Unavailable');
  const r = await supabase.rpc('student_safety_flags', { target_academy: academy });
  if (r.error) throw r.error;
  return parseFlags(r.data);
}
// Same RPC through a caller-supplied client (the assistant screen has its own RPC client). Throws on failure; null = malformed.
export function flagsLoaderFor(client: { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> } | null | undefined) {
  return async (academy: string): Promise<Set<string> | null> => {
    if (!client) throw new Error('Unavailable');
    const r = await client.rpc('student_safety_flags', { target_academy: academy });
    if (r.error) throw r.error;
    return parseFlags(r.data);
  };
}
export async function loadSafetyCard(student: string): Promise<{ contact: string; pickup: string } | null> {
  if (!supabase) throw new Error('Unavailable');
  const r = await supabase.rpc('get_student_safety_card', { target_student: student });
  if (r.error) throw r.error;
  const d = r.data as { emergency_contact?: unknown; pickup?: unknown } | null;
  if (d === null) return null;
  if (!d || typeof d.emergency_contact !== 'string') throw new Error('Malformed card');
  return { contact: d.emergency_contact, pickup: typeof d.pickup === 'string' ? d.pickup : '' };
}
export async function saveSafetyCard(student: string, card: { contact: string; pickup: string }) {
  if (!supabase) throw new Error('Unavailable');
  const r = await supabase.rpc('save_student_safety_card', { target_student: student, contact_text: card.contact, pickup_text: card.pickup });
  if (r.error) throw r.error;
}
export async function loadSafetyNote(student: string): Promise<string> {
  if (!supabase) throw new Error('Unavailable');
  const r = await supabase.from('student_safety_notes').select('note').eq('student_id', student).limit(1);
  if (r.error) throw r.error;
  return (r.data?.[0] as { note: string } | undefined)?.note ?? '';
}
// Blank text clears the note (database rule).
export async function saveSafetyNote(student: string, note: string) {
  if (!supabase) throw new Error('Unavailable');
  const r = await supabase.rpc('save_student_safety_note', { target_student: student, note_text: note });
  if (r.error) throw r.error;
}
