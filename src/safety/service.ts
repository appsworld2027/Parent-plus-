import { supabase } from '../auth/client';
import { parseFlags } from './flags';
import { CARD_CHANGED, sameCard, type CardInput } from './cardRules';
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
/** `was`: the card this phone had read, null when there was none. A different one on the server is never written over: `cardChanged(error)` (P280, S1). */
export async function saveSafetyCard(student: string, card: CardInput, was: CardInput | null) {
  if (!supabase) throw new Error('Unavailable');
  const mine = { target_student: student, contact_text: card.contact, pickup_text: card.pickup };
  const r = await supabase.rpc('save_safety_card_checked', { ...mine, was_contact: was?.contact ?? null, was_pickup: was?.pickup ?? null });
  if (!r.error) return;
  if (!['PGRST202', '42883'].includes(r.error.code)) throw r.error;
  // 202612232180 is not on this database yet: look again right before saving. Two phones in the same second are only told apart by the database.
  const now = await loadSafetyCard(student);
  if (sameCard(now, card)) return;
  if (!sameCard(now, was)) throw Object.assign(new Error('This card was changed on another phone'), { code: CARD_CHANGED });
  const old = await supabase.rpc('save_student_safety_card', mine);
  if (old.error) throw old.error;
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
