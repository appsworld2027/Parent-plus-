import { supabase } from '../auth/client';
import { parseFlags } from './flags';
// List indicator (P-01): ids only. Owner sees all; an assistant sees only their current batches. Throws on failure; null means malformed.
export async function loadSafetyFlags(academy: string): Promise<Set<string> | null> {
  if (!supabase) throw new Error('Unavailable');
  const r = await supabase.rpc('student_safety_flags', { target_academy: academy });
  if (r.error) throw r.error;
  return parseFlags(r.data);
}
export async function saveSafetyCard(student: string, card: { contact: string; pickup: string; consent: boolean }) {
  if (!supabase) throw new Error('Unavailable');
  const r = await supabase.rpc('save_student_safety_card', { target_student: student, contact_text: card.contact, pickup_text: card.pickup, consent: card.consent });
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
