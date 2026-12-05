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
