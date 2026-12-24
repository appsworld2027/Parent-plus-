// The families list, one family, and what this parent sees: the reads and rules behind the earlier screens, moved here unchanged so the V6 screen uses them too.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLook } from '../ui/v6/look';
import { disconnectFamily, familiesFailure, loadBatchMembership, loadDeliveredUpdates, loadFamilies } from './familiesService';
import { seen, useReturned } from '../v6/shell/seen';
import { heldNote, type BatchMembership, type FamilyRow, type PreviewUpdate } from './families';

/** The screen's words, read when something has to be said: new wording never starts a new read. */
/** The same memory as the child's own screen. */
const families = (academy: string) => seen.read(`families ${academy}`, () => loadFamilies(academy));
function useWords() { const { t } = useLook(), now = useRef(t); now.current = t; return now; }
export function useFamilyList(academy: string) {
  const words = useWords(), returned = useReturned(), [rows, setRows] = useState<FamilyRow[] | null>(null), [error, setError] = useState('');
  const load = useCallback(async () => { setError(''); try { setRows(await families(academy)); } catch (e) { setError(familiesFailure(e, words.current)); } }, [academy, words]);
  useEffect(() => { void load(); }, [load, returned]);
  return { rows, error, load };
}
/** Which family is open. `open` reads it afresh first; `show` says where it goes (left out: this screen). */
export function useFamilies(academy: string) {
  const { t } = useLook(), [row, setRow] = useState<FamilyRow | null>(null), [error, setError] = useState(''), [key, setKey] = useState(0);
  // Batches for the per-batch rows and the preview heading; if they cannot load, the families list still works without them.
  const [membership, setMembership] = useState<BatchMembership | undefined>();
  useEffect(() => { let live = true; seen.read(`membership ${academy}`, () => loadBatchMembership(academy)).then(m => { if (live) setMembership(m); }, () => { if (live) setMembership(undefined); }); return () => { live = false; }; }, [academy, key]);
  async function open(studentId: string, show: (found: FamilyRow) => void = setRow) {
    setError('');
    try { const found = (await families(academy)).find(r => r.student_id === studentId); if (found) show(found); else setError(t('families.not-on-list')); }
    catch (e) { setError(familiesFailure(e, t)); }
  }
  // QA-DEF-2002: after Create invitation or Approve, reload this family so the header and footer follow the action. A failed reload keeps the current view; a late reload never reopens a family the coach already left.
  async function refresh(studentId: string) {
    seen.drop(`families ${academy}`);
    try { const found = (await families(academy)).find(r => r.student_id === studentId); if (found) setRow(cur => cur && cur.student_id === studentId ? found : cur); } catch { /* keep the current detail */ }
  }
  const returned = useReturned();
  useEffect(() => { if (returned && row) void refresh(row.student_id); }, [returned]); // eslint-disable-line react-hooks/exhaustive-deps -- once each time the connection is back
  return { row, setRow, error, key, setKey, membership, open, refresh };
}
/** The state of one family and disconnecting it, which takes a second, clear yes. */
export function useFamilyInvite({ row, onDone, now }: { row: FamilyRow; onDone: () => void; now: () => Date }) {
  const { t } = useLook(), words = useWords(), [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const lock = useRef(false);
  const note = heldNote(row.held_count, row.oldest_held_expires_at, now(), t);
  // QA-DEF-2002 follow-up: when this family becomes connected while open, the invite card (and its approval notice) unmounts; keep the result visible here.
  const before = useRef(row), [connectedNote, setConnectedNote] = useState('');
  useEffect(() => {
    const prev = before.current; before.current = row;
    if (prev.student_id === row.student_id && prev.status !== 'connected' && row.status === 'connected') { const held = prev.held_count; setConnectedNote(words.current(!held ? 'families.now-connected' : held === 1 ? 'families.now-connected-one-delivered' : 'families.now-connected-delivered', { count: held })); }
    else if (prev.student_id !== row.student_id || row.status !== 'connected') setConnectedNote('');
  }, [row, words]);
  async function disconnect() {
    if (lock.current || !row.link_id) return; lock.current = true; setBusy(true); setError('');
    try { await disconnectFamily(row.link_id); seen.dropAll('families '); onDone(); } catch (e) { const why = familiesFailure(e, t); setError(why === t('families.not-loaded') ? t('families.not-disconnected') : why); } finally { lock.current = false; setBusy(false); }
  }
  return { confirm, setConfirm, busy, setBusy, error, setError, note, connectedNote, disconnect };
}
export function useParentPreview(academy: string, row: FamilyRow) {
  const words = useWords(), returned = useReturned(), [updates, setUpdates] = useState<PreviewUpdate[] | null>(null), [error, setError] = useState('');
  const connected = row.status === 'connected';
  const load = useCallback(async () => { setError(''); try { setUpdates(await seen.read(`delivered ${academy} ${row.student_id}`, () => loadDeliveredUpdates(academy, row.student_id))); } catch (e) { setError(familiesFailure(e, words.current)); } }, [academy, row.student_id, words]);
  useEffect(() => { if (connected) void load(); }, [connected, load, returned]);
  return { updates, error, connected, load };
}
