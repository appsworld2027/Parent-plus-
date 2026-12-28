// What a child's parent agreed to, for the child's page (class_media_agreements, V6.6): yes and no only, never who said it. Not known, also on a server without the function: nothing is said about it.
import { useEffect, useState } from 'react';
import { supabase } from '../../auth/client';
import type { MediaAgreementRow } from '../../contracts/classReview';
import type { AppTextKey } from '../../library';
import { seen, useReturned } from '../shell/seen';

const load = async (academy: string): Promise<MediaAgreementRow[] | null> => { if (!supabase) return null; const r = await supabase.rpc('class_media_agreements', { p_academy: academy, p_session: null }); if (r.error) { if (['42883', 'PGRST202'].includes(String(r.error.code))) return null; throw r.error; } return (r.data ?? []) as MediaAgreementRow[]; };
export function useAgreement(academy: string | null, child: string): MediaAgreementRow | null {
  const [read, setRead] = useState<{ key: string; row: MediaAgreementRow | null } | null>(null), returned = useReturned(), key = `${academy} ${child}`;
  useEffect(() => { let live = true; if (academy && child) void seen.read(`agreements ${academy}`, () => load(academy)).then(all => { if (live) setRead({ key, row: all?.find(a => a.student_id === child) ?? null }); }, () => undefined); return () => { live = false; }; }, [academy, child, key, returned]);
  return read?.key === key ? read.row : null;
}
export const agreedTo = (a: MediaAgreementRow): AppTextKey => (a.photos && a.videos ? 'student.agreed-both' : a.photos ? 'student.agreed-photos' : a.videos ? 'student.agreed-videos' : 'student.agreed-none');
