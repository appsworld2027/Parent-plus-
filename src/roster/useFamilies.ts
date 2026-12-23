// The families list, one family, and what this parent sees: the reads and rules behind the earlier screens, moved here unchanged so the V6 screen uses them too.
import { useCallback, useEffect, useRef, useState } from 'react';
import { disconnectFamily, familiesFailure, loadBatchMembership, loadDeliveredUpdates, loadFamilies } from './familiesService';
import { heldNote, type BatchMembership, type FamilyRow, type PreviewUpdate } from './families';

export function useFamilyList(academy: string) {
  const [rows, setRows] = useState<FamilyRow[] | null>(null), [error, setError] = useState('');
  const load = useCallback(async () => { setError(''); try { setRows(await loadFamilies(academy)); } catch (e) { setError(familiesFailure(e)); } }, [academy]);
  useEffect(() => { void load(); }, [load]);
  return { rows, error, load };
}
/** Which family is open. `open` reads it afresh first; `show` says where it goes (left out: this screen). */
export function useFamilies(academy: string) {
  const [row, setRow] = useState<FamilyRow | null>(null), [error, setError] = useState(''), [key, setKey] = useState(0);
  // Batches for the per-batch rows and the preview heading; if they cannot load, the families list still works without them.
  const [membership, setMembership] = useState<BatchMembership | undefined>();
  useEffect(() => { let live = true; loadBatchMembership(academy).then(m => { if (live) setMembership(m); }, () => { if (live) setMembership(undefined); }); return () => { live = false; }; }, [academy, key]);
  async function open(studentId: string, show: (found: FamilyRow) => void = setRow) {
    setError('');
    try { const found = (await loadFamilies(academy)).find(r => r.student_id === studentId); if (found) show(found); else setError('That child is no longer on your list.'); }
    catch (e) { setError(familiesFailure(e)); }
  }
  // QA-DEF-2002: after Create invitation or Approve, reload this family so the header and footer follow the action. A failed reload keeps the current view; a late reload never reopens a family the coach already left.
  async function refresh(studentId: string) {
    try { const found = (await loadFamilies(academy)).find(r => r.student_id === studentId); if (found) setRow(cur => cur && cur.student_id === studentId ? found : cur); } catch { /* keep the current detail */ }
  }
  return { row, setRow, error, key, setKey, membership, open, refresh };
}
/** The state of one family and disconnecting it, which takes a second, clear yes. */
export function useFamilyInvite({ row, onDone, now }: { row: FamilyRow; onDone: () => void; now: () => Date }) {
  const [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const lock = useRef(false);
  const note = heldNote(row.held_count, row.oldest_held_expires_at, now());
  // QA-DEF-2002 follow-up: when this family becomes connected while open, the invite card (and its approval notice) unmounts; keep the result visible here.
  const before = useRef(row), [connectedNote, setConnectedNote] = useState('');
  useEffect(() => {
    const prev = before.current; before.current = row;
    if (prev.student_id === row.student_id && prev.status !== 'connected' && row.status === 'connected') { const held = prev.held_count; setConnectedNote(held ? `Connected. ${held} held ${held === 1 ? 'update' : 'updates'} delivered.` : 'Connected.'); }
    else if (prev.student_id !== row.student_id || row.status !== 'connected') setConnectedNote('');
  }, [row]);
  async function disconnect() {
    if (lock.current || !row.link_id) return; lock.current = true; setBusy(true); setError('');
    try { await disconnectFamily(row.link_id); onDone(); } catch (e) { setError(familiesFailure(e).replace('Families list could not be loaded', 'Parent could not be disconnected')); } finally { lock.current = false; setBusy(false); }
  }
  return { confirm, setConfirm, busy, setBusy, error, setError, note, connectedNote, disconnect };
}
export function useParentPreview(academy: string, row: FamilyRow) {
  const [updates, setUpdates] = useState<PreviewUpdate[] | null>(null), [error, setError] = useState('');
  const connected = row.status === 'connected';
  const load = useCallback(async () => { setError(''); try { setUpdates(await loadDeliveredUpdates(academy, row.student_id)); } catch (e) { setError(familiesFailure(e)); } }, [academy, row.student_id]);
  useEffect(() => { if (connected) void load(); }, [connected, load]);
  return { updates, error, connected, load };
}
