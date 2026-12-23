// The engine behind "Your data" (G6, ST-01..04), shared by the earlier card and the V6 one (src/v6/extra/YourData.tsx).
// The file is built from rows the coach can already read. A closure request only records; nothing is deleted.
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../auth/client';
import { localParts } from '../classes/model';
import { pagedRows } from '../reports/data';
import { deliverFile } from './deliver';
import { buildDataFile, requestAction, type Kind, type RpcLike } from './dataRequests';

type Client = RpcLike & { from: (t: string) => unknown };
type Data = { students: unknown[]; enrolments: unknown[]; batches: unknown[] };
export type DataRequestsProps = {
  academy: string; academyName: string; timezone: string; today?: string; client?: Client | null; loadData?: () => Promise<Data>; loadOpen?: () => Promise<Kind[]>; deliver?: (n: string, c: string, mime?: string) => Promise<boolean>;
};
export function useDataRequests({ academy, academyName, timezone, today, client = supabase as unknown as Client | null, loadData, loadOpen, deliver = deliverFile }: DataRequestsProps) {
  const [open, setOpen] = useState<Kind[] | null>(null), [closureStatus, setClosureStatus] = useState('received'), [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [err, setErr] = useState('');
  const lock = useRef(false), day = today ?? localParts(new Date().toISOString(), timezone).date;
  const refresh = useCallback(async () => {
    try {
      if (loadOpen) { setOpen(await loadOpen()); return; }
      if (!client) { setOpen([]); return; }
      const r = await pagedRows<{ kind: Kind; status?: string }>(client as never, 'account_requests', 'id,kind,status', academy); setOpen(r.map(x => x.kind)); setClosureStatus(r.find(x => x.kind === 'closure')?.status ?? 'received');
    } catch { setOpen([]); }
  }, [academy, client, loadOpen]);
  useEffect(() => { void refresh(); }, [refresh]);
  async function guarded(fn: () => Promise<void>) { if (lock.current) return; lock.current = true; setBusy(true); setErr(''); setMsg(''); try { await fn(); } finally { lock.current = false; setBusy(false); } }
  const download = () => guarded(async () => {
    let d: Data; try { d = loadData ? await loadData() : client ? { students: await pagedRows(client as never, 'students', 'id,name,age_years,archived_at', academy), enrolments: await pagedRows(client as never, 'enrolments', 'id,student_id,batch_id,starts_on,ends_on', academy), batches: await pagedRows(client as never, 'batches', 'id,name', academy) } : (() => { throw new Error('offline'); })(); }
    catch { setErr('Your data could not be loaded. Nothing was changed.'); return; }
    const f = buildDataFile(academyName, day, d);
    if (!(await deliver(f.name, f.content, 'application/json'))) { setErr('Sharing is not available here. Nothing was changed.'); return; }
    const rec = await requestAction(client, academy, 'export'); setMsg(`Your data file is ready. It holds your students, enrolments and batches; it does not include contacts, fees or attendance.${rec.ok ? '' : ' The request could not be recorded.'}`); if (rec.ok) await refresh();
  });
  const close = () => guarded(async () => {
    const r = await requestAction(client, academy, 'closure'); setConfirm(false);
    if (!r.ok) { setErr(r.reason); return; } setMsg(r.already ? 'You already have an open closure request.' : 'Closure request received. Nothing is deleted yet.'); await refresh();
  });
  const closing = open?.includes('closure');
  return { open, closureStatus, confirm, setConfirm, busy, msg, err, download, close, closing };
}
