import React, { useCallback, useEffect, useState } from 'react';
import { Text } from '../ui/Typography';
import { supabase } from '../auth/client';
import { WorkshopsCard, type WorkshopRow } from './WorkshopsCard';
import { loadWorkshops } from './service';
// Self-contained: loads the academy's workshops and shows WorkshopsCard. Mount it on any coach screen (Today entry owned by P52).
export function WorkshopsSection({ academy, students, disabled = false }: { academy: string; students: { id: string; name: string }[]; disabled?: boolean }) {
  const [rows, setRows] = useState<WorkshopRow[] | null>(null), [failed, setFailed] = useState(false);
  const load = useCallback(() => { if (!supabase) { setFailed(true); return; } loadWorkshops(supabase, academy).then(r => { setRows(r); setFailed(false); }, () => setFailed(true)); }, [academy]);
  useEffect(() => { load(); }, [load]);
  if (failed) return <Text accessibilityRole="alert">Workshops could not be loaded. Check the connection and try again.</Text>;
  if (!rows || !supabase) return <Text>Loading workshops…</Text>;
  return <WorkshopsCard academy={academy} students={students} workshops={rows} db={supabase as never} onChanged={load} disabled={disabled} />;
}
