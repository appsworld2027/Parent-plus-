import { supabase } from '../auth/client';

// D-K5-ALERT part 2 (server: migration 202612051880 on parentplus-dev). owner_notices is readable by the academy owner only (RLS); a notice carries
// a case reference (SC-XXXXXX) and never child content. Anything that is not an unread urgent case with a clean reference is dropped, never shown.
export type OwnerNotice = { id: string; reference: string };
export type MarkResult = 'marked' | 'already' | 'not_yours' | 'failed';
const REF = /^SC-[A-Z0-9]{6}$/;

export async function loadOwnerNotices(client: any = supabase, academyId: string): Promise<OwnerNotice[]> {
  if (!client) throw new Error('Client unavailable');
  const r = await client.from('owner_notices').select('id,academy_id,case_id,kind,reference,created_at,read_at').is('read_at', null).eq('academy_id', academyId)
    .order('created_at', { ascending: false }).limit(20);
  if (r.error) throw r.error;
  const rows = (Array.isArray(r.data) ? r.data : []) as Record<string, unknown>[];
  return rows.filter(x => typeof x.id === 'string' && x.id && x.kind === 'urgent_case' && x.read_at == null && x.academy_id === academyId && typeof x.reference === 'string' && REF.test(x.reference))
    .map(x => ({ id: x.id as string, reference: x.reference as string }));
}

export async function markOwnerNoticeRead(client: any = supabase, id: string): Promise<MarkResult> {
  if (!client) return 'failed';
  try {
    const r = await client.rpc('mark_owner_notice_read', { target_notice: id });
    if (r.error) return r.error.code === '42501' ? 'not_yours' : 'failed';
    return r.data === true ? 'marked' : r.data === false ? 'already' : 'failed';
  } catch { return 'failed'; }
}
