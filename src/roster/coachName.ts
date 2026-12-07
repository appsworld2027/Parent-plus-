// QA-DEF-6101 (P117): the signed-in coach's own display name (profiles.display_name, own-row RLS) for the parent invitation text.
// Fails soft: any error or an empty name returns '' and the message falls back to "Your coach".
import { supabase } from '../auth/client';
export async function loadCoachName(): Promise<string> {
  if (!supabase) return '';
  const user = (await supabase.auth.getSession()).data.session?.user.id;
  if (!user) return '';
  const r = await supabase.from('profiles').select('display_name').eq('id', user).maybeSingle();
  if (r.error) return '';
  const name = (r.data as { display_name?: unknown } | null)?.display_name;
  return typeof name === 'string' ? name.trim().slice(0, 100) : '';
}
